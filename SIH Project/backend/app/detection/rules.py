"""Tier 1 — deterministic domain rules that run on every work.

Every rule appends a flag of the form:
    {"code": str, "severity": "high"|"medium"|"low", "reason": str, "evidence": str}
The reasons double as the human-readable reasoning trace shown to investigators.

The rules are recalibrated against the loaded dataset on every detection run:
  - Category norms are the 99th percentile of sanctioned amounts per category
    (static scheme norms are only a fallback for categories with too few works
    to estimate percentiles reliably).
  - Split-tender bands only fire when sitting just below a threshold is *rare*
    for the population. Real MPLAD data legitimately clusters just under the
    ₹5L / ₹10L caps, so dense bands are treated as normal market structure.
"""

from collections import defaultdict
from datetime import date

from rapidfuzz import fuzz

from app.core.config import settings
from app.ingestion.normalizer import normalized_key
from app.models import Work

# Fallback scheme norms for categories with too few works to estimate percentiles.
CATEGORY_NORMS = {
    "Road Construction": 3_000_000,
    "Drinking Water": 2_000_000,
    "School Building": 5_000_000,
    "Health Centre": 4_000_000,
    "Street Lighting": 1_500_000,
}

# Amounts just below these are suspicious (tender splitting) — but only when the
# band is rare in the loaded population (see MAX_BAND_FRACTION).
TENDER_THRESHOLDS = [100_000, 200_000, 500_000, 1_000_000, 5_000_000, 10_000_000]

# No expenditure within this many days of sanction => ghost work.
GHOST_DAYS = 18 * 30

# Fuzzy similarity threshold for duplicate detection (token-sorted ratio).
# 95+ (not 88): short templated real descriptions like "construction of road"
# vs "construction of culvert" score ~89 while being clearly different works, so
# an 88 cutoff floods the queue; planted mock variants ("X" / "X (Phase 2)")
# still score 95+.
DUPLICATE_SIMILARITY = 95

# A normalized name recurring up to this many times under one (MP, constituency)
# is treated as a suspicious repeat of the same work; recurring MORE often than
# this is treated as a declared scheme batch (real MPLADS exports routinely list
# 6-250+ identical template works — e.g. street lights — across villages).
DUPLICATE_MAX_CLUSTER = 5

# Minimum works in a category before we trust a data-driven norm.
MIN_CATEGORY_SAMPLES = 30

# A split-tender band is "active" only when fewer than this fraction of all
# works sit in it (i.e. clustering just under that threshold is unusual).
MAX_BAND_FRACTION = 0.02

# Percentile used for data-driven category norms.
NORM_PERCENTILE = 0.99

# Statutory MPLADS fund per MP per financial year (Rs 5 crore). Overridable via
# the MP_ALLOCATION_PER_FY environment variable (e.g. 140000000 for a 14-crore
# regional allocation). Requires sanctioned dates on the works — the official
# eSAKSHI export carries none, so on that data the rule stays dormant and only
# fires when a work can actually be attributed to an MP-year.
MP_ALLOCATION_PER_FY: float = getattr(settings, "mp_allocation_per_fy", 50_000_000)


