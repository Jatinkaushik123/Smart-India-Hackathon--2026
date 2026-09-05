"""Import the real MPLADS completed-works CSV (portal export) into the database.

The CSV is the public eSAKSHI "completed works" export, e.g.
    mplads_completed_works_2026-09-04.csv  (44,028 works)

Column mapping:
    Work Description   -> work_name / description
    Category           -> category (Normal/Others, Repair and Renovation, ...)
    MP Name            -> MP (name, state)
    Constituency       -> Constituency (per MP)
    State              -> state
    Final Amount (₹)   -> sanction_amount (+ Sanction row)
    Completed Date     -> status="completed"; UC row dated at completion
    IDA                -> district (parsed from the IDA label, e.g. "CHITTOOR(...)")

Ignored: House, Has Images, Average Rating (no schema fields / ~100% null).

The import is idempotent: rows whose Sanction order_no (MPLAD-SAN-<Work ID>)
already exists are skipped, so re-running never duplicates works.

Usage:
    python scripts/import_real_data.py [--csv PATH] [--detect]
"""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pandas as pd

from app.database import SessionLocal, init_db
from app.models import Constituency, MP, Sanction, UtilizationCertificate, Work

CSV_DEFAULT = Path(__file__).resolve().parents[2] / "mplads_completed_works_2026-09-04.csv"


def parse_district(ida: object) -> str | None:
    """'CHITTOOR(DISTRICT COLLECTOR CHITTOOR_IDA)' -> 'CHITTOOR'."""
    if ida is None or (isinstance(ida, float) and pd.isna(ida)):
        return None
    text = str(ida).strip()
    if not text:
        return None
    return text.split("(")[0].strip() or None


def main() -> None:
    parser = argparse.ArgumentParser(description="Import real MPLADS completed-works CSV.")
    parser.add_argument("--csv", default=str(CSV_DEFAULT), help="Path to the CSV export.")
    parser.add_argument(
        "--no-detect",
        action="store_true",
        help="Skip the detection run after importing.",
    )
    args = parser.parse_args()

    csv_path = Path(args.csv)
    if not csv_path.exists():
        print(f"CSV not found: {csv_path}")
        sys.exit(1)

    df = pd.read_csv(csv_path)
    print(f"Read {len(df):,} rows from {csv_path.name}")

    init_db()
    session = SessionLocal()
    try:
        # Existing lookups (idempotency + reuse).
        mps: dict[tuple[str, str], MP] = {(m.name, m.state): m for m in session.query(MP).all()}
        consts: dict[tuple[str, int], Constituency] = {
            (c.name, c.mp_id): c for c in session.query(Constituency).all()
        }
        existing_order_nos = {
            s.order_no for s in session.query(Sanction.order_no).filter(Sanction.order_no.isnot(None))
        }

        imported = skipped = 0
        batch = []
        batch_size = 1000

        for _, row in df.iterrows():
            work_id = row.get("Work ID")
            order_no = f"MPLAD-SAN-{work_id}" if work_id is not None else None
            if order_no in existing_order_nos:
                skipped += 1
                continue

            description = str(row.get("Work Description") or "").strip()
            if not description:
                skipped += 1
                continue
            try:
                amount = float(row["Final Amount (₹)"])
            except (TypeError, ValueError):
                skipped += 1
                continue
            if amount <= 0:
                skipped += 1
                continue

            state = str(row.get("State") or "Unknown").strip()
            mp_name = str(row.get("MP Name") or "Unknown").strip()
            const_name = str(row.get("Constituency") or mp_name).strip()
            category = str(row.get("Category")).strip() if pd.notna(row.get("Category")) else None
            completed = pd.to_datetime(row.get("Completed Date"), errors="coerce")
            uc_date = completed.date() if completed is not pd.NaT else None

            mp = mps.get((mp_name, state))
            if mp is None:
                mp = MP(name=mp_name, state=state, party=None)
                session.add(mp)
                session.flush()
                mps[(mp_name, state)] = mp

            const = consts.get((const_name, mp.id))
            if const is None:
                const = Constituency(
                    name=const_name, state=state, mp_id=mp.id, district=parse_district(row.get("IDA"))
                )
                session.add(const)
                session.flush()
                consts[(const_name, mp.id)] = const

            # work_name is String(300) — truncate long descriptions.
            work_name = description[:297].rstrip() + "..." if len(description) > 300 else description

            work = Work(
                work_name=work_name,
                description=description,
                category=category,
                district=const.district,
                state=state,
                status="completed",
                sanction_amount=amount,
                sanctioned_date=None,  # export has no sanction date
                mp_id=mp.id,
                constituency_id=const.id,
                source="esakshi_export",
                source_record_id=str(work_id) if work_id is not None else None,
            )
            session.add(work)
            session.flush()
            session.add(Sanction(work_id=work.id, amount=amount, order_no=order_no, sanctioned_date=None))
            # Completed works on the portal have cleared UC (completion is the
            # final lifecycle step), so model a UC dated at completion.
            session.add(
                UtilizationCertificate(
                    work_id=work.id,
                    amount=amount,
                    uc_no=f"MPLAD-UC-{work_id}" if work_id is not None else None,
                    uc_date=uc_date,
                )
            )
            imported += 1
            batch.append(work.id)
            if len(batch) >= batch_size:
                session.commit()
                print(f"  ...{imported:,} works imported")
                batch = []

        session.commit()
        print(f"\nImported {imported:,} works, skipped {skipped:,} (already present / invalid).")

        if args.no_detect:
            return

        from app.detection.engine import run_detection

        summary = run_detection(session)
        print(
            f"Detection: {summary['works_scored']:,} scored, "
            f"{summary['high_risk']:,} high-risk, {summary['medium_risk']:,} medium-risk, "
            f"{summary['alerts_created']:,} alerts created "
            f"(Benford significant: {summary['benford_significant']}, "
            f"took {summary['took_ms'] / 1000:.1f}s)."
        )
    finally:
        session.close()


if __name__ == "__main__":
    main()