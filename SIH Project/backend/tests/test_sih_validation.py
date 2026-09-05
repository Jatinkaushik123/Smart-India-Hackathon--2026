"""SIH26102 controlled validation — separate sandbox datasets with known ground truth.

Each test builds its own throwaway database (never the production DB), plants
exactly one known pattern, runs the real detection engine and asserts the
expected signal fires (and that clean controls do NOT fire). This proves the
engine detects known test cases rather than just "finding something".

Wording rule: no alert is ever described as confirmed fraud — everything is a
"potential anomaly requiring investigation".
"""

from datetime import date

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.detection.engine import run_detection
from app.models import (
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

NUM = 100_000  # per-work default


def _session(tmp_path, name="v.db"):
    engine = create_engine(f"sqlite:///{tmp_path / name}")
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def _org(session, mp_name="Arjun Mehta", const_name="Varanasi East", state="Uttar Pradesh"):
    mp = MP(name=mp_name, state=state)
    session.add(mp)
    session.flush()
    const = Constituency(name=const_name, state=state, district=const_name, mp_id=mp.id)
    session.add(const)
    session.flush()
    return mp, const


def _vendor(session, name):
    v = Vendor(name=name)
    session.add(v)
    session.flush()
    return v


def _work(session, mp, const, name, amount, category="Road Construction",
          status="sanctioned", sanctioned=None, vendor=None, expenditure=None,
          uc=None):
    w = Work(
        work_name=name, description=name, category=category,
        district=const.district, state=mp.state, status=status,
        sanction_amount=amount, sanctioned_date=sanctioned,
        mp_id=mp.id, constituency_id=const.id, source="sih_controlled_test",
    )
    session.add(w)
    session.flush()
    session.add(Sanction(work_id=w.id, amount=amount, sanctioned_date=sanctioned))
    if expenditure is not None:
        session.add(Expenditure(
            work_id=w.id, amount=expenditure,
            expenditure_date=sanctioned or date(2025, 6, 1),
            vendor_id=vendor.id if vendor else None,
        ))
    if uc is not None:
        session.add(UtilizationCertificate(
            work_id=w.id, amount=uc, uc_no=f"UC-{w.id}",
            uc_date=(sanctioned or date(2025, 6, 1)),
        ))
    session.flush()
    return w


def _flags_for(session, work_id):
    rs = session.query(RiskScore).filter(RiskScore.work_id == work_id).first()
    return [f["code"] for f in (rs.flags or [])] if rs else []


def _alert_for(session, work_id):
    return session.query(Alert).filter(Alert.work_id == work_id).count()


def _road_population(session, mp, const, n=150, lo=400_000, hi=1_200_000, start=0):
    """Evenly-spaced comparable CC-road works (the 'normal' baseline)."""
    step = (hi - lo) / (n - 1)
    for i in range(n):
        _work(session, mp, const, f"Construction of CC road at Village {start + i:03d}",
              round(lo + step * i))


# --- Test case 1: a NORMAL work stays low-risk, no alert ---------------------
def test_normal_work_low_risk_no_alert(tmp_path):
    s = _session(tmp_path)
    mp, const = _org(s)
    _road_population(s, mp, const)
    normal = _work(s, mp, const, "Construction of CC Road from School to Market at Rampur", 800_000)
    s.commit()

    summary = run_detection(s)
    assert summary["works_scored"] == 151

    flags = _flags_for(s, normal.id)
    assert flags == [], f"normal work should have NO flags, got {flags}"
    assert _alert_for(s, normal.id) == 0
    rs = s.query(RiskScore).filter(RiskScore.work_id == normal.id).first()
    assert rs.tier == "low"


# --- Test case 2: cost anomaly (10x median of comparable works) --------------
def test_cost_anomaly_10x_median_flagged(tmp_path):
    s = _session(tmp_path)
    mp, const = _org(s)
    _road_population(s, mp, const)  # median ~= 800,000
    extreme = _work(
        s, mp, const, "Construction of CC Road from School to Market at Rampur",
        8_000_000,  # 10x the median of comparable CC-road works
    )
    s.commit()

    summary = run_detection(s)
    assert summary["works_scored"] == 151

    flags = _flags_for(s, extreme.id)
    assert "inflated_sanction" in flags, flags
    assert "zscore_outlier" in flags, flags

    rs = s.query(RiskScore).filter(RiskScore.work_id == extreme.id).first()
    assert rs.tier in ("high", "medium")
    assert _alert_for(s, extreme.id) >= 1
    reason = next(f["reason"] for f in (rs.flags or []) if f["code"] == "inflated_sanction")
    assert "exceeds" in reason.lower() and "norm" in reason.lower()
    assert "fraud" not in reason.lower()  # potential anomaly, never confirmed fraud


# --- Test case 3: duplicate / near-duplicate descriptions --------------------
def test_duplicate_and_near_duplicate_flagged(tmp_path):
    s = _session(tmp_path)
    mp, const = _org(s)
    _road_population(s, mp, const, n=40, lo=600_000, hi=1_000_000)

    # 3a — identical work sanctioned twice (classic double billing)
    a1 = _work(s, mp, const, "Construction of CC Road from School to Market at Rampur",
               900_000, status="executed", uc=900_000)
    a2 = _work(s, mp, const, "Construction of CC Road from School to Market at Rampur",
               900_000, status="executed", uc=900_000)

    # 3b — near-identical long description (single location-word variant,
    #      token-sort similarity ~99%) — must be flagged
    b1 = _work(s, mp, const,
               "Construction of cement concrete road from the main market to the village school at Rampur",
               950_000, status="executed", uc=950_000)
    b2 = _work(s, mp, const,
               "Construction of cement concrete road from the main market to the village school in Rampur",
               950_000, status="executed", uc=950_000)

    # 3c — NEGATIVE CONTROL: short abbreviation variant (CC vs Cement Concrete,
    #      similarity ~87-89%) is BELOW the calibrated fuzzy bar — the engine
    #      intentionally does not flag it (looser matching floods real MPLADS
    #      data with legitimate template repeats). Documented precision limit.
    c1 = _work(s, mp, const, "Construction of CC Road from School to Market",
               850_000, status="executed", uc=850_000)
    c2 = _work(s, mp, const, "Construction of Cement Concrete Road from School to Market",
               850_000, status="executed", uc=850_000)
    s.commit()

    run_detection(s)

    dup_ids = {w.id for w in (a1, a2, b1, b2, c1, c2) if "duplicate_work" in _flags_for(s, w.id)}
    # each flagged pair contributes at least one flagged member
    assert dup_ids & {a1.id, a2.id}, "identical pair must be flagged"
    assert dup_ids & {b1.id, b2.id}, "near-identical pair must be flagged"
    # negative control must NOT be auto-flagged
    assert not (dup_ids & {c1.id, c2.id}), "short abbreviation variant should stay unflagged (documented limit)"

    a_rs = s.query(RiskScore).filter(RiskScore.work_id.in_([a1.id, a2.id])).first()
    assert a_rs and a_rs.flags
    dup_reason = next(f["reason"] for f in a_rs.flags if f["code"] == "duplicate_work")
    assert "Duplicate work" in dup_reason and "possible double-billing" in dup_reason


# --- Test case 4: concentration anomaly (vendor dominates an MP) -------------
def test_concentration_anomaly_flagged(tmp_path):
    s = _session(tmp_path)
    mp, const = _org(s, "Ring MP", "Ring Const")
    vendor = _vendor(s, "Sharma Construction Co.")

    # 8 high-value works ALL executed by one vendor for one MP
    ring = []
    for i in range(8):
        w = _work(s, mp, const, f"Construction of major road at Ring Village {i:02d}",
                  1_500_000, status="executed", vendor=vendor,
                  expenditure=1_425_000, uc=1_500_000)
        ring.append(w)
    # ...against a broad base of cheaper, diversified works
    for i in range(60):
        v = _vendor(s, f"Diversified Vendor {i:02d}")
        _work(s, mp, const, f"Construction of small drain at Village {i:02d}",
              300_000, status="executed", vendor=v,
              expenditure=280_000, uc=300_000)
    s.commit()

    summary = run_detection(s)
    assert summary["works_scored"] == 68

    # Sharma holds ~8*1.5M = 12M of an ~18M MP pot -> >50% share, 8 works >= 5
    for w in ring:
        flags = _flags_for(s, w.id)
        assert "vendor_concentration" in flags, (w.work_name, flags)
        assert "vendor_exclusivity" in flags, (w.work_name, flags)


# --- Test case 5: allocation / utilization anomaly ---------------------------
def test_allocation_utilization_flagged(tmp_path):
    s = _session(tmp_path)
    # MP-A over-commits: 11 works x ~Rs 1 crore in FY 2025-26 = 11 Cr > 5 Cr cap
    mp_a, const_a = _org(s, "Over Committed MP", "Constituency A")
    # MP-B stays within allocation: 4 works x 50L = 2 Cr
    mp_b, const_b = _org(s, "Within Cap MP", "Constituency B")

    over_works = []
    for i in range(11):
        w = _work(s, mp_a, const_a, f"Construction of bridge at A Village {i:02d}",
                  10_000_000, sanctioned=date(2025, 9, 10 + i))  # 11 x Rs 1 Cr
        over_works.append(w)
    under_works = []
    for i in range(4):
        w = _work(s, mp_b, const_b, f"Construction of road at B Village {i:02d}",
                  5_000_000, sanctioned=date(2025, 11, 5 + i))  # 4 x Rs 50L
        under_works.append(w)
    # undistributed normal base so category norms/ML have context
    for i in range(80):
        _work(s, mp_b, const_b, f"Construction of culvert at Base Village {i:02d}",
              800_000, sanctioned=None)
    s.commit()

    summary = run_detection(s)
    assert summary["works_scored"] == 95

    for w in over_works:
        flags = _flags_for(s, w.id)
        assert "allocation_utilization" in flags, (w.work_name, flags)
    for w in under_works:
        assert "allocation_utilization" not in _flags_for(s, w.id)

    rs = s.query(RiskScore).filter(RiskScore.work_id == over_works[0].id).first()
    reason = next(f["reason"] for f in rs.flags if f["code"] == "allocation_utilization")
    assert "allocation" in reason.lower() and "₹" in reason
