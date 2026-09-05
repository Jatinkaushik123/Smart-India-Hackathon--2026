"""Tier 2 — statistical and unsupervised ML checks.

- Benford's law on sanction amounts (batch-level + per-work contribution)
- Z-score outliers per category
- Isolation Forest over engineered features (gracefully optional if sklearn missing)
"""

import math
from collections import Counter, defaultdict
from statistics import mean, pstdev

import numpy as np

from app.models import Work


def first_digit(value: float) -> int | None:
    """First significant digit (Benford)."""
    if value is None or value <= 0:
        return None
    v = abs(float(value))
    while v >= 10:
        v /= 10
    return int(v)


def benford(amounts: list[float]) -> dict:
    """Chi-square test of first-digit distribution against Benford's law."""
    digits = [d for d in (first_digit(a) for a in amounts) if d is not None]
    n = len(digits)
    if n < 30:
        return {"statistic": 0.0, "p_value": 1.0, "significant": False, "over_represented": None}

    observed = Counter(digits)
    expected = {d: n * math.log10(1 + 1 / d) for d in range(1, 10)}
    chi2 = sum((observed.get(d, 0) - expected[d]) ** 2 / expected[d] for d in range(1, 10))

    # Approximate p-value for df=8 using the chi-square survival function.
    # P(chi2_8 > x) ~= erfc(sqrt(x/2)) is exact for df=1 only; good enough for a flag.
    p_value = min(1.0, math.erfc(math.sqrt(chi2 / 2)) * 4) if chi2 > 0 else 1.0

    significant = chi2 > 15.507  # 5% critical value for df=8
    over = max(range(1, 10), key=lambda d: observed.get(d, 0) / expected[d]) if observed else None
    return {
        "statistic": round(chi2, 2),
        "p_value": round(p_value, 4),
        "significant": significant,
        "over_represented": over,
    }


def zscore_outliers(works: list[Work]) -> dict[int, dict]:
    """Per-category Z-score outliers on sanction amount (|z| >= 3)."""
    by_category: dict[str | None, list[Work]] = defaultdict(list)
    for w in works:
        by_category[w.category].append(w)

    outliers: dict[int, dict] = {}
    for cat, group in by_category.items():
        vals = [w.sanction_amount for w in group]
        if len(vals) < 5:
            continue
        m, sd = mean(vals), pstdev(vals)
        if sd == 0:
            continue
        for w in group:
            z = (w.sanction_amount - m) / sd
            if abs(z) >= 3:
                outliers[w.id] = {
                    "z": round(z, 2),
                    "category": cat,
                    "mean": round(m, 2),
                    "std": round(sd, 2),
                }
    return outliers


def iforest_flags(features: np.ndarray, work_ids: list[int]) -> set[int]:
    """Isolation Forest anomaly scores; returns flagged work ids."""
    try:
        from sklearn.ensemble import IsolationForest
    except ImportError:  # pragma: no cover - optional dependency
        return set()
    if len(work_ids) < 10 or features.shape[0] != len(work_ids):
        return set()
    model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
    predictions = model.fit_predict(features)
    return {wid for wid, pred in zip(work_ids, predictions) if pred == -1}