"""Seed the database with a synthetic demo dataset and run detection.

Idempotent: re-running when demo works already exist does nothing and reports
that (use --force after wiping the DB to append a fresh batch).

Usage:
    python -m scripts.seed_db [--total N]   (from backend/)
    python scripts/seed_db.py [--total N]   (from backend/)
"""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import SessionLocal, init_db
from app.detection.engine import run_detection
from app.ingestion.seed import build_seed, demo_work_count


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed demo MPLAD data and run detection.")
    parser.add_argument(
        "--total",
        type=int,
        default=600,
        help="Number of normal works to generate (default: 600; planted fraud patterns are added on top).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Append another demo batch even if demo works already exist.",
    )
    args = parser.parse_args()

    init_db()
    session = SessionLocal()
    try:
        existing = demo_work_count(session)
        created = build_seed(session, total=args.total, force=args.force)
        if created == 0 and existing > 0:
            print(
                f"Demo dataset already present ({existing} works) — nothing added. "
                "Pass --force to append another batch."
            )
            return
        summary = run_detection(session)
        print(f"Seeded {created} works (--total {args.total} normal + planted anomalies).")
        print(
            f"Detection: {summary['works_scored']} scored, "
            f"{summary['high_risk']} high-risk, {summary['medium_risk']} medium-risk, "
            f"{summary['alerts_created']} alerts created "
            f"(Benford significant: {summary['benford_significant']})."
        )
    finally:
        session.close()


if __name__ == "__main__":
    main()