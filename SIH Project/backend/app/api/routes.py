"""REST endpoints + live WebSocket alert feed."""

import csv
import io
import json
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import cast, func, or_, String
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.database import get_db
from app.detection.alerts import manager
from app.detection.engine import run_detection
from app.detection.quality import quality_issues
from app.detection.rules import RULE_CATALOGUE
from app.detection.stats import benford
from app.ingestion.normalizer import parse_ingest_file
from app.ingestion.seed import build_seed
from app.models import (
    ALERT_CLEARED,
    ALERT_ESCALATED,
    ALERT_FINAL,
    ALERT_OPEN,
    ALERT_UNDER_REVIEW,
    ALERT_VERIFIED_FP,
    ALERT_VERIFIED_TP,
    Alert,
    Constituency,
    Expenditure,
    MP,
    RiskScore,
    Sanction,
    UtilizationCertificate,
    Vendor,
    Work,
)

api_router = APIRouter()


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def _work_summary(w: Work) -> dict:
    return {
        "id": w.id,
        "work_name": w.work_name,
        "category": w.category,
        "district": w.district,
        "state": w.state,
        "mp_name": w.mp.name if w.mp else None,
        "sanction_amount": w.sanction_amount,
        "sanctioned_date": w.sanctioned_date.isoformat() if w.sanctioned_date else None,
        "status": w.status,
        "risk_score": w.risk_score,
        "risk_tier": w.risk_tier,
        "data_quality_score": w.data_quality_score,
        "source": w.source,
        "flags": [f["code"] for f in (w.risk_scores[0].flags if w.risk_scores else [])],
    }


def _latest_risk(w: Work) -> dict | None:
    if not w.risk_scores:
        return None
    rs = w.risk_scores[0]
    return {"score": rs.score, "tier": rs.tier, "flags": rs.flags}


def _open_alert(w: Work) -> dict | None:
    for a in w.alerts:
        if a.status == ALERT_OPEN:
            return {"id": a.id, "status": a.status, "note": a.note}
    return None


def _get_work_or_404(db: Session, work_id: int) -> Work:
    work = db.get(Work, work_id)
    if work is None:
        raise HTTPException(status_code=404, detail="Work not found")
    return work


# ---------------------------------------------------------------------------
# health & info
# ---------------------------------------------------------------------------

@api_router.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "mplad-fraud-detection-api"}


@api_router.get("/rules")
def rules_catalogue() -> dict:
    """Every check the engine runs, with meaning + severity (audit catalogue)."""
    return {
        "disclaimer": (
            "A triggered rule is a signal for investigation priority — never a finding of fraud. "
            "Data-quality gaps are reported separately and do not raise the fraud score."
        ),
        "rules": RULE_CATALOGUE,
    }


@api_router.get("/info")
def info() -> dict:
    """Scoring semantics + config (honest framing: anomaly != fraud)."""
    return {
        "service": settings.app_name,
        "model_version": settings.model_version,
        "risk_scale": "0-100 investigation-priority score; higher = more signals requiring review.",
        "tiers": {
            "high": f">= {settings.high_tier_threshold}",
            "medium": f"{settings.medium_tier_threshold}-{settings.high_tier_threshold - 1}",
            "low": f"< {settings.medium_tier_threshold}",
        },
        "framing": [
            "Scores rank works for investigation priority; they are not a finding of fraud.",
            "Missing data is a data-quality issue (reported separately), not evidence of wrongdoing.",
            "Statistical/ML layers re-fit on every run over whatever population is loaded.",
            "Verified outcomes (cleared/escalated) are preserved across detection re-runs.",
        ],
        "sources": {
            "mock_seed": "Synthetic demo works with planted fraud patterns.",
            "esakshi_export": "Real works imported from the eSAKSHI completed-works CSV.",
            "upload": "Records uploaded through the Data & Export page.",
        },
    }


# ---------------------------------------------------------------------------
# detection
# ---------------------------------------------------------------------------

@api_router.post("/detect")
async def detect(db: Session = Depends(get_db)) -> dict:
    summary = run_detection(db)
    await manager.broadcast({"type": "detection_complete", "summary": summary})
    for alert in summary.get("alerts", []):
        await manager.broadcast({"type": "alert", "data": alert})
    return summary