# Audit catalogue — every check the engine runs, its meaning and severity.
# Mirrors the sibling codebase's rule_catalogue() (auditable, documented rules;
# a trigger is a signal for investigation priority, never a finding of fraud).
RULE_CATALOGUE = [
    {
        "code": "duplicate_work",
        "name": "Duplicate work",
        "description": "Identically or near-identically named works sanctioned under the same MP and "
        "constituency with matching amounts (possible double-billing). Rare repeats are flagged; "
        "large identical clusters are treated as declared scheme batch rollouts.",
        "severity": "high",
        "kind": "consistency",
    },
    {
        "code": "inflated_sanction",
        "name": "Inflated sanction",
        "description": "Sanctioned amount exceeds the calibrated 99th-percentile norm for its category.",
        "severity": "high",
        "kind": "statistical",
    },
    {
        "code": "expenditure_gt_sanction",
        "name": "Expenditure exceeds sanction",
        "description": "Total reported expenditure is more than the sanctioned amount (plus a 5% margin).",
        "severity": "high",
        "kind": "consistency",
    },
    {
        "code": "missing_uc",
        "name": "Missing utilization certificate",
        "description": "Work is executed/completed but no utilization certificate is on record.",
        "severity": "medium",
        "kind": "documentation",
    },
    {
        "code": "split_tender",
        "name": "Split tender",
        "description": "Sanction sits just below a procurement threshold in a band that is rare for the "
        "population (possible tender splitting). Dense bands are treated as normal market structure.",
        "severity": "high",
        "kind": "statistical",
    },
    {
        "code": "ghost_work",
        "name": "Ghost work",
        "description": "Sanctioned over 18 months ago with zero expenditure on record.",
        "severity": "high",
        "kind": "consistency",
    },
    {
        "code": "fy_end_sanction",
        "name": "Fiscal-year-end sanction",
        "description": "Sanctioned within the final week of the fiscal year (Mar 25-31).",
        "severity": "low",
        "kind": "temporal",
    },
    {
        "code": "benford_deviation",
        "name": "Benford's-law deviation",
        "description": "The dataset's leading-digit distribution deviates from Benford's law; the amount's "
        "leading digit is over-represented.",
        "severity": "low",
        "kind": "statistical",
    },
    {
        "code": "zscore_outlier",
        "name": "Statistical outlier",
        "description": "Sanction amount is a robust z-score outlier relative to its category.",
        "severity": "medium",
        "kind": "statistical",
    },
    {
        "code": "ml_anomaly",
        "name": "Unsupervised ML anomaly",
        "description": "Isolation Forest flags the work's feature pattern (amount, expenditure ratio, "
        "timelines) as anomalous relative to the population. A ranking signal, not a verdict.",
        "severity": "medium",
        "kind": "ml",
    },
    {
        "code": "vendor_concentration",
        "name": "Vendor concentration",
        "description": "A single vendor holds a large share of an MP's expenditure.",
        "severity": "medium",
        "kind": "network",
    },
    {
        "code": "vendor_exclusivity",
        "name": "Vendor exclusivity",
        "description": "A vendor executes nearly all its works for a single MP.",
        "severity": "high",
        "kind": "network",
    },
    {
        "code": "collusion_network",
        "name": "Collusion network",
        "description": "Work belongs to a small dense vendor network shared across MPs.",
        "severity": "high",
        "kind": "network",
    },
    {
        "code": "allocation_utilization",
        "name": "Allocation / utilization risk",
        "description": "The sanctioned works attributed to an MP in one financial year total more than the "
        "statutory annual MPLADS allocation, indicating over-commitment against the fund. Requires "
        "sanction dates to attribute works to an MP-year.",
        "severity": "medium",
        "kind": "financial",
    },
]


def _flag(flags: dict[int, list], work_id: int, code: str, severity: str, reason: str) -> None:
    flags[work_id].append({"code": code, "severity": severity, "reason": reason, "evidence": reason})


def _category_norms(works: list[Work]) -> dict[str, float]:
    """Data-driven per-category norms: 99th percentile of sanctioned amounts.

    Categories with too few works fall back to the static scheme norms so the
    rule never silently disables itself.
    """
    by_cat: dict[str, list[float]] = defaultdict(list)
    for w in works:
        if w.sanction_amount:
            by_cat[w.category or ""].append(w.sanction_amount)

    norms: dict[str, float] = {}
    for cat, vals in by_cat.items():
        if len(vals) >= MIN_CATEGORY_SAMPLES:
            vals_sorted = sorted(vals)
            idx = min(len(vals_sorted) - 1, int(NORM_PERCENTILE * len(vals_sorted)))
            norms[cat] = max(vals_sorted[idx], 1.0)
        elif cat in CATEGORY_NORMS:
            norms[cat] = CATEGORY_NORMS[cat]
    for cat, norm in CATEGORY_NORMS.items():
        norms.setdefault(cat, norm)
    return norms


def _active_split_bands(works: list[Work]) -> list[int]:
    """Thresholds whose [0.9t, t) band is rare in the population (<= 2%)."""
    amounts = [w.sanction_amount for w in works if w.sanction_amount]
    n = len(amounts)
    if n == 0:
        return []
    counts = {t: sum(1 for a in amounts if 0.9 * t <= a < t) for t in TENDER_THRESHOLDS}
    return [t for t in TENDER_THRESHOLDS if counts[t] > 0 and counts[t] / n < MAX_BAND_FRACTION]


