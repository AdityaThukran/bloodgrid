# BloodGrid API, Storage, Security, and Deployment Specification

Version: 1.0.0  
Status: normative  

## 1. Runtime profiles

### 1.1 DEMO_LOCAL — implementation target

The judging build runs entirely on the laptop:

~~~text
Browser
  → vinext/React web application and BFF
      → local D1/SQLite-compatible operational/demo store
      → local static assets (PMTiles, boundaries, fonts, route cache)
      → Python 3.12 FastAPI engine
          → immutable scenario/data artifacts
          → OR-Tools / HiGHS / forecast models
~~~

Properties:

- No Google API.
- No billing-enabled service.
- No runtime tile/geocoder dependency.
- No required internet connection.
- Precomputed canonical replay if live engine fails.
- Same contract shapes as the production reference.

### 1.2 HOSTED_REPLAY — optional public preview

The current vinext/Sites project may host the UI, D1 data, and precomputed scenario/replay artifacts. It does not claim a live Python optimization service unless one is separately deployed and health-checked. The hosted page must identify SNAPSHOT or PRECOMPUTED REPLAY mode.

### 1.3 PRODUCTION_REFERENCE — future pilot

~~~text
CDN/web UI
  → TypeScript BFF/API gateway
      → PostgreSQL + PostGIS
      → object storage
      → durable job queue/outbox
      → Python forecast/optimization/simulation workers
      → authorized external adapters
      → OIDC and audit/observability
~~~

This profile is a reference architecture, not an MVP deployment claim.

Runtime semantics are orthogonal:

- `runtimeMode`: `CONNECTED_LOCAL | OFFLINE_DEMO | HOSTED_REPLAY`.
- `workspaceNamespace`: `OPERATIONAL | SIMULATION`.
- `dataContext`: `LIVE_VIEW | FROZEN_SNAPSHOT | PRECOMPUTED_REPLAY`.
- record-level `evidenceMode`: the seven-value enum in the data contract.

The canonical demo is simultaneously `OFFLINE_DEMO + SIMULATION + FROZEN_SNAPSHOT`; fallback playback is `OFFLINE_DEMO + SIMULATION + PRECOMPUTED_REPLAY`.

## 2. Repository target

~~~text
app/                              vinext pages, route handlers, shell
  api/v1/                         BFF endpoints
  components/
    shell/
    map/
    inspector/
    requests/
    scenario/
    compare/
    evidence/
  lib/
    api/
    auth/
    config/
    map/
    state/
packages/
  contracts/                      JSON Schema and generated TS/Python types
  policy-fixtures/                demo-only reviewed policy packs
services/
  engine/                         Python service from engine specification
db/
  schema/                         normalized operational/event tables
  migrations/
data/
  source/                         immutable reviewed source snapshots
  canonical/                      normalized pilot snapshot
  scenarios/
  routes/
  manifests/
public/
  maps/jharkhand.pmtiles
  geo/jharkhand-districts.geojson
  routes/
  fonts/
  attribution/
scripts/
  bootstrap.ps1
  dev.ps1
  demo.ps1
  verify-offline.ps1
  build-route-cache.*
  build-demo-snapshot.*
tests/
  contract/
  integration/
  e2e/
  visual/
  offline/
docs/bloodgrid/
~~~

Current hardcoded rows in app/raktgrid-app.tsx are removed when the new contracts land. The existing application can remain available on a temporary legacy route until parity tests pass.

## 3. Service ownership

| Concern | Owner |
|---|---|
| User/session/role | BFF/auth layer |
| Canonical entities, observations, requests, approvals | Transactional data service/BFF |
| Immutable raw/source objects | object/file store |
| Snapshot validation/hash | shared contract validator + engine |
| Forecast/model execution | Python engine |
| Optimization/simulation/comparison | Python engine |
| Recommendation approval/commit | BFF, with engine plan reference |
| Map rendering | browser/MapLibre |
| Route computation | build-time OSRM process; cached artifacts at runtime |
| KPI calculation for runs | shared Python metrics module |
| UI view projections | BFF or prepared run frames |
| Audit | append-only audit/event persistence |

The Python engine never directly commits an operational transfer. It returns a recommendation/plan. The BFF verifies actor, snapshot version, policy, and plan freshness before recording approval and domain events.

## 4. Contract generation

Canonical request/response/event JSON Schemas live under packages/contracts.

Flow:

1. Define authoritative Pydantic/domain schema.
2. Export JSON Schema with stable IDs/version.
3. Generate or validate TypeScript types.
4. Run golden fixture round-trip in Python and TypeScript.
5. Block build on backward-incompatible change without version bump/migration.

Every payload contains schemaVersion. Enum strings are upper snake case. Unknown enum from a newer server is retained/displayed as unsupported, not coerced.

## 5. HTTP conventions

