"""End-to-end test: seed synthetic data, run detection, verify alerts + traces."""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.detection.engine import run_detection
from app.ingestion.seed import build_seed
from app.models import Alert, RiskScore, Work


def _session(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'test.db'}")
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_seed_creates_works(tmp_path) -> None:
    session = _session(tmp_path)
    created = build_seed(session, total=200)
    assert created == session.query(Work).count()
    assert created > 0


def test_detection_flags_fraud(tmp_path) -> None:
    session = _session(tmp_path)
    build_seed(session, total=400)
    summary = run_detection(session)

    assert summary["works_scored"] == session.query(Work).count()
    assert summary["alerts_created"] > 0
    assert summary["high_risk"] > 0

    # Every work has a persisted risk score; alerted works carry reasoning traces
    scores = session.query(RiskScore).all()
    assert len(scores) == session.query(Work).count()
    assert any(s.flags for s in scores)
    for s in scores:
        if s.tier in ("high", "medium"):
            assert s.flags

    # High-risk works actually carry evidence
    high_works = session.query(Work).filter(Work.risk_tier == "high").all()
    assert high_works
    for w in high_works:
        assert w.risk_score is not None and w.risk_score >= 70

    # Alerts reference real works and carry human-readable reasons
    alerts = session.query(Alert).all()
    assert alerts
    for a in alerts:
        assert a.work_id
        assert a.reasons
        assert all(isinstance(r, str) and r for r in a.reasons)


def test_detection_is_deterministic(tmp_path) -> None:
    session = _session(tmp_path)
    build_seed(session, total=150)
    first = run_detection(session)
    second = run_detection(session)
    assert first["alerts_created"] == second["alerts_created"]
    assert first["high_risk"] == second["high_risk"]