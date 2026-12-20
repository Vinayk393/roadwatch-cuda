"""Load and validate the reports committed with the RoadWatch dashboard."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def read_json(path: Path) -> dict[str, Any]:
    """Read a JSON object and reject top-level values of another shape."""
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"Expected a JSON object: {path}")
    return value


def validate_artifacts(root: Path) -> dict[str, int]:
    """Check report arithmetic, mirrored dashboard artifacts, and hosted examples."""
    baseline = read_json(root / "results/kaggle_run_summary.json")
    assert baseline["summary_only"] is True
    assert baseline["items"] == [], "Baseline should remain summary-only"
    baseline_metrics = baseline["metrics"]
    assert baseline_metrics["true_positives"] + baseline_metrics["false_positives"] == 205
    assert abs(baseline_metrics["precision"] - 47 / 205) < 1e-12
    assert abs(baseline_metrics["recall"] - 47 / (47 + 201)) < 1e-12
    assert read_json(root / "web/public/roadwatch-baseline.json") == baseline

    report = read_json(root / "results/roadwatch_report.json")
    metadata = read_json(root / "results/run_metadata.json")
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
    for key in ("true_positives", "false_positives", "false_negatives"):
        assert sum(entry[key] for entry in class_metrics.values()) == metrics[key]
    assert abs(metrics["map50"] - sum(entry["ap50"] for entry in class_metrics.values()) / 4) < 1e-12
    assert len(report["examples"]) == 6
    assert {example["kind"] for example in report["examples"]} >= {"missed_ground_truth", "false_positive"}
    assert read_json(root / "web/public/roadwatch-report.json") == report

    benchmark = read_json(root / "results/preprocess_benchmark.json")
    assert read_json(root / "web/public/preprocess_benchmark.json") == benchmark
    assert report["benchmark"] == benchmark
    assert benchmark["batch_size"] == 8
    assert benchmark["image_shape_hwc"] == [512, 512, 3]
    assert benchmark["warmup_runs"] == 5 and benchmark["repeats"] == 25
    assert benchmark["gpu"] == "Tesla T4"
    assert "host-to-device" in benchmark["method"]
    assert "device-to-host transfer is excluded" in benchmark["method"]
    assert "preprocessing-only" in benchmark["interpretation"].lower()

    assets = root / "web/public/examples"
    hosted = [example for example in report["examples"] if example.get("web_assets")]
    assert len(hosted) == 4
    image_files = list(assets.glob("*.jpg"))
    assert len(image_files) == 12
    assert sum(path.stat().st_size for path in image_files) < 400_000
    assert (assets / "ATTRIBUTION.md").is_file()
    for example in hosted:
        assert set(example["web_assets"]) == {"raw", "ground_truth", "prediction"}
        for asset in example["web_assets"].values():
            assert (root / "web/public" / asset.lstrip("/")).is_file()

    return {"records": len(report["items"]), "epochs": len(report["summary"]["training_history"]), "hosted_triplets": len(hosted), "hosted_image_bytes": sum(path.stat().st_size for path in image_files)}


def main() -> None:
    root = Path(__file__).resolve().parents[2]
    summary = validate_artifacts(root)
    print("RoadWatch artifacts valid:", summary)


if __name__ == "__main__":
    main()
