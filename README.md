<div align="center">
  <img src=".github/assets/banner.png" alt="MPLADS Watch banner" width="100%" />
</div>

<h1 align="center">MPLADS Watch</h1>

<p align="center"><b>Risk review for public works, not a verdict.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/ML-Isolation%20Forest-F7931E?logo=scikitlearn&logoColor=white" alt="scikit-learn" />
  <img src="https://img.shields.io/badge/SIH-26102-3B82F6" alt="SIH 26102" />
</p>

<p align="center">
  <a href="#how-scoring-works">Scoring</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api">API</a> ·
  <a href="#notes">Notes</a>
</p>

---

An anomaly and fraud review dashboard for the MPLAD Scheme. Team **Hacker Lobby**, problem statement **SIH 26102**.

Every sanctioned work gets a score from 0 to 100. A high score means the work needs a look first. It does not prove fraud. The backend says this in its own `/api/info` and `/api/rules` responses.

## At a glance

| | |
|---|---|
| **Type** | Review dashboard + detection API |
| **Frontend** | React 19, TypeScript, Vite, Tailwind 4, Recharts |
| **Backend** | FastAPI, SQLAlchemy, Pydantic |
| **Detection** | pandas, numpy, scikit-learn, networkx, rapidfuzz |
| **Data** | SQLite by default, PostgreSQL with `DATABASE_URL` |

## How scoring works

```mermaid
flowchart LR
    A[Works data<br/>CSV / XLSX] --> B[Rules engine<br/>spend, dates, vendors]
    A --> C[Stats + graph<br/>duplicates, rings]
    A --> D[Isolation Forest]
    B --> E[Risk score 0-100]
    C --> E
    D --> E
    E --> F{Tier}
    F -->|70+| G[High]
    F -->|30-69| H[Medium]
    F -->|<30| I[Low]
    G --> J[Alert queue]
```

Tiers are fixed in `app/core/config.py`: high at 70 and above, medium from 30 to 69, low below 30. Every alert change is kept in a history list with time, note and author.

## Screens

Nine screens: Landing, Login, Dashboard, Workflow, ProjectDetail, Verification, Alerts, Analytics, AdminSettings.

Number keys `1` to `9` switch screens. Two roles exist, `admin` and `viewer`; a viewer cannot open the admin screen.

## Quick start

**Frontend**

```bash
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to `http://127.0.0.1:8000`, so start the backend too for live data.

Other scripts: `npm run build`, `npm run preview`, `npm run lint` (oxlint).

**Backend**

```bash
cd "SIH Project/backend"
python -m venv .venv
source .venv/Scripts/activate      # Git Bash on Windows
pip install -r requirements.txt
cp .env.example .env
python scripts/seed_db.py          # demo data, first run only
uvicorn app.main:app --reload      # http://localhost:8000
```

- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/health

`npm run server` also starts uvicorn, but it calls `.venv\Scripts\python.exe`, so it is Windows only.

## Configuration

| Name | Default | Use |
|---|---|---|
| `APP_NAME` | `MPLAD Fraud Detection API` | Service name |
| `ENVIRONMENT` | `development` | Runtime label |
| `DATABASE_URL` | SQLite in `backend/` | SQLAlchemy URL |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed browser origins |
| `ALERT_WEBHOOK_URL` | empty | Optional Slack-style webhook for high-risk alerts |

## API

All routes are under `/api`.

| Route | Method | Purpose |
|---|---|---|
| `/health` | GET | Liveness |
| `/info` | GET | Model version, tiers, scoring meaning |
| `/rules` | GET | Catalogue of every detection rule |
| `/detect` | POST | Re-run detection on the whole database |
| `/seed` | POST | Add synthetic demo data, idempotent |
| `/ingest` | POST | Upload CSV/XLSX of works, then run detection |
| `/demo-fraud/scenarios` | GET | List bundled demo files |
| `/demo-fraud/{scenario_id}` | POST | Score one demo file in a throwaway database |
| `/demo-fraud` | POST | Run the combined demo file |
| `/risk-scores` | GET | Totals, tiers, states, districts, Benford result |
| `/stats/analytics` | GET | Money-flow, state, MP, vendor and flag aggregates |
| `/works` | GET | Paged works, filters: tier, state, q |
| `/works/{id}` | GET | One work with sanctions, spending, UCs, risk, alert |
| `/alerts` | GET | Paged alerts, filters: status, tier, state, q |
| `/alerts/{id}/review` | POST | Move to under_review, cleared, escalated or open |
| `/alerts/{id}/verify` | POST | Older verdict route: tp → escalated, fp → cleared |
| `/export` | GET | CSV report of all works |
| `/ws/alerts` | WebSocket | Live alert feed |

## Project structure

```text
.                                  Vite + React frontend
  src/
    views/                         nine screens
    components/                    header, sidebar, map, gauge, doc viewers
    services/api.ts                REST, WebSocket, demo fallback
    data/mockData.ts               sample data used when the API is down
SIH Project/
  backend/                         FastAPI service
    app/api/routes.py              REST routes and /ws/alerts
    app/detection/                 rules, stats, graph, engine, alerts
    app/ingestion/                 CSV/XLSX normalizer and demo seed
    app/models.py                  SQLAlchemy models
    scripts/                       seed, ingest, ML build, validation
    tests/                         pytest suite
  run.sh                           start both parts
```

## Tests

```bash
cd "SIH Project/backend"
python -m pytest tests/ -q
```

## Notes

- If the API does not answer, the dashboard, alerts and charts fall back to `src/data/mockData.ts` and the console shows a warning. The UI can look populated with no backend. Check for that warning before you trust what you see.
- The backend reads `SIH Project/backend/mplad.db`. The `mplad.db` at the repo root is a separate copy the backend never opens.
- `.tmp/` holds small saved API error responses. They are artifacts, not app data.
- Demo CSV files and the trained model (`backend/data/models/iforest_mplad.joblib`) are required for the demo-fraud routes. Run `scripts/export_demo_fraud_csv.py` first.
- Map pins and thumbnails use sample coordinates and a placeholder image when a record has no image.
- Validation notes and numbers are in `backend/SIH_VALIDATION_REPORT.md`.
