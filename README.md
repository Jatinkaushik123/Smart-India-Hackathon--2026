# MPLADS Watch — Smart India Hackathon 2026

An anomaly and fraud review dashboard for the MPLAD Scheme. Team **Hacker Lobby**,
problem statement **SIH 26102**.

The system scores each sanctioned work from 0 to 100. A high score means the work
needs a look first. It does not prove fraud. The backend says this in its own
`/api/info` and `/api/rules` responses.

## Repo layout

```
.                                  Vite + React frontend (9 screens)
  src/
    views/                         Landing, Login, Dashboard, Workflow,
                                   ProjectDetail, Verification, Alerts,
                                   Analytics, AdminSettings
    components/                    Header, Sidebar, ScreenSwitcher, modals,
                                   India risk map, risk gauge, doc viewers
    services/api.ts                REST client, WebSocket client, demo fallback
    data/mockData.ts               Sample data used when the API is down
  public/                          Images and the India map assets
SIH Project/
  backend/                         FastAPI service
    app/api/routes.py              REST routes and /ws/alerts
    app/detection/                 rules, stats, graph, engine, alerts
    app/ingestion/                 CSV/XLSX normalizer and demo seed
    app/models.py                  SQLAlchemy models
    scripts/                       Seed, ingest, ML build and validation scripts
    tests/                         pytest suite
  README.md                        Backend notes
  PROJECT_MASTER_EXPLANATION.md    Full project write-up
  run.sh                           Helper to start both parts
  mplads_completed_works_2026-09-04.csv  Sample data
mplad.db                           Stray SQLite copy (see Notes)
```

## Tech stack

| Layer | Used here |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, lucide-react, recharts |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Detection | pandas, numpy, scikit-learn (Isolation Forest), networkx, rapidfuzz |
| Data | SQLite by default, PostgreSQL if you set `DATABASE_URL` |
| Tests | pytest (backend) |

## Run the frontend

```bash
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to
`http://127.0.0.1:8000`, so start the backend too for live data.

Other scripts: `npm run build`, `npm run preview`, `npm run lint` (oxlint).

The app has a screen switcher at the top and number keys 1 to 9 jump between
screens. Two points of view exist: `admin` and `viewer`. The viewer cannot open
the admin screen.

If the API does not answer, the dashboard, alert list and charts fall back to
`src/data/mockData.ts`, and the console shows a warning. So the UI can look
populated with no backend running. Check for the fallback warning before you
trust what you see.

## Run the backend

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

`npm run server` in the root package also starts uvicorn, but it calls
`.venv\Scripts\python.exe`, so that script is Windows only.

### Environment

| Name | Default | Use |
| --- | --- | --- |
| `APP_NAME` | `MPLAD Fraud Detection API` | Service name |
| `ENVIRONMENT` | `development` | Runtime label |
| `DATABASE_URL` | `sqlite:///.../backend/mplad.db` | SQLAlchemy URL |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed browser origins |
| `ALERT_WEBHOOK_URL` | empty | Optional Slack-style webhook for high-risk alerts |

Risk tiers are fixed in `app/core/config.py`: high at 70 and above, medium from
30 to 69, low below 30.

## API routes

All routes are under `/api`.

| Route | Method | Purpose |
| --- | --- | --- |
| `/health` | GET | Liveness check |
| `/info` | GET | Model version, tiers, scoring meaning |
| `/rules` | GET | Catalogue of every detection rule |
| `/detect` | POST | Re-run detection on the whole database |
| `/seed` | POST | Add the synthetic demo data, idempotent |
| `/ingest` | POST | Upload a CSV or XLSX of works, then run detection |
| `/demo-fraud/scenarios` | GET | List bundled fraud demo files |
| `/demo-fraud/{scenario_id}` | POST | Score one demo file in a throwaway database |
| `/demo-fraud` | POST | Run the combined demo file |
| `/risk-scores` | GET | Overview totals, tiers, states, districts, Benford result |
| `/stats/analytics` | GET | Money-flow, state, MP, vendor and flag aggregates |
| `/works` | GET | Paged works, filters: tier, state, q |
| `/works/{id}` | GET | One work with sanctions, spending, UCs, risk, alert |
| `/alerts` | GET | Paged alerts, filters: status, tier, state, q |
| `/alerts/{id}/review` | POST | Move an alert to under_review, cleared, escalated or open |
| `/alerts/{id}/verify` | POST | Older verdict route: tp to escalated, fp to cleared |
| `/export` | GET | CSV report of all works |
| `/ws/alerts` | WebSocket | Live alert feed |

Alert changes are kept in a history list with time, note and author.

## Data and demo files

- `scripts/seed_db.py` and `POST /api/seed` add synthetic works with planted
  fraud patterns. Existing data is not removed.
- `scripts/export_demo_fraud_csv.py` writes the demo scenario CSVs and
  `scenarios.json` under `data/raw/demo_fraud/`.
- `scripts/import_real_data.py` and `scripts/build_ml_pipeline.py` handle the
  eSAKSHI export and the Isolation Forest model. The trained model is
  `backend/data/models/iforest_mplad.joblib`.
- `backend/SIH_VALIDATION_REPORT.md` holds the validation notes and numbers.

## Tests

```bash
cd "SIH Project/backend"
python -m pytest tests/ -q
```

## Notes

- The backend reads its database from `SIH Project/backend/mplad.db` by default.
  The `mplad.db` in the repo root is a separate copy, and the backend never opens
  it. Delete it or ignore it.
- `.tmp/` at the root holds small saved API error responses, for example a
  rejected `limit=4000` query. They are artifacts, not app data.
- The India map pins and thumbnails in the frontend use sample coordinates and a
  placeholder image when the backend record has no image.
- Demo CSV files and the model file are required for the demo-fraud routes. Run
  the export script before you use those routes.
