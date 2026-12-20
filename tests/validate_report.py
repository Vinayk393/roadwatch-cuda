"""CLI check for saved RoadWatch report and web assets."""
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "src"))

from roadwatch.artifacts import validate_artifacts

summary = validate_artifacts(root)
print("Baseline, full report, training history, class metrics, hosted examples, and benchmark copies validated:", summary)
