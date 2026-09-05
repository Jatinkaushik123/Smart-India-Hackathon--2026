"""Pydantic response schemas for the API."""

from datetime import datetime

from pydantic import BaseModel


class WorkSummary(BaseModel):
    id: int
    work_name: str
    category: str | None
    district: str | None
    state: str | None
    mp_name: str | None
    sanction_amount: float
    status: str
    risk_score: float | None
    risk_tier: str | None
    data_quality_score: float | None = None
    source: str | None = None
    flags: list[str] = []


class FlagOut(BaseModel):
    code: str
    severity: str
    reason: str
    evidence: str


class RiskOut(BaseModel):
    score: float
    tier: str
    flags: list[FlagOut]


class AlertOut(BaseModel):
    id: int
    work_id: int
    work_name: str
    district: str | None
    state: str | None
    score: float
    tier: str
    flags: list[str]
    reasons: list[str]
    status: str
    note: str | None
    history: list[dict] = []
    data_quality_score: float | None = None
    source: str | None = None
    created_at: datetime
    verified_at: datetime | None = None


class OverviewOut(BaseModel):
    total_works: int
    total_sanctioned: float
    open_alerts: int
    avg_risk: float
    by_tier: dict[str, int]
    by_state: list[dict]
    by_district: list[dict]
    benford: dict
    top_risky: list[WorkSummary]
    last_run: datetime | None


class DetectionSummary(BaseModel):
    works_scored: int
    alerts_created: int
    high_risk: int
    medium_risk: int
    benford_significant: bool
    took_ms: int