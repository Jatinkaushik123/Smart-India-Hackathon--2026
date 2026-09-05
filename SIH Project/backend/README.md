# Backend — MPLAD Fraud Detection

Python + FastAPI service for SIH 2026 problem statement SIH26102 (MoSPI).

## Setup

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate        # Git Bash on Windows
pip install -r requirements.txt
cp .env.example .env                 # adjust as needed
```

## Run

```bash
python scripts/seed_db.py            # seed demo data (first time only)
uvicorn app.main:app --reload        # http://localhost:8000
```

- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/health

## Layout

- `app/api/` — REST routes + WebSocket alert feed (`/api/ws/alerts`)
- `app/core/` — configuration (env, risk thresholds)
- `app/detection/` — fraud detection engine
  - `rules.py` — Tier 1 deterministic rules (duplicates, norms, split tender, ghost works…)
  - `stats.py` — Benford's law, Z-scores, Isolation Forest
  - `graph.py` — vendor concentration, exclusivity, collusion communities
  - `engine.py` — orchestrates scoring, risk 0–100, reasoning trace, alerts
  - `alerts.py` — WebSocket manager + Slack/Twilio webhook
- `app/ingestion/` — CSV/XLSX normalizer + synthetic seed generator
- `app/models.py` — SQLAlchemy ORM models
- `app/schemas.py` — Pydantic response models
- `scripts/seed_db.py` — demo data + detection CLI
- `tests/` — pytest suite

## Test

```bash
python -m pytest tests/ -q
```

## Detection pipeline

```
upload / seed → normalize → store (SQLite/Postgres)
                              ↓
              rules (every work) → stats/ML/graph (flagged subset)
                              ↓
              risk score 0–100 + reasoning trace → alerts → WS + webhook
```