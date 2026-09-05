"""ORM models for the MPLAD fraud detection domain.

Tables: mps, constituencies, vendors, works, sanctions, expenditures,
utilization_certificates, risk_scores, alerts.

Ports from the sibling SIH26102 codebase: per-work data-quality score kept
separate from fraud risk, record provenance (source + source_record_id), and
an alert investigation lifecycle (open -> under_review -> cleared/escalated)
with a status-history trail.
"""

from datetime import date, datetime

from sqlalchemy import JSON, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

# Work lifecycle states
WORK_STATUSES = [
    "recommended",
    "sanctioned",
    "executed",
    "uc_submitted",
    "completed",
]

# Alert states — investigation lifecycle (open -> under_review -> final).
ALERT_OPEN = "open"
ALERT_UNDER_REVIEW = "under_review"
ALERT_CLEARED = "cleared"
ALERT_ESCALATED = "escalated"
# Legacy verification verdicts (kept for backward compatibility).
ALERT_VERIFIED_TP = "verified_tp"
ALERT_VERIFIED_FP = "verified_fp"

# All reviewer-settled statuses that must survive a detection re-run.
# (run_detection only deletes ALERT_OPEN alerts and recreates them.)
ALERT_FINAL = {ALERT_UNDER_REVIEW, ALERT_CLEARED, ALERT_ESCALATED, ALERT_VERIFIED_TP, ALERT_VERIFIED_FP}

RISK_TIERS = ["high", "medium", "low"]


class MP(Base):
    __tablename__ = "mps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    state: Mapped[str] = mapped_column(String(100), index=True)
    party: Mapped[str | None] = mapped_column(String(100), nullable=True)

    constituencies: Mapped[list["Constituency"]] = relationship(back_populates="mp")
    works: Mapped[list["Work"]] = relationship(back_populates="mp")


class Constituency(Base):
    __tablename__ = "constituencies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    state: Mapped[str] = mapped_column(String(100), index=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    mp_id: Mapped[int] = mapped_column(ForeignKey("mps.id"))

    mp: Mapped[MP] = relationship(back_populates="constituencies")
    works: Mapped[list["Work"]] = relationship(back_populates="constituency")


class Vendor(Base):
    __tablename__ = "vendors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200), index=True, unique=True)


class Work(Base):
    __tablename__ = "works"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_name: Mapped[str] = mapped_column(String(300), index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), index=True, nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), index=True, nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), index=True, nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="recommended", index=True)
    sanction_amount: Mapped[float] = mapped_column(Float)
    sanctioned_date: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)

    mp_id: Mapped[int | None] = mapped_column(ForeignKey("mps.id"), nullable=True)
    constituency_id: Mapped[int | None] = mapped_column(ForeignKey("constituencies.id"), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    # Denormalized latest risk values (mirrors risk_scores for fast listing).
    risk_score: Mapped[float | None] = mapped_column(Float, nullable=True, index=True)
    risk_tier: Mapped[str | None] = mapped_column(String(10), nullable=True, index=True)

    # Provenance (ported from sibling SourceRecord): where this record came from.
    # E.g. "mock_seed", "esakshi_export", or an upload filename.
    source: Mapped[str | None] = mapped_column(String(200), nullable=True)
    source_record_id: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Data-quality score (0-100), a SEPARATE dimension from fraud risk.
    # Missing fields lower this score; they are not a fraud finding.
    data_quality_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    mp: Mapped[MP | None] = relationship(back_populates="works")
    constituency: Mapped[Constituency | None] = relationship(back_populates="works")
    sanctions: Mapped[list["Sanction"]] = relationship(back_populates="work", cascade="all, delete-orphan")
    expenditures: Mapped[list["Expenditure"]] = relationship(back_populates="work", cascade="all, delete-orphan")
    ucs: Mapped[list["UtilizationCertificate"]] = relationship(back_populates="work", cascade="all, delete-orphan")
    risk_scores: Mapped[list["RiskScore"]] = relationship(back_populates="work", cascade="all, delete-orphan")
    alerts: Mapped[list["Alert"]] = relationship(back_populates="work", cascade="all, delete-orphan")


class Sanction(Base):
    __tablename__ = "sanctions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_id: Mapped[int] = mapped_column(ForeignKey("works.id"), index=True)
    amount: Mapped[float] = mapped_column(Float)
    order_no: Mapped[str | None] = mapped_column(String(100), nullable=True)
    sanctioned_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    work: Mapped[Work] = relationship(back_populates="sanctions")


class Expenditure(Base):
    __tablename__ = "expenditures"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_id: Mapped[int] = mapped_column(ForeignKey("works.id"), index=True)
    amount: Mapped[float] = mapped_column(Float)
    expenditure_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    vendor_id: Mapped[int | None] = mapped_column(ForeignKey("vendors.id"), nullable=True)
    invoice_no: Mapped[str | None] = mapped_column(String(100), nullable=True)

    work: Mapped[Work] = relationship(back_populates="expenditures")
    vendor: Mapped[Vendor | None] = relationship()


class UtilizationCertificate(Base):
    __tablename__ = "utilization_certificates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_id: Mapped[int] = mapped_column(ForeignKey("works.id"), index=True)
    amount: Mapped[float] = mapped_column(Float)
    uc_no: Mapped[str | None] = mapped_column(String(100), nullable=True)
    uc_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    work: Mapped[Work] = relationship(back_populates="ucs")


class RiskScore(Base):
    __tablename__ = "risk_scores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_id: Mapped[int] = mapped_column(ForeignKey("works.id"), index=True, unique=True)
    score: Mapped[float] = mapped_column(Float)
    tier: Mapped[str] = mapped_column(String(10))
    flags: Mapped[list] = mapped_column(JSON, default=list)  # [{code, severity, reason, evidence}]
    model_version: Mapped[str] = mapped_column(String(50))
    computed_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    work: Mapped[Work] = relationship(back_populates="risk_scores")


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    work_id: Mapped[int] = mapped_column(ForeignKey("works.id"), index=True)
    score: Mapped[float] = mapped_column(Float)
    tier: Mapped[str] = mapped_column(String(10))
    flags: Mapped[list] = mapped_column(JSON, default=list)
    reasons: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(20), default=ALERT_OPEN, index=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Investigation status-history trail: [{status, note, at, by}].
    history: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    work: Mapped[Work] = relationship(back_populates="alerts")