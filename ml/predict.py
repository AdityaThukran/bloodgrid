"""Run one inference from the trained BloodGrid ridge model."""

import argparse
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser(description="Predict next-day synthetic component demand")
parser.add_argument("--lag1", type=float, default=24)
parser.add_argument("--lag7", type=float, default=21)
parser.add_argument("--baseline", type=float, default=22)
parser.add_argument("--capacity", type=float, default=48)
parser.add_argument("--confidence", type=float, default=0.85)
parser.add_argument("--day-of-week", type=int, choices=range(7), default=2)
parser.add_argument("--monsoon", action="store_true")
parser.add_argument("--shock", action="store_true")
args = parser.parse_args()

model = json.loads((Path(__file__).parent / "artifacts" / "demand_model.json").read_text(encoding="utf-8"))
dow = args.day_of_week
row = [args.lag1, args.lag7, args.baseline, args.capacity, args.confidence, float(args.monsoon), math.sin(2 * math.pi * dow / 7), math.cos(2 * math.pi * dow / 7), float(args.shock)]
scaled = [(row[i] - model["feature_means"][i]) / model["feature_stds"][i] for i in range(len(row))]
prediction = max(0.0, model["weights"][0] + sum(model["weights"][i + 1] * scaled[i] for i in range(len(row))))
print(json.dumps({"predicted_next_day_units": round(prediction, 2), "evidence_mode": "SYNTHETIC", "model_fingerprint": model["fingerprint"], "inputs": dict(zip(model["features"], row))}, indent=2))
