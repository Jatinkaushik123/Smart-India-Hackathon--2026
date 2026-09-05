"""Detection orchestrator.

Runs Tier 1 (rules) on every work, Tier 2 (stats/ML/graph) on the pipeline,
combines everything into a 0-100 risk score with a reasoning trace, persists
risk scores + alerts, and notifies external channels.
"""

import bisect
import math
import time
from collections import defaultdict
from datetime import datetime

import numpy as np
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.detection.alerts import send_webhook
from app.detection.graph import collusion_communities, vendor_concentration, vendor_exclusivity
from app.detection.quality import completeness_score
from app.detection.rules import run_rules
from app.detection.stats import benford, first_digit, iforest_flags, zscore_outliers
from app.models import ALERT_OPEN, Alert, RiskScore, Work

# Feature columns fed to Isolation Forest (documented for the ML report).
# Context statistics make the model informative even when the export carries no
# vendor/expenditure/UC data: on official-only data, pure per-row columns would
# be constant zeros, leaving "amount" as the only varying dimension.
ML_FEATURE_NAMES = [
    "log_amount",          # log1p of sanctioned amount
    "cat_pct",             # amount percentile within its category
    "const_pct",           # amount percentile within its (MP, constituency)
    "mp_share",            # share of the MP's total sanctioned value
    "exp_ratio",           # expenditure / sanction (0 when no expenditure data)
    "n_expenditures",
    "days_since_sanction",
    "has_uc",
]

ML_FEATURE_DESCRIPTIONS = {
    "amount": "sanctioned amount",
    "cat_pct": "standing within its category",
    "const_pct": "standing within its constituency",
    "mp_share": "share of the MP's sanctioned value",
    "exp_ratio": "expenditure-to-sanction ratio",
}


