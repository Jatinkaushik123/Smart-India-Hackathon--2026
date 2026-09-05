"""Data-quality / record-completeness scoring (ported from the sibling SIH26102
codebase's `ml/dataquality/quality.py` design).

Deliberately a SEPARATE dimension from fraud risk: a record missing fields is a
data-quality issue, not evidence of wrongdoing. Missing expenditure on a
*completed* work is both reported here (as a completeness gap) and — when it
indicates a lifecycle inconsistency — by the rules engine as a separate signal.

Completeness is judged only against the fields a work's lifecycle *should*
have: recommended/sanctioned works are not penalised for having no expenditure
or UC yet; executed/completed works are.

Score: 0-100 (higher = more complete). Issues: list of
{"type", "field", "detail"} for each expected-but-missing field.
"""

from app.models import Work

# Base fields every record should carry (sum of expected weights is renormalised
# per work by the fields its status requires).
FIELD_WEIGHTS = {
    "description": 15,
    "category": 5,
    "district": 5,
    "state": 10,
    "mp_name": 10,
    "status": 5,
    "sanctioned_amount": 15,
    "sanctioned_date": 15,
    "expenditure": 10,
    "vendor": 5,
    "uc": 5,
}

# Statuses that imply money moved (expenditure + executing vendor expected).
_EXPECT_EXPENDITURE = {"executed", "uc_submitted", "completed"}
# Statuses that imply a utilization certificate should be on record.
_EXPECT_UC = {"uc_submitted", "completed"}

FIELD_LABELS = {
    "description": "work description missing",
    "category": "category missing",
    "district": "district missing",
    "state": "state missing",
    "mp_name": "MP name missing",
    "status": "status missing",
    "sanctioned_amount": "sanctioned amount missing",
    "sanctioned_date": "sanctioned date missing",
    "expenditure": "expenditure not recorded",
    "vendor": "executing vendor not recorded",
    "uc": "utilization certificate missing",
}


def expected_fields(status: str | None) -> set[str]:
    """Fields this work's lifecycle should carry."""
    expected = {
        "description",
        "category",
        "district",
        "state",
        "mp_name",
        "status",
        "sanctioned_amount",
        "sanctioned_date",
    }
    if status in _EXPECT_EXPENDITURE:
        expected |= {"expenditure", "vendor"}
    if status in _EXPECT_UC:
        expected |= {"uc"}
    return expected


def _present(work: Work, field: str) -> bool:
    if field == "description":
        return bool(work.description and str(work.description).strip())
    if field == "category":
        return bool(work.category)
    if field == "district":
        return bool(work.district)
    if field == "state":
        return bool(work.state)
    if field == "mp_name":
        return work.mp is not None and bool(work.mp.name)
    if field == "status":
        return bool(work.status)
    if field == "sanctioned_amount":
        return bool(work.sanction_amount and work.sanction_amount > 0)
    if field == "sanctioned_date":
        return work.sanctioned_date is not None
    if field == "expenditure":
        return bool(work.expenditures)
    if field == "vendor":
        return any(e.vendor_id is not None for e in work.expenditures)
    if field == "uc":
        return bool(work.ucs)
    return False


def completeness_score(work: Work) -> float:
    """0-100 completeness of the work's record against its expected fields."""
    expected = expected_fields(work.status)
    total = sum(FIELD_WEIGHTS[f] for f in expected) or 1.0
    earned = sum(FIELD_WEIGHTS[f] for f in expected if _present(work, f))
    return round(earned * 100.0 / total, 1)


def quality_issues(work: Work) -> list[dict]:
    """Per-work list of concrete data-quality gaps (never a fraud finding)."""
    issues: list[dict] = []
    for field in expected_fields(work.status):
        if not _present(work, field):
            issues.append(
                {"type": "missing_field", "field": field, "detail": FIELD_LABELS[field]}
            )
    return issues
