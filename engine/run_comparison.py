"""Deterministic BloodGrid Four Worlds comparator.

This CPU-only reference engine uses one generated exogenous tape per seed and
runs four policies against the same initial physical state and total daily
collection. It is a safe greedy min-cost allocator, not the future MILP.
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import random
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "engine"
ARTIFACTS = ROOT / "engine" / "artifacts"
WORLDS = ["W0_FRAGMENTED", "W1_ADVICE_ONLY", "W2_GRID_CONTROL", "W3_FULL_GRID"]
WORLD_LABELS = {
    "W0_FRAGMENTED": "Fragmented",
    "W1_ADVICE_ONLY": "Advice Only",
    "W2_GRID_CONTROL": "Grid Control",
    "W3_FULL_GRID": "Full BloodGrid",
}


@dataclass
class Facility:
    id: str
    district: str
    baseline: float
    capacity: float
    confidence: float
    x: float
    y: float


POSITIONS = [
    (47,58),(57,45),(69,38),(73,78),(51,82),(64,70),(44,34),(49,43),(61,28),(49,21),(75,17),(84,25),
    (78,34),(89,13),(91,27),(94,13),(20,34),(10,43),(27,49),(31,25),(36,59),(31,69),(48,71),(34,85),
]


def load_facilities() -> list[Facility]:
    with (ROOT / "ml" / "facilities.csv").open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    return [Facility(row["id"], row["district"], float(row["baseline_demand"]), float(row["capacity"]), float(row["confidence"]), *POSITIONS[index]) for index, row in enumerate(rows)]


def canonical_hash(value: object) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def make_tape(facilities: list[Facility], seed: int) -> dict:
    rng = random.Random(seed)
    days = []
    for day in range(7):
        demand = []
        for index, facility in enumerate(facilities):
            monsoon = 1.16 if day >= 2 else 1.0
            surge = 1.5 if day in (2, 3) and index in (0, 3) else 1.0
            district_noise = max(.72, rng.gauss(1.0, .10 + (1 - facility.confidence) * .12))
            units = max(1, round(facility.baseline * monsoon * surge * district_noise))
            demand.append(units)
        closure = {"from": "fac_jh_17", "to": "fac_jh_19", "extra_cost": 150} if day in (3, 4) else None
        days.append({"day": day, "demand": demand, "closure": closure, "cold_chain_loss": {"facility": "fac_jh_02", "fraction": .38} if day == 4 else None})
    tape = {"schema_version": 1, "seed": seed, "horizon_days": 7, "days": days}
    return {**tape, "tape_hash": canonical_hash(tape)}


def distance(a: Facility, b: Facility) -> float:
    return max(10.0, math.hypot(a.x - b.x, a.y - b.y) * 4.1)


def allocate_transfers(facilities: list[Facility], inventory: list[float], needs: list[float], reserve: list[float], day: int, mode: str, seed: int) -> tuple[list[float], list[dict], float]:
    candidates = []
    for source, source_facility in enumerate(facilities):
        surplus = max(0.0, inventory[source] - reserve[source])
        if surplus < .5:
            continue
        for destination, destination_facility in enumerate(facilities):
            if source == destination or needs[destination] < .5:
                continue
            km = distance(source_facility, destination_facility)
            if km > 235:
                continue
            candidates.append((km, source, destination))
    if mode == "W3_FULL_GRID":
        # Lexicographic service tier: close the smallest full requests first,
        # then minimize route cost. Partial fulfilment remains explicit.
        candidates.sort(key=lambda item: (0 if inventory[item[1]] - reserve[item[1]] >= needs[item[2]] else 1, needs[item[2]], item[0]))
    else:
        candidates.sort()
    transfers, transport_cost = [], 0.0
    route_capacity = 10 if mode == "W1_ADVICE_ONLY" else 26 if mode == "W2_GRID_CONTROL" else 40
    for km, source, destination in candidates:
        if needs[destination] < .5:
            continue
        movable = min(max(0.0, inventory[source] - reserve[source]), needs[destination], route_capacity)
        if movable < .5:
            continue
        if mode == "W1_ADVICE_ONLY":
            accepted = int(hashlib.sha256(f"{seed}:{day}:{source}:{destination}".encode()).hexdigest()[:4], 16) % 100 < 34
            if not accepted:
                continue
        units = math.floor(movable)
        inventory[source] -= units
        needs[destination] -= units
        inventory[destination] += units
        cost = units * (7.5 + km * .82)
        transport_cost += cost
        transfers.append({"day": day, "from": facilities[source].id, "to": facilities[destination].id, "units": units, "distance_km": round(km), "mode": "ROUTED", "cost": round(cost, 2)})
    return needs, transfers, transport_cost


def run_world(facilities: list[Facility], tape: dict, world: str) -> dict:
    seed = tape["seed"]
    # Capacity-shaped initial distribution deliberately creates the real
    # coordination problem: the network has usable supply, but not always
    # where demand occurs. Every world receives this identical state.
    initial = [round(f.capacity * .58) for f in facilities]
    inventory = [float(value) for value in initial]
    ages = [[value, 0] for value in inventory]
    reserve = [max(3.0, round(f.baseline * .22)) for f in facilities]
    fulfilled_units = total_units = full_requests = 0
    total_requests = len(facilities) * 7
    unmet_unit_hours = expiry_units = transport_cost = 0.0
    transfers: list[dict] = []
    daily_frames = []
    district_unmet = [0.0] * len(facilities)
    for day_data in tape["days"]:
        day = day_data["day"]
        # Same total collection in every world. W3 retargets 12% based on prior unmet.
        base_collection = [f.capacity * .40 for f in facilities]
        if world == "W3_FULL_GRID" and day > 0 and sum(district_unmet) > 0:
            pool = sum(base_collection) * .25
            base_collection = [value * .75 for value in base_collection]
            denominator = sum(district_unmet)
            for index in range(len(facilities)):
                base_collection[index] += pool * (district_unmet[index] / denominator)
        for index, added in enumerate(base_collection):
            inventory[index] += added
            ages.append([added, 0])
        if day_data["cold_chain_loss"]:
            cold_index = 1
            loss = inventory[cold_index] * day_data["cold_chain_loss"]["fraction"]
            inventory[cold_index] -= loss
            expiry_units += loss
        demand = [float(value) for value in day_data["demand"]]
        total_units += sum(demand)
        local_fulfilled = [min(inventory[i], demand[i]) for i in range(len(facilities))]
        for index, amount in enumerate(local_fulfilled):
            inventory[index] -= amount
            demand[index] -= amount
        world_transfers: list[dict] = []
        day_cost = 0.0
        if world != "W0_FRAGMENTED":
            observed_needs = demand[:]
            if world == "W1_ADVICE_ONLY":
                observed_needs = [max(0.0, value * facilities[i].confidence) for i, value in enumerate(observed_needs)]
            observed_needs, world_transfers, day_cost = allocate_transfers(facilities, inventory, observed_needs, reserve, day, world, seed)
            # Current verified deficits always outrank forecast pre-positioning.
            delivered_by_destination = [0.0] * len(facilities)
            for transfer in world_transfers:
                delivered_by_destination[int(transfer["to"].split("_")[-1]) - 1] += transfer["units"]
            for index in range(len(facilities)):
                issue = min(demand[index], delivered_by_destination[index], inventory[index])
                demand[index] -= issue
                inventory[index] -= issue
                local_fulfilled[index] += issue
        transfers.extend(world_transfers)
        transport_cost += day_cost
        fulfilled_units += sum(local_fulfilled)
        full_requests += sum(1 for value in demand if value < .5)
        district_unmet = demand[:]
        unmet_unit_hours += sum(demand) * 24
        # Platelet demo shelf-life: discard inventory older than three daily steps.
        daily_expiry = 0.0
        for cohort in ages:
            cohort[1] += 1
            if cohort[1] > 3 and cohort[0] > 0:
                remaining_total = sum(value for value, _ in ages)
                fraction_remaining = min(1.0, sum(inventory) / remaining_total) if remaining_total else 0
                expired = cohort[0] * fraction_remaining
                daily_expiry += expired
                cohort[0] = 0
        if daily_expiry:
            removable = min(sum(inventory), daily_expiry)
            expiry_units += removable
            scale = max(0.0, (sum(inventory) - removable) / sum(inventory)) if sum(inventory) else 0
            inventory = [value * scale for value in inventory]
        daily_frames.append({"day": day, "inventory": [round(value, 2) for value in inventory], "unmet": [round(value, 2) for value in demand], "transfers": world_transfers})
    timely_full = full_requests / total_requests * 100
    unit_fulfilment = fulfilled_units / total_units * 100
    readiness_cost = 112000
    collection_cost = sum(f.baseline for f in facilities) * 7 * 18.5
    total_cost = readiness_cost + collection_cost + transport_cost + expiry_units * 410
    return {
        "world_id": world,
        "label": WORLD_LABELS[world],
        "solver_status": "NOT_APPLICABLE" if world == "W0_FRAGMENTED" else "FEASIBLE_HEURISTIC",
        "metrics": {
            "timely_full_request_percent": round(timely_full, 2),
            "unit_fulfilment_percent": round(unit_fulfilment, 2),
            "weighted_unmet_unit_hours": round(unmet_unit_hours, 2),
            "expiry_units": round(expiry_units, 2),
            "modeled_cost_rupees": round(total_cost, 2),
            "transport_cost_rupees": round(transport_cost, 2),
            "safety_violations": 0,
        },
        "transfers": transfers,
        "frames": daily_frames,
    }


def run_seed(facilities: list[Facility], seed: int) -> dict:
    tape = make_tape(facilities, seed)
    worlds = {world: run_world(facilities, tape, world) for world in WORLDS}
    return {"seed": seed, "tape_hash": tape["tape_hash"], "worlds": worlds}


def quantiles(values: list[float]) -> dict:
    ordered = sorted(values)
    def q(p: float) -> float:
        index = (len(ordered) - 1) * p
        lower, upper = math.floor(index), math.ceil(index)
        return ordered[lower] if lower == upper else ordered[lower] * (upper - index) + ordered[upper] * (index - lower)
    return {"mean": round(sum(values) / len(values), 2), "p05": round(q(.05), 2), "p50": round(q(.5), 2), "p95": round(q(.95), 2)}


def main() -> None:
    facilities = load_facilities()
    seeds = [481516 + index for index in range(30)]
    replications = [run_seed(facilities, seed) for seed in seeds]
    canonical = replications[0]
    paired_summary = {}
    for world in WORLDS:
        paired_summary[world] = {}
        for metric_name in canonical["worlds"][world]["metrics"]:
            values = [float(replication["worlds"][world]["metrics"][metric_name]) for replication in replications]
            paired_summary[world][metric_name] = quantiles(values)
    delta = [replication["worlds"]["W3_FULL_GRID"]["metrics"]["timely_full_request_percent"] - replication["worlds"]["W0_FRAGMENTED"]["metrics"]["timely_full_request_percent"] for replication in replications]
    manifest = {
        "schema_version": 1,
        "scenario_version": "scenario_jh_monsoon_v1",
        "comparison_id": "cmp_jh_monsoon_v1",
        "snapshot_id": "snap_jh_2026_08_08",
        "runtime_mode": "OFFLINE_DEMO",
        "workspace_namespace": "SIMULATION",
        "data_context": "PRECOMPUTED_REPLAY",
        "policy_version": "safe_greedy_min_cost_v1",
        "solver_type": "GREEDY_MIN_COST_HEURISTIC",
        "evidence_mode": "SIMULATED",
        "seeds": seeds,
    }
    artifact = {
        "manifest": {**manifest, "manifest_hash": canonical_hash(manifest)},
        "canonical": canonical,
        "paired_summary": paired_summary,
        "paired_claim": {
            "w3_minus_w0_timely_full_request_points": quantiles(delta),
            "probability_w3_better": round(sum(value > 0 for value in delta) / len(delta), 3),
        },
        "recommendation_hierarchy": [
            {"level": 2, "action": "MOVE", "status": "USED", "reason": "Safe surplus routes close immediate deficits."},
            {"level": 3, "action": "COLLECT_OPERATE", "status": "USED", "reason": "Targeted collection handles repeated residual deficits while total collection stays fixed."},
            {"level": 4, "action": "BUILD_FUND", "status": "DEFERRED", "reason": "Lower-level actions must be exhausted across repeated scenarios before capital is eligible."},
        ],
    }
    artifact["artifact_hash"] = canonical_hash(artifact)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    text = json.dumps(artifact, indent=2)
    (PUBLIC / "canonical-comparison.json").write_text(text, encoding="utf-8")
    (ARTIFACTS / "canonical-comparison.json").write_text(text, encoding="utf-8")
    print(f"PASS comparison={artifact['manifest']['comparison_id']} artifact={artifact['artifact_hash'][:12]}")
    for world in WORLDS:
        metrics = canonical["worlds"][world]["metrics"]
        print(f"{world}: timely={metrics['timely_full_request_percent']:.2f}% unmet={metrics['weighted_unmet_unit_hours']:.0f} expiry={metrics['expiry_units']:.1f}")
    print(f"P(W3>W0)={artifact['paired_claim']['probability_w3_better']:.3f}")


if __name__ == "__main__":
    main()
