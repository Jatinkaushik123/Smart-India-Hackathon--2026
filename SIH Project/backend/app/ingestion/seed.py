"""Synthetic MPLAD dataset with realistic values and planted fraud patterns.

The demo runs fully offline: `python -m app.ingestion.seed` (or the /api/ingest
endpoint) builds ~600 works across 3 states, including planted duplicates,
inflated sanctions, split tenders, ghost works, missing UCs, fiscal-year-end
sanctions and vendor collusion.
"""

import random
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.models import Constituency, Expenditure, MP, Sanction, UtilizationCertificate, Vendor, Work

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

MP_ROSTER = [
    ("Arjun Mehta", "Uttar Pradesh", "Pradesh Kshetra-1", "Varanasi East"),
    ("Sunita Verma", "Uttar Pradesh", "Pradesh Kshetra-2", "Lucknow Central"),
    ("Ramesh Yadav", "Bihar", "Bihar Kshetra-1", "Patna Sahib"),
    ("Kavita Rao", "Madhya Pradesh", "MP Kshetra-1", "Bhopal North"),
]

CATEGORY_NORMS = {
    "Road Construction": 3_000_000,
    "Drinking Water": 2_000_000,
    "School Building": 5_000_000,
    "Health Centre": 4_000_000,
    "Street Lighting": 1_500_000,
}

CATEGORY_RANGES = {
    "Road Construction": (1_000_000, 8_000_000),
    "Drinking Water": (500_000, 3_000_000),
    "School Building": (2_000_000, 8_000_000),
    "Health Centre": (1_500_000, 6_000_000),
    "Street Lighting": (300_000, 2_000_000),
}

TENDER_THRESHOLDS = [100_000, 200_000, 500_000, 1_000_000, 5_000_000, 10_000_000]

VENDORS = [
    "Sharma Construction Co.",
    "Ganga Infra Pvt. Ltd.",
    "Bihar Builders & Engineers",
    "Madhya Pradesh Developers",
    "Uttar Pradesh Civil Works",
    "Laxmi Nirman Udyog",
    "Narmada Construction",
    "Surya Enterprises",
    "Global Roads & Bridges",
    "Triveni Infrastructure",
    "Vindhya Contractors",
    "Sai Baba Engineering",
    "Patna Infrastructure Ltd.",
    "Kashi Nirman Kendra",
    "Ganga Water Solutions",
    "New Era Builders",
    "Vikas Associates",
    "Samrat Construction",
    "Everest Civil Works",
    "Aditya Buildtech",
]

WORK_NAMES = [
    "Construction of cement concrete road",
    "Installation of hand pump / borewell",
    "Construction of school building",
    "Upgradation of primary health centre",
    "Installation of solar street lights",
    "Construction of drainage system",
    "Development of park",
    "Construction of community hall",
    "Renovation of anganwadi centre",
    "Construction of culvert",
]

# Village suffixes make ordinary work names effectively unique (realistic), so
# only the planted duplicates share identical names.
VILLAGES = {
    "Pradesh Kshetra-1": [
        "Rampur", "Bhagwanpur", "Sarai Mohan", "Deorhi", "Chandauli Ghat", "Karkhiyaon",
        "Dulhipur", "Lohta", "Pindra", "Baragaon", "Sarnath", "Konia",
    ],
    "Pradesh Kshetra-2": [
        "Gosainganj", "Malihabad", "Kakori", "Mohanlalganj", "Bakshi Ka Talab",
        "Chinhat", "Sarojini Nagar", "Trans-Gomti", "Amar Shaheed Path", "Jankipuram",
    ],
    "Bihar Kshetra-1": [
        "Digha", "Danapur", "Maner", "Phulwari Sharif", "Naubatpur", "Bihta",
        "Khusrupur", "Fatuha", "Barh", "Bakhtiarpur",
    ],
    "MP Kshetra-1": [
        "Kolar", "Gunga", "Berasia", "Narela", "Huzur", "Phanda", "Sehore Gate",
        "Mandideep", "Govindpura", "Ashoka Garden", "Arera Colony", "Ayodhya Nagar",
    ],
}

LOCATION_WORDS = ["at", "near", "in", "opposite"]

STATUS_WEIGHTS = [
    ("recommended", 15),
    ("sanctioned", 30),
    ("executed", 25),
    ("uc_submitted", 15),
    ("completed", 15),
]

randomizer = random.Random(42)  # deterministic seed -> reproducible demo


def _rand_date(start: date, end: date) -> date:
    delta = (end - start).days
    return start + timedelta(days=randomizer.randint(0, delta))


def _pick_status() -> str:
    return randomizer.choices([s for s, _ in STATUS_WEIGHTS], weights=[w for _, w in STATUS_WEIGHTS])[0]


