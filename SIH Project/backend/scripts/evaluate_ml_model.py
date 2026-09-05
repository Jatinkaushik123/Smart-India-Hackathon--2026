"""Evaluate the SAVED Isolation Forest model on the held-out TEST partition only.

Rigor rules:
  * The model is LOADED, never re-trained (no .fit() anywhere in this script).
  * Test features are REGENERATED from the raw CSV using the exact same cleaning /
    feature-engineering code as training (imported from build_ml_pipeline) and the
    reference statistics stored inside the saved model bundle -> proof of no leakage
    and no drift. Regenerated values are verified against data/processed/test.csv.
  * Schema is validated: regenerated test features must match the 22 training features
    stored in the bundle and the train.csv schema.
  * The 0-100 scale and the cutoff were fixed at training time (bundle); classification
    re-uses the training cutoff. Only predictions are computed here.
  * No accuracy/precision/recall/F1/ROC claims: the test CSV carries NO confirmed-fraud
    labels, so classification accuracy cannot be measured.

Outputs (backend/reports/):
  test_results.json      metrics + score distribution + risk-band counts
  test_results.csv       every test row: work_id, score, risk level, is_anomaly
  anomaly_examples.json  TOP-20 highest-risk rows with feature values + rule flags
  (charts generated separately by plot_test_results.py)

Usage:
    python scripts/evaluate_ml_model.py
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))  # import build_ml_pipeline helpers

import joblib
import build_ml_pipeline as bmp  # noqa: E402  (shared cleaning / feature code -> identical transforms)

BASE = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE / "data" / "models" / "iforest_mplad.joblib"
PROC = BASE / "data" / "processed"
RAW_CSV = bmp.CSV_DEFAULT
REPORTS = BASE / "reports"

# risk bands anchored to the training-chosen cutoff (84.58) so classification == banding
def risk_level(score: float, cutoff: float) -> str:
    if score >= 95:
        return "Critical"
    if score >= cutoff:
        return "High"
    if score >= 50:
        return "Elevated"
    return "Low"


def rule_flags(row: pd.Series) -> list[dict]:
    """Rule-style inconsistency checks recomputed on CSV-carried fields only.
    Names mirror the app's rule catalogue; vendor/date-gated rules cannot fire here
    because the official export carries no vendor/sanction-date/expenditure columns."""
    flags: list[dict] = []
    if row["amount_cat_pctile"] >= 0.99:
        flags.append({
            "rule": "inflated_sanction",
            "evidence": f"amount above the 99th percentile of its category norm (train refs)",
            "value": f"{row['amount_cat_pctile']:.2%} pctile",
        })
    if abs(row["amount_cat_z"]) >= 3:
        flags.append({
            "rule": "zscore_outlier",
            "evidence": f"|z| = {abs(row['amount_cat_z']):.2f} >= 3 vs category distribution (train refs)",
            "value": f"z={row['amount_cat_z']:.2f}",
        })
    if row["round1e5"] == 1:
        flags.append({
            "rule": "round_amount_suspicion",
            "evidence": "final amount ends in exactly 5 zeros (whole-lakh figure)",
            "value": "1",
        })
    if row["mp_amount_share"] >= 0.5:
        flags.append({
            "rule": "mp_spend_concentration",
            "evidence": "this single work >= 50% of the MP's total sanctioned spend (train refs)",
            "value": f"{row['mp_amount_share']:.0%} of MP total",
        })
    if row["const_amount_share"] >= 0.5:
        flags.append({
            "rule": "constituency_spend_concentration",
            "evidence": "this single work >= 50% of the constituency's total spend (train refs)",
            "value": f"{row['const_amount_share']:.0%} of constituency total",
        })
    if row["is_fy_end_month"] == 1:
        flags.append({
            "rule": "fy_end_bunching",
            "evidence": "work completed in March (financial-year end)",
            "value": "month=3",
        })
    if row["has_images"] == 0:
        flags.append({
            "rule": "no_geo_evidence",
            "evidence": "no site image attached to the completed work",
            "value": "0",
        })
    return flags


def main() -> None:
    print("Loading SAVED model bundle (no training) ...")
    bundle = joblib.load(MODEL_PATH)
    model = bundle["model"]
    assert hasattr(model, "estimators_"), "model artifact is not fitted"
    refs = bundle["refs"]
    cutoff = float(bundle["cutoff0100"])
    train_features = list(bundle["features"])
    print(f"   model: IsolationForest (fitted) | cutoff = {cutoff:.2f} | features = {len(train_features)}")

    print("Loading stored splits (test.csv = held-out; train.csv = schema/scale reference) ...")
    stored_test = pd.read_csv(PROC / "test.csv")
    stored_train = pd.read_csv(PROC / "train.csv")
    assert len(stored_test) == 6643, f"expected 6,643 held-out test rows, got {len(stored_test)}"

    print("Regenerating TEST features from the raw CSV (identical code path as training) ...")
    df = bmp.load_and_clean(RAW_CSV)
    train, val, test_rows = bmp.chronological_split(df)
    assert len(test_rows) == len(stored_test), "rebuilt test partition size mismatch"
    Xte = bmp.build_features(test_rows, refs)  # refs come from the saved bundle (fitted on train)
    assert list(Xte.columns) == train_features, "feature drift vs saved bundle"

    # prove the rebuild matches the stored processed test file feature-for-feature
    for col in train_features:
        stored = stored_test[col].to_numpy(float)
        rebuilt = Xte[col].to_numpy(float)
        if not np.allclose(stored, rebuilt, atol=1e-6, equal_nan=True):
            raise SystemExit(f"SCHEMA/VALUE MISMATCH on feature {col!r} vs data/processed/test.csv")
    print(f"   OK - {len(Xte):,} regenerated rows, {len(train_features)} features, "
          "all values match data/processed/test.csv within 1e-6")

    print("Schema validation vs training schema ...")
    assert set(train_features) <= set(stored_test.columns), "test.csv misses training features"
    assert set(train_features) <= set(stored_train.columns), "train.csv schema drift"
    print(f"   PASS - test feature schema == training feature schema ({len(train_features)} features)")

    print("Generating anomaly scores with the SAVED model (predictions only) ...")
    # 0-100 scale normalisation range is recovered from TRAINING predictions (fixed at fit time)
    Xtr_stored = stored_train[train_features].to_numpy(float)
    lo = model.score_samples(Xtr_stored).min()
    hi = model.score_samples(Xtr_stored).max()
    Xte_n = Xte.to_numpy(float)
    s = model.score_samples(Xte_n)
    score0100 = np.clip(100 * (hi - s) / (hi - lo), 0, 100)

    # sanity: matches the anomaly_score_0100 column the pipeline stored
    stored_scores = stored_test["anomaly_score_0100"].to_numpy(float)
    assert np.allclose(score0100, stored_scores, atol=0.06), "re-scored values drift from stored file"
    print(f"   OK - re-scored values match data/processed/test.csv (atol 0.06)")

    is_anomaly = (score0100 >= cutoff).astype(int)
    risk = [risk_level(x, cutoff) for x in score0100]

    n = len(score0100)
    n_anom = int(is_anomaly.sum())
    n_norm = n - n_anom
    metrics = {
        "total_test_records": n,
        "anomalous": n_anom,
        "anomalous_pct": round(100 * n_anom / n, 2),
        "normal": n_norm,
        "score_min": round(float(score0100.min()), 2),
        "score_max": round(float(score0100.max()), 2),
        "score_mean": round(float(score0100.mean()), 2),
        "score_median": round(float(np.median(score0100)), 2),
        "cutoff_0100": round(cutoff, 2),
        "risk_bands": {
            band: int(sum(1 for r in risk if r == band))
            for band in ("Low", "Elevated", "High", "Critical")
        },
        "distribution_deciles": {},
    }
    edges = list(range(0, 100, 10)) + [101]
    for i in range(len(edges) - 1):
        key = f"{edges[i]}-{edges[i+1]-1 if edges[i+1] < 101 else 100}"
        metrics["distribution_deciles"][key] = int(
            ((score0100 >= edges[i]) & (score0100 < edges[i + 1])).sum()
        )

    # -------- top-20 high-risk rows --------
    order = np.argsort(-score0100)[:20]
    top20 = []
    for i in order:
        row = test_rows.iloc[i]
        feat = Xte.iloc[i]
        top20.append({
            "work_id": str(row["work_id"]),
            "description": str(row["description"])[:160],
            "category": str(row["category"]),
            "state": str(row["state"]),
            "mp": str(row["mp"]),
            "constituency": str(row["constituency"]),
            "amount_inr": round(float(row["amount"]), 2),
            "completed_date": str(row["completed_date"].date()),
            "anomaly_score_0100": round(float(score0100[i]), 2),
            "risk_level": risk_level(float(score0100[i]), cutoff),
            "is_anomaly": int(is_anomaly[i]),
            "feature_values": {
                "amount_cat_pctile": round(float(feat["amount_cat_pctile"]), 4),
                "amount_cat_z": round(float(feat["amount_cat_z"]), 2),
                "amount_vs_category_median_x": round(float(np.expm1(feat["amount_cat_ratio"])), 2),
                "mp_amount_share": round(float(feat["mp_amount_share"]), 4),
                "const_amount_share": round(float(feat["const_amount_share"]), 4),
                "mp_work_count": round(float(np.expm1(feat["mp_work_count"]))),
                "round_lakh_amount": int(feat["round1e5"]),
                "benford_first_digit": int(feat["first_digit"]),
                "recency_days": int(feat["recency_days"]),
                "has_images": int(feat["has_images"]),
            },
            "rule_checks": rule_flags(feat),
        })

    # -------- write reports --------
    REPORTS.mkdir(parents=True, exist_ok=True)
    summary = {
        "TEST STATUS": "PASSED",
        "model_file": str(MODEL_PATH),
        "features_used": train_features,
        "metrics": metrics,
        "top20_high_risk": top20,
        "method_note": (
            "The test evaluates anomaly patterns and score distributions. Without confirmed "
            "anomaly or fraud labels, classification accuracy cannot be measured on the "
            "original test data."
        ),
        "synthetic_benchmark_note": (
            "No synthetic anomaly benchmark with per-row labels matching this model's "
            "22-feature schema exists in the repo (the demo_fraud sandboxes validate the "
            "rule engine at scenario level, not this model). Precision/recall/F1/ROC-AUC/PR-AUC/"
            "Top-K recall are therefore NOT reported."
        ),
    }
    (REPORTS / "test_results.json").write_text(json.dumps(summary, indent=2, default=str))

    out_df = stored_test[["work_id", "completed_date", "category", "state", "mp", "amount"]].copy()
    out_df["anomaly_score_0100"] = np.round(score0100, 2)
    out_df["risk_level"] = risk
    out_df["is_anomaly"] = is_anomaly
    out_df.to_csv(REPORTS / "test_results.csv", index=False)

    (REPORTS / "anomaly_examples.json").write_text(json.dumps(top20, indent=2, default=str))

    # -------- terminal summary --------
    print()
    print("=" * 64)
    print("TEST STATUS: PASSED")
    print("=" * 64)
    print(f"TEST RECORDS:          {n:,}")
    print(f"ANOMALIES DETECTED:    {n_anom:,}")
    print(f"ANOMALY PERCENTAGE:    {100*n_anom/n:.2f}%")
    print(f"NORMAL RECORDS:        {n_norm:,}")
    print(f"MEAN SCORE:            {metrics['score_mean']}")
    print(f"MEDIAN SCORE:          {metrics['score_median']}")
    print(f"SCORE RANGE:           {metrics['score_min']} - {metrics['score_max']}")
    print(f"RISK BANDS:            {metrics['risk_bands']}")
    print(f"TOP 5 HIGHEST-RISK RECORDS:")
    for t in top20[:5]:
        print(f"   {t['anomaly_score_0100']:>6.2f} | {t['risk_level']:<9} | "
              f"₹{t['amount_inr']:>14,.0f} | {t['category'][:20]:<20} | {t['state'][:14]:<14} | {t['work_id']}")
    print(f"MODEL FILE USED:       {MODEL_PATH}")
    print(f"FEATURES USED:         {len(train_features)} ({', '.join(train_features[:6])} ...)")
    print("KNOWN LIMITATIONS:")
    print("   - No confirmed-fraud labels in the official export -> accuracy/precision/recall/")
    print("     F1/ROC-AUC are NOT computable and NOT claimed; anomalies = investigation")
    print("     candidates ('potential anomaly requiring investigation'), never 'fraud'.")
    print("   - No per-row-labelled synthetic benchmark matching this feature schema exists")
    print("     (demo_fraud files validate the rule engine at scenario level only).")
    print("   - The official export lacks vendor/sanction-date/expenditure columns, so")
    print("     vendor-collusion / split-tender timing / UC rules cannot fire here.")
    print(f"Reports written to: {REPORTS}")


if __name__ == "__main__":
    main()