- Base path: /api/v1 for browser/BFF; /v1 for private engine.
- JSON UTF-8.
- ISO 8601 UTC timestamps.
- Typed ULID IDs only in v1: lowercase ASCII prefix plus underscore plus a canonical uppercase 26-character Crockford Base32 ULID, matched by `^[a-z][a-z0-9_]*_[0-9A-HJKMNP-TV-Z]{26}$`. The ULID is generated from 16 bytes, sorted by those bytes, and never case-normalized after acceptance.
- Cursor pagination; no unstable offset for event streams.
- Query filters use explicit repeated fields or comma-separated documented lists.
- Mutating calls require Idempotency-Key.
- Reads return ETag where versioned.
- Updates require If-Match or expectedVersion.
- Correlation ID accepted/returned as X-Correlation-Id.
- All responses include requestId and schemaVersion.
- Server never accepts client-supplied actor/role as authority; identity is derived from session.
- Maximum body sizes are endpoint-specific.
- API logs redact confidential payload fields.

### 5.1 Success envelope

~~~json
{
  "schemaVersion": "1.0",
  "requestId": "http_01K...",
  "data": {},
  "warnings": [],
  "meta": {
    "asOf": "2026-08-08T06:00:00Z",
    "snapshotId": "snap_...",
    "runtimeMode": "OFFLINE_DEMO",
    "workspaceNamespace": "SIMULATION",
    "dataContext": "FROZEN_SNAPSHOT",
    "artifactEvidenceMode": null,
    "evidenceSummary": {
      "OBSERVED": 0.18,
      "DERIVED": 0.07,
      "SYNTHETIC": 0.75
    }
  }
}
~~~

### 5.2 Error envelope

~~~json
{
  "schemaVersion": "1.0",
  "requestId": "http_01K...",
  "error": {
    "code": "SNAPSHOT_STALE",
    "message": "The selected snapshot is outside the operational freshness policy.",
    "fieldErrors": [
      {"path": "snapshotId", "code": "STALE", "message": "Inventory coverage is stale."}
    ],
    "retryable": false,
    "details": {
      "freshnessCoverage": 0.42,
      "policyId": "freshness_demo_v1"
    }
  }
}
~~~

Error details never contain secret/PII/stack trace in production. An incident/reference ID can map to protected logs.

## 6. Public BFF endpoints

### 6.1 System and configuration

~~~text
GET /api/v1/health
GET /api/v1/config/public
GET /api/v1/policies/active
GET /api/v1/sources
GET /api/v1/data-health
GET /api/v1/settings/general
PUT /api/v1/settings/general
GET /api/v1/users
POST /api/v1/users
PATCH /api/v1/users/:userId
POST /api/v1/policies/:policyVersionId/activate
GET /api/v1/finance/assumptions
~~~

Public config contains only non-secret UI/runtime values: mode, map asset URLs, attribution, feature flags, max demo scope, active policy IDs, build hash.

### 6.2 Network and state

~~~text
GET /api/v1/snapshots
GET /api/v1/snapshots/:snapshotId
POST /api/v1/snapshots/validate
GET /api/v1/network?...
GET /api/v1/nodes
GET /api/v1/nodes/:nodeId
GET /api/v1/nodes/:nodeId/properties
GET /api/v1/edges
GET /api/v1/edges/:edgeId
GET /api/v1/edges/:edgeId/properties
GET /api/v1/inventory
GET /api/v1/inventory/cohorts/:cohortId
GET /api/v1/inventory/lineage/:unitOrCohortId
~~~

Network query accepts snapshot/run/world/time, extent, zones, entity types, products, groups, thematic mode, evidence modes, minimum confidence, and alert class. Response is a bounded UI projection, not the entire database.

### 6.3 Requests and operations

~~~text
GET  /api/v1/requests
POST /api/v1/requests
GET  /api/v1/requests/:requestId
POST /api/v1/requests/:requestId/validate
POST /api/v1/requests/:requestId/match
POST /api/v1/requests/:requestId/cancel
POST /api/v1/requests/:requestId/close

GET  /api/v1/recommendations
GET  /api/v1/recommendations/:recommendationId
POST /api/v1/recommendations/:recommendationId/approve
POST /api/v1/recommendations/:recommendationId/refuse
POST /api/v1/recommendations/:recommendationId/why-not

GET  /api/v1/transfers
GET  /api/v1/transfers/:transferId
POST /api/v1/transfers/:transferId/dispatch
POST /api/v1/transfers/:transferId/arrive
POST /api/v1/transfers/:transferId/reconcile

POST /api/v1/outages
POST /api/v1/outages/:outageId/recover
~~~

`POST /requests/:id/match` is a convenience command that invokes `POST /plans` with that request; it does not own a second matching algorithm. Operator-initiated transfer proposals also go through `POST /plans`; a transfer order exists only after a RecommendedAction is approved. Request closure normally occurs automatically after all lines are reconciled; the explicit close endpoint requires an authorized structured closure reason. Deadline expiry is a scheduled domain event. Operational mutations require authorized role, expected aggregate version, reason code when applicable, and idempotency key.

### 6.4 Forecast, plan, scenario, and run

~~~text
POST /api/v1/forecasts
GET  /api/v1/forecasts/:forecastId