def _ensure_lookup(session: Session) -> dict:
    """Fetch-or-create MPs, constituencies and vendors (idempotent).

    Re-seeding an existing database must never crash on UNIQUE constraints or
    duplicate the roster — look up what is already there and only insert the
    missing rows.
    """
    roster_names = {n for n, _, _, _ in MP_ROSTER}
    vendor_names = set(VENDORS)

    # Existing rows
    existing_mps = {m.name: m for m in session.query(MP).filter(MP.name.in_(roster_names)).all()}
    existing_consts = {
        (c.name, c.mp_id): c for c in session.query(Constituency).filter(Constituency.name.isnot(None)).all()
    }
    existing_vendors = {
        v.name: v for v in session.query(Vendor).filter(Vendor.name.in_(vendor_names)).all()
    }

    # Create missing MPs + their constituencies
    for name, state, const, district in MP_ROSTER:
        mp = existing_mps.get(name)
        if mp is None:
            mp = MP(name=name, state=state, party="Independent")
            session.add(mp)
            session.flush()
            existing_mps[name] = mp
        key = (const, mp.id)
        if key not in existing_consts:
            c = Constituency(name=const, state=state, mp_id=mp.id, district=district)
            session.add(c)
            session.flush()
            existing_consts[key] = c

    # Create missing vendors
    for v in vendor_names - set(existing_vendors):
        vendor = Vendor(name=v)
        session.add(vendor)
        session.flush()
        existing_vendors[v] = vendor

    const_by_name = {c.name: c for c in existing_consts.values()}
    return {
        "mps": existing_mps,
        "constituencies": const_by_name,
        "vendors": existing_vendors,
    }


def demo_work_count(session: Session) -> int:
    """How many synthetic demo works are already in the database."""
    return session.query(Work).filter(Work.source == "mock_seed").count()