def run_rules(works: list[Work]) -> dict[int, list[dict]]:
    """Evaluate all Tier-1 rules; returns {work_id: [flags]}."""
    flags: dict[int, list[dict]] = defaultdict(list)

    # --- duplicate works (population-aware)
    # Bucketed per (constituency, MP). Real MPLADS exports repeat template
    # descriptions legitimately (an MP sanctions 5-250+ identical works), so only
    # RARE repetition is flagged:
    #   * exact-name clusters of size 2..DUPLICATE_MAX_CLUSTER with matching
    #     amounts are suspicious (a unique work billed twice);
    #   * larger exact-name clusters are declared batch rollouts and ignored;
    #   * fuzzy near-duplicate names are compared only when both names are
    #     themselves rare in the group (spelling variants of a template would
    #     otherwise drown the alert queue).
    # Each work receives at most one duplicate_work flag.
    by_group: dict[tuple[int | None, int | None], list[Work]] = defaultdict(list)
    for w in works:
        by_group[(w.constituency_id, w.mp_id)].append(w)

    flagged: set[int] = set()

    for group in by_group.values():
        if len(group) < 2:
            continue
        clusters: dict[str, list[Work]] = defaultdict(list)
        for w in group:
            key = normalized_key(w.work_name)
            if key:
                clusters[key].append(w)

        # Tier 1 — exact-name repeat among rare names (cluster size 2..MAX).
        for members in clusters.values():
            n = len(members)
            if n < 2 or n > DUPLICATE_MAX_CLUSTER:
                continue
            members.sort(key=lambda w: w.sanction_amount or 0)
            for i, a in enumerate(members):
                if a.id in flagged:
                    continue
                amt_a = a.sanction_amount or 0
                # A sibling within the ±15% amount band makes it a true repeat.
                for b in members[i + 1:]:
                    amt_b = b.sanction_amount or 0
                    if amt_b > 0 and 0.85 <= amt_a / amt_b <= 1.15:
                        reason = (
                            f"Duplicate work: '{a.work_name}' (₹{amt_a:,.0f}) is one of {n} "
                            f"identically named works sanctioned under the same MP and constituency "
                            f"with matching amounts (e.g. '{b.work_name}' ₹{amt_b:,.0f}) — "
                            f"possible double-billing."
                        )
                        _flag(flags, a.id, "duplicate_work", "high", reason)
                        flagged.add(a.id)
                        break

        # Tier 2 — fuzzy near-duplicate NAMES, restricted to names that are rare
        # here (cluster size <= MAX), amount-windowed like before.
        candidates = [
            w
            for members in clusters.values()
            if len(members) <= DUPLICATE_MAX_CLUSTER
            for w in members
        ]
        if len(candidates) < 2:
            continue
        candidates.sort(key=lambda w: w.sanction_amount or 0)
        for i, a in enumerate(candidates):
            if a.id in flagged:
                continue
            key_a = normalized_key(a.work_name)
            if not key_a:
                continue
            amt_a = a.sanction_amount or 0
            j = i + 1
            # Window upper bound: keep amount ratio within the ±15% band.
            while j < len(candidates) and (candidates[j].sanction_amount or 0) <= amt_a * 1.18:
                b = candidates[j]
                if b.id in flagged:
                    j += 1
                    continue
                amt_b = b.sanction_amount or 0
                if amt_b > 0 and 0.85 <= amt_a / amt_b <= 1.15:
                    key_b = normalized_key(b.work_name)
                    if (
                        key_b
                        and key_a != key_b
                        and fuzz.token_sort_ratio(key_a, key_b) >= DUPLICATE_SIMILARITY
                    ):
                        sim = fuzz.token_sort_ratio(key_a, key_b)
                        reason = (
                            f"Duplicate work: '{a.work_name}' (₹{amt_a:,.0f}) closely matches "
                            f"'{b.work_name}' (₹{amt_b:,.0f}) under the same MP and constituency "
                            f"(name similarity {sim}%) — possible double-billing."
                        )
                        _flag(flags, a.id, "duplicate_work", "high", reason)
                        flagged.add(a.id)
                        break
                j += 1

    # --- inflated sanction vs. data-driven category norms
    norms = _category_norms(works)
    for w in works:
        norm = norms.get(w.category or "")
        if norm and w.sanction_amount > norm:
            pct = (w.sanction_amount / norm - 1) * 100
            _flag(
                flags,
                w.id,
                "inflated_sanction",
                "high",
                f"Sanction of ₹{w.sanction_amount:,.0f} for '{w.work_name}' exceeds the "
                f"calibrated 99th-percentile norm of ₹{norm:,.0f} for {w.category or 'uncategorised'} "
                f"by {pct:.0f}%.",
            )

    # --- expenditure exceeds sanction
    for w in works:
        spent = sum(e.amount for e in w.expenditures)
        if spent > w.sanction_amount * 1.05:
            _flag(
                flags,
                w.id,
                "expenditure_gt_sanction",
                "high",
                f"Total expenditure ₹{spent:,.0f} exceeds sanctioned amount ₹{w.sanction_amount:,.0f} "
                f"for '{w.work_name}'.",
            )

    # --- missing utilization certificate for executed/completed works
    for w in works:
        if w.status in ("executed", "completed") and not w.ucs:
            _flag(
                flags,
                w.id,
                "missing_uc",
                "medium",
                f"Work '{w.work_name}' is marked {w.status} but no utilization certificate "
                f"is on record.",
            )

    # --- split tender: only bands that are RARE in the population
    # NOTE: compute active bands ONCE (it scans the whole population); the old
    # per-work call made the rule O(n^2) — ~10 min on 44k works.
    active_bands = _active_split_bands(works)
    for w in works:
        for t in active_bands:
            if 0.9 * t <= w.sanction_amount < t:
                _flag(
                    flags,
                    w.id,
                    "split_tender",
                    "high",
                    f"Sanction of ₹{w.sanction_amount:,.0f} for '{w.work_name}' sits just below "
                    f"the tender threshold of ₹{t:,.0f} ({w.sanction_amount / t * 100:.1f}%) — "
                    f"possible tender splitting.",
                )

    # --- ghost work: sanctioned long ago with zero expenditure
    today = date.today()
    for w in works:
        if (
            w.sanctioned_date
            and not w.expenditures
            and (today - w.sanctioned_date).days > GHOST_DAYS
        ):
            _flag(
                flags,
                w.id,
                "ghost_work",
                "high",
                f"Work '{w.work_name}' sanctioned on {w.sanctioned_date} (over 18 months ago) "
                f"shows zero expenditure — possible ghost project.",
            )

    # --- fiscal-year-end sanctioning
    for w in works:
        if w.sanctioned_date and w.sanctioned_date.month == 3 and w.sanctioned_date.day >= 25:
            _flag(
                flags,
                w.id,
                "fy_end_sanction",
                "low",
                f"Work '{w.work_name}' was sanctioned on {w.sanctioned_date}, within the final "
                f"week of the fiscal year.",
            )

    # --- allocation / utilization: MP-year sanctioned total vs statutory fund
    # Works are attributed to a financial year via their sanction date (Apr-Mar,
    # FY label = calendar year of the Apr-Dec part). An MP whose sanctioned
    # pipeline in one year exceeds the annual allocation is over-committed
    # against the fund; every contributing work is flagged with its share.
    fy_totals: dict[tuple[int | None, int], float] = defaultdict(float)
    fy_works: dict[tuple[int | None, int], list[Work]] = defaultdict(list)
    for w in works:
        if not w.sanctioned_date or not w.sanction_amount:
            continue
        fy = w.sanctioned_date.year - (1 if w.sanctioned_date.month < 4 else 0)
        fy_totals[(w.mp_id, fy)] += w.sanction_amount
        fy_works[(w.mp_id, fy)].append(w)
    for (mp_id, fy), total in fy_totals.items():
        if total <= MP_ALLOCATION_PER_FY:
            continue
        over = total - MP_ALLOCATION_PER_FY
        for w in fy_works[(mp_id, fy)]:
            _flag(
                flags,
                w.id,
                "allocation_utilization",
                "medium",
                f"MP's FY{fy} sanctioned works total ₹{total:,.0f} — {total / MP_ALLOCATION_PER_FY:.2f}× "
                f"the ₹{MP_ALLOCATION_PER_FY:,.0f} annual allocation (over by ₹{over:,.0f}). "
                f"'{w.work_name}' (₹{w.sanction_amount or 0:,.0f}) contributes to the over-commitment.",
            )

    return dict(flags)