@api_router.post("/seed")
def seed(db: Session = Depends(get_db)) -> dict:
    """Seed the database with a synthetic demo dataset (idempotent)."""
    from app.ingestion.seed import demo_work_count

    existing = demo_work_count(db)
    created = build_seed(db)
    if created == 0 and existing > 0:
        return {
            "works_created": 0,
            "message": (
                f"Demo dataset already present ({existing} works) — nothing was added or removed. "
                "Real data is untouched."
            ),
            "existing_demo_works": existing,
        }
    summary = run_detection(db)
    return {"works_created": created, "message": None, "detection": summary}


DEMO_DIR = Path(__file__).resolve().parents[2] / "data" / "raw" / "demo_fraud"
DEMO_LEGACY_CSV = Path(__file__).resolve().parents[2] / "data" / "raw" / "demo_fraud_cases.csv"


def _demo_meta() -> list[dict]:
    """Scenario catalogue written by scripts/export_demo_fraud_csv.py."""
    meta_path = DEMO_DIR / "scenarios.json"
    if not meta_path.exists():
        return []
    try:
        return json.loads(meta_path.read_text(encoding="utf-8"))
    except Exception:
        return []


def _demo_sandbox(csv_path: Path) -> dict:
    """Score one demo CSV in a THROWAWAY SQLite DB (main DB untouched).

    Returns rows loaded, the detection summary, per-rule flag counts and the
    most-flagged example works (evidence for the demo UI).
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    from app.database import Base as AppBase

    records = parse_ingest_file(csv_path.name, csv_path.read_bytes())

    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    try:
        engine = create_engine(f"sqlite:///{Path(tmp.name).as_posix()}")
        AppBase.metadata.create_all(engine)
        Session = sessionmaker(bind=engine)
        session = Session()
        try:
            store_records(session, records, source="demo_fraud")
            summary = run_detection(session)

            # Per-rule flag counts across every work the file created.
            flag_counts: Counter[str] = Counter()
            for (flags_json,) in session.query(RiskScore.flags).yield_per(500):
                for f in flags_json or []:
                    flag_counts[f.get("code", "?")] += 1

            # Which file rows actually got flagged (evidence for the demo).
            flagged_rows = []
            for rs in session.query(RiskScore).order_by(RiskScore.score.desc()).limit(12):
                w = rs.work
                flagged_rows.append(
                    {
                        "work_name": w.work_name,
                        "amount": w.sanction_amount,
                        "status": w.status,
                        "score": rs.score,
                        "tier": rs.tier,
                        "flags": [f["code"] for f in (rs.flags or [])],
                    }
                )
        finally:
            session.close()
            # Release the SQLite file handle BEFORE deleting the temp DB
            # (Windows keeps the file locked while the connection pool is open).
            engine.dispose()
    finally:
        Path(tmp.name).unlink(missing_ok=True)

    return {
        "file": csv_path.name,
        "rows_loaded": len(records),
        "detection": summary,
        "flag_breakdown": dict(flag_counts.most_common()),
        "flagged_examples": flagged_rows,
    }


def store_records(
    db: Session, records: list[dict], source: str = "upload"
) -> list[int]:
    """Persist normalized records (MPs/constituencies/vendors auto-created).

    Shared by the /ingest upload endpoint, the demo-fraud sandbox, and scripts.
    Returns the created Work ids.
    """
    vendors: dict[str, Vendor] = {v.name: v for v in db.query(Vendor).all()}
    mps: dict[str, MP] = {m.name: m for m in db.query(MP).all()}
    constituents: dict[tuple[str, str], Constituency] = {
        (c.name, c.mp_id): c for c in db.query(Constituency).all()
    }

    created_ids: list[int] = []
    for rec in records:
        if not rec["work_name"] or rec["sanction_amount"] is None:
            continue
        mp_name = rec["mp_name"] or "Unknown"
        if mp_name not in mps:
            mps[mp_name] = MP(name=mp_name, state=rec["state"] or "Unknown")
            db.add(mps[mp_name])
            db.flush()

        mp = mps[mp_name]
        const_name = rec["constituency_name"] or mp_name
        key = (const_name, mp.id)
        if key not in constituents:
            constituents[key] = Constituency(
                name=const_name, state=mp.state, district=rec["district"], mp_id=mp.id
            )
            db.add(constituents[key])
            db.flush()
        const = constituents[key]

        vendor = None
        if rec["vendor_name"]:
            if rec["vendor_name"] not in vendors:
                vendors[rec["vendor_name"]] = Vendor(name=rec["vendor_name"])
                db.add(vendors[rec["vendor_name"]])
                db.flush()
            vendor = vendors[rec["vendor_name"]]

        work = Work(
            work_name=rec["work_name"],
            description=rec["description"] or None,
            category=rec["category"] or None,
            district=rec["district"] or const.district,
            state=rec["state"] or const.state,
            status=rec["status"] or "recommended",
            sanction_amount=rec["sanction_amount"],
            sanctioned_date=rec["sanctioned_date"],
            mp_id=mp.id,
            constituency_id=const.id,
            source=source,
        )
        db.add(work)
        db.flush()
        created_ids.append(work.id)
        db.add(Sanction(work_id=work.id, amount=work.sanction_amount, sanctioned_date=rec["sanctioned_date"]))

        if rec["expenditure_amount"] is not None:
            db.add(
                Expenditure(
                    work_id=work.id,
                    amount=rec["expenditure_amount"],
                    expenditure_date=rec["expenditure_date"],
                    vendor_id=vendor.id if vendor else None,
                    invoice_no=rec["invoice_no"] or None,
                )
            )
        if rec["uc_amount"] is not None:
            db.add(
                UtilizationCertificate(
                    work_id=work.id,
                    amount=rec["uc_amount"],
                    uc_no=rec["uc_no"] or None,
                    uc_date=rec["uc_date"],
                )
            )
    db.commit()
    return created_ids


@api_router.post("/ingest")
async def ingest(file: UploadFile = File(...), db: Session = Depends(get_db)) -> dict:
    """Upload a CSV/XLSX of MPLAD works; normalize, store, and re-run detection."""
    data = await file.read()
    try:
        records = parse_ingest_file(file.filename or "upload.csv", data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    created_ids = store_records(
        db, records, source=f"upload:{file.filename}" if file.filename else "upload"
    )
    summary = run_detection(db)
    await manager.broadcast({"type": "detection_complete", "summary": summary})
    for alert in summary.get("alerts", []):
        await manager.broadcast({"type": "alert", "data": alert})
    return {"ingested": len(created_ids), "detection": summary}


@api_router.get("/demo-fraud/scenarios")
def demo_scenarios() -> dict:
    """List the bundled fraud-demo scenario files (single + mixed types)."""
    meta = _demo_meta()
    if not meta:
        raise HTTPException(
            status_code=404,
            detail="No demo scenarios found — run "
            "backend/scripts/export_demo_fraud_csv.py first.",
        )
    return {"scenarios": meta}


@api_router.post("/demo-fraud/{scenario_id}")
def run_demo_scenario(scenario_id: str) -> dict:
    """Run one demo scenario file through a THROWAWAY database.

    The main database is never touched. Returns which anomaly types the engine
    raised, how many works each flagged, and evidence rows.
    """
    meta = _demo_meta()
    scenario = next((s for s in meta if s["id"] == scenario_id), None)
    if scenario is None:
        raise HTTPException(status_code=404, detail=f"Unknown demo scenario: {scenario_id}")

    csv_path = DEMO_DIR / scenario["file"]
    if not csv_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Scenario CSV missing: {csv_path} — run "
            "backend/scripts/export_demo_fraud_csv.py first.",
        )

    result = _demo_sandbox(csv_path)
    result["scenario"] = {k: scenario[k] for k in ("id", "emoji", "title", "description", "planted")}
    return result


@api_router.post("/demo-fraud")
def demo_fraud() -> dict:
    """Legacy alias: run the combined "all" scenario (all patterns at once)."""
    scenario = next((s for s in _demo_meta() if s["id"] == "all"), None)
    if scenario is None:
        # Fall back to the legacy single file if scenario build has not run.
        if not DEMO_LEGACY_CSV.exists():
            raise HTTPException(
                status_code=404,
                detail="Demo fraud CSV not found — run "
                "backend/scripts/export_demo_fraud_csv.py first.",
            )
        result = _demo_sandbox(DEMO_LEGACY_CSV)
        result["scenario"] = {
            "id": "all", "emoji": "\U0001f9f0",
            "title": "Complete fraud toolkit",
            "description": "Every anomaly pattern at once.",
            "planted": [],
        }
        return result
    csv_path = DEMO_DIR / scenario["file"]
    result = _demo_sandbox(csv_path)
    result["scenario"] = {k: scenario[k] for k in ("id", "emoji", "title", "description", "planted")}
    return result


# ---------------------------------------------------------------------------
# overview
# ---------------------------------------------------------------------------

@api_router.get("/risk-scores")
def overview(db: Session = Depends(get_db)) -> dict:
    works = db.query(Work).all()
    total_works = len(works)
    total_sanctioned = round(sum(w.sanction_amount for w in works), 2)
    open_alerts = db.query(Alert).filter(Alert.status == ALERT_OPEN).count()

    scored = [w for w in works if w.risk_score is not None]
    avg_risk = round(sum(w.risk_score for w in scored) / len(scored), 1) if scored else 0.0

    with_quality = [w.data_quality_score for w in works if w.data_quality_score is not None]
    avg_quality = round(sum(with_quality) / len(with_quality), 1) if with_quality else None

    by_tier = {"high": 0, "medium": 0, "low": 0}
    for w in works:
        by_tier[w.risk_tier or "low"] += 1

    state_map: dict[str, dict] = {}
    for w in works:
        s = w.state or "Unknown"
        row = state_map.setdefault(s, {"state": s, "count": 0, "avg_risk": 0.0, "high": 0, "medium": 0, "low": 0, "_risk": []})
        row["count"] += 1
        row["_risk"].append(w.risk_score or 0)
        row[w.risk_tier or "low"] += 1
    by_state = []
    for s, row in state_map.items():
        by_state.append(
            {
                "state": row["state"],
                "count": row["count"],
                "avg_risk": round(sum(row["_risk"]) / len(row["_risk"]), 1),
                "high": row["high"],
                "medium": row["medium"],
                "low": row["low"],
            }
        )
    by_state.sort(key=lambda r: -r["avg_risk"])

    district_map: dict[tuple[str, str], dict] = {}
    for w in works:
        key = (w.state or "Unknown", w.district or "Unknown")
        row = district_map.setdefault(key, {"state": key[0], "district": key[1], "count": 0, "avg_risk": 0.0, "_risk": []})
        row["count"] += 1
        row["_risk"].append(w.risk_score or 0)
    by_district = [
        {"state": r["state"], "district": r["district"], "count": r["count"], "avg_risk": round(sum(r["_risk"]) / len(r["_risk"]), 1)}
        for r in district_map.values()
    ]
    by_district.sort(key=lambda r: -r["avg_risk"])

    top_risky = sorted(scored, key=lambda w: w.risk_score or 0, reverse=True)[:10]
    last_run = db.query(func.max(RiskScore.computed_at)).scalar()

    # Status distribution + money flow aggregates for the dashboard (exact DB values).
    status_counts: Counter[str] = Counter(w.status or "unknown" for w in works)
    completed_works = status_counts.get("completed", 0)
    total_expenditure = db.query(func.coalesce(func.sum(Expenditure.amount), 0.0)).scalar()

    return {
        "total_works": total_works,
        "total_sanctioned": total_sanctioned,
        "open_alerts": open_alerts,
        "avg_risk": avg_risk,
        "avg_quality": avg_quality,
        "by_tier": by_tier,
        "by_state": by_state,
        "by_district": by_district,
        "benford": benford([w.sanction_amount for w in works]),
        "top_risky": [_work_summary(w) for w in top_risky],
        # computed_at is stored as naive UTC; tag it so browsers parse the
        # instant correctly instead of reading it as local time.
        "last_run": last_run.replace(tzinfo=timezone.utc).isoformat() if last_run else None,
        "status_breakdown": dict(status_counts),
        "completed_works": completed_works,
        "total_expenditure": round(total_expenditure, 2),
    }


@api_router.get("/stats/analytics")
def analytics_stats(db: Session = Depends(get_db)) -> dict:
    """Money-flow, state, MP, vendor and flag aggregates for the Analytics views.

    Every figure is computed from the live DB (works, expenditures, vendors,
    risk scores) so charts mirror the exact dataset.
    """
    CR = 10_000_000.0  # ₹ Cr

    works = db.query(Work).options(selectinload(Work.mp)).all()
    expenditures = db.query(Expenditure).all()
    vendor_names = {v.id: v.name for v in db.query(Vendor).all()}
    work_by_id = {w.id: w for w in works}

    # ---- expenditure-side rollups ------------------------------------------
    exp_by_work: dict[int, float] = {}
    exp_month: Counter[str] = Counter()
    vendor_agg: dict[int, dict] = {}
    for e in expenditures:
        exp_by_work[e.work_id] = exp_by_work.get(e.work_id, 0.0) + e.amount
        if e.expenditure_date:
            exp_month[e.expenditure_date.strftime("%Y-%m")] += e.amount
        if e.vendor_id is not None:
            agg = vendor_agg.setdefault(e.vendor_id, {"value": 0.0, "works": set(), "districts": set()})
            agg["value"] += e.amount
            agg["works"].add(e.work_id)
            w = work_by_id.get(e.work_id)
            if w and w.district:
                agg["districts"].add(w.district)

    # ---- monthly sanctions vs expenditure (real dates) ----------------------
    sanction_month: Counter[str] = Counter()
    for w in works:
        if w.sanctioned_date:
            sanction_month[w.sanctioned_date.strftime("%Y-%m")] += w.sanction_amount
    monthly = [
        {
            "month": m,
            "sanctions_cr": round(sanction_month.get(m, 0.0) / CR, 2),
            "expenditure_cr": round(exp_month.get(m, 0.0) / CR, 2),
        }
        for m in sorted(set(sanction_month) | set(exp_month))
    ]

    # ---- per-state money flow ----------------------------------------------
    state_agg: dict[str, dict] = {}
    for w in works:
        s = w.state or "Unknown"
        row = state_agg.setdefault(s, {"works": 0, "sanctioned": 0.0, "expenditure": 0.0, "high": 0})
        row["works"] += 1
        row["sanctioned"] += w.sanction_amount
        row["expenditure"] += exp_by_work.get(w.id, 0.0)
        if w.risk_tier == "high":
            row["high"] += 1
    by_state = [
        {
            "state": s,
            "works": r["works"],
            "sanctioned_cr": round(r["sanctioned"] / CR, 2),
            "expenditure_cr": round(r["expenditure"] / CR, 2),
            "utilisation": round(r["expenditure"] / r["sanctioned"] * 100, 1) if r["sanctioned"] else 0.0,
            "high_risk": r["high"],
        }
        for s, r in state_agg.items()
    ]
    by_state.sort(key=lambda r: -r["sanctioned_cr"])

    # ---- per-MP money flow ---------------------------------------------------
    mp_agg: dict[int, dict] = {}
    for w in works:
        if w.mp_id is None:
            continue
        row = mp_agg.setdefault(w.mp_id, {"works": 0, "sanctioned": 0.0, "expenditure": 0.0, "high": 0})
        row["works"] += 1
        row["sanctioned"] += w.sanction_amount
        row["expenditure"] += exp_by_work.get(w.id, 0.0)
        if w.risk_tier == "high":
            row["high"] += 1
    mps = {m.id: m for m in db.query(MP).all()}
    by_mp = [
        {
            "mp": mps[mp_id].name if mp_id in mps else f"MP #{mp_id}",
            "state": mps[mp_id].state if mp_id in mps else "",
            "works": r["works"],
            "sanctioned_cr": round(r["sanctioned"] / CR, 2),
            "expenditure_cr": round(r["expenditure"] / CR, 2),
            "utilisation": round(r["expenditure"] / r["sanctioned"] * 100, 1) if r["sanctioned"] else 0.0,
            "high_risk": r["high"],
        }
        for mp_id, r in mp_agg.items()
    ]
    by_mp.sort(key=lambda r: -r["sanctioned_cr"])

    # ---- per-vendor spend ----------------------------------------------------
    by_vendor = [
        {
            "vendor": vendor_names[vid],
            "works": len(r["works"]),
            "value_cr": round(r["value"] / CR, 2),
            "districts": len(r["districts"]),
        }
        for vid, r in vendor_agg.items()
    ]
    by_vendor.sort(key=lambda r: -r["value_cr"])

    # ---- detection flag distribution (engine output, all works) ---------------
    flag_counts: Counter[str] = Counter()
    for (flags,) in db.query(RiskScore.flags).all():
        for f in flags or []:
            code = f.get("code") if isinstance(f, dict) else str(f)
            if code:
                flag_counts[code] += 1

    # ---- execution gaps --------------------------------------------------------
    works_with_spend = sum(1 for w in works if exp_by_work.get(w.id, 0.0) > 0)
    zero_spend = [
        w for w in works
        if exp_by_work.get(w.id, 0.0) == 0 and w.status in ("completed", "executed")
    ]
    zero_spend.sort(key=lambda w: -w.sanction_amount)
    top_zero_spend = [
        {
            "id": w.id,
            "work_name": w.work_name,
            "district": w.district,
            "state": w.state,
            "mp_name": w.mp.name if w.mp else None,
            "sanction_amount": w.sanction_amount,
            "sanctioned_date": w.sanctioned_date.isoformat() if w.sanctioned_date else None,
            "status": w.status,
        }
        for w in zero_spend[:10]
    ]

    return {
        "total_works": len(works),
        "total_sanctioned_cr": round(sum(w.sanction_amount for w in works) / CR, 2),
        # Sanctions whose sanctioned_date is present — the monthly series only
        # covers these, so the UI can disclose the coverage honestly.
        "dated_sanctions_cr": round(sum(sanction_month.values()) / CR, 2),
        "total_expenditure_cr": round(sum(exp_by_work.values()) / CR, 2),
        "works_with_spend": works_with_spend,
        "zero_spend_completed_or_executed": len(zero_spend),
        "monthly": monthly,
        "by_state": by_state,
        "by_mp": by_mp,
        "by_vendor": by_vendor,
        "flag_counts": dict(flag_counts),
        "top_zero_spend": top_zero_spend,
    }


# ---------------------------------------------------------------------------
# works
# ---------------------------------------------------------------------------

@api_router.get("/works")
def list_works(
    tier: str | None = None,
    state: str | None = None,
    q: str | None = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> dict:
    query = db.query(Work)
    if tier:
        query = query.filter(Work.risk_tier == tier)
    if state:
        query = query.filter(Work.state == state)
    if q:
        query = query.filter(Work.work_name.ilike(f"%{q}%"))
    total = query.count()
    items = (
        query.order_by(Work.risk_score.desc().nullslast(), Work.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return {"total": total, "items": [_work_summary(w) for w in items]}


@api_router.get("/works/{work_id}")
def work_detail(work_id: int, db: Session = Depends(get_db)) -> dict:
    w = _get_work_or_404(db, work_id)
    return {
        **_work_summary(w),
        "description": w.description,
        "sanctioned_date": w.sanctioned_date.isoformat() if w.sanctioned_date else None,
        "sanctions": [
            {
                "amount": s.amount,
                "order_no": s.order_no,
                "sanctioned_date": s.sanctioned_date.isoformat() if s.sanctioned_date else None,
            }
            for s in w.sanctions
        ],
        "expenditures": [
            {
                "amount": e.amount,
                "expenditure_date": e.expenditure_date.isoformat() if e.expenditure_date else None,
                "vendor_name": e.vendor.name if e.vendor else None,
                "invoice_no": e.invoice_no,
            }
            for e in w.expenditures
        ],
        "ucs": [
            {
                "amount": u.amount,
                "uc_no": u.uc_no,
                "uc_date": u.uc_date.isoformat() if u.uc_date else None,
            }
            for u in w.ucs
        ],
        "data_quality": {"score": w.data_quality_score, "issues": quality_issues(w)},
        "risk": _latest_risk(w),
        "alert": _open_alert(w),
    }


# ---------------------------------------------------------------------------
# alerts
# ---------------------------------------------------------------------------

@api_router.get("/alerts")
def list_alerts(
    status: str | None = Query(
        None,
        description="open | under_review | cleared | escalated | verified_tp | verified_fp | all (comma-separated list allowed)",
    ),
    tier: str | None = Query(None, description="high | medium | low (comma-separated list allowed)"),
    q: str | None = Query(
        None,
        description="free-text search over work name, district, state, MP name, work id and flag codes",
    ),
    state: str | None = Query(None, description="exact state name filter"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> dict:
    query = db.query(Alert).join(Work).outerjoin(MP)
    if status and status != "all":
        statuses = [s.strip() for s in status.split(",") if s.strip()]
        if statuses:
            query = query.filter(Alert.status.in_(statuses))
    if tier:
        tiers = [t.strip() for t in tier.split(",") if t.strip()]
        if tiers:
            query = query.filter(Alert.tier.in_(tiers))
    if state and state != "all":
        query = query.filter(Work.state == state)
    if q and q.strip():
        needle = f"%{q.strip()}%"
        conds = [
            Work.work_name.ilike(needle),
            Work.district.ilike(needle),
            Work.state.ilike(needle),
            MP.name.ilike(needle),
            # flags/reasons are JSON columns; cast to their stored text for substring search
            cast(Alert.flags, String).ilike(needle),
            cast(Alert.reasons, String).ilike(needle),
        ]
        if q.strip().isdigit():
            conds.append(Work.id == int(q.strip()))
        query = query.filter(or_(*conds))
    total = query.count()
    items = query.order_by(Alert.created_at.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "items": [
            {
                "id": a.id,
                "work_id": a.work_id,
                "work_name": a.work.work_name,
                "district": a.work.district,
                "state": a.work.state,
                "score": a.score,
                "tier": a.tier,
                "flags": a.flags,
                "reasons": a.reasons,
                "status": a.status,
                "note": a.note,
                "history": a.history or [],
                "data_quality_score": a.work.data_quality_score,
                "source": a.work.source,
                "created_at": a.created_at.isoformat(),
                "verified_at": a.verified_at.isoformat() if a.verified_at else None,
            }
            for a in items
        ],
    }


class VerifyIn(BaseModel):
    verdict: str  # "tp" | "fp"
    note: str | None = None


class ReviewIn(BaseModel):
    status: str  # under_review | cleared | escalated | open (reopen)
    note: str | None = None
    by: str | None = None


@api_router.post("/alerts/{alert_id}/verify")
def verify_alert(alert_id: int, body: VerifyIn, db: Session = Depends(get_db)) -> dict:
    """Legacy verdict endpoint; maps tp -> escalated, fp -> cleared."""
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    if body.verdict not in ("tp", "fp"):
        raise HTTPException(status_code=400, detail="verdict must be 'tp' or 'fp'")
    return _transition_alert(
        alert,
        ALERT_ESCALATED if body.verdict == "tp" else ALERT_CLEARED,
        note=body.note,
        by=None,
        db=db,
    )


@api_router.post("/alerts/{alert_id}/review")
def review_alert(alert_id: int, body: ReviewIn, db: Session = Depends(get_db)) -> dict:
    """Investigation workflow: open -> under_review -> cleared/escalated (or reopen)."""
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    if body.status not in (ALERT_UNDER_REVIEW, ALERT_CLEARED, ALERT_ESCALATED, ALERT_OPEN):
        raise HTTPException(
            status_code=400,
            detail="status must be one of: under_review, cleared, escalated, open",
        )
    return _transition_alert(alert, body.status, note=body.note, by=body.by, db=db)


def _transition_alert(
    alert: Alert, new_status: str, note: str | None, by: str | None, db: Session
) -> dict:
    """Apply a status transition, recording it in the alert's history trail."""
    old = alert.status
    history = list(alert.history or [])
    history.append(
        {
            "from": old,
            "to": new_status,
            "note": note,
            "by": by,
            "at": datetime.now().isoformat(),
        }
    )
    alert.status = new_status
    alert.history = history
    if note is not None:
        alert.note = note
    if new_status in ALERT_FINAL:
        alert.verified_at = datetime.now()
    else:
        alert.verified_at = None
    db.commit()
    return {"ok": True, "id": alert.id, "status": alert.status, "history": history}


