# MPLAD Fraud Detection — SIH 2026 (SIH26102)

Smart India Hackathon 2026 problem statement **SIH26102** — *AI-powered system
to detect anomalies, fraud and inefficiencies in MPLAD Scheme implementation*,
submitted by the Ministry of Statistics and Programme Implementation (MoSPI).

## What it does

Ingests MPLAD works data (CSV/XLSX), normalizes it, then scores every work
**0–100** for fraud risk using a tiered ensemble:

- **Tier 1 — deterministic rules** (every work): fuzzy duplicate detection,
  inflated sanctions vs. scheme norms, expenditure > sanction, missing
  utilization certificates, split tenders, ghost works, fiscal-year-end
  sanctioning.
- **Tier 2 — statistics + ML + graph** (flagged subset): Benford's-law
  deviation, per-category Z-score outliers, Isolation Forest anomalies, and
  vendor–MP–work network analysis for collusion rings.

Every alert carries a **reasoning trace** (which rule/feature fired + evidence),
and investigators can verify alerts as true/false positives — a feedback loop
for the model. A React dashboard provides district risk heatmaps, drill-down to
evidence, a live alert queue, and CSV report export.

## Architecture

```
CSV / XLSX upload (or seed)                React dashboard (:5173)
        │                                       ▲
        ▼                                       │ REST + WebSocket
 Normalizer (pandas, fuzzy dedup)               │
        │                                       │
        ▼                                       │
 SQLite / Postgres (SQLAlchemy)  ◄── FastAPI ───┤
        │                                       │
        ▼                                       │
 Detection engine: rules → stats → ML → graph   │
        │ (risk score + reasoning trace)        │
        └──► alerts → WebSocket broadcast ──────┘
                        └──► optional Slack/Twilio webhook
```

Stack: FastAPI · SQLAlchemy (SQLite default, Postgres via `DATABASE_URL`) ·
pandas · scikit-learn · networkX · rapidfuzz · React + Vite + TypeScript ·
Recharts.

## Quick start

```bash
./run.sh
```

This creates a venv, installs backend + frontend deps, seeds ~600 synthetic
works (with planted fraud patterns) on first run, and starts:

- Dashboard: http://localhost:5173
- API docs:  http://localhost:8000/docs

## Manual start

```bash
# Backend
cd backend
python -m venv .venv && source .venv/Scripts/activate   # Git Bash
pip install -r requirements.txt
python scripts/seed_db.py        # seed demo data (first time only)
uvicorn app.main:app --reload    # :8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev                      # :5173
```

## Using real data

Drop a CSV/XLSX on the **Data & Export** page (or `POST /api/ingest`). Columns:
`work_name`, `sanction_amount` (required), plus optional `category`, `district`,
`state`, `mp_name`, `constituency_name`, `vendor_name`, `status`,
`sanctioned_date`, `expenditure_amount`, `expenditure_date`, `invoice_no`,
`uc_amount`, `uc_date`, `uc_no`. A template lives at
`backend/data/raw/sample_mplad_upload.csv`.

## Folder structure

```
├── backend/
│   ├── app/
│   │   ├── api/           # REST routes + WebSocket alert feed
│   │   ├── core/          # configuration
│   │   ├── detection/     # rules, stats/ML, graph, engine, alerts
│   │   ├── ingestion/     # normalizer + synthetic seed generator
│   │   ├── database.py    # SQLAlchemy engine/session
│   │   ├── models.py      # ORM models
│   │   └── schemas.py     # Pydantic response models
│   ├── data/raw/          # datasets (gitignored) + sample template
│   ├── scripts/           # seed_db.py
│   ├── tests/             # pytest suite
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/         # Overview, Works, Alerts, Data & Export
│       ├── components/    # Heatmap, etc.
│       └── services/      # typed API client + WebSocket
├── run.sh                 # one-command dev runner
└── README.md
```

## API surface

| Endpoint | Purpose |
| --- | --- |
| `POST /api/ingest` | Upload CSV/XLSX, normalize, store, score |
| `POST /api/detect` | Re-run detection over all works |
| `GET /api/risk-scores` | Dashboard overview + Benford summary |
| `GET /api/works` / `GET /api/works/{id}` | List + drill-down with reasoning trace |
| `GET /api/alerts` | Alert queue (open / verified) |
| `POST /api/alerts/{id}/verify` | Mark true/false positive with note |
| `GET /api/export` | CSV fraud report |
| `WS /api/ws/alerts` | Live alert feed (dashboard) |

## Tests

```bash
cd backend
python -m pytest tests/ -q
```