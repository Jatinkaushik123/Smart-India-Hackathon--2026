"""Application settings loaded from environment variables."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Load local environment file (backend/.env) before any settings are read.
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Runtime configuration for the backend."""

    app_name: str = os.getenv("APP_NAME", "MPLAD Fraud Detection API")
    environment: str = os.getenv("ENVIRONMENT", "development")
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'mplad.db'}")
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
    # Optional Slack/Twilio-compatible webhook for high-risk alerts.
    alert_webhook_url: str = os.getenv("ALERT_WEBHOOK_URL", "")

    # Risk tiers (score 0-100).
    high_tier_threshold: int = 70
    medium_tier_threshold: int = 30

    # Statutory MPLADS allocation per MP per financial year (default Rs 5 crore).
    mp_allocation_per_fy: float = float(os.getenv("MP_ALLOCATION_PER_FY", "50000000"))

    model_version: str = "rules-stats-ml-v2"


settings = Settings()