"""Generate the bundled "fake fraud" MPLAD demo scenario files and verify them.

Every scenario file is SELF-CONTAINED: ~1,250 realistic normal works establish
the baseline population (category norms, Benford digits, vendor mix) and each
file then plants its own frauds — either a single anomaly type (duplicate
billing, inflated sanctions, tender splitting, vendor collusion) or a MIX of
2-3 types on the same file / same works, which is how fraud actually appears
in the wild (e.g. a work billed twice AND above the category ceiling).

POST /api/demo-fraud/{scenario} loads the chosen CSV into a throwaway SQLite
DB and runs the real engine, so the anomaly types reported are deterministic —
no dependence on whatever happens to be in the main database.

Verification pass: this script re-ingests each CSV it writes into a temp DB,
runs the real detection engine, and prints per-rule flag counts so every
planted pattern demonstrably fires.

Usage (from backend/):
    python scripts/export_demo_fraud_csv.py            # build + verify all
    python scripts/export_demo_fraud_csv.py --no-verify
"""

import argparse
import csv
import json
import math
import random
import sys
import tempfile
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

OUT_DIR = Path(__file__).resolve().parents[1] / "data" / "raw" / "demo_fraud"
LEGACY_OUT = Path(__file__).resolve().parents[1] / "data" / "raw" / "demo_fraud_cases.csv"
META_PATH = OUT_DIR / "scenarios.json"

HEADERS = [
    "work_name", "description", "category", "district", "state", "mp_name",
    "constituency_name", "vendor_name", "sanction_amount", "sanctioned_date",
    "status", "expenditure_amount", "expenditure_date", "invoice_no",
    "uc_amount", "uc_no", "uc_date",
]

RULE_LABELS = {
    "duplicate_work": "Duplicate work",
    "inflated_sanction": "Inflated sanction",
    "expenditure_gt_sanction": "Expenditure over sanction",
    "missing_uc": "Missing utilization certificate",
    "split_tender": "Split tender",
    "ghost_work": "Ghost work",
    "fy_end_sanction": "FY-end sanction",
    "vendor_exclusivity": "Vendor exclusivity",
    "vendor_concentration": "Vendor concentration",
}

MP_ROSTER = [
    ("Arjun Mehta", "Uttar Pradesh", "Pradesh Kshetra-1", "Varanasi East"),
    ("Sunita Verma", "Uttar Pradesh", "Pradesh Kshetra-2", "Lucknow Central"),
    ("Ramesh Yadav", "Bihar", "Bihar Kshetra-1", "Patna Sahib"),
    ("Kavita Rao", "Madhya Pradesh", "MP Kshetra-1", "Bhopal North"),
]

CATEGORY_RANGES = {
    "Road Construction": (600_000, 2_200_000),
    "Drinking Water": (250_000, 1_000_000),
    "School Building": (800_000, 3_000_000),
    "Health Centre": (700_000, 2_000_000),
    "Street Lighting": (150_000, 800_000),
}

CATEGORY_TEMPLATES = {
    "Road Construction": [
        "Construction of cement concrete road", "Construction of interlocking paver road",
        "Construction of earthen road", "Metalling of road", "Construction of culvert",
        "Construction of drain along road",
    ],
    "Drinking Water": [
        "Installation of hand pump", "Installation of borewell",
        "Construction of overhead water tank", "Extension of drinking water pipeline",
        "Installation of RO water plant",
    ],
    "School Building": [
        "Construction of school building", "Construction of classroom block",
        "Renovation of school building", "Boundary wall of school",
        "Construction of toilet block in school",
    ],
    "Health Centre": [
        "Upgradation of primary health centre", "Construction of sub health centre",
        "Renovation of health centre", "Construction of health centre boundary wall",
        "Construction of staff quarters at health centre",
    ],
    "Street Lighting": [
        "Installation of solar street lights", "Installation of LED street lights",
        "Repair of street lights", "Installation of high mast light",
    ],
}

VENDORS = [
    "Sharma Construction Co.", "Ganga Infra Pvt. Ltd.", "Bihar Builders & Engineers",
    "Madhya Pradesh Developers", "Uttar Pradesh Civil Works", "Laxmi Nirman Udyog",
    "Narmada Construction", "Surya Enterprises", "Global Roads & Bridges",
    "Triveni Infrastructure", "Vindhya Contractors", "Sai Baba Engineering",
    "Patna Infrastructure Ltd.", "Kashi Nirman Kendra", "Ganga Water Solutions",
    "New Era Builders", "Vikas Associates", "Samrat Construction",
    "Everest Civil Works", "Aditya Buildtech",
]

VILLAGES = {
    "Pradesh Kshetra-1": ["Rampur", "Bhagwanpur", "Sarai Mohan", "Deorhi", "Chandauli Ghat",
                          "Karkhiyaon", "Dulhipur", "Lohta", "Pindra", "Baragaon", "Sarnath",
                          "Konia", "Shivpur", "Narottampur", "Raja Talab", "Badagaon",
                          "Mugalsarai", "Chiraigaon", "Sewapuri", "Araziline"],
    "Pradesh Kshetra-2": ["Gosainganj", "Malihabad", "Kakori", "Mohanlalganj", "Bakshi Ka Talab",
                          "Chinhat", "Sarojini Nagar", "Trans Gomti", "Amar Shaheed Path",
                          "Jankipuram", "Kurasi", "Sitapur Road", "Rahim Nagar", "Nagram",
                          "Rasoolpur", "Saidpur", "Bijnaur", "Krishna Nagar", "Alambagh", "Talkatora"],
    "Bihar Kshetra-1": ["Digha", "Danapur", "Maner", "Phulwari Sharif", "Naubatpur", "Bihta",
                        "Khusrupur", "Fatuha", "Barh", "Bakhtiarpur", "Khagaul", "Paliganj",
                        "Pandarak", "Ekangarsarai", "Islampur", "Hilsa", "Masaurhi", "Punpun",
                        "Belchhi", "Athmalgola"],
    "MP Kshetra-1": ["Kolar", "Gunga", "Berasia", "Narela", "Huzur", "Phanda", "Sehore Gate",
                     "Mandideep", "Govindpura", "Ashoka Garden", "Arera Colony", "Ayodhya Nagar",
                     "Bairagarh", "Ratibad", "Dewas Naka", "Bhopal Railway Colony", "Minal",
                     "Kolar Road", "Misrod", "Barkheda"],
}

PER_CAT_NORMAL = 250

# Reseeded per scenario (seed 9000+idx) so each file is deterministic and
# independent of the others.
rnd = random.Random(42)


def _log10(x: float) -> float:
    return math.log10(x)


# --- generic row / name / amount helpers (module-global rnd is reseeded per
# scenario so every file is deterministic and independent) -----------------
def _rand_date(start: date, end: date) -> date:
    return start + timedelta(days=rnd.randint(0, (end - start).days))


def _rand_date_no_fy_end() -> date:
    windows = [(date(2025, 6, 1), date(2026, 2, 28)), (date(2026, 4, 1), date(2026, 8, 31))]
    lo, hi = windows[rnd.randint(0, 1)]
    return _rand_date(lo, hi)


def _avoid_mar_end(start: date, end: date) -> date:
    while True:
        d = _rand_date(start, end)
        if not (d.month == 3 and d.day >= 25):
            return d


def _benford_digit() -> int:
    p = [math.log10(1 + 1 / d) for d in range(1, 10)]
    total = sum(p)
    r = rnd.random() * total
    acc = 0.0
    for d, w in zip(range(1, 10), p):
        acc += w
        if r <= acc:
            return d
    return 9


def _cat_amount(cat: str) -> float:
    lo, hi = CATEGORY_RANGES[cat]
    while True:
        digit = _benford_digit()
        exp = rnd.randint(int(_log10(lo)) - 1, int(_log10(hi)))
        amount = (digit + rnd.random()) * (10 ** exp)
        if not (lo <= amount <= hi):
            continue
        near = any(0.9 * t <= amount < t for t in (100_000, 200_000, 500_000, 1_000_000))
        if near:
            continue
        return amount


def _money(x: float) -> str:
    return f"{x:.2f}"


def _mk_name(category: str, const_name: str) -> str:
    # Single fixed location word: with "at/near/in" variants, two legitimately
    # different works ("…road at X" / "…road near X") score ~94-96% fuzzy
    # similarity and drown the duplicate detector in baseline noise. With the
    # word pinned, names only collide when they are genuinely identical, which
    # the per-scenario uniqueness guard already prevents.
    template = rnd.choice(CATEGORY_TEMPLATES[category])
    village = rnd.choice(VILLAGES[const_name])
    return f"{template} at {village}"


def _row(name: str, category: str, amount: float, mp_name: str, const_name: str,
         status: str, sanctioned: date, vendor: str = "", expenditure: float | None = None,
         exp_date: date | None = None, uc_amount: float | None = None,
         uc_no: str = "", uc_date: date | None = None) -> dict:
    state = next(s for n, s, _, _ in MP_ROSTER if n == mp_name)
    district = next(d for n, _, _, d in MP_ROSTER if n == mp_name)
    return {
        "work_name": name,
        "description": f"{category} work under MPLAD scheme in {district}",
        "category": category,
        "district": district,
        "state": state,
        "mp_name": mp_name,
        "constituency_name": const_name,
        "vendor_name": vendor,
        "sanction_amount": _money(amount),
        "sanctioned_date": sanctioned.isoformat() if sanctioned else "",
        "status": status,
        "expenditure_amount": _money(expenditure) if expenditure is not None else "",
        "expenditure_date": exp_date.isoformat() if exp_date else "",
        "invoice_no": f"INV-{rnd.randint(10000, 99999)}" if expenditure is not None else "",
        "uc_amount": _money(uc_amount) if uc_amount is not None else "",
        "uc_no": uc_no or (f"UC-{rnd.randint(10000, 99999)}" if uc_amount is not None else ""),
        "uc_date": uc_date.isoformat() if uc_date else "",
    }


# ---------------------------------------------------------------------------
# per-scenario planting library
# ---------------------------------------------------------------------------

class Ctx:
    """Randomised context for one scenario build (fresh per scenario)."""

    def __init__(self) -> None:
        self.rows: list[dict] = []
        self.mps = [n for n, _, _, _ in MP_ROSTER]
        self.ring_mp = "Arjun Mehta"
        self.ring_const = "Pradesh Kshetra-1"
        self.normal_vendors = [v for v in VENDORS if v != "Sharma Construction Co."]
        self.other_mps = [n for n in self.mps if n != self.ring_mp]
        self.used_names: set[tuple[str, str]] = set()

    def const_of(self, mp_name: str) -> str:
        return next(c for n, s, c, _ in MP_ROSTER if n == mp_name)

    def fresh_name(self, category: str, const_name: str) -> str:
        for _ in range(200):
            name = _mk_name(category, const_name)
            key = (const_name, name)
            if key not in self.used_names:
                self.used_names.add(key)
                return name
        return _mk_name(category, const_name)

    def reserve_pair_name(self, category: str, const_name: str) -> str:
        """Unique name reserved for a planted identical pair (duplicate demo)."""
        name = self.fresh_name(category, const_name)
        self.used_names.add((const_name, name))
        return name

    def add(self, **kw) -> None:
        self.rows.append(_row(**kw))

    # -- baseline -----------------------------------------------------------
    def baseline(self) -> None:
        for cat in CATEGORY_RANGES:
            for _ in range(PER_CAT_NORMAL):
                mp_name = rnd.choice(self.mps)
                const_name = self.const_of(mp_name)
                amount = _cat_amount(cat)
                status = rnd.choices(
                    ["recommended", "sanctioned", "uc_submitted", "completed"],
                    weights=[25, 35, 20, 20],
                )[0]
                sanctioned = _rand_date_no_fy_end()
                vendor = rnd.choice(self.normal_vendors)
                exp = uc = None
                if status in ("uc_submitted", "completed"):
                    exp = amount * rnd.uniform(0.88, 0.97)
                    uc = amount * rnd.uniform(0.92, 1.0)
                self.add(
                    name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                    mp_name=mp_name, const_name=const_name, status=status,
                    sanctioned=sanctioned, vendor=vendor,
                    expenditure=exp,
                    exp_date=sanctioned + timedelta(days=rnd.randint(30, 240)) if exp else None,
                    uc_amount=uc,
                    uc_date=sanctioned + timedelta(days=rnd.randint(200, 400)) if uc else None,
                )

    # -- single-type plants -------------------------------------------------
    def duplicate_pairs(self, n_pairs: int = 3) -> None:
        for _ in range(n_pairs):
            cat = rnd.choice(["Road Construction", "Drinking Water", "School Building"])
            mp_name = rnd.choice(self.mps)
            const_name = self.const_of(mp_name)
            amount = round(_cat_amount(cat))
            d = _avoid_mar_end(date(2025, 1, 1), date(2026, 6, 30))
            name = self.reserve_pair_name(cat, const_name)
            for _ in range(2):
                self.add(
                    name=name, category=cat, amount=amount, mp_name=mp_name,
                    const_name=const_name, status="executed", sanctioned=d,
                    vendor=rnd.choice(self.normal_vendors),
                    expenditure=amount * 0.95, exp_date=d + timedelta(days=120),
                    uc_amount=amount, uc_date=d + timedelta(days=200),
                )

    def inflated_rows(self, cats=None, mults=(2.6, 3.2, 3.8)) -> None:
        for cat in (cats or list(CATEGORY_RANGES)):
            hi = CATEGORY_RANGES[cat][1]
            for mult in mults:
                mp_name = rnd.choice(self.other_mps)
                const_name = self.const_of(mp_name)
                self.add(
                    name=self.fresh_name(cat, const_name), category=cat, amount=hi * mult,
                    mp_name=mp_name, const_name=const_name, status="sanctioned",
                    sanctioned=_avoid_mar_end(date(2025, 6, 1), date(2026, 3, 31)),
                    vendor=rnd.choice(self.normal_vendors),
                )

    def split_tenders(self) -> None:
        for t, cat in ((5_000_000, "Road Construction"), (5_000_000, "Road Construction"),
                       (10_000_000, "School Building"), (10_000_000, "School Building")):
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            self.add(
                name=self.fresh_name(cat, const_name), category=cat,
                amount=t * rnd.uniform(0.97, 0.995), mp_name=mp_name,
                const_name=const_name, status="sanctioned",
                sanctioned=_avoid_mar_end(date(2025, 6, 1), date(2026, 3, 31)),
                vendor=rnd.choice(self.normal_vendors),
            )

    def missing_uc_rows(self, n: int = 6) -> None:
        for _ in range(n):
            cat = rnd.choice(list(CATEGORY_RANGES))
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            amount = _cat_amount(cat)
            d = _avoid_mar_end(date(2024, 6, 1), date(2025, 12, 31))
            self.add(
                name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                mp_name=mp_name, const_name=const_name,
                status=rnd.choice(["executed", "completed"]), sanctioned=d,
                vendor=rnd.choice(self.normal_vendors),
                expenditure=amount * rnd.uniform(0.9, 0.98),
                exp_date=d + timedelta(days=rnd.randint(60, 200)),
            )

    def ghost_rows(self, n: int = 4, status: str = "sanctioned") -> None:
        for _ in range(n):
            cat = rnd.choice(list(CATEGORY_RANGES))
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            amount = _cat_amount(cat)
            self.add(
                name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                mp_name=mp_name, const_name=const_name, status=status,
                sanctioned=_rand_date(date(2022, 1, 1), date(2023, 2, 28)),
                vendor="",
            )

    def fy_end_rows(self, n: int = 5) -> None:
        for _ in range(n):
            cat = rnd.choice(list(CATEGORY_RANGES))
            mp_name = rnd.choice(self.mps)
            const_name = self.const_of(mp_name)
            amount = _cat_amount(cat)
            self.add(
                name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                mp_name=mp_name, const_name=const_name, status="sanctioned",
                sanctioned=date(2026, 3, rnd.randint(25, 31)),
                vendor=rnd.choice(self.normal_vendors),
            )

    def vendor_ring(self, n: int = 10, overbill: float | None = None) -> None:
        for _ in range(n):
            hi = CATEGORY_RANGES["Road Construction"][1]
            amount = hi * rnd.uniform(0.85, 0.99)
            d = _avoid_mar_end(date(2025, 6, 1), date(2026, 3, 31))
            exp = amount * (overbill if overbill else 0.95)
            self.add(
                name=self.fresh_name("Road Construction", self.ring_const),
                category="Road Construction", amount=amount, mp_name=self.ring_mp,
                const_name=self.ring_const, status="executed", sanctioned=d,
                vendor="Sharma Construction Co.",
                expenditure=exp, exp_date=d + timedelta(days=90),
                uc_amount=amount, uc_date=d + timedelta(days=240),
            )

    def overexp_rows(self, n: int = 3) -> None:
        for _ in range(n):
            cat = rnd.choice(["Drinking Water", "Street Lighting"])
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            amount = _cat_amount(cat)
            d = _avoid_mar_end(date(2025, 1, 1), date(2026, 3, 31))
            self.add(
                name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                mp_name=mp_name, const_name=const_name, status="executed", sanctioned=d,
                vendor=rnd.choice(self.normal_vendors),
                expenditure=amount * rnd.uniform(1.1, 1.25),
                exp_date=d + timedelta(days=60), uc_amount=amount,
                uc_date=d + timedelta(days=180),
            )

    # -- MIXED patterns (2-3 anomaly types, sometimes on the same works) ----
    def duplicate_inflated_pairs(self) -> None:
        """Each identical pair is billed ABOVE its category ceiling too."""
        for cat in ("Road Construction", "Health Centre"):
            hi = CATEGORY_RANGES[cat][1]
            amount = round(hi * 3.4)
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            d = _avoid_mar_end(date(2025, 1, 1), date(2026, 6, 30))
            name = self.reserve_pair_name(cat, const_name)
            for _ in range(2):
                self.add(
                    name=name, category=cat, amount=amount, mp_name=mp_name,
                    const_name=const_name, status="executed", sanctioned=d,
                    vendor=rnd.choice(self.normal_vendors),
                    expenditure=amount * 0.95, exp_date=d + timedelta(days=120),
                    uc_amount=amount, uc_date=d + timedelta(days=200),
                )

    def split_inflated_near_cap(self) -> None:
        """Sanctions that both bust the category norm AND hug the ₹10M cap."""
        for _ in range(3):
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            self.add(
                name=self.fresh_name("School Building", const_name),
                category="School Building", amount=10_000_000 * rnd.uniform(0.97, 0.995),
                mp_name=mp_name, const_name=const_name, status="sanctioned",
                sanctioned=_avoid_mar_end(date(2025, 6, 1), date(2026, 3, 31)),
                vendor=rnd.choice(self.normal_vendors),
            )

    def duplicate_fy_pairs(self) -> None:
        """The same work sanctioned twice in the final week of the fiscal year."""
        for _ in range(2):
            cat = rnd.choice(["Road Construction", "Drinking Water"])
            mp_name = rnd.choice(self.mps)
            const_name = self.const_of(mp_name)
            amount = round(_cat_amount(cat))
            d = date(2026, 3, rnd.randint(25, 31))
            name = self.reserve_pair_name(cat, const_name)
            for _ in range(2):
                self.add(
                    name=name, category=cat, amount=amount, mp_name=mp_name,
                    const_name=const_name, status="sanctioned", sanctioned=d,
                    vendor=rnd.choice(self.normal_vendors),
                )

    def paper_execution_rows(self, n: int = 4) -> None:
        """'Executed' on paper only: old sanction, marked executed, but zero
        expenditure and no UC -> ghost_work + missing_uc on the same rows."""
        for _ in range(n):
            cat = rnd.choice(list(CATEGORY_RANGES))
            mp_name = rnd.choice(self.other_mps)
            const_name = self.const_of(mp_name)
            amount = _cat_amount(cat)
            self.add(
                name=self.fresh_name(cat, const_name), category=cat, amount=amount,
                mp_name=mp_name, const_name=const_name, status="executed",
                sanctioned=_rand_date(date(2022, 1, 1), date(2023, 2, 28)),
                vendor="",
            )

    def ring_overbilling(self, n: int = 6) -> None:
        self.vendor_ring(n=n, overbill=rnd.uniform(1.1, 1.15))


# ---------------------------------------------------------------------------
# scenario catalogue
# ---------------------------------------------------------------------------

def _planted(codes: dict[str, int]) -> list[dict]:
    return [{"code": c, "count": n, "label": RULE_LABELS[c]} for c, n in codes.items()]


SCENARIOS: list[dict] = [
    {
        "id": "all",
        "emoji": "🧰",
        "title": "Complete fraud toolkit",
        "description": "The full gallery — every anomaly pattern the engine detects, planted at once in one 1,300-row file.",
        "planted_codes": {
            "duplicate_work": 3, "inflated_sanction": 10, "split_tender": 4,
            "missing_uc": 6, "ghost_work": 4, "fy_end_sanction": 5,
            "vendor_exclusivity": 10, "expenditure_gt_sanction": 3,
        },
        "plant": lambda c: (
            c.duplicate_pairs(3), c.inflated_rows(), c.split_tenders(),
            c.missing_uc_rows(6), c.ghost_rows(4), c.fy_end_rows(5),
            c.vendor_ring(10), c.overexp_rows(3),
        ),
    },
    {
        "id": "duplicates_only",
        "emoji": "👯",
        "title": "Duplicate billing",
        "description": "The same work name + amount sanctioned twice under one MP — classic double-billing.",
        "planted_codes": {"duplicate_work": 6},
        "plant": lambda c: c.duplicate_pairs(6),
    },
    {
        "id": "inflated_only",
        "emoji": "🎈",
        "title": "Inflated sanctions",
        "description": "Works sanctioned far above their category's normal ceiling (3-4x the norm) across all five sectors.",
        "planted_codes": {"inflated_sanction": 10},
        "plant": lambda c: c.inflated_rows(mults=(3.2, 3.8)),
    },
    {
        "id": "split_only",
        "emoji": "✂️",
        "title": "Tender splitting",
        "description": "Sanctions parked just under the ₹50L / ₹1Cr procurement thresholds in bands that are otherwise empty.",
        "planted_codes": {"split_tender": 4},
        "plant": lambda c: c.split_tenders(),
    },
    {
        "id": "vendor_ring_only",
        "emoji": "🤝",
        "title": "Vendor collusion ring",
        "description": "Ten works all executed by one vendor for one MP — a shell-arrangement / collusion signature.",
        "planted_codes": {"vendor_exclusivity": 10},
        "plant": lambda c: c.vendor_ring(10),
    },
    {
        "id": "mixed_dup_inflated",
        "emoji": "🔁",
        "title": "Billed twice, billed high",
        "description": "MIX: works whose identical copies are ALSO inflated above the category ceiling — duplicate + inflated on the same rows.",
        "planted_codes": {"duplicate_work": 2, "inflated_sanction": 4},
        "plant": lambda c: c.duplicate_inflated_pairs(),
    },
    {
        "id": "mixed_split_inflated",
        "emoji": "🎯",
        "title": "Split tender & inflated",
        "description": "MIX: sanctions that both bust their category norm AND hug the ₹1Cr cap — split + inflated together.",
        "planted_codes": {"split_tender": 3, "inflated_sanction": 2},
        "plant": lambda c: c.split_inflated_near_cap(),
    },
    {
        "id": "mixed_dup_fy",
        "emoji": "📅",
        "title": "FY-end double sanction",
        "description": "MIX: the same work sanctioned twice in the final week of the fiscal year — duplicate + FY-end together.",
        "planted_codes": {"duplicate_work": 2, "fy_end_sanction": 4},
        "plant": lambda c: c.duplicate_fy_pairs(),
    },
    {
        "id": "mixed_paper_execution",
        "emoji": "🪪",
        "title": "Paper execution (no UC)",
        "description": "MIX: works 'executed' years ago with zero expenditure and no utilization certificate — ghost + missing-UC on the same rows.",
        "planted_codes": {"ghost_work": 4, "missing_uc": 4},
        "plant": lambda c: c.paper_execution_rows(4),
    },
    {
        "id": "mixed_ring_overbilling",
        "emoji": "💰",
        "title": "Collusion ring that overbills",
        "description": "MIX: the exclusive vendor ring also books expenditure ABOVE the sanctioned amount — collusion + over-expenditure together.",
        "planted_codes": {"vendor_exclusivity": 6, "expenditure_gt_sanction": 6},
        "plant": lambda c: c.ring_overbilling(6),
    },
]


def build_scenario(idx: int, spec: dict) -> list[dict]:
    """Deterministic per-scenario build: reseed rnd, baseline + plants."""
    rnd.seed(9000 + idx)
    ctx = Ctx()
    ctx.baseline()
    spec["plant"](ctx)
    return ctx.rows


def verify(csv_path: Path) -> dict:
    """Re-ingest a written CSV into a throwaway DB and run the real engine."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    from app.database import Base
    from app.detection.engine import run_detection
    from app.ingestion.normalizer import parse_ingest_file
    from app.models import RiskScore

    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    engine = create_engine(f"sqlite:///{Path(tmp.name).as_posix()}")
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)
    session = Session()
    try:
        from app.api.routes import store_records

        records = parse_ingest_file(csv_path.name, csv_path.read_bytes())
        work_ids = store_records(session, records, source=f"upload:{csv_path.name}")
        summary = run_detection(session)

        flag_counts: Counter[str] = Counter()
        for rs in session.query(RiskScore).filter(RiskScore.work_id.in_(work_ids)).all():
            for f in (rs.flags or []):
                flag_counts[f.get("code", "?")] += 1
        return {"summary": summary, "flags": dict(flag_counts), "rows": len(records)}
    finally:
        session.close()
        engine.dispose()
        Path(tmp.name).unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Build + verify the bundled demo-fraud scenario CSVs.")
    parser.add_argument("--no-verify", action="store_true")
    parser.add_argument("--only", default="", help="comma-separated scenario ids to build")
    args = parser.parse_args()

    only = {s for s in args.only.split(",") if s} if args.only else None
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    meta = []
    ok = True

    for idx, spec in enumerate(SCENARIOS):
        if only and spec["id"] not in only:
            continue
        rows = build_scenario(idx, spec)
        path = OUT_DIR / f"{spec['id']}.csv"
        with path.open("w", newline="", encoding="utf-8") as fh:
            writer = csv.DictWriter(fh, fieldnames=HEADERS)
            writer.writeheader()
            writer.writerows(rows)
        planted = _planted(spec["planted_codes"])
        entry = {k: spec[k] for k in ("id", "emoji", "title", "description")}
        entry["planted"] = planted
        entry["file"] = path.name
        entry["rows"] = len(rows)
        meta.append(entry)
        print(f"[{idx}] {spec['id']:24s} {len(rows):>5,} rows  -> {path}")

        if not args.no_verify:
            res = verify(path)
            s = res["summary"]
            missed = [p["code"] for p in planted if res["flags"].get(p["code"], 0) == 0]
            status = "OK " if not missed else "MISS"
            ok = ok and not missed
            print(f"      {status} alerts={s['alerts_created']} (high {s['high_risk']}/med {s['medium_risk']}) "
                  f"| detected: " + ", ".join(
                      f"{c}:{n}" for c, n in sorted(res["flags"].items()) if n and c in RULE_LABELS
                  ) or "-")
            if missed:
                print(f"      MISSED PLANTED CODES: {missed}")

    META_PATH.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"\nWrote scenario metadata -> {META_PATH}")
    # Backwards-compatible copy of the combined file at the legacy path.
    if not only or "all" in only:
        import shutil
        shutil.copyfile(OUT_DIR / "all.csv", LEGACY_OUT)
        print(f"Legacy copy -> {LEGACY_OUT}")

    if not args.no_verify:
        print("\nAll scenarios verified." if ok else "\nSOME SCENARIOS MISSED PLANTED CODES — inspect above.")
        sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
