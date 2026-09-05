"""Render the two evaluation charts from backend/reports/test_results.csv + .json.

Runs under any interpreter with matplotlib (no pandas needed). Produces:
  backend/reports/anomaly_score_distribution.png
  backend/reports/risk_level_distribution.png

Usage:
    python scripts/plot_test_results.py
"""

import csv
import json
import sys
from collections import Counter
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

BASE = Path(__file__).resolve().parent.parent
REPORTS = BASE / "reports"
CSV_PATH = REPORTS / "test_results.csv"
JSON_PATH = REPORTS / "test_results.json"

with open(CSV_PATH, newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

scores = [float(r["anomaly_score_0100"]) for r in rows]
meta = json.loads(JSON_PATH.read_text(encoding="utf-8"))
cutoff = meta["metrics"]["cutoff_0100"]
n_anom = meta["metrics"]["anomalous"]

# ---- chart 1: anomaly score distribution ---------------------------------
fig, ax = plt.subplots(figsize=(9, 5))
ax.hist(scores, bins=[i for i in range(0, 101, 5)], color="#38bdf8", edgecolor="white", alpha=0.9)
ax.axvline(cutoff, color="#ef4444", linestyle="--", linewidth=1.6,
           label=f"anomaly cutoff = {cutoff:.0f}")
ax.set_xlabel("Anomaly score (0-100, higher = more anomalous)")
ax.set_ylabel("Number of test records")
ax.set_title(f"Anomaly score distribution - held-out TEST (n={len(scores):,}, "
             f"{n_anom} flagged = {meta['metrics']['anomalous_pct']:.2f}%)")
ax.legend()
ax.grid(axis="y", alpha=0.3)
fig.tight_layout()
fig.savefig(REPORTS / "anomaly_score_distribution.png", dpi=130)
plt.close(fig)

# ---- chart 2: risk level distribution -------------------------------------
counts = Counter(r["risk_level"] for r in rows)
order = ["Low", "Elevated", "High", "Critical"]
vals = [counts.get(b, 0) for b in order]
colors = {"Low": "#22c55e", "Elevated": "#eab308", "High": "#f97316", "Critical": "#ef4444"}
fig, ax = plt.subplots(figsize=(8, 5))
bars = ax.bar(order, vals, color=[colors[b] for b in order], edgecolor="white", width=0.62)
for bar, v in zip(bars, vals):
    ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 15, f"{v:,}",
            ha="center", fontsize=11, fontweight="bold")
ax.set_ylabel("Number of test records")
ax.set_title("Risk level distribution - held-out TEST (cutoff = 84.58)")
ax.grid(axis="y", alpha=0.3)
ax.set_ylim(0, max(vals) * 1.08)
fig.tight_layout()
fig.savefig(REPORTS / "risk_level_distribution.png", dpi=130)
plt.close(fig)

for out in ("anomaly_score_distribution.png", "risk_level_distribution.png"):
    print(f"saved: {REPORTS / out}")