class MLContext:
    """Precomputed population statistics used to build informative features."""

    def __init__(self, works: list[Work]) -> None:
        cat_vals: dict[str, list[float]] = defaultdict(list)
        const_vals: dict[tuple, list[float]] = defaultdict(list)
        mp_total: dict[int, float] = defaultdict(float)
        cat_amounts: dict[str, list[float]] = defaultdict(list)
        for w in works:
            amt = w.sanction_amount or 0.0
            cat = w.category or ""
            cat_vals[cat].append(amt)
            const_vals[(w.mp_id or -1, w.constituency_id or -1)].append(amt)
            mp_total[w.mp_id or -1] += amt
            cat_amounts[cat].append(amt)
        self.cat_sorted = {k: sorted(v) for k, v in cat_vals.items()}
        self.const_sorted = {k: sorted(v) for k, v in const_vals.items()}
        self.mp_total = dict(mp_total)
        self.cat_median = {
            k: (sorted(v)[len(v) // 2] if v else 0.0) for k, v in cat_amounts.items()
        }

    def pct(self, bucket: dict, key, value: float) -> float:
        vals = bucket.get(key)
        if not vals:
            return 0.5
        return bisect.bisect_right(vals, value) / len(vals)


def _feature_matrix(works: list[Work]) -> tuple[np.ndarray, list[int], list[str], dict[int, dict]]:
    """Engineered features per work for Isolation Forest.

    Returns (X, work_ids, feature_names, meta) where meta[id] holds labelled raw
    values used to write human explanations for flagged works.
    """
    today = datetime.now().date()
    ctx = MLContext(works)
    rows, ids = [], []
    meta: dict[int, dict] = {}
    for w in works:
        amt = w.sanction_amount or 0.0
        cat = w.category or ""
        const_key = (w.mp_id or -1, w.constituency_id or -1)
        spent = sum(e.amount for e in w.expenditures)
        exp_ratio = spent / amt if amt else 0.0
        days_since = (today - w.sanctioned_date).days if w.sanctioned_date else 0
        mp_total = ctx.mp_total.get(w.mp_id or -1, 0.0) or 0.0
        cat_pct = ctx.pct(ctx.cat_sorted, cat, amt)
        const_pct = ctx.pct(ctx.const_sorted, const_key, amt)
        mp_share = (amt / mp_total) if mp_total else 0.0
        rows.append(
            [
                math.log1p(amt),
                cat_pct,
                const_pct,
                mp_share,
                exp_ratio,
                len(w.expenditures),
                max(0.0, min(float(days_since), 730.0)),
                1 if w.ucs else 0,
            ]
        )
        ids.append(w.id)
        meta[w.id] = {
            "amount": amt,
            "cat": cat,
            "cat_median": ctx.cat_median.get(cat, 0.0),
            "cat_pct": cat_pct,
            "const_pct": const_pct,
            "mp_share": mp_share,
            "exp_ratio": exp_ratio,
            "days_since": days_since,
        }
    return np.array(rows, dtype=float), ids, ML_FEATURE_NAMES, meta


def _ml_anomaly_reason(meta: dict) -> str:
    """Explain WHY a work was flagged, using its largest feature deviations.

    A rank-ordered list of the strongest signals (amount vs category median,
    percentile standings, expenditure behaviour), so every ML alert is
    explainable rather than a bare model output.
    """
    parts: list[str] = []
    amount = meta["amount"]
    cat_median = meta["cat_median"]
    if amount > 0 and cat_median > 0 and amount >= cat_median * 2:
        parts.append(f"sanction ₹{amount:,.0f} is ~{amount / cat_median:.1f}× the median ₹{cat_median:,.0f} for '{meta['cat'] or 'uncategorised'}'")
    if meta["cat_pct"] >= 0.97:
        parts.append(f"amount sits in the top {max(1, round((1 - meta['cat_pct']) * 100))}% of its category")
    elif meta["cat_pct"] <= 0.03:
        parts.append(f"amount sits in the bottom {max(1, round(meta['cat_pct'] * 100))}% of its category")
    if meta["const_pct"] >= 0.97:
        parts.append(f"largest sanction in its constituency ({round(meta['const_pct'] * 100)}th percentile)")
    if meta["mp_share"] >= 0.1:
        parts.append(f"accounts for {meta['mp_share'] * 100:.1f}% of the MP's total sanctioned value")
    if meta["exp_ratio"] >= 1.05:
        parts.append(f"expenditure ({meta['exp_ratio'] * 100:.0f}% of sanction) exceeds the sanctioned amount")
    elif meta["exp_ratio"] == 0:
        parts.append("no expenditure recorded against the sanction")
    if not parts:
        return "pattern deviates from comparable works in amount or expenditure behaviour"
    return "; ".join(parts[:3])

SEVERITY_WEIGHT = {"high": 35, "medium": 20, "low": 10}


def _load_works(session: Session) -> list[Work]:
    return (
        session.query(Work)
        .options(
            selectinload(Work.expenditures),
            selectinload(Work.ucs),
            selectinload(Work.sanctions),
            selectinload(Work.mp),
        )
        .all()
    )


def _risk_score(flags: list[dict]) -> float:
    score = sum(SEVERITY_WEIGHT.get(f["severity"], 0) for f in flags)
    return min(100.0, score)


def _tier(score: float) -> str:
    if score >= settings.high_tier_threshold:
        return "high"
    if score >= settings.medium_tier_threshold:
        return "medium"
    return "low"


def run_detection(session: Session) -> dict:
    """Score all works, persist risk scores + alerts, return a summary."""
    start = time.time()
    works = _load_works(session)
    if not works:
        return {
            "works_scored": 0,
            "alerts_created": 0,
            "high_risk": 0,
            "medium_risk": 0,
            "benford_significant": False,
            "took_ms": 0,
        }

    # --- Tier 1: deterministic rules on every work
    rule_flags = run_rules(works)

    # --- Tier 2: statistics / ML / graph
    amounts = [w.sanction_amount for w in works]
    benford_result = benford(amounts)
    z_outliers = zscore_outliers(works)

    features, feature_ids, _feature_names, ml_meta = _feature_matrix(works)
    iforest_hits = iforest_flags(features, feature_ids)

    concentration = vendor_concentration(works)
    communities = collusion_communities(works)
    exclusive = vendor_exclusivity(works)

    # --- Compose final flags per work + reasoning trace
    all_flags: dict[int, list[dict]] = {w.id: list(rule_flags.get(w.id, [])) for w in works}

    for w in works:
        fl = all_flags[w.id]
        if w.id in z_outliers:
            o = z_outliers[w.id]
            fl.append(
                {
                    "code": "zscore_outlier",
                    "severity": "medium",
                    "reason": f"Sanction of ₹{w.sanction_amount:,.0f} is a statistical outlier for "
                    f"category '{o['category']}' (z = {o['z']}, category mean ₹{o['mean']:,.0f}).",
                    "evidence": f"z={o['z']}, mean={o['mean']}, std={o['std']}",
                }
            )
        if w.id in iforest_hits:
            fl.append(
                {
                    "code": "ml_anomaly",
                    "severity": "medium",
                    "reason": f"Isolation Forest flagged '{w.work_name}' as an anomalous pattern relative "
                    f"to comparable works: {_ml_anomaly_reason(ml_meta[w.id])}.",
                    "evidence": "IsolationForest(contamination=0.05, 8 features)",
                }
            )
        if w.id in concentration:
            c = concentration[w.id]
            fl.append(
                {
                    "code": "vendor_concentration",
                    "severity": "medium",
                    "reason": f"Vendor holds {c['share']}% of this MP's expenditure across "
                    f"{c['works']} works — unusually high concentration.",
                    "evidence": f"vendor_id={c['vendor_id']}, share={c['share']}%",
                }
            )
        if w.id in communities:
            fl.append(
                {
                    "code": "collusion_network",
                    "severity": "high",
                    "reason": f"'{w.work_name}' belongs to a small, dense vendor network shared "
                    f"across MPs (possible collusive ring).",
                    "evidence": "networkx greedy modularity communities",
                }
            )
        if w.id in exclusive:
            fl.append(
                {
                    "code": "vendor_exclusivity",
                    "severity": "high",
                    "reason": f"The executing vendor runs almost all its works for a single MP — "
                    f"potential shell/collusive arrangement.",
                    "evidence": "vendor single-MP exclusivity (>= 5 works)",
                }
            )
        if benford_result["significant"] and benford_result["over_represented"] is not None:
            if first_digit(w.sanction_amount) == benford_result["over_represented"]:
                fl.append(
                    {
                        "code": "benford_deviation",
                        "severity": "low",
                        "reason": f"Sanction amounts across the dataset deviate from Benford's law; "
                        f"this amount's leading digit {benford_result['over_represented']} is "
                        f"over-represented.",
                        "evidence": f"chi2={benford_result['statistic']}",
                    }
                )

    # --- Score, tier, quality, persist
    high_risk = medium_risk = 0
    alerts_created = 0
    new_alerts: list[dict] = []

    # Bulk-refresh persisted results (single statements instead of per-work
    # deletes — matters at 44k+ works). Alerts under active review or already
    # settled (under_review / cleared / escalated / verified_*) are preserved.
    session.query(RiskScore).delete(synchronize_session=False)
    session.query(Alert).filter(Alert.status == ALERT_OPEN).delete(synchronize_session=False)

    for w in works:
        flags = all_flags[w.id]
        score = _risk_score(flags)
        tier = _tier(score)
        w.risk_score = score
        w.risk_tier = tier
        # Data quality is a SEPARATE dimension from fraud risk (ported from the
        # sibling codebase): missing fields never raise the fraud score.
        w.data_quality_score = completeness_score(w)

        session.add(
            RiskScore(
                work_id=w.id,
                score=score,
                tier=tier,
                flags=flags,
                model_version=settings.model_version,
            )
        )

        if tier == "high":
            high_risk += 1
        elif tier == "medium":
            medium_risk += 1

        if tier in ("high", "medium"):
            reasons = [f["reason"] for f in flags]
            alert = Alert(
                work_id=w.id,
                score=score,
                tier=tier,
                flags=[f["code"] for f in flags],
                reasons=reasons,
                status=ALERT_OPEN,
            )
            session.add(alert)
            session.flush()
            alerts_created += 1
            payload = {
                "id": alert.id,
                "work_id": w.id,
                "work_name": w.work_name,
                "score": score,
                "tier": tier,
                "flags": [f["code"] for f in flags],
            }
            new_alerts.append(payload)
            if tier == "high":
                send_webhook(
                    {
                        "text": (
                            f"🚨 HIGH-RISK MPLAD alert: '{w.work_name}' (₹{w.sanction_amount:,.0f}) "
                            f"scored {score:.0f}/100 — {', '.join(f['code'] for f in flags)}"
                        )
                    }
                )

    session.commit()


    return {
        "works_scored": len(works),
        "alerts_created": alerts_created,
        "high_risk": high_risk,
        "medium_risk": medium_risk,
        "benford_significant": benford_result["significant"],
        "took_ms": round((time.time() - start) * 1000),
        "alerts": new_alerts,
    }