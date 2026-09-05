"""Build the ML anomaly-detection pipeline on the real MPLADS completed-works export.

Rigor rules (SIH26102-friendly):
  * Features are ENGINEERED from the raw columns (no raw amounts/dates fed to the model).
  * Reference statistics (category norms, MP/constituency aggregates, percentiles) are
    computed on the TRAINING split only, then applied to validation/test -> no leakage.
  * Split is CHRONOLOGICAL (Completed Date is 100% parseable and reliable):
      train 70%  (oldest) -> validation 15% -> test 15% (newest), boundaries snapped
      on whole dates so a completion-date block never straddles a split.
  * Isolation Forest is trained on TRAIN only.
  * Validation selects the contamination rate + the 0-100 cutoff (not the test set).
  * Test is used only for final evaluation.

Outputs (relative to backend/):
  data/processed/train.csv, validation.csv, test.csv      (cleaned + features + scores)
  data/processed/anomaly_scores_full.csv                  (0-100 score for all 44,028)
  data/processed/feature_meta.json                        (features, params, metrics)
  data/models/iforest_mplad.joblib                        (model + refs + cutoff bundle)

Usage:
    python scripts/build_ml_pipeline.py [--csv PATH]
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

CSV_DEFAULT = Path(__file__).resolve().parents[2] / "mplads_completed_works_2026-09-04.csv"
PROC_DIR = Path(__file__).resolve().parent.parent / "data" / "processed"
MODEL_DIR = Path(__file__).resolve().parent.parent / "data" / "models"

SNAPSHOT_DATE = pd.Timestamp("2026-09-02", tz="UTC")  # export date of the portal CSV
SPLIT = (0.70, 0.15, 0.15)
CONT_CANDIDATES = [0.01, 0.02, 0.03, 0.05, 0.08, 0.12]
SEED = 42

FEATURES = [
    # amount shape
    "log_amount",
    "amount_cat_z",
    "amount_cat_ratio",
    "amount_cat_pctile",
    "round1e5",
    "round1e4",
    "first_digit",
    # context concentration (train-fit refs)
    "mp_work_count",
    "mp_total_log",
    "mp_amount_share",
    "mp_cat_count",
    "const_work_count",
    "const_total_log",
    "const_amount_share",
    "ida_work_count",
    # flags
    "is_loksabha",
    "has_images",
    # description shape
    "desc_words",
    "desc_chars",
    # completion timing
    "month",
    "is_fy_end_month",
    "recency_days",
]


# ---------------------------------------------------------------- cleaning
def load_and_clean(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path)
    df = df.rename(
        columns={
            "Work ID": "work_id",
            "Work Description": "description",
            "Category": "category",
            "MP Name": "mp",
            "Constituency": "constituency",
            "State": "state",
            "House": "house",
            "Final Amount (₹)": "amount",
            "Completed Date": "completed_date",
            "Has Images": "has_images",
            "IDA": "ida",
        }
    )
    assert df["work_id"].notna().all() and not df["work_id"].duplicated().any(), "Work IDs must be unique"
    assert (df["amount"] > 0).all(), "amounts must be positive"

    df = df.drop(columns=["Average Rating"])  # 44,024 / 44,028 missing
    df["description"] = df["description"].fillna("").astype(str)
    df["category"] = df["category"].fillna("Unknown").astype(str)
    df["has_images"] = df["has_images"].astype(bool).astype(int)
    df["is_loksabha"] = (df["house"] == "Lok Sabha").astype(int)
    df["ida"] = df["ida"].fillna("").astype(str)
    df["completed_date"] = pd.to_datetime(df["completed_date"], utc=True)
    df["amount"] = df["amount"].astype(float)
    # drop the single 'Bar and Associations' row: category sample of n=1 is a degenerate norm
    df = df[df["category"] != "Bar and Associations"].reset_index(drop=True)
    return df


# ------------------------------------------------------- reference statistics
def fit_references(train: pd.DataFrame) -> dict:
    """Aggregate statistics computed on TRAIN ONLY; used to transform every split."""
    g_cat = train.groupby("category")["amount"]
    cat = {
        "count": g_cat.count().to_dict(),
        "mean": g_cat.mean().to_dict(),
        "std": g_cat.std().to_dict(),
        "median": g_cat.median().to_dict(),
        "sorted": {c: np.sort(v) for c, v in g_cat.apply(lambda s: s.values).items()},
    }
    # category row counts may be pandas ints -> json-safe ints
    cat["count"] = {k: int(v) for k, v in cat["count"].items()}

    mp_g = train.groupby("mp")["amount"]
    mp = {
        "count": mp_g.count().astype(int).to_dict(),
        "total": mp_g.sum().to_dict(),
    }
    const_g = train.groupby("constituency")["amount"]
    const = {
        "count": const_g.count().astype(int).to_dict(),
        "total": const_g.sum().to_dict(),
    }
    mp_cat = train.groupby(["mp", "category"]).size().to_dict()
    ida_count = train.groupby("ida").size().astype(int).to_dict()

    glob = {
        "amount_mean": float(train["amount"].mean()),
        "amount_std": float(train["amount"].std()),
        "amount_median": float(train["amount"].median()),
        "mp_total_mean": float(np.mean(list(mp["total"].values()))),
        "const_total_mean": float(np.mean(list(const["total"].values()))),
        "mp_count_mean": float(np.mean(list(mp["count"].values()))),
        "const_count_mean": float(np.mean(list(const["count"].values()))),
        "ida_count_mean": float(np.mean(list(ida_count.values()))),
        "max_date": str(train["completed_date"].max()),
    }
    return {"cat": cat, "mp": mp, "const": const, "mp_cat": mp_cat, "ida": ida_count, "global": glob}


def pctile_in_category(amount: float, cat: str, refs: dict) -> float:
    """Fraction of TRAIN amounts in this category below `amount` (0..1)."""
    arr = refs["cat"]["sorted"].get(cat)
    if arr is None or len(arr) < 5:
        return 0.5
    return float(np.searchsorted(arr, amount) / len(arr))


# ------------------------------------------------------------- feature build
def build_features(df: pd.DataFrame, refs: dict) -> pd.DataFrame:
    g = refs["global"]
    out = pd.DataFrame(index=df.index)

    amount = df["amount"].values.astype(float)
    log_amt = np.log1p(np.maximum(amount, 0))
    out["log_amount"] = log_amt

    cat_count = np.array([refs["cat"]["count"].get(c, 0) for c in df["category"]])
    cat_mean = np.array([refs["cat"]["mean"].get(c, g["amount_mean"]) for c in df["category"]])
    cat_std = np.array([refs["cat"]["std"].get(c, g["amount_std"]) for c in df["category"]])
    cat_med = np.array([refs["cat"]["median"].get(c, g["amount_median"]) for c in df["category"]])
    safe_std = np.where(cat_std < 1e-6, g["amount_std"], cat_std)
    out["amount_cat_z"] = np.clip((amount - cat_mean) / safe_std, -6, 6)
    out["amount_cat_ratio"] = np.log1p(np.maximum(amount / np.maximum(cat_med, 1), 0))
    out["amount_cat_pctile"] = [
        pctile_in_category(a, c, refs) for a, c in zip(amount, df["category"])
    ]
    out["round1e5"] = (amount % 1e5 == 0).astype(int)
    out["round1e4"] = (amount % 1e4 == 0).astype(int)

    def first_digit(a: float) -> int:
        v = abs(float(a))
        while v >= 10:
            v /= 10
        return int(v)

    out["first_digit"] = [first_digit(a) for a in amount]

    mp_count = np.array([refs["mp"]["count"].get(m, int(round(g["mp_count_mean"]))) for m in df["mp"]])
    mp_total = np.array([refs["mp"]["total"].get(m, g["mp_total_mean"]) for m in df["mp"]])
    out["mp_work_count"] = np.log1p(mp_count)
    out["mp_total_log"] = np.log1p(mp_total)
    out["mp_amount_share"] = np.minimum(amount / np.maximum(mp_total, 1), 1.0)
    out["mp_cat_count"] = np.log1p([refs["mp_cat"].get((m, c), 0) for m, c in zip(df["mp"], df["category"])])

    const_count = np.array(
        [refs["const"]["count"].get(c, int(round(g["const_count_mean"]))) for c in df["constituency"]]
    )
    const_total = np.array([refs["const"]["total"].get(c, g["const_total_mean"]) for c in df["constituency"]])
    out["const_work_count"] = np.log1p(const_count)
    out["const_total_log"] = np.log1p(const_total)
    out["const_amount_share"] = np.minimum(amount / np.maximum(const_total, 1), 1.0)

    ida_n = np.array([refs["ida"].get(i, int(round(g["ida_count_mean"]))) for i in df["ida"]])
    out["ida_work_count"] = np.log1p(ida_n)

    out["is_loksabha"] = df["is_loksabha"].values
    out["has_images"] = df["has_images"].values

    words = df["description"].str.split().str.len()
    out["desc_words"] = np.log1p(words.fillna(0))
    out["desc_chars"] = np.log1p(df["description"].str.len())

    months = df["completed_date"].dt.month.values
    out["month"] = months
    out["is_fy_end_month"] = (months == 3).astype(int)
    out["recency_days"] = np.clip((SNAPSHOT_DATE - df["completed_date"]).dt.days.values, 0, None)

    return out


# -------------------------------------------------------------- split + model
def chronological_split(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """70/15/15 split by Completed Date; boundaries snap on whole dates."""
    order = df.sort_values("completed_date")
    dates = order["completed_date"].unique()
    cum = order.groupby("completed_date").size().cumsum()
    n = len(order)
    split1_date = dates[np.searchsorted(cum.values, SPLIT[0] * n, side="left")]
    split2_date = dates[np.searchsorted(cum.values, (SPLIT[0] + SPLIT[1]) * n, side="left")]

    train = order[order["completed_date"] < split1_date]
    val = order[(order["completed_date"] >= split1_date) & (order["completed_date"] < split2_date)]
    test = order[order["completed_date"] >= split2_date]
    return (
        train.reset_index(drop=True),
        val.reset_index(drop=True),
        test.reset_index(drop=True),
    )


def pick_contamination(model_factory, Xtr: np.ndarray, Xval: np.ndarray, seed: int) -> float:
    """Fit on train for each candidate contamination; pick the one with the cleanest
    normal-vs-anomaly separation of decision scores on VALIDATION (unsupervised -> no labels)."""
    from sklearn.ensemble import IsolationForest

    best = (0.05, -np.inf)
    for cont in CONT_CANDIDATES:
        m = IsolationForest(n_estimators=200, contamination=cont, random_state=seed, n_jobs=-1)
        m.fit(Xtr)
        s = m.decision_function(Xval)
        k = max(1, int(round(cont * len(s))))
        cut = np.sort(s)[k - 1]
        anom, norm = s[s <= cut], s[s > cut]
        if len(anom) == 0 or len(norm) == 0:
            continue
        margin = float(np.median(norm) - np.median(anom))
        # mild tie-break toward the classic 5% when margins are close
        score = margin + (0.02 if cont == 0.05 else 0.0)
        if score > best[1]:
            best = (cont, score)
    return best[0]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", default=str(CSV_DEFAULT))
    args = parser.parse_args()

    from sklearn.ensemble import IsolationForest
    import joblib

    PROC_DIR.mkdir(parents=True, exist_ok=True)
    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    print("1) Load + clean the real export ...")
    df = load_and_clean(Path(args.csv))
    print(f"   {len(df):,} rows after cleaning (dropped the n=1 'Bar and Associations' row)")

    print("2) Chronological split (Completed Date is 100% reliable) ...")
    train, val, test = chronological_split(df)
    for name, part in (("train", train), ("validation", val), ("test", test)):
        print(f"   {name:>10}: {len(part):,} rows  "
              f"{part['completed_date'].min().date()} -> {part['completed_date'].max().date()}")

    print("3) Reference statistics from TRAIN ONLY (no leakage) ...")
    refs = fit_references(train)

    print("4) Engineer features (refs applied to each split) ...")
    Xtr = build_features(train, refs)
    Xva = build_features(val, refs)
    Xte = build_features(test, refs)
    assert list(Xtr.columns) == FEATURES, "feature drift"
    print(f"   {len(FEATURES)} features per row")

    Xtr_n, Xva_n, Xte_n = Xtr.to_numpy(float), Xva.to_numpy(float), Xte.to_numpy(float)

    print("5) Tune contamination on VALIDATION (train fits only) ...")
    best_cont = pick_contamination(IsolationForest, Xtr_n, Xva_n, SEED)
    # re-derive the margin for the chosen contamination for the report
    probe = IsolationForest(n_estimators=200, contamination=best_cont, random_state=SEED, n_jobs=-1)
    probe.fit(Xtr_n)
    sval = probe.decision_function(Xva_n)
    k = max(1, int(round(best_cont * len(sval))))
    cut = np.sort(sval)[k - 1]
    val_margin = float(np.median(sval[sval > cut]) - np.median(sval[sval <= cut]))
    print(f"   chosen contamination = {best_cont:.2%}  (validation margin {val_margin:.3f})")

    print("6) Fit final Isolation Forest on TRAIN only ...")
    model = IsolationForest(
        n_estimators=300,
        contamination=best_cont,
        random_state=SEED,
        n_jobs=-1,
    )
    model.fit(Xtr_n)

    # 0-100 anomaly score from score_samples (higher = more normal), normalised on TRAIN
    lo = model.score_samples(Xtr_n).min()
    hi = model.score_samples(Xtr_n).max()

    def to_0100(m: IsolationForest, X: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        s = m.score_samples(X)
        score0100 = np.clip(100 * (hi - s) / (hi - lo), 0, 100)
        return score0100, s

    # cutoff: chosen contamination quantile of VALIDATION scores, expressed in 0-100 space
    sva = model.score_samples(Xva_n)
    sva0100 = np.clip(100 * (hi - sva) / (hi - lo), 0, 100)
    cutoff0100 = float(np.sort(sva0100)[int(len(sva0100) * (1 - best_cont)) - 1])

    def flag_apply(df_part: pd.DataFrame, Xfeat: pd.DataFrame, X: np.ndarray) -> pd.DataFrame:
        sc, _ = to_0100(model, X)
        out = df_part.copy()
        # attach the 22 engineered features (duplicate raw cols keep identical values)
        for col in FEATURES:
            out[col] = Xfeat[col].values
        out["anomaly_score_0100"] = np.round(sc, 2)
        out["is_anomaly"] = (sc >= cutoff0100).astype(int)
        return out

    train_s = flag_apply(train, Xtr, Xtr_n)
    val_s = flag_apply(val, Xva, Xva_n)
    test_s = flag_apply(test, Xte, Xte_n)

    print("7) Save splits + full score file + model + metadata ...")
    train_s.to_csv(PROC_DIR / "train.csv", index=False)
    val_s.to_csv(PROC_DIR / "validation.csv", index=False)
    test_s.to_csv(PROC_DIR / "test.csv", index=False)

    full = df.copy()
    full_sc, full_s = to_0100(model, build_features(full, refs).to_numpy(float))
    full_out = full[["work_id", "completed_date", "category", "state", "mp", "amount"]].copy()
    full_out["anomaly_score_0100"] = np.round(full_sc, 2)
    full_out["is_anomaly"] = (full_sc >= cutoff0100).astype(int)
    full_out.to_csv(PROC_DIR / "anomaly_scores_full.csv", index=False)

    bundle = {"model": model, "refs": refs, "cutoff0100": cutoff0100, "features": FEATURES}
    joblib.dump(bundle, MODEL_DIR / "iforest_mplad.joblib")

    meta = {
        "source_csv": str(Path(args.csv).name),
        "rows_total": int(len(df)),
        "split": {"train": int(len(train)), "validation": int(len(val)), "test": int(len(test))},
        "split_type": "chronological_by_completed_date",
        "split_boundaries": {
            "train_end": str(val["completed_date"].min()),
            "validation_end": str(test["completed_date"].min()),
        },
        "features": FEATURES,
        "contamination": best_cont,
        "cutoff0100": round(cutoff0100, 2),
        "validation_margin": val_margin,
        "flagged": {
            "train_in_sample": int(train_s["is_anomaly"].sum()),
            "validation": int(val_s["is_anomaly"].sum()),
            "test": int(test_s["is_anomaly"].sum()),
        },
        "test_flag_rate": round(float(test_s["is_anomaly"].mean()), 4),
        "random_state": SEED,
    }
    (PROC_DIR / "feature_meta.json").write_text(json.dumps(meta, indent=2, default=str))

    print("\n" + "=" * 60)
    print(f"TRAIN      : {len(train_s):,} rows   flagged(in-sample) {train_s['is_anomaly'].sum():,} ({train_s['is_anomaly'].mean():.2%})")
    print(f"VALIDATION : {len(val_s):,} rows   flagged {val_s['is_anomaly'].sum():,} ({val_s['is_anomaly'].mean():.2%})")
    print(f"TEST       : {len(test_s):,} rows   flagged {test_s['is_anomaly'].sum():,} ({test_s['is_anomaly'].mean():.2%})   <- held out end-to-end")
    print(f"cutoff(0-100) = {cutoff0100:.2f}  |  contamination = {best_cont:.2%}")
    print(f"\nSaved:")
    for f in sorted(PROC_DIR.glob("*.csv")) + sorted(MODEL_DIR.glob("*.joblib")):
        print(f"  {f.relative_to(Path(__file__).resolve().parent.parent)}")
    (PROC_DIR / "feature_meta.json").relative_to(Path(__file__).resolve().parent.parent)
    print("  data/processed/feature_meta.json")


if __name__ == "__main__":
    main()
