"""Focused local validation for the saved summary-only report."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
report = json.loads((root / "results/kaggle_run_summary.json").read_text())
assert report["summary_only"] is True
assert report["items"] == [], "Summary-only report must not invent detections"
metrics = report["metrics"]
assert metrics["true_positives"] + metrics["false_positives"] == 205
assert abs(metrics["precision"] - metrics["true_positives"] / 205) < 1e-12
assert abs(metrics["recall"] - metrics["true_positives"] / (metrics["true_positives"] + metrics["false_negatives"])) < 1e-12
assert json.loads((root / "web/public/roadwatch-baseline.json").read_text()) == report
print("summary-only report and baseline metrics validated")