def build_seed(session: Session, total: int = 600, force: bool = False) -> int:
    """Populate the database with synthetic MPLAD data. Returns works created.

    Idempotent by default: when demo works are already present (source=
    "mock_seed") it does nothing and returns 0, so repeated "Seed demo data"
    clicks never duplicate rows or crash on UNIQUE constraints. Pass
    force=True (used by scripts after a wipe) to append another batch.
    """
    if not force and demo_work_count(session) > 0:
        return 0
    lookups = _ensure_lookup(session)
    mp_names = [n for n, _, _, _ in MP_ROSTER]
    const_names = [n for n, _ in lookups["constituencies"].items()]
    const_by_name = lookups["constituencies"]
    vendor_by_name = lookups["vendors"]

    # Which (mp, constituency) pairs are linked.
    mp_const = {c.mp_id: c for c in const_by_name.values()}

    def make_work(
        category: str,
        amount: float,
        mp_name: str,
        const_name: str,
        status: str,
        sanctioned_date: date | None,
        vendor_name: str,
        name: str | None = None,
    ) -> Work:
        mp = lookups["mps"][mp_name]
        const = const_by_name[const_name]
        if name is None:
            village = randomizer.choice(VILLAGES[const_name])
            word = randomizer.choice(LOCATION_WORDS)
            name = f"{randomizer.choice(WORK_NAMES)} {word} {village}"
        work = Work(
            work_name=name,
            description=f"{category} work under MPLAD scheme in {const.district}",
            category=category,
            district=const.district,
            state=const.state,
            status=status,
            sanction_amount=amount,
            sanctioned_date=sanctioned_date,
            mp_id=mp.id,
            constituency_id=const.id,
            source="mock_seed",
        )
        session.add(work)
        session.flush()
        work.source_record_id = f"mock-{work.id}"
        session.add(Sanction(work_id=work.id, amount=amount, order_no=f"MPLAD-SAN-{work.id:05d}", sanctioned_date=sanctioned_date))
        if vendor_name:
            vendor = vendor_by_name[vendor_name]
            if status in ("executed", "uc_submitted", "completed"):
                exp_ratio = randomizer.uniform(0.85, 0.98)
                exp_amount = round(amount * exp_ratio, 2)
                session.add(
                    Expenditure(
                        work_id=work.id,
                        amount=exp_amount,
                        expenditure_date=sanctioned_date + timedelta(days=randomizer.randint(30, 240)) if sanctioned_date else None,
                        vendor_id=vendor.id,
                        invoice_no=f"INV-{work.id:05d}",
                    )
                )
        if status in ("uc_submitted", "completed"):
            session.add(
                UtilizationCertificate(
                    work_id=work.id,
                    amount=round(amount * randomizer.uniform(0.9, 1.0), 2),
                    uc_no=f"UC-{work.id:05d}",
                    uc_date=sanctioned_date + timedelta(days=randomizer.randint(200, 400)) if sanctioned_date else None,
                )
            )
        return work

    def normal_amount(category: str) -> float:
        lo, hi = CATEGORY_RANGES[category]
        return round(randomizer.uniform(lo, hi), 2)

    created = 0

    # 1) Normal works (~77%)
    for i in range(total):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        mp_name = randomizer.choice(mp_names)
        const_name = const_names[randomizer.randrange(len(const_names))]
        status = _pick_status()
        make_work(
            category=category,
            amount=normal_amount(category),
            mp_name=mp_name,
            const_name=const_name,
            status=status,
            sanctioned_date=_rand_date(date(2023, 4, 1), date(2025, 8, 31)),
            vendor_name=randomizer.choice(VENDORS),
        )
        created += 1

    # 2) Planted: duplicate works (10 pairs, incl. fuzzy name variants)
    for i in range(10):
        mp_name = randomizer.choice(mp_names)
        const_name = const_names[randomizer.randrange(len(const_names))]
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        amount = normal_amount(category)
        base_name = randomizer.choice(WORK_NAMES)
        d = _rand_date(date(2024, 1, 1), date(2025, 6, 30))
        for variant, name in enumerate(
            [
                base_name,
                f"{base_name} (Phase {randomizer.randint(1, 2)})",
                base_name.replace(" of ", " / "),
            ][: randomizer.choice([2, 3])]
        ):
            make_work(
                category=category,
                amount=round(amount * (1 + randomizer.choice([0.0, 0.0, 0.02, -0.02])), 2),
                mp_name=mp_name,
                const_name=const_name,
                status="sanctioned",
                sanctioned_date=d,
                vendor_name=randomizer.choice(VENDORS),
                name=name,
            )
            created += 1

    # 3) Planted: inflated sanctions (15)
    for i in range(15):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        norm = CATEGORY_NORMS[category]
        make_work(
            category=category,
            amount=round(norm * randomizer.uniform(1.6, 2.2), 2),
            mp_name=randomizer.choice(mp_names),
            const_name=const_names[randomizer.randrange(len(const_names))],
            status="sanctioned",
            sanctioned_date=_rand_date(date(2024, 4, 1), date(2025, 3, 31)),
            vendor_name=randomizer.choice(VENDORS),
        )
        created += 1

    # 4) Planted: split tenders (20) — amounts just below thresholds
    for i in range(20):
        t = randomizer.choice(TENDER_THRESHOLDS[1:])
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        make_work(
            category=category,
            amount=round(t * randomizer.uniform(0.95, 0.995), 2),
            mp_name=randomizer.choice(mp_names),
            const_name=const_names[randomizer.randrange(len(const_names))],
            status="sanctioned",
            sanctioned_date=_rand_date(date(2024, 4, 1), date(2025, 3, 31)),
            vendor_name=randomizer.choice(VENDORS),
        )
        created += 1

    # 5) Planted: missing UCs (25) — executed/completed but no UC on record
    for i in range(25):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        make_work(
            category=category,
            amount=normal_amount(category),
            mp_name=randomizer.choice(mp_names),
            const_name=const_names[randomizer.randrange(len(const_names))],
            status=randomizer.choice(["executed", "completed"]),
            sanctioned_date=_rand_date(date(2022, 4, 1), date(2024, 3, 31)),
            vendor_name=randomizer.choice(VENDORS),
        )
        created += 1

    # 6) Planted: ghost works (8) — sanctioned >18 months ago, zero expenditure
    for i in range(8):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        make_work(
            category=category,
            amount=normal_amount(category),
            mp_name=randomizer.choice(mp_names),
            const_name=const_names[randomizer.randrange(len(const_names))],
            status="sanctioned",
            sanctioned_date=_rand_date(date(2023, 1, 1), date(2024, 1, 31)),
            vendor_name="",
        )
        created += 1

    # 7) Planted: fiscal-year-end sanctions (30)
    for i in range(30):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        make_work(
            category=category,
            amount=normal_amount(category),
            mp_name=randomizer.choice(mp_names),
            const_name=const_names[randomizer.randrange(len(const_names))],
            status="sanctioned",
            sanctioned_date=date(2025, 3, randomizer.randint(25, 31)),
            vendor_name=randomizer.choice(VENDORS),
        )
        created += 1

    # 8) Planted: vendor collusion — Sharma Construction dominates one MP
    #    (exclusive vendor: every work under a single MP, high-value, executed)
    collusion_mp = "Arjun Mehta"
    collusion_const = "Pradesh Kshetra-1"
    for i in range(14):
        category = randomizer.choice(list(CATEGORY_RANGES.keys()))
        make_work(
            category=category,
            amount=normal_amount(category) * randomizer.uniform(2.0, 2.8),
            mp_name=collusion_mp,
            const_name=collusion_const,
            status="executed",
            sanctioned_date=_rand_date(date(2024, 4, 1), date(2025, 3, 31)),
            vendor_name="Sharma Construction Co.",
        )
        created += 1

    session.commit()
    return created


if __name__ == "__main__":
    from app.database import SessionLocal, init_db

    init_db()
    session = SessionLocal()
    count = build_seed(session)
    print(f"Seeded {count} works (plus MPs, constituencies, vendors, sanctions).")