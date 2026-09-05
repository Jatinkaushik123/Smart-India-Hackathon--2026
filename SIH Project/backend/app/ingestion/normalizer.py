"""Parsing and normalization of raw MPLAD records (CSV / XLSX)."""

import io
import re
from datetime import date, datetime

import pandas as pd

# Accepted column names per canonical field (case-insensitive, whitespace stripped).
COLUMN_ALIASES = {
    "work_name": ["work_name", "work name", "name of work", "name_of_work", "work", "work description"],
    "description": ["description", "details", "work details"],
    "category": ["category", "sector", "work category", "type of work"],
    "district": ["district", "district name"],
    "state": ["state", "state name"],
    "mp_name": ["mp_name", "mp name", "member of parliament", "mp"],
    "constituency_name": ["constituency", "constituency name", "parliamentary constituency"],
    "vendor_name": [
        "vendor_name", "vendor", "vendor name", "agency", "agency name",
        "contractor", "executing agency",
    ],
    "sanction_amount": [
        "sanction_amount", "sanction amount", "sanctioned amount", "amount",
        "amount sanctioned", "final amount", "final amount (₹)",
    ],
    "sanctioned_date": ["sanctioned_date", "sanction date", "date of sanction", "sanction_date"],
    "status": ["status", "work status", "current status"],
    "expenditure_amount": ["expenditure_amount", "expenditure", "expenditure amount", "amount spent"],
    "expenditure_date": ["expenditure_date", "expenditure date", "date of expenditure"],
    "invoice_no": ["invoice_no", "invoice number", "invoice", "bill no"],
    "uc_amount": ["uc_amount", "uc amount", "utilization amount"],
    "uc_date": ["uc_date", "uc date", "uc submitted date"],
    "uc_no": ["uc_no", "uc number", "utilization certificate no"],
}


def normalize_text(value) -> str:
    """Normalize free text: strip, collapse whitespace."""
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return ""
    text = str(value).strip()
    return re.sub(r"\s+", " ", text)


def normalized_key(name: str) -> str:
    """Normalized comparison key for fuzzy matching (lowercase, no punctuation)."""
    return re.sub(r"[^a-z0-9]+", " ", normalize_text(name).lower()).strip()


def normalize_amount(value) -> float | None:
    """Parse an amount, tolerating 'Rs.', commas, currency symbols."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return None if pd.isna(value) else float(value)
    text = str(value).replace("₹", "").replace("Rs", "").replace("rs", "").replace(",", "").strip()
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def normalize_date(value) -> date | None:
    """Parse a date from common formats (YYYY-MM-DD, DD/MM/YYYY, etc.)."""
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = str(value).strip()
    if not text:
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y", "%Y/%m/%d", "%d %b %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    # Last resort: pandas
    try:
        return pd.to_datetime(text, errors="raise").date()
    except Exception:
        return None


def parse_ingest_file(filename: str, data: bytes) -> list[dict]:
    """Parse an uploaded CSV/XLSX file into a list of normalized raw records."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "csv"
    try:
        if ext in ("xlsx", "xls"):
            df = pd.read_excel(io.BytesIO(data))
        else:
            df = pd.read_csv(io.BytesIO(data))
    except Exception as exc:  # pragma: no cover - depends on malformed uploads
        raise ValueError(f"Could not parse {ext} file: {exc}")

    if df.empty:
        raise ValueError("Uploaded file contains no rows.")

    # Build canonical column index from aliases.
    cols = {str(c).strip().lower(): c for c in df.columns}
    resolved: dict[str, str] = {}
    for canonical, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in cols:
                resolved[canonical] = cols[alias]
                break

    if "work_name" not in resolved or "sanction_amount" not in resolved:
        raise ValueError(
            "Missing required columns. At least 'work_name' and 'sanction_amount' "
            "(or common synonyms) must be present."
        )

    records: list[dict] = []
    for _, row in df.iterrows():
        def get(canonical: str):
            col = resolved.get(canonical)
            return row[col] if col is not None else None

        records.append(
            {
                "work_name": normalize_text(get("work_name")),
                "description": normalize_text(get("description")),
                "category": normalize_text(get("category")),
                "district": normalize_text(get("district")),
                "state": normalize_text(get("state")),
                "mp_name": normalize_text(get("mp_name")),
                "constituency_name": normalize_text(get("constituency_name")),
                "vendor_name": normalize_text(get("vendor_name")),
                "sanction_amount": normalize_amount(get("sanction_amount")),
                "sanctioned_date": normalize_date(get("sanctioned_date")),
                "status": normalize_text(get("status")).lower() or "recommended",
                "expenditure_amount": normalize_amount(get("expenditure_amount")),
                "expenditure_date": normalize_date(get("expenditure_date")),
                "invoice_no": normalize_text(get("invoice_no")),
                "uc_amount": normalize_amount(get("uc_amount")),
                "uc_date": normalize_date(get("uc_date")),
                "uc_no": normalize_text(get("uc_no")),
            }
        )
    return records