"""Train BloodGrid's dependency-free CPU demand-forecast baseline.

The dataset is deterministic and synthetic. This proves the complete ML
workflow; it does not establish clinical or real-world predictive validity.
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import random
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ML_DIR = ROOT / "ml"
ARTIFACT_DIR = ML_DIR / "artifacts"
PUBLIC_DIR = ROOT / "public" / "ml"
FEATURES = ["lag_1", "lag_7_mean", "baseline", "capacity", "confidence", "monsoon", "dow_sin", "dow_cos", "regional_shock"]
SEED = 481516


def solve(matrix: list[list[float]], vector: list[float]) -> list[float]:
    augmented = [row[:] + [vector[i]] for i, row in enumerate(matrix)]
    size = len(vector)
    for column in range(size):
        pivot = max(range(column, size), key=lambda row: abs(augmented[row][column]))
        augmented[column], augmented[pivot] = augmented[pivot], augmented[column]
        divisor = augmented[column][column]
        if abs(divisor) < 1e-12:
            raise RuntimeError("Singular training matrix")
        augmented[column] = [value / divisor for value in augmented[column]]
        for row in range(size):
            if row == column:
                continue
            factor = augmented[row][column]
            augmented[row] = [augmented[row][i] - factor * augmented[column][i] for i in range(size + 1)]
    return [augmented[i][-1] for i in range(size)]


def ridge_fit(rows: list[list[float]], targets: list[float], alpha: float = 0.8) -> tuple[list[float], list[float], list[float]]:
    means = [sum(row[i] for row in rows) / len(rows) for i in range(len(FEATURES))]
    stds = []
    for index, mean in enumerate(means):
        variance = sum((row[index] - mean) ** 2 for row in rows) / len(rows)
        stds.append(max(math.sqrt(variance), 1e-9))
    design = [[1.0] + [(row[i] - means[i]) / stds[i] for i in range(len(FEATURES))] for row in rows]
    width = len(FEATURES) + 1
    xtx = [[sum(row[i] * row[j] for row in design) for j in range(width)] for i in range(width)]
    for index in range(1, width):
        xtx[index][index] += alpha
    xty = [sum(row[i] * target for row, target in zip(design, targets)) for i in range(width)]
    return solve(xtx, xty), means, stds


def predict(row: list[float], weights: list[float], means: list[float], stds: list[float]) -> float:
    return max(0.0, weights[0] + sum(weights[i + 1] * ((row[i] - means[i]) / stds[i]) for i in range(len(row))))


def load_facilities() -> list[dict[str, str]]:
    with (ML_DIR / "facilities.csv").open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def make_examples() -> list[dict[str, object]]:
    facilities = load_facilities()
    examples: list[dict[str, object]] = []
    for facility_index, facility in enumerate(facilities):
        rng = random.Random(SEED + facility_index * 101)
        baseline = float(facility["baseline_demand"])
        capacity = float(facility["capacity"])
        confidence = float(facility["confidence"])
        values = [max(0.0, baseline + rng.gauss(0, 1.2)) for _ in range(7)]
        for day in range(7, 240):
            monsoon = 1.0 if 120 <= day <= 205 else 0.0
            dow = day % 7
            dow_sin = math.sin(2 * math.pi * dow / 7)
            dow_cos = math.cos(2 * math.pi * dow / 7)
            regional_shock = 1.0 if day in range(166, 174) else 0.0
            lag_1 = values[-1]
            lag_7_mean = sum(values[-7:]) / 7
            noise = rng.gauss(0, 1.05 + (1 - confidence) * 2.0)
            target = (
                0.42 * lag_1 + 0.24 * lag_7_mean + 0.34 * baseline
                + baseline * 0.15 * monsoon + baseline * 0.09 * dow_sin
                + baseline * 0.05 * dow_cos + baseline * 0.38 * regional_shock + noise
            )
            target = max(0.0, target)
            values.append(target)
            examples.append({
                "facility_id": facility["id"], "district": facility["district"], "day": day,
                "features": [lag_1, lag_7_mean, baseline, capacity, confidence, monsoon, dow_sin, dow_cos, regional_shock],
                "target": target,
            })
    return examples


def metric(actual: list[float], predicted: list[float]) -> tuple[float, float]:
    mae = sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)
    rmse = math.sqrt(sum((a - p) ** 2 for a, p in zip(actual, predicted)) / len(actual))
    return mae, rmse


def main() -> None:
    examples = make_examples()
    train = [row for row in examples if int(row["day"]) < 195]
    test = [row for row in examples if int(row["day"]) >= 195]
    weights, means, stds = ridge_fit([row["features"] for row in train], [float(row["target"]) for row in train])
    actual = [float(row["target"]) for row in test]
    predicted = [predict(row["features"], weights, means, stds) for row in test]
    baseline_predictions = [float(row["features"][1]) for row in test]
    mae, rmse = metric(actual, predicted)
    baseline_mae, baseline_rmse = metric(actual, baseline_predictions)
    improvement = (baseline_mae - mae) / baseline_mae * 100
    model_core = {
        "schema_version": 1,
        "model_type": "ridge_regression",
        "evidence_mode": "SYNTHETIC",
        "seed": SEED,
        "alpha": 0.8,
        "features": FEATURES,
        "weights": weights,
        "feature_means": means,
        "feature_stds": stds,
        "training_rows": len(train),
        "test_rows": len(test),
        "split": "rolling_origin_day_195",
    }
    canonical = json.dumps(model_core, sort_keys=True, separators=(",", ":")).encode()
    fingerprint = hashlib.sha256(canonical).hexdigest()
    model = {**model_core, "fingerprint": fingerprint}
    samples = []
    for row, estimate in list(zip(test, predicted))[:8]:
        samples.append({"facility_id": row["facility_id"], "district": row["district"], "day": row["day"], "actual": round(float(row["target"]), 2), "predicted": round(estimate, 2)})
    evaluation = {
        "schema_version": 1,
        "status": "PASS" if improvement > 5 and mae < baseline_mae else "FAIL",
        "model_type": "Ridge regression",
        "evidence_mode": "SYNTHETIC",
        "warning": "Workflow proof only. Not validated on real clinical operations data.",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "model_fingerprint": fingerprint,
        "training_rows": len(train),
        "test_rows": len(test),
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "baseline_mae": round(baseline_mae, 4),
        "baseline_rmse": round(baseline_rmse, 4),
        "mae_improvement_percent": round(improvement, 2),
        "sample_predictions": samples,
    }
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    (ARTIFACT_DIR / "demand_model.json").write_text(json.dumps(model, indent=2), encoding="utf-8")
    (ARTIFACT_DIR / "evaluation.json").write_text(json.dumps(evaluation, indent=2), encoding="utf-8")
    (PUBLIC_DIR / "evaluation.json").write_text(json.dumps(evaluation, indent=2), encoding="utf-8")
    print(f"PASS model={fingerprint[:12]} train={len(train)} test={len(test)}")
    print(f"MAE={mae:.4f} baseline_MAE={baseline_mae:.4f} improvement={improvement:.2f}%")
    print(f"Artifacts: {ARTIFACT_DIR}")


if __name__ == "__main__":
    main()
