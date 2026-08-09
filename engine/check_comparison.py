"""Validate Four Worlds artifact invariants and hashes."""

import hashlib
import json
from pathlib import Path

path = Path(__file__).parent / "artifacts" / "canonical-comparison.json"
artifact = json.loads(path.read_text(encoding="utf-8"))
stored_hash = artifact.pop("artifact_hash")
actual_hash = hashlib.sha256(json.dumps(artifact, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
worlds = artifact["canonical"]["worlds"]
checks = {
    "artifact hash": stored_hash == actual_hash,
    "30 paired seeds": len(artifact["manifest"]["seeds"]) == 30,
    "one tape shared by four worlds": len(worlds) == 4 and bool(artifact["canonical"]["tape_hash"]),
    "zero safety violations": all(world["metrics"]["safety_violations"] == 0 for world in worlds.values()),
    "W3 beats W0 service": worlds["W3_FULL_GRID"]["metrics"]["timely_full_request_percent"] > worlds["W0_FRAGMENTED"]["metrics"]["timely_full_request_percent"],
    "unmet demand stays explicit": all("weighted_unmet_unit_hours" in world["metrics"] for world in worlds.values()),
    "capital is deferred": artifact["recommendation_hierarchy"][-1]["status"] == "DEFERRED",
    "heuristic is not mislabeled optimal": all(world["solver_status"] != "OPTIMAL" for world in worlds.values()),
}
for label, passed in checks.items():
    print(f"{'PASS' if passed else 'FAIL'}  {label}")
if not all(checks.values()):
    raise SystemExit(1)
print(f"PASS  Four Worlds artifact {stored_hash[:12]} is internally valid")