POST /api/v1/plans
GET  /api/v1/plans/:planId
POST /api/v1/plans/:planId/cancel

GET  /api/v1/scenarios
POST /api/v1/scenarios
GET  /api/v1/scenarios/:scenarioId
PUT  /api/v1/scenario-versions/:scenarioVersionId
POST /api/v1/scenarios/:scenarioId/validate
POST /api/v1/scenarios/:scenarioId/clone

POST /api/v1/runs
GET  /api/v1/runs/:runId
POST /api/v1/runs/:runId/cancel
POST /api/v1/runs/:runId/branches
GET  /api/v1/runs/:runId/events
GET  /api/v1/runs/:runId/frames
GET  /api/v1/runs/:runId/metrics
GET  /api/v1/runs/:runId/stream

POST /api/v1/comparisons
GET  /api/v1/comparisons/:comparisonId
POST /api/v1/comparisons/:comparisonId/cancel
POST /api/v1/comparisons/:comparisonId/branches
GET  /api/v1/comparisons/:comparisonId/events
GET  /api/v1/comparisons/:comparisonId/frames
GET  /api/v1/comparisons/:comparisonId/metrics
GET  /api/v1/comparisons/:comparisonId/stream
~~~

`POST /runs` launches one world/seed for debugging or a named single-world job. `POST /comparisons` launches the world × replication matrix and is the canonical Four Worlds entry point. A branch creates a new ScenarioVersion and child Comparison/WorldRuns, records parent IDs/hashes, regenerates the future tape, and applies the changed shock consistently across selected worlds. Published evidence is immutable; no in-place shock-mutation endpoint exists.

Scenario lifecycle is `DRAFT → VALIDATING → READY → ARCHIVED`. A PUT to a READY version creates a new version; it never mutates the ready record. Run lifecycle is `QUEUED → RUNNING → SUCCEEDED | FAILED | CANCELLED`. Comparison lifecycle is `QUEUED → RUNNING → SUCCEEDED | PARTIAL_FAILED | FAILED | CANCELLED`. Solver outcome is a separate field. Playback is client state only.

### 6.5 Evidence/export/audit

~~~text
GET  /api/v1/metrics/definitions
GET  /api/v1/runs/:runId/manifest
POST /api/v1/runs/:runId/evidence-bundle
GET  /api/v1/exports/:exportId
GET  /api/v1/audit
GET  /api/v1/quality-findings
POST /api/v1/quality-findings/:id/resolve
POST /api/v1/observations/:id/quarantine
POST /api/v1/observation-resolutions
POST /api/v1/entity-merges
POST /api/v1/sources/:sourceId/quarantine
POST /api/v1/comparisons/:comparisonId/evidence-bundle
~~~

## 7. Engine-private endpoints

~~~text
POST /v1/snapshots/validate
POST /v1/forecasts/generate
GET  /v1/forecasts/:id
POST /v1/plans
GET  /v1/plans/:id
POST /v1/plans/:id/why-not
POST /v1/scenarios/validate
POST /v1/runs
GET  /v1/runs/:id
POST /v1/runs/:id/cancel
POST /v1/runs/:id/branches
GET  /v1/runs/:id/events
GET  /v1/runs/:id/state
GET  /v1/runs/:id/frames
GET  /v1/runs/:id/metrics
GET  /v1/runs/:id/stream
POST /v1/comparisons
GET  /v1/comparisons/:id
POST /v1/comparisons/:id/cancel
POST /v1/comparisons/:id/branches
GET  /v1/comparisons/:id/events
GET  /v1/comparisons/:id/frames
GET  /v1/comparisons/:id/metrics
GET  /v1/comparisons/:id/stream
~~~

Private engine endpoints bind to localhost in demo mode and are not exposed directly to the browser.

## 8. Core payloads

### 8.1 Plan request

~~~json
{
  "schemaVersion": "1.0",
  "snapshotId": "snap_01...",
  "planningMode": "OPERATIONAL",
  "asOf": "2026-08-08T06:00:00Z",
  "horizonSeconds": 21600,
  "objectiveProfileId": "clinical_equity_v1",
  "policyPackId": "jharkhand_demo_v1",
  "scenarioSetId": null,
  "requestedPlanValiditySeconds": 1800,
  "maxRuntimeMs": 2000,
  "deterministic": true,
  "seed": 481516,
  "allowedActionTypes": ["ALLOCATE", "TRANSFER"],
  "requestIds": ["req_..."]
}
~~~

### 8.2 Plan result

~~~json
{
  "schemaVersion": "1.0",
  "planId": "plan_...",
  "snapshotId": "snap_...",
  "status": "OPTIMAL",
  "actions": [
    {
      "recommendationId": "rec_...",
      "proposalFeasible": true,
      "executionFeasible": false,
      "pendingApprovalRoleIds": ["REGIONAL_OPERATOR"],
      "planValidUntil": "2026-08-08T06:30:00Z",
      "expectedCommitmentSeconds": 1800
    }
  ],
  "unfulfilled": [],
  "objectiveTiers": [],
  "bindingConstraints": [],
  "rejectedAlternatives": [],
  "assumptions": [],
  "warnings": [],
  "expectedKpis": [],
  "uncertainty": {},
  "solver": {
    "name": "ortools-min-cost-flow",
    "version": "...",
    "runtimeMs": 74,
    "gap": 0,
    "deterministic": true
  },
  "policyPackId": "jharkhand_demo_v1",
  "inputHash": "sha256:...",
  "planHash": "sha256:..."
}
~~~

### 8.3 Recommendation decision

~~~json
{
  "schemaVersion": "1.0",
  "decision": "REFUSE",
  "reasonCode": "SOURCE_REQUIRES_LOCAL_RESERVE",
  "expectedVersion": 7,
  "requestedCommitmentSeconds": null
}
~~~

`DEMO_LOCAL` accepts controlled reason codes only; it has no free-text note field. `verificationReference` is an opaque random token with no patient/EMR/ABHA semantics. The server derives actor/time/role. Approval validates `planValidUntil`, source inventory/aggregate versions, policy version, actor scope, pending approval set, and the requested commitment against policy bounds before atomically creating reservations/transfer order and returning `commitmentUntil`.

### 8.4 Scenario manifest

~~~json
{
  "schemaVersion": "1.0",
  "scenarioId": "scn_...",
  "scenarioVersionId": "scnv_...",
  "version": 3,
  "scenarioStatus": "READY",
  "name": "Jharkhand monsoon platelet crisis",
  "baseSnapshotId": "snap_...",
  "horizon": {
    "start": "2026-08-08T06:00:00Z",
    "end": "2026-08-15T06:00:00Z"
  },
  "presentationSeed": 481516,
  "evidenceReplicationCount": 30,
  "worlds": [
    "W0_FRAGMENTED",
    "W1_ADVICE_ONLY",
    "W2_GRID_CONTROL",
    "W3_FULL_GRID"
  ],
  "shocks": [],
  "contractVersion": "1.0.0",
  "applicationBuildHash": "sha256:...",
  "codeCommit": "...",
  "dependencyLockHash": "sha256:...",
  "generatorVersion": "synthetic_jh_v1",
  "solverVersions": {"ortools": "...", "highs": "..."},
  "routeManifestHash": "sha256:...",
  "kpiPackVersion": "kpi_v1",
  "clinicalPolicyPackId": "jharkhand_demo_clinical_v1",
  "worldPolicyIds": {
    "W0_FRAGMENTED": "fragmented_v1",
    "W1_ADVICE_ONLY": "advice_only_v1",
    "W2_GRID_CONTROL": "grid_control_v1",
    "W3_FULL_GRID": "full_grid_v1"
  },
  "modelIds": {},
  "initialStateHash": "sha256:...",
  "exogenousTapeHash": "sha256:...",
  "dataQualityReportHash": "sha256:...",
  "deterministicSettings": {"threads": 1, "canonicalJson": "RFC8785-JCS"},
  "artifactChecksums": {},
  "perWorldResultHashes": {},
  "perWorldEventHashes": {},
  "sourceCoverage": {},
  "artifactEvidenceMode": "SIMULATED",
  "manifestHash": "sha256:..."
}
~~~

### 8.5 Run frame

Frames are prepared for smooth playback and do not replace canonical events.

~~~json
{
  "schemaVersion": "1.0",
  "comparisonId": "cmp_...",
  "replicationIndex": 0,
  "seed": 481516,
  "runId": "run_...",
  "worldId": "W3_FULL_GRID",
  "sequence": 48,
  "correlationId": "cmp_...",
  "simulationTime": "2026-08-09T00:00:00Z",
  "nodeStates": [],
  "edgeStates": [],
  "activeActions": [],
  "eventsSincePrevious": [],
  "metrics": [],
  "manifestRef": {"manifestId": "manifest_...", "manifestHash": "sha256:..."},
  "stateHash": "sha256:..."
}
~~~

Static seed/model/config fields live in `RunManifestRef`, not repeated inside every frame. A presentation frame contains only this seed’s `MetricValue[]`; aggregate intervals never leak into it. `PresentationRunView` wraps four synchronized WorldRuns for one seed. `ComparisonSummaryView` carries `n`, paired deltas, bootstrap intervals, probability of improvement, exclusions, and evidence-job manifest for completed replications.

Generated JSON Schemas are mandatory for `MapProjection`, `NodeView`, `EdgeView`, `ZoneView`, `DisruptionView`, `CoverageSurfaceView`, `LegendSpec`, `Money`, `MetricValue`, `RunFrame`, `RunManifestRef`, `PresentationRunView`, and `ComparisonSummaryView`. Every nullable field has a `nullReason`; records carry freshness, evidence composition, and quality flags. `Money` is `{amountMinor, currency}`. Python↔TypeScript golden fixtures cover every schema.

`MetricValue` contains `metricDefinitionId`, value, canonical/display unit, numerator, denominator, evaluated window, segment, `nullReason`, evidence coverage, uncertainty, comparison basis, improvement direction, and computation version. The UI may format but may not invent metric identity, denominator, or delta semantics.

## 9. Streaming

SSE is sufficient for the MVP. Ordinary HTTP results use the success/error envelope; each SSE payload is independently self-describing and does not use that envelope:

GET /api/v1/runs/:runId/stream
GET /api/v1/comparisons/:comparisonId/stream

Event types:

- run.status
- run.progress
- run.frame
- run.warning
- run.succeeded
- run.failed
- run.cancelled
- comparison.status
- comparison.frame_batch
- comparison.succeeded
- comparison.partial_failed

Each SSE payload carries `schemaVersion`, `streamId`, monotonic `streamSequence`, `correlationId`, lifecycle status, and its typed data. `Last-Event-ID` resumes by stream sequence. Stream payloads are bounded. Canonical events are fetched separately with cursor pagination. The comparison stream multiplexes world/replication progress and presentation frames so the browser never opens 120 WorldRun streams for a 30-replication comparison.

The browser reconnects with exponential backoff and switches to polling after repeated failure. A disconnected stream does not cancel the engine run.

## 10. Concurrency and idempotency

- Aggregate tables carry version integer.
- Mutation includes expectedVersion/If-Match.
- Version conflict returns 409 AGGREGATE_VERSION_CONFLICT with current reference.
- Idempotency table stores actor, route, key, canonical request hash, response reference, and expiry.
- Same key/same body returns the prior result.
- Same key/different body returns 409 IDEMPOTENCY_CONFLICT.
- Request allocation/reservation uses a serializable transaction or equivalent atomic conditional update.
- Outbox records are written in the same transaction as domain changes.
- Engine plan approval revalidates all hard preconditions against current version.

## 11. Persistence model

### 11.1 Demo database

Use the current Drizzle/D1-compatible SQLite layer for:

- users/session references where applicable;
- canonical facility/zone/edge metadata;
- observations/snapshots;
- de-identified requests;
- recommendations/decisions;
- transfers/events;
- scenario/run metadata;
- metric results and audit.

Large event streams, frames, PMTiles, route geometry, source objects, and model artifacts are files/object assets referenced by checksum/path.

### 11.2 Production database

PostgreSQL + PostGIS reference with typed tables:

Registry/evidence:

- schema_version
- source_registry
- ingestion_run
- raw_object
- property_definition
- observation
- observation_resolution
- quality_finding

Geography/resources:

- admin_area
- service_zone
- facility
- facility_alias
- facility_capability
- asset
- storage_device
- vehicle
- staff_capacity

Graph:

- network_edge
- route_candidate
- edge_observation
- transfer_agreement

Product/inventory:

- product_type
- expiry_rule
- compatibility_rule
- donation
- product_unit
- product_lineage
- inventory_event
- inventory_snapshot
- inventory_cohort_projection

Operations:

- component_request
- request_line
- allocation
- reservation
- transfer_order
- transfer_item
- trip
- temperature_observation

Models/runs:

- model
- model_version
- forecast_run
- forecast_point
- optimization_run
- recommended_action
- constraint_explanation
- scenario
- scenario_version
- comparison
- comparison_replication
- world_run
- shock_event
- metric_definition
- metric_result
- run_artifact

Governance:

- policy_pack
- policy_version
- approval
- audit_event
- domain_event
- outbox
- idempotency_record

Core fields remain typed. JSON is limited to versioned extensible payloads, distributions, and manifests.

## 12. Domain event store

~~~text
event_id
namespace
tenant_or_project_id
run_id nullable
world_id nullable
stream_id
stream_sequence
aggregate_type
aggregate_id
aggregate_sequence
event_type
event_version
occurred_at
recorded_at
actor_type
actor_id
source_id
correlation_id
causation_id
payload
metadata
previous_hash
event_hash
~~~

Uniqueness is scoped by `(namespace, tenant_or_project_id, aggregate_type, aggregate_id, aggregate_sequence)` and `(namespace, tenant_or_project_id, stream_id, stream_sequence)`. Operational events require null `run_id/world_id`; simulation events require both. PostgreSQL RLS/separate roles and demo-store check constraints prevent a simulation writer from addressing operational projections. Hash chains are per stream and namespace.

Core events:

- FacilityRegistered/CapabilityChanged.
- InventoryReported/Reconciled.
- UnitCollected/Prepared/Released/Quarantined/Reserved/Dispatched/Arrived/Issued/Returned/Discarded/Expired.
- TemperatureExcursionDetected.
- RequestCreated/Verified/Cancelled/Expired/Closed.
- AllocationProposed/Approved/Rejected.
- TransferProposed/Approved/Refused/Dispatched/Arrived/Reconciled.
- RouteClosed/Reopened.
- DeviceFailed/Recovered.
- PowerOutageStarted/Restored.
- ForecastGenerated.
- OptimizationCompleted.
- RecommendationAccepted/Rejected.
- ScenarioVersionReady/ScenarioBranched/ComparisonStarted/WorldRunCompleted/ComparisonCompleted.
- ManualOverrideApplied.

Events are immutable. Correction uses a compensating event. Projection rebuild is testable. Event hash covers RFC-8785 canonical payload plus namespace, stream sequence, and previous hash. Audit event is separate from domain event.

Normative mutation ownership:

| Current aggregate/state | Command/event | Authorized role | Endpoint owner | Next state/effect |
|---|---|---|---|---|
| Request DRAFT | verify | `CENTRE_OPERATOR` or `REGIONAL_OPERATOR` | `/requests/:id/validate` | VERIFIED |
| Request VERIFIED/OPEN | match | planner-capable role | `/requests/:id/match` → `/plans` | MATCHING, immutable Plan |
| RecommendedAction PROPOSED | approve/refuse | scoped `CENTRE_OPERATOR`/`REGIONAL_OPERATOR` | `/recommendations/:id/approve|refuse` | APPROVED plus Reservation/Transfer, or REFUSED |
| Transfer APPROVED | dispatch | `DISPATCHER` or scoped operator | `/transfers/:id/dispatch` | DISPATCHED then IN_TRANSIT event |
| Transfer IN_TRANSIT | arrive/reconcile | destination operator | `/transfers/:id/arrive|reconcile` | ARRIVED → RECONCILED/CLOSED |
| Request any nonterminal | cancel/close | scoped operator with reason code | `/requests/:id/cancel|close` | CANCELLED/CLOSED; deadline worker emits EXPIRED |
| Facility/device/route available | report outage | scoped operator/steward | `/outages` | versioned unavailable observation/event |
| Active outage | recover | scoped operator/steward | `/outages/:id/recover` | restored observation/event |
| Conflicted observations | choose active value | `DATA_STEWARD` | `/observation-resolutions` | resolution record; source rows retained |
| Duplicate entities | merge aliases | `DATA_STEWARD` | `/entity-merges` | canonical ID retained; aliases/source keys preserved |
| ScenarioVersion READY | branch with change | `DEMO_OPERATOR` or `PLANNER` | `/comparisons/:id/branches` | new DRAFT/READY child version and comparison; parent immutable |

Clinical product release/crossmatch remains an externally recorded acknowledgement; no BloodGrid role performs clinical authorization.

## 13. Snapshot and artifact layout

~~~text
data/
  source/<source-id>/<retrieval-date>/
    raw.*
    source-manifest.json
  canonical/<snapshot-id>/
    snapshot.json
    facilities.parquet
    zones.geojson
    edges.parquet
    inventory.parquet
    requests.parquet
    observations.parquet
    quality-report.json
    manifest.json
  routes/<route-version>/
    matrix.parquet
    geometry.geojson
    manifest.json
  scenarios/<scenario-id>/<version>/
    scenario.json
    shock-tape.jsonl
    manifest.json
  runs/<run-id>/
    manifest.json
    events.jsonl.zst
    checkpoints/
    frames.jsonl.zst
    metrics.parquet
    explanations.json
    result.json
  comparisons/<comparison-id>/
    manifest.json
    replication-index.json
    summary-metrics.parquet
    presentation-view.json
    comparison-summary.json
~~~

Every manifest records SHA-256 checksums. UI preflight checks the demo-critical assets.

All manifest/event/request hashes use the engine’s RFC 8785/JCS canonicalization contract: UTF-8/NFC, millisecond UTC timestamps, integer canonical units, no NaN/Infinity, schema-declared array ordering, and SHA-256 over canonical bytes. A manifest excludes its own hash field. Contract tests publish cross-language Python/TypeScript golden byte/hash vectors.

## 14. Map and route asset contract

### 14.1 Basemap

- public/maps/jharkhand.pmtiles.
- PMTiles protocol registered with MapLibre.
- Style references only local sprites/glyphs or self-hosted assets.
- OSM/OpenMapTiles/Protomaps attribution stored in public/attribution and visible.
- Server supports byte-range requests and correct MIME/CORS where hosted.
- Fallback neutral district style loads without PMTiles.

### 14.2 Route cache

Build-time process:

1. Resolve canonical facility coordinates.
2. Build or obtain Jharkhand OSM extract.
3. Run OSRM car/approved profile locally.
4. Calculate candidate route/table results.
5. Validate outliers/disconnections manually.
6. Store distance/time distributions, geometry, engine/profile/map versions, calculation time, checksum.
7. Generate labelled straight-line estimate only for display when no road route exists; do not treat it as authorized feasible transport without explicit policy.

No routing API credential is required at runtime.

## 15. Configuration and credentials

### 15.1 Required demo environment

