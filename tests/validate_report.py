"""Validate saved baseline, full Kaggle report, and benchmark artifact copies."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
baseline = json.loads((root / "results/kaggle_run_summary.json").read_text())
assert baseline["summary_only"] is True
assert baseline["items"] == [], "Baseline should remain summary-only"
baseline_metrics = baseline["metrics"]
assert baseline_metrics["true_positives"] + baseline_metrics["false_positives"] == 205
assert abs(baseline_metrics["precision"] - 47 / 205) < 1e-12
assert abs(baseline_metrics["recall"] - 47 / (47 + 201)) < 1e-12
assert json.loads((root / "web/public/roadwatch-baseline.json").read_text()) == baseline

report = json.loads((root / "results/roadwatch_report.json").read_text())
metadata = json.loads((root / "results/run_metadata.json").read_text())
metrics = report["metrics"]
assert report["summary_only"] is False
assert report["summary"]["epochs"] == len(report["summary"]["training_history"]) == 8
assert report["summary"]["selected_checkpoint_epoch"] == metadata["selected_checkpoint_epoch"] == 5
assert metadata["confidence_threshold_selected_on_validation"] == metrics["confidence_threshold"]
assert metrics["images"] == report["summary"]["test_images"] == 180
assert metrics["true_positives"] + metrics["false_positives"] == len(report["items"])
assert abs(metrics["precision"] - metrics["true_positives"] / (metrics["true_positives"] + metrics["false_positives"])) < 1e-12
assert abs(metrics["recall"] - metrics["true_positives"] / (metrics["true_positives"] + metrics["false_negatives"])) < 1e-12
class_metrics = metrics["per_class"]
assert set(class_metrics) == {"D00", "D10", "D20", "D40"}
assert sum(entry["true_positives"] for entry in class_metrics.values()) == metrics["true_positives"]
assert sum(entry["false_positives"] for entry in class_metrics.values()) == metrics["false_positives"]
assert sum(entry["false_negatives"] for entry in class_metrics.values()) == metrics["false_negatives"]
assert abs(metrics["map50"] - sum(entry["ap50"] for entry in class_metrics.values()) / 4) < 1e-12
assert len(report["examples"]) == 6
assert {example["kind"] for example in report["examples"]} >= {"missed_ground_truth", "false_positive"}
assert json.loads((root / "web/public/roadwatch-report.json").read_text()) == report

benchmark = json.loads((root / "results/preprocess_benchmark.json").read_text())
assert json.loads((root / "web/public/preprocess_benchmark.json").read_text()) == benchmark
assert report["benchmark"] == benchmark
assert benchmark["batch_size"] == 8
assert benchmark["image_shape_hwc"] == [512, 512, 3]
assert benchmark["warmup_runs"] == 5 and benchmark["repeats"] == 25
assert benchmark["gpu"] == "Tesla T4"
assert "host-to-device" in benchmark["method"]
assert "device-to-host transfer is excluded" in benchmark["method"]
assert "preprocessing-only" in benchmark["interpretation"].lower()

print("Baseline, full report, class metrics, example metadata, and benchmark copies validated")
