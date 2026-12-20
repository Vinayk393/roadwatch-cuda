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
benchmark = json.loads((root / "results/preprocess_benchmark.json").read_text())
assert json.loads((root / "web/public/preprocess_benchmark.json").read_text()) == benchmark
assert benchmark["batch_size"] == 8
assert benchmark["image_shape_hwc"] == [512, 512, 3]
assert benchmark["warmup_runs"] == 5 and benchmark["repeats"] == 25
assert benchmark["gpu"] == "Tesla T4"
assert "host-to-device" in benchmark["method"]
assert "device-to-host transfer is excluded" in benchmark["method"]
assert "preprocessing-only" in benchmark["interpretation"]
assert report["custom_cuda_kernel_check"]["speed_benchmark_available"] is True
print("summary-only baseline, benchmark protocol, and report consistency validated")