~~~text
BLOODGRID_RUNTIME_MODE=OFFLINE_DEMO
BLOODGRID_WORKSPACE_NAMESPACE=SIMULATION
BLOODGRID_DATA_CONTEXT=FROZEN_SNAPSHOT
BLOODGRID_ENGINE_URL=http://127.0.0.1:8765
BLOODGRID_DATABASE_URL=<local binding/path managed by runtime>
BLOODGRID_DEFAULT_SNAPSHOT_ID=snap_...
BLOODGRID_DEFAULT_SCENARIO_ID=scn_...
BLOODGRID_MAP_STYLE_URL=/maps/style.json
BLOODGRID_PMTILES_URL=/maps/jharkhand.pmtiles
BLOODGRID_ROUTE_MATRIX_PATH=<absolute or app-owned path>
BLOODGRID_ARTIFACT_ROOT=<absolute app-owned path>
BLOODGRID_FALLBACK_CAPABILITIES_PATH=<absolute or app-owned manifest path>
BLOODGRID_LOG_LEVEL=INFO
~~~

Do not set or require GOOGLE_MAPS_API_KEY.

### 15.2 Optional production secrets

- OIDC client secret/private signing material.
- Database credential.
- Object-store credential.
- External authorized source credentials.
- Observability DSN/token.

All use server environment/secret manager and are absent from client config, repository, evidence bundle, and logs.

### 15.3 Example file

Commit .env.example with names and safe placeholders only. Real .env files remain ignored. Startup validates presence/format and prints user-safe remediation without values.

## 16. Authentication and authorization

Demo Viewer can be local anonymous/read-only. Operational profiles require authenticated identity.

Reference roles:

- PUBLIC_VIEWER
- DEMO_OPERATOR
- PLANNER
- CENTRE_OPERATOR
- REGIONAL_OPERATOR
- DISPATCHER
- DATA_STEWARD
- AUDITOR
- ADMIN

Authorization dimensions:

- action;
- geography;
- facility;
- evidence mode;
- operational versus simulation namespace;
- data classification;
- export capability.

Sensitive writes re-check authorization server-side and may require dual approval. Centre operator scope defaults to own facility. Clinical approval, crossmatch, and final release remain external; BloodGrid stores only an authorized acknowledgement reference.

| Capability | PUBLIC_VIEWER | DEMO_OPERATOR | PLANNER | CENTRE_OPERATOR | REGIONAL_OPERATOR | DISPATCHER | DATA_STEWARD | AUDITOR | ADMIN |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Read public/synthetic views | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Run/reset/branch simulation | – | ✓ | ✓ | – | ✓ | – | – | read | ✓ |
| Create/verify own-facility request | – | demo only | – | ✓ | ✓ | – | – | read | ✓ |
| Approve recommended transfer action | – | demo only | – | own scope | regional scope | – | – | read | ✓ |
| Dispatch/reconcile transfer | – | demo only | – | own scope | ✓ | ✓ | – | read | ✓ |
| Build tactical/strategic plan | – | demo only | ✓ | – | ✓ | – | – | read | ✓ |
| Resolve evidence/entity conflict | – | – | – | – | – | – | ✓ | read | ✓ |
| Manage users/policy activation | – | – | – | – | – | – | – | read | ✓ |

`DEMO_OPERATOR` writes only the `SIMULATION` namespace. `PUBLIC_VIEWER` cannot start/reset runs. Human UI labels map directly to these IDs; no separate UI-only role enum exists.

## 17. Security requirements

- Bind private engine to loopback in demo.
- Validate all JSON/file schemas and size limits.
- Sanitize filenames and prevent path traversal.
- Allowlist local artifact roots.
- CSRF protection for cookie-auth mutations.
- Secure/HttpOnly/SameSite cookies.
- CORS denies unapproved origins.
- Content Security Policy allows required local map workers/blobs only.
- Rate-limit login, run creation, export, and mutation.
- Prevent server-side request forgery in source adapters.
- No arbitrary user URL fetch in MVP.
- `DEMO_LOCAL` request/decision forms use controlled reason codes and opaque verification tokens only; no free-text patient/operational notes.
- Untrusted imports pass size/type/PII/secret/executable-content scanning before immutable storage; rejected PII is not retained outside the expiring security-quarantine procedure.
- `DEMO_LOCAL` disables P2 confidential operational imports and real rare-phenotype records.
- Formula/query/markdown output is escaped before rendering.
- Audit authentication, sensitive read/export, mutation, approval, override, and policy changes.
- Redact contacts, tokens, request bodies, and confidential observations in logs.
- Dependency lock, SBOM, secret scan, static analysis, and vulnerability scan.
- Backups/checkpoints checksummed and restore-tested.
- Scenario imports cannot reference files outside approved roots or execute code.
- Model artifacts are checksummed/allowlisted; no arbitrary pickle from uploads.
- Recommendations cannot auto-execute.

## 18. Observability

### 18.1 Structured logs

Fields:

- timestamp, level, service, build hash;
- request/correlation/causation IDs;
- actor pseudonymous ID/role where permitted;
- snapshot/run/world;
- endpoint/event/status/runtime;
- solver/model/policy version;
- warning/error code;
- no secret/PII.

### 18.2 Metrics

- HTTP latency/error/rate.
- engine queue/run duration/status/gap/fallback.
- stream connections/reconnects.
- snapshot freshness/coverage.
- ingestion rows/rejections/findings.
- event projection lag.
- DB/outbox health.
- map asset/preflight result.
- memory/CPU/disk.

### 18.3 Health

GET /api/v1/health returns:

- web/database;
- engine reachable and version;
- default snapshot/scenario;
- PMTiles/style/routes/boundaries;
- policy/model/contracts compatibility;
- available disk/memory warning;
- canonical replay readiness.

No secret path/value is returned in public hosted mode.

## 19. Local scripts

bootstrap.ps1:

- discover supported Python 3.12 and Node;
- create virtual environment;
- install locked dependencies;
- verify checksums/assets;
- initialize local DB/migrations;
- never overwrite existing secrets/data without explicit path.

dev.ps1:

- start engine hidden on 127.0.0.1:8765;
- start web development server;
- wait for health;
- print local URL;
- preserve logs in project-owned runtime directory.

demo.ps1:

- set OFFLINE_DEMO;
- run preflight;
- start services;
- open canonical demo;
- expose reset/diagnostic guidance.

verify-offline.ps1:

- block outbound network in test/browser profile where possible;
- hard refresh;
- validate map/style/fonts/routes/scenario/evidence;
- run canonical precomputed and live engine paths;
- fail on external request/console error/missing attribution.

## 20. Deployment and recovery

### 20.1 Demo release

1. Build web and engine.
2. Migrate clean demo DB.
3. Validate canonical snapshot/scenario.
4. Recompute and hash canonical run.
5. Package local PMTiles/routes/fonts/evidence plus canonical, refusal, and degraded-confidence precomputed branches and `fallbackCapabilities`.
6. Run unit/contract/integration/e2e/visual/offline/performance tests.
7. Start from clean restart twice.
8. Test live engine and precomputed replay.
9. Generate release manifest and checksum list.
10. Archive package without secrets/runtime user data.

### 20.2 Recovery

- If engine unavailable: offer precomputed canonical, refusal, and degraded-confidence replays with matching manifests. Enable only branch controls declared in `fallbackCapabilities` and label them precomputed.
- If DB corrupt: recreate demo DB from canonical snapshot/events.
- If PMTiles missing: neutral district canvas; preflight blocks judging release.
- If route cache missing: evidence run blocked; UI may show labelled estimated geometry.
- If run interrupted: resume checkpoint and verify state hash.
- If service worker stale: build-hash mismatch prompts safe cache update/reset.

## 21. API/storage acceptance

- BG-API-001: Browser never calls private engine directly.
- BG-API-002: Every mutation is idempotent and version checked.
- BG-API-003: Approval revalidates current physical/policy preconditions.
- BG-API-004: Error/status enums distinguish optimal, timeout, degraded, infeasible, invalid, failed.
- BG-API-005: SSE resumes from sequence and polling fallback works.
- BG-API-006: One `runId` identifies one world/seed; comparison endpoints own multi-world/replication status, frames, metrics, and stream.
- BG-API-007: Scenario, run, comparison, solver, and playback contracts use separate lifecycle enums.
- BG-API-008: Request matching and operator transfer proposals use the single plan service; action approval is per recommendation.
- BG-API-009: Outage/recovery, request closure, evidence resolution, identity merge, source quarantine, Finance, and Admin mutations have explicit endpoints/RBAC.
- BG-API-010: HTTP envelopes and SSE/RunFrame payloads each carry their required schema, sequence, and correlation identity without clinical-request ID collision.
- BG-CONTRACT-001: Python/TypeScript golden fixtures round-trip.
- BG-CONTRACT-002: Breaking schema requires version/migration.
- BG-STORE-001: Raw source, observation, domain event, and run artifact history is immutable/checksummed.
- BG-STORE-002: Projection rebuild reproduces state.
- BG-STORE-003: Unit/cohort/event conservation enforced transactionally and by independent tests.
- BG-MAPDATA-001: PMTiles and routes include source/version/attribution.
- BG-DEPLOY-001: Offline demo starts from clean machine profile with documented commands.
- BG-DEPLOY-002: Airplane-mode hard refresh has no failed external request.
- BG-DEPLOY-003: Precomputed fallback matches canonical manifest hash.
- BG-DEPLOY-004: Fallback capabilities include canonical, refusal, and degraded-confidence branches and disable every unbundled control.
- BG-SEC-001: No secret/PII in client, logs, source, URL, evidence, or release archive.
- BG-SEC-002: Simulation cannot mutate operational namespace.
- BG-SEC-003: Scenario/model uploads cannot execute arbitrary code or escape approved paths.
- BG-SEC-004: Untrusted PII is rejected before canonical persistence and the release archive passes an independent DLP scan.

## 22. Definition of done

- Target repository structure exists.
- Web/BFF/engine contracts validate and round-trip.
- Normalized storage replaces the one-table hardcoded prototype model.
- Event/audit/idempotency/outbox paths are tested.
- All listed MVP endpoints exist with authorization and error contracts.
- Local PMTiles/route assets work with attribution.
- Demo scripts start/diagnose/reset.
- Live engine and fallback replay both function.
- Offline, security, recovery, and clean-restart gates pass.