# ---------------------------------------------------------------------------
# export
# ---------------------------------------------------------------------------

@api_router.get("/export")
def export(db: Session = Depends(get_db)) -> StreamingResponse:
    works = db.query(Work).options(
        selectinload(Work.mp),
        selectinload(Work.expenditures),
        selectinload(Work.risk_scores),
    ).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "work_id", "work_name", "category", "district", "state", "mp_name",
            "sanction_amount", "status", "expenditure_total", "risk_score", "risk_tier",
            "flags",
        ]
    )
    for w in works:
        flags = [f["code"] for f in (w.risk_scores[0].flags if w.risk_scores else [])]
        writer.writerow(
            [
                w.id, w.work_name, w.category or "", w.district or "", w.state or "",
                w.mp.name if w.mp else "", w.sanction_amount, w.status,
                round(sum(e.amount for e in w.expenditures), 2),
                w.risk_score or 0, w.risk_tier or "low", ";".join(flags),
            ]
        )
    csv_data = buf.getvalue()
    return StreamingResponse(
        iter([csv_data]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mplad_fraud_report.csv"},
    )


# ---------------------------------------------------------------------------
# websocket — live alert feed
# ---------------------------------------------------------------------------

@api_router.websocket("/ws/alerts")
async def websocket_alerts(websocket: WebSocket) -> None:
    await manager.connect(websocket)
    try:
        await websocket.send_json({"type": "hello", "message": "MPLAD alert feed connected"})
        while True:
            # Keep the connection open; ignore client pings.
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)