# MPLAD Fraud Detection — Complete Program Explanation (Master Prompt)

> **Purpose of this document:** a single, self-contained, deep-detail explanation of the entire
> program built for **Smart India Hackathon 2026 · Problem SIH26102 (MoSPI — AI-powered Fraud
> Detection in MPLAD Scheme)**. Use it as a handoff to a new developer, an AI assistant, or a judge
> walkthrough. Everything below was verified against the actual code and running database
> (44,466 works) unless explicitly labelled as an honest limitation.

---

## 1. What the program is

A **full-stack, AI-assisted fraud-detection and decision-support system** for the Members of
Parliament Local Area Development Scheme (MPLADS). Investigators upload (or are handed) work-level
MPLAD records; the system then:

1. **Cleans and normalizes** the file (any column naming, ₹ formatting, dates).
2. **Scores every work 0–100** by combining deterministic domain rules, statistical tests,
   an unsupervised Isolation-Forest model, and vendor-network analysis.
3. **Produces an explainable reasoning trace** for every flag ("why was this raised", with the
   comparison baseline and supporting numbers) — never a bare ML number.
4. **Creates risk alerts** with an investigation lifecycle, pushes them live over a WebSocket,
   and optionally to a Slack/Twilio-compatible webhook.
5. **Shows everything in a dashboard** (React) with KPIs, charts, a district heatmap, a
   searchable works list with per-work evidence trails, an alert review workflow, and a
   "Fraud Demo" lab that proves the detectors catch planted anomalies in an isolated sandbox.

**Core ethical framing (baked into the UI, API, and docs):** every output is a
*"potential anomaly requiring investigation"* — never "confirmed fraud". Missing data lowers a
separate data-quality score; it never raises the fraud score.

### Tech stack
| Layer | Technology |
|---|---|
| Backend | Python 3.12 · FastAPI · SQLAlchemy 2.0 ORM · Pydantic |
| Database | SQLite file (`backend/mplad.db`) — fully offline, zero external services |
| ML | scikit-learn (Isolation Forest) · NumPy · joblib (saved model) · rapidfuzz (duplicate detection) · networkx (collusion graph) |
| Frontend | React 18 + TypeScript · Vite · Recharts (charts) · plain CSS (mobile-responsive, no UI framework) |
| Realtime | WebSocket alert feed (`/api/ws/alerts`) |
| Notifications | Optional `ALERT_WEBHOOK_URL` (Slack/Twilio-compatible) — **disabled by default, runs 100% offline** |
| Files | CSV/XLSX upload + CSV export (streaming) |

### Repository layout (root: `F:\SIH Project`)
```
backend/
  app/
    main.py                 # FastAPI entrypoint (CORS, lifespan → init_db)
    database.py             # SQLAlchemy engine/session, SQLite path
    models.py               # ORM: mps, constituencies, vendors, works, sanctions,
                            #      expenditures, utilization_certificates, risk_scores, alerts
    schemas.py              # Pydantic response models
    api/routes.py           # All REST endpoints + WebSocket feed (single router)
    core/config.py          # env-driven settings (dotenv loaded from backend/.env)
    detection/
      rules.py              # Tier 1: 14 deterministic domain rules + audit catalogue
      stats.py              # Benford's law, robust Z-scores, Isolation Forest helpers
      graph.py              # Vendor concentration / exclusivity / collusion communities
      quality.py            # Data-quality score (separate from fraud risk)
      alerts.py             # WebSocket connection manager + webhook sender
      engine.py             # Orchestrator: 2-tier detection → 0–100 score → persist → notify
    ingestion/
      normalizer.py         # CSV/XLSX parser with column aliases + ₹/date/name cleaning
      seed.py               # Idempotent synthetic demo dataset (438 works, planted patterns)
  scripts/
    seed_db.py              # CLI: seed + run detection
    run_detection.py        # CLI: re-score the live DB
    import_real_data.py     # Maps the official eSAKSHI CSV into the full schema
    export_demo_fraud_csv.py# Builds the 10 fraud-demo scenario CSVs (+ scenarios.json)
    run_sih_validation.py   # Reproduces the full 23-check SIH validation suite
    build_ml_pipeline.py    # Offline research pipeline: features → 70/15/15 chronological split
                            #   → IForest (train only) → contamination tuned on validation
    evaluate_ml_model.py    # Loads saved model, evaluates the held-out TEST set only
    plot_test_results.py    # Charts for the evaluation reports
  tests/                    # pytest: test_health, test_detection, test_sih_validation (9 tests)
  data/
    raw/demo_fraud/         # scenario CSVs + scenarios.json (generated)
    processed/              # train.csv / validation.csv / test.csv / anomaly_scores_full.csv / feature_meta.json
    models/                 # iforest_mplad.joblib (trained bundle + refs + cutoff)
  reports/                  # test_results.{json,csv}, anomaly_examples.json, *.png charts
  SIH_VALIDATION_REPORT.md  # 23/23 checks — the SIH evidence report
  mplad.db                  # The live SQLite database (44,466 works)
frontend/
  src/
    App.tsx                 # Shell: tabs, API pill, global notice-popup stack
    styles.css              # Dark dashboard theme + mobile-responsive cascade
    pages/                  # OverviewPage, WorksPage, AlertsPage, DemoPage, ExportPage
    components/Heatmap.tsx  # District × avg-risk heatmap
    services/api.ts         # Typed fetch client + notice bus
  vite.config.ts            # Proxy /api → :8000, host: true (LAN/phone access)
mplads_completed_works_2026-09-04.csv   # The official eSAKSHI export the user uploaded (44,028 rows)
```

---

## 2. The data — how much is REAL vs FAKE

| Source tag | Rows | What it is |
|---|---|---|
| **`esakshi_export`** | **44,028** | **REAL** — the official eSAKSHI MPLADS *completed works* export uploaded by the user: `mplads_completed_works_2026-09-04.csv` (~11.7 MB) |
| **`mock_seed`** | **438** | **FAKE by design** — synthetic demo rows generated by `backend/app/ingestion/seed.py`, each carrying deliberately planted fraud patterns so the vendor/timing/UC rules have something demonstrable to catch |
| **Total** | **44,466** | 98.8% real · 1.2% synthetic |

Every work row records `source` + `source_record_id`, so the layers are **fully separable** at any
time (`DELETE FROM works WHERE source='mock_seed'`).

### The real CSV: 44,028 rows × 12 columns
`Work ID, Work Description, Category, MP Name, Constituency, State, House (LS/RS), Final Amount (₹),
Completed Date, Has Images (Y/N), Average Rating (0–5), IDA`.

**Critical honest limitation (why the 438 synthetic rows exist):** the official *completed-works*
export does **not** carry sanction dates, vendor names, expenditure records, utilization
certificates, or allocation figures. Rules that need those fields (split-tender timing, ghost work,
vendor collusion/concentration, missing-UC, allocation-vs-cap) would be **dormant on real data
alone**. The 438 mock rows provide dated, vendor-attributed works so every detector demonstrably
fires. Statistical norms and the ML fit use **real data only** (mock excluded — verified:
2,200/44,028 = 5.00% anomalies with zero mock in the fit).

---

## 3. How a record flows through the system

```
  CSV/XLSX upload  or  seed  or  eSAKSHI import
        │
        ▼
  ┌─────────────────────────────┐
  │ INGESTION (normalizer.py)   │  column aliases (work desc, final amount ₹…),
  │ parse → clean → validate    │  ₹-string→float, date parsing, name trimming,
  └─────────────────────────────┘  category/status inference
        │ normalized dicts
        ▼
  ┌─────────────────────────────┐
  │ store_records (routes.py)   │  auto-creates MPs, constituencies, vendors;
  │ ORM persist                 │  writes works + sanctions (+ expenditures, UCs
  └─────────────────────────────┘  when the file carries them)
        │
        ▼  run_detection(engine.py) — on the whole population, every run
  ┌──────────────────────────────────────────────┐
  │ TIER 1 · rules.py · every work               │ 14 deterministic rules
  │ TIER 2 · stats.py + IsolationForest + graph  │ Benford χ² · robust Z-scores ·
  │           + ML explanations                  │ IForest(8 features) · vendor graph
  └──────────────────────────────────────────────┘
        │ combined flag list per work {code, severity, reason, evidence}
        ▼
  score = Σ severity weights (high 35 · med 20 · low 10), capped at 100
  tier  = high ≥ 70 · medium 30–69 · low < 30
        │
        ▼  persist  (bulk: RiskScore table wiped; open alerts recreated; settled
        │            alerts under review/cleared/escalated are PRESERVED)
        ▼
  risk_scores table + alerts table (with full reasoning trace)
        ▼
  Notify: WebSocket broadcast → dashboard "● live feed" · webhook (optional)
        │
        ▼
  UI — Overview / Works / Alerts / Fraud Demo / Data & Export
```

---

## 4. Database schema (`app/models.py`)

- **mps** — name, state, party. **constituencies** — name, state, district, mp_id.
- **vendors** — unique name.
- **works** — work_name, description, category, district, state, status (recommended →
  sanctioned → executed → uc_submitted → completed), sanction_amount, sanctioned_date, mp_id,
  constituency_id, risk_score, risk_tier, data_quality_score, **source**, **source_record_id**.
- **sanctions / expenditures / utilization_certificates** — financial trail per work
  (amount, date, order/invoice/UC numbers, optional vendor link).
- **risk_scores** — one row per work (unique): score, tier, **flags JSON** (the full
  `[{code, severity, reason, evidence}]` trace), model_version, computed_at.
- **alerts** — created for high/medium works: score, tier, flags (codes), reasons (text),
  **status lifecycle** `open → under_review → cleared/escalated` (or reopened),
  **history JSON trail** `[{from, to, note, by, at}]`, note, verified_at.

---

## 5. Detection engine — the heart (`app/detection/`)

### Tier 1 — deterministic rules (`rules.py`), recalibrated per run on the loaded data
The catalogue (also served at `GET /api/rules` for auditability) — **14 documented checks**:

| code | meaning | severity | kind |
|---|---|---|---|
| `duplicate_work` | identical / near-identical names under same MP+constituency with matching amounts; rare repeats flagged, large identical clusters = declared scheme batches | high | consistency |
| `inflated_sanction` | amount exceeds the category's **calibrated 99th-percentile norm** | high | statistical |
| `expenditure_gt_sanction` | total expenditure exceeds sanction (+5% margin) | high | consistency |
| `missing_uc` | executed/completed work with no utilization certificate | medium | documentation |
| `split_tender` | amount just below a procurement threshold **and that band is rare (≤2%)** in the population — adaptive, so legitimate ₹5L/₹10L cap clustering isn't flagged | high | statistical |
| `ghost_work` | sanctioned >18 months ago, zero expenditure | high | consistency |
| `fy_end_sanction` | sanctioned Mar 25–31 (fiscal-year end) | low | temporal |
| `benford_deviation` | dataset's leading digits deviate from Benford's law; this amount's digit is over-represented | low | statistical |
| `zscore_outlier` | robust z-score outlier vs its category | medium | statistical |
| `ml_anomaly` | Isolation Forest flags the feature pattern | medium | ml |
| `vendor_concentration` | one vendor holds a large share of an MP's spend | medium | network |
| `vendor_exclusivity` | a vendor runs almost all its works for one MP (≥5 works) | high | network |
| `collusion_network` | work sits in a small dense vendor network shared across MPs (greedy-modularity communities) | high | network |
| `allocation_utilization` | an MP's sanctioned works in one FY total more than the statutory allocation (default ₹5 Cr, override via `MP_ALLOCATION_PER_FY`); **needs sanctioned dates** | medium | financial |

**Calibration strategy (this is what makes it work on real data):** category norms are the
*99th percentile of sanctioned amounts per category* computed from the loaded population (static
scheme norms only fall back for tiny categories); split-tender bands activate only when sitting
just under a threshold is rare (`MAX_BAND_FRACTION = 0.02`); duplicate matching uses
token-sorted rapidfuzz similarity **≥ 95** with cluster cap 5 (looser bars flood the queue with
legitimate template repeats in real MPLADS data).

### Tier 2 — statistics, ML, network (`stats.py`, `graph.py`, `engine.py`)
- **Benford's law** — χ² test on first digits of sanctioned amounts across the population.
- **Robust Z-score outliers** — per category; flags amount with z against category mean/std.
- **Isolation Forest (live engine version)** — 8 engineered features per work
  (`log_amount, cat_pct, const_pct, mp_share, exp_ratio, n_expenditures, days_since_sanction,
  has_uc`), `contamination=0.05`, fitted fresh on **whatever population is loaded** at every run.
  Each ML hit gets a **plain-English explanation** built from its largest feature deviations
  ("sanction ₹X is ~Y× the median for 'Z'"; "top k% of its category"; "accounts for n% of the
  MP's total sanctioned value"…), so no alert is an unexplained model output.
- **Graph layer** — vendor concentration share per MP, single-MP vendor exclusivity, and
  collusive community detection on the vendor↔work↔MP graph.

### Scoring & persistence (`engine.py`)
- Severity weights: **high = 35, medium = 20, low = 10** → sum → cap 100. Tiers: **high ≥ 70,
  medium 30–69, low < 30**. Alerts are created for high + medium.
- **Scale engineering:** bulk `DELETE` of risk scores / open alerts (single statements, not
  per-work deletes — necessary at 44k+ works), `selectinload` eager loading, `yield_per` batching.
- **Reviewer state survives re-runs:** only `open` alerts are wiped and recreated; alerts under
  review / cleared / escalated / verified keep their history and status.
- Full re-run on 44,466 works ≈ 40 s; results: 3,516 alerts (580 high · 2,936 medium), of which
  ~all vendor/timing/UC alerts come from the dated mock rows (real export lacks those fields).

### Notifications (`alerts.py`)
WebSocket `ConnectionManager` (live feed) + optional webhook per high-risk alert
(`ALERT_WEBHOOK_URL`, Slack/Twilio-compatible). With no env key set, **the system is 100% local,
offline, zero external calls** — confirmed in the audit.

---

## 6. API surface (`app/api/routes.py`, all under `/api`)

| Endpoint | Purpose |
|---|---|
| `GET /health` | liveness |
| `GET /info` | scoring semantics, tiers, honest framing, data-source tags |
| `GET /rules` | the 14-rule audit catalogue |
| `GET /risk-scores` | Overview: totals, sanctioned ₹, alerts, avg risk/quality, tier/state/district aggregations, Benford result, top-10 risky, last-run stamp |
| `GET /works` | list + search `q`, filters `tier`/`state`, pagination |
| `GET /works/{id}` | detail: sanctions, expenditures, UCs, data-quality issues, risk flags, open alert |
| `GET /alerts` | list, filter by status, pagination |
| `POST /alerts/{id}/review` | lifecycle transition with note/by → **history trail** |
| `POST /alerts/{id}/verify` | legacy verdict (tp→escalated, fp→cleared) |
| `POST /detect` | re-run full detection, broadcast results |
| `POST /ingest` | upload CSV/XLSX → normalize → store → re-detect |
| `POST /seed` | idempotent demo seed |
| `GET /demo-fraud/scenarios` | list the demo scenario catalogue |
| `POST /demo-fraud` / `POST /demo-fraud/{id}` | run a scenario in a **throwaway temp SQLite DB** (main DB untouched) |
| `GET /export` | streaming CSV of all works + scores + flags (8 MB) |
| `WS /ws/alerts` | live alert feed |

---

## 7. The offline ML research pipeline (the "train the model" work)

Separate from the live engine's per-run fit, a rigorous, reproducible ML pipeline was built and
run against the real 44,028-row CSV — this is the part with an actual train/validation/test split:

**`backend/scripts/build_ml_pipeline.py`**
1. **Clean:** drop `Average Rating` (4/44,028 values), drop the single degenerate category row,
   fill 85 null descriptions + 5 null categories, verify unique Work IDs, positive amounts,
   100% parseable `Completed Date` → 44,027 rows.
2. **Engineer 22 features** (no raw columns fed to the model):
   - *Amount shape (7):* `log_amount`, `amount_cat_z`, `amount_cat_ratio`, `amount_cat_pctile`,
     `round1e5`, `round1e4`, `first_digit` (Benford digit).
   - *Concentration (7):* per-MP and per-constituency counts/values/shares, IDA count.
   - *Flags (2):* `is_loksabha`, `has_images`. *Description (2):* `desc_words`, `desc_chars`.
   - *Timing (4):* `month`, `is_fy_end_month`, `recency_days`.
   - **No leakage:** all reference stats computed on train only, then applied outward.
3. **Chronological split** (date column proven reliable): train 30,673 (69.7%) → validation
   6,711 (15.3%) → test 6,643 (15.1%), `random_state`-seeded everywhere.
4. **Isolation Forest trained on TRAIN only**; contamination tuned on VALIDATION
   (margin-based selection across candidates → **1.0%**) with cutoff **84.58/100**.
5. **Saves:** `data/processed/train|validation|test.csv` (raw + 22 features + `anomaly_score_0100`
   + `is_anomaly`), `anomaly_scores_full.csv` (0–100 for all 44,027), `feature_meta.json`,
   and `data/models/iforest_mplad.joblib` (model + reference stats + cutoff bundle).

**`backend/scripts/evaluate_ml_model.py`** — evaluates the **held-out TEST set only**
(6,643 rows, **no `.fit()` anywhere**): 40 anomalies (0.60%), mean score 29.1, median 24.9,
range 2.4–100, top-20 risk records with contributing features and rule evidence.
Reports `reports/test_results.json`, `test_results.csv`, `anomaly_examples.json`.
**`backend/scripts/plot_test_results.py`** — `anomaly_score_distribution.png`,
`risk_level_distribution.png` (rendered with the sibling project's venv matplotlib).

**Honest ML framing (stated in the reports):** the official data has no confirmed-fraud labels,
so accuracy/precision/recall/F1/ROC-AUC are **not computed or claimed**; anomalies are
investigation candidates. No synthetic per-row benchmark matches this 22-feature schema, so no
synthetic PR-AUC/Top-K numbers are reported either.

---

## 8. Frontend — the five user-facing pages (`frontend/src/pages/`)

Shell (`App.tsx`): top bar (brand + API health pill), five tabs, and the **global notice stack** —
green result popups that slide in at the **top of the screen** after detection/demo runs, with
result chips (`hit ×count`), auto-dismiss, error-kind styling, and manual ×.

| Page | What the user can do |
|---|---|
| **Overview** | KPIs (44,466 works · ₹2,568.97 Cr sanctioned · 3,516 open alerts · avg risk 4.8 · avg quality 70), Benford-deviation warning banner (χ²/p), risk-tier + by-state charts (Recharts), district × avg-risk heatmap, the 14-rule catalogue with plain-language meanings, top-10 riskiest works, last-run stamp, **Re-run detection** button (~40 s, green popup on completion) |
| **Works** | all 44,466 works; live **search** (e.g. "solar" → 44,466 → 3,914 instantly); tier + 33-state dropdown filters; flag chips per row; **row click → evidence-trail detail panel** — work metadata, per-flag reasoning trace with evidence ("₹36.8M for 217 LED lights exceeds the 99th-percentile norm by 1,093%, z = 35.5, ML: ~122.7× category median"), quality % and issues, source chip |
| **Alerts** | "● Live feed" WebSocket badge; status tabs with counts; per-alert full explainability; **investigation workflow** (Start review → Under review → Escalate/Clear/Reopen with notes) writing the status-history trail |
| **Fraud Demo** | 10 scenario cards (toolkit, single-pattern, mixed 2–3 patterns) run server-side in a **throwaway DB**; results: green popup with red-flag counts, planted→detected **✓ CAUGHT matrix**, per-rule breakdown, worst offenders; main DB never touched (verified — counts identical before/after) |
| **Data & Export** | Download full-risk CSV (8 MB), upload CSV/XLSX for ingestion, idempotent demo-seed button |

**Mobile compatibility (added pass):** `styles.css` responsive cascade (820/760/640/560/400 px) —
scrollable pill nav and tabs, tables scroll inside their cards, the works list collapses to
WORK/AMOUNT/SCORE/TIER on phones, buttons stack full-width, compact phone typography;
`index.html` theme-color + iOS meta + `viewport-fit=cover`; `vite.config.ts` `host: true`
→ phones on the same Wi-Fi open `http://<pc-lan-ip>:5173` (backend stays bound to localhost).

---

## 9. Validation & testing story (the SIH evidence)

- **pytest — 9/9 passing:** `test_health`, `test_detection`, and `test_sih_validation.py`
  (5 controlled cases with planted ground truth: normal work → no alert; 10×-median cost →
  `inflated_sanction`+`zscore_outlier`; near-identical pair → `duplicate_work`; vendor owning
  >50% of an MP's spend → concentration+exclusivity; MP sanctioned ₹11 Cr vs ₹5 Cr cap →
  `allocation_utilization` on the over-cap MP while the control MP stays clean).
- **`backend/SIH_VALIDATION_REPORT.md` — 23/23 checks PASS**, reproducible via
  `python scripts/run_sih_validation.py`: technical (servers, DB, 44,466 works, detection
  completes, dashboard, pytest), data audit (exact real/mock counts, nulls, dupes, provenance),
  controlled anomaly tests, ML-on-official-data report (2,200/44,028 = 5.00% anomalies), and
  demo validation (every alert shows score + why + baseline + rule + evidence).

---

## 10. How to run it (exact commands)

```bash
# Terminal 1 — backend  (from F:\SIH Project\backend)
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
#   → API + docs: http://localhost:8000/docs · health: /api/health

# Terminal 2 — frontend  (from F:\SIH Project\frontend)
npm run dev
#   → dashboard: http://localhost:5173  · on same Wi-Fi: http://<pc-lan-ip>:5173
```

One-time / maintenance scripts (`backend/`): `python scripts/seed_db.py` (seed demo),
`python scripts/run_detection.py` (re-score), `python scripts/import_real_data.py` (re-import the
CSV), `python scripts/build_ml_pipeline.py` + `evaluate_ml_model.py` + `plot_test_results.py`
(the offline ML artifacts), `python scripts/run_sih_validation.py` (the full SIH suite).

Environment is optional for core use (`backend/.env.example`): `DATABASE_URL`,
`CORS_ORIGINS`, `ALERT_WEBHOOK_URL`, `HIGH_TIER_THRESHOLD=70`, `MEDIUM_TIER_THRESHOLD=30`,
`MP_ALLOCATION_PER_FY=50000000`. Defaults make everything run locally with no configuration.

---

## 11. Known limitations (honest, on purpose)

1. The official export has **no sanction dates / vendors / expenditures / UCs / allocations** →
   timing, vendor, UC and allocation rules are dormant on real rows and demonstrable only on the
   438 synthetic works (whose provenance is explicit). The rules activate the moment those fields
   are supplied (e.g. via a fuller eSAKSHI export or manual upload).
2. No confirmed-fraud labels exist → **no accuracy/precision/recall claims** anywhere; the system
   ranks *investigation priority*.
3. Duplicate detection deliberately ignores loose template variants ("CC Road" vs
   "Cement Concrete Road") — a documented precision-vs-recall trade-off calibrated on the real
   population.
4. Overview aggregates recompute per request (~16 s on 44k rows); a natural optimization is
   caching/precomputed summary tables.
5. The sibling repository (`F:\Smart-India-Hackathon--2026-main`) was reviewed during
   development; its best ideas were ported in (data-quality score separated from fraud risk,
   record provenance, alert lifecycle with history, auditable rule catalogue, honest framing).

---

## 12. Current live state (last verified run)

- **44,466 works** in `backend/mplad.db` — 44,028 real (`esakshi_export`) + 438 mock (`mock_seed`)
- **3,516 open alerts** (580 high · 2,936 medium) · 663 MPs · all works scored, 0 unscored
- Detection re-run ≈ 40 s on the full population · pytest 9/9 · SIH validation 23/23 PASS
- Offline ML artifacts: 22-feature model fitted on 30,673 train rows, contamination 1.0%,
  cutoff 84.58, held-out test 40/6,643 (0.60%) flagged — full numbers in `backend/reports/`
