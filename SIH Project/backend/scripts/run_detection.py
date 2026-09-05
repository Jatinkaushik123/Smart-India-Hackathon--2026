"""Full detection pass over the live DB + rule-level breakdown.

Usage: python scripts/run_detection.py
Re-runs the engine over every stored work (bulk-rescores, recreates open alerts,
preserves verified tp/fp), then prints tier counts and per-rule flag frequency.
"""

import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import func

from app.database import SessionLocal, init_db
from app.detection.engine import run_detection
from app.models import Alert, RiskScore, Work

init_db()
session = SessionLocal()
try:
    t0 = time.time()
    summary = run_detection(session)
    print(f"Detection finished in {time.time() - t0:.1f}s")
    print(f"scored={summary['works_scored']:,}  high={summary['high_risk']:,}  "
          f"medium={summary['medium_risk']:,}  alerts={summary['alerts_created']:,}  "
          f"benford_significant={summary['benford_significant']}")

    # Per-rule frequency across persisted risk-score traces
    flag_counts: Counter[str] = Counter()
    for (flags_json,) in session.query(RiskScore.flags).yield_per(2000):
        if not flags_json:
            continue
        for f in flags_json:
            flag_counts[f.get("code", "?")] += 1
    print("\nFlags by rule:")
    for code, n in flag_counts.most_common():
        print(f"  {code:26s} {n:>8,}")

    # Tier + status distribution
    print("\nAlerts by tier:", dict(session.query(Alert.tier, func.count()).group_by(Alert.tier).all()))
finally:
    session.close()
