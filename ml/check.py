"""Verify the trained BloodGrid ML artifact and evaluation contract."""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
model = json.loads((ROOT / "artifacts" / "demand_model.json").read_text(encoding="utf-8"))
evaluation = json.loads((ROOT / "artifacts" / "evaluation.json").read_text(encoding="utf-8"))
fingerprint = model.pop("fingerprint")
actual = hashlib.sha256(json.dumps(model, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

checks = {
    "artifact fingerprint": actual == fingerprint == evaluation["model_fingerprint"],
    "synthetic label": evaluation["evidence_mode"] == "SYNTHETIC",
    "rolling split": model["split"] == "rolling_origin_day_195",
    "beats simple baseline": evaluation["mae"] < evaluation["baseline_mae"],
    "minimum improvement": evaluation["mae_improvement_percent"] > 5,
    "finite weights": all(isinstance(value, (int, float)) and abs(value) < 1e6 for value in model["weights"]),
}
for label, passed in checks.items():
    print(f"{'PASS' if passed else 'FAIL'}  {label}")
if not all(checks.values()):
    raise SystemExit(1)
print(f"PASS  model {fingerprint[:12]} is reproducible and evaluation-safe")
