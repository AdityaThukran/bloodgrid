# BloodGrid — Canonical Specification Index

Status: **implementation-ready specification**  
Working product name: **BloodGrid**  
Legacy prototype name: **RaktGrid** (code/history only; do not use in new product copy)  
Pilot geography: **Jharkhand, India**  
Specification version: **1.0.0**  
Specification date: **2026-08-08**  

## 1. Canonical product statement

BloodGrid is a human-governed decision system and digital twin for operating a blood-supply network as one system. It combines attributed graph state, demand and collection forecasts, operational optimization, multi-timescale planning, simulation, data-confidence controls, and an accountable approval workflow.

It continuously answers four questions:

1. What is the network state, and how trustworthy is each observation?
2. Where will clinically valid component demand exceed safe available supply?
3. Which action should be taken now, next week, or next quarter?
4. Does that action outperform fragmented operation under the same exogenous conditions?

The operating hierarchy is non-negotiable:

> **Move existing blood before collecting more. Collect more before building more. Build only where repeated evidence shows a structural deficit.**

BloodGrid is not a blood marketplace, blood bank, clinical transfusion authority, donor social network, eRaktKosh replacement, or autonomous allocator. It recommends and explains; licensed facilities and authorized operators approve and execute.

## 2. Scientific thesis

The product is designed to test—not assume—the following hypothesis:

> Whole-system visibility, governance, and multi-timescale allocation can make the same physical blood supply and funding produce materially better timely fulfilment, lower avoidable expiry, and more equitable access than fragmented operation.

The canonical experiment gives all four worlds the same initial-state hash, physical/clinical rules, and pre-generated exogenous event tape. Each world then evolves its own truth state because its endogenous decisions and consequences are allowed to diverge:

1. Fragmented baseline.
2. Optimizer recommendations without Grid governance.
3. Grid visibility/governance with a transparent heuristic.
4. Full BloodGrid with forecasting, uncertainty-aware optimization, and rolling control.

This decomposition attributes value separately to optimization and to the operating system that makes recommendations executable.

## 3. Frozen decisions

These decisions are closed for the first implementation unless a written architecture decision supersedes them.

| ID | Decision |
|---|---|
| BG-ADR-001 | Build the first credible pilot for Jharkhand, not Delhi NCR. |
| BG-ADR-002 | Model a two-layer graph: physical facilities plus 24 district/service zones. |
| BG-ADR-003 | Start with approximately 20–30 validated physical blood facilities and a bounded hospital/demand layer; do not ingest every public row blindly. |
| BG-ADR-004 | Use MapLibre GL JS; do not use Google Maps. |
| BG-ADR-005 | Use a local Jharkhand PMTiles basemap for the judging build; preserve required OpenStreetMap attribution. |
| BG-ADR-006 | Use a precomputed route/time matrix for the offline demo. OSRM is the reproducible route-building tool, not a required live dependency. |
| BG-ADR-007 | Use CPU-first forecasting and optimization. No GNN is part of MVP. |
| BG-ADR-008 | Use Python 3.12 for the engine, FastAPI/Pydantic for contracts, OR-Tools for operational optimization, and HiGHS for larger MILP work. |
| BG-ADR-009 | Keep the existing TypeScript/vinext application as the UI host, but replace its hardcoded product model with the contracts in this specification. |
| BG-ADR-010 | Treat every decision-relevant property through a typed registry with unit, time, provenance, confidence, freshness, and semantic role. |
| BG-ADR-011 | Keep clinical and physical constraints hard. Cost cannot buy a clinically unsafe plan. |
| BG-ADR-012 | Separate forecast demand from verified clinical requests. Forecasts may reposition stock; they do not create fictional patient orders. |
| BG-ADR-013 | Separate truth state from observed state in simulation so reporting delay and inaccurate inventory can be tested. |
| BG-ADR-014 | Use an append-only event log and immutable run manifests for reproducibility. |
| BG-ADR-015 | Use the four-world paired comparator as the signature demonstration and the primary evidence mechanism. |
| BG-ADR-016 | Default to no patient-identifying data. The prototype operates on de-identified request and facility data. |
| BG-ADR-017 | Every recommendation requires a human decision, a rationale, and an audit event. |
| BG-ADR-018 | The judging build must run without API keys and must retain a complete precomputed fallback. |
| BG-ADR-019 | Economic claims from synthetic/calibrated runs must be labelled modeled; no simulated saving is presented as audited real-world saving. |
| BG-ADR-020 | Branding remains a deferred decision; `BloodGrid` is the working product name and `RaktGrid` is legacy prototype terminology only. |
| BG-ADR-021 | Freeze identity as `ScenarioVersion → Comparison → Replication(seed) → WorldRun`; one `runId` identifies one world and one seed. |
| BG-ADR-022 | Keep scenario lifecycle, computation lifecycle, solver outcome, and client playback state as separate enums. |
| BG-ADR-023 | Use seven evidence modes—`OBSERVED`, `DERIVED`, `ESTIMATED`, `IMPUTED`, `SYNTHETIC`, `SIMULATED`, `UNKNOWN`; record manual override as observation method and audit provenance, not as an evidence mode. |
| BG-ADR-024 | Approve or refuse immutable recommended actions individually; approval creates reservations/transfer orders after current-state revalidation. |
| BG-ADR-025 | Keep `runtimeMode`, `workspaceNamespace`, and `dataContext` orthogonal so offline simulation and precomputed replay can coexist without semantic overloading. |

## 4. Specification set

| Document | Owns |
|---|---|
| [01-product-system-spec.md](./01-product-system-spec.md) | Product boundary, users, workflows, functional requirements, counterfactual experiment, and acceptance scope. |
| [02-data-kpi-contract.md](./02-data-kpi-contract.md) | Entity model, node/edge property registry, evidence envelope, source precedence, data quality, synthetic calibration, privacy, and exact KPI definitions. |
| [03-engine-model-spec.md](./03-engine-model-spec.md) | State/action model, forecasting, optimization, robust planning, simulator, Four Worlds, explanations, determinism, performance, and engine tests. |
| [04-ui-map-spec.md](./04-ui-map-spec.md) | Three-zone workspace, map behavior, layers, visualization grammar, interactions, design tokens, responsive behavior, accessibility, and UI acceptance criteria. |
| [05-api-storage-deployment-spec.md](./05-api-storage-deployment-spec.md) | Runtime topology, repository layout, REST/event contracts, persistence, security, configuration, no-key mapping, local/hosted deployment, and observability. |
| [06-execution-validation-plan.md](./06-execution-validation-plan.md) | Ordered backlog, dependencies, test matrix, demo script, risk register, traceability, release gates, and definition of done. |
| [07-requirement-traceability.csv](./07-requirement-traceability.csv) | Machine-checkable one-row-per-ID mapping from requirement to task, contract/API, named test, and release evidence. |

If two documents conflict, precedence is:

1. Safety and system-boundary rules in this index.
2. Exact data and policy contracts.
3. Engine contracts.
4. API/storage contracts.
5. Product and UI behavior.
6. Execution sequencing.

Conflicts must be resolved by updating all affected documents and recording the change in a new ADR row.

## 5. Source and evidence hierarchy

Policy authority and factual observation are different dimensions:

- Policy-authority default: applicable law/regulation → expert-approved clinical pack → approved facility/operating policy.
- Observation default: signed/direct facility ledger or authorized export → verified reconciliation → official eRaktKosh reviewed record → official facility/government aggregate → licensed open geospatial data → peer-reviewed research → calibrated synthetic value → demonstration assumption.

These are fallbacks, not universal orderings. The normative observation precedence is `PropertyDefinition.sourcePrecedence[]`, because inventory, licensing, route geometry, demographics, and research-derived priors have different authoritative sources. Lower-priority evidence never silently overwrites higher-priority evidence. Conflicts are stored, surfaced, and resolved through an explicit `observation_resolution` record. Golden precedence fixtures are required for inventory, licensing, routing, and demographics.

The existing project research register remains the starting public-source inventory: [`research/data/source_register.csv`](../../research/data/source_register.csv).

Key technical references:

- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)
- [PMTiles with MapLibre](https://docs.protomaps.com/pmtiles/maplibre)
- [OSRM API](https://project-osrm.org/docs/)
- [OpenFreeMap quick start](https://openfreemap.org/quick_start/)
- [eRaktKosh stock availability](https://eraktkosh.mohfw.gov.in/BLDAHIMS/bloodbank/stockAvailability.cnt)
- [National Standards for Blood Centres and Blood Transfusion Services](https://clinicalestablishments.mohfw.gov.in/sites/default/files/2023-03/1491_0.pdf)

## 6. Non-negotiable evidence labels

Every value displayed or exported must carry exactly one canonical evidence mode:

- **OBSERVED**: directly reported or measured.
- **DERIVED**: reproducibly calculated from identified inputs.
- **ESTIMATED**: produced by a statistical/model estimate from identified inputs.
- **IMPUTED**: an explicit missing-value replacement.
- **SYNTHETIC**: generated to represent a plausible facility or history.
- **SIMULATED**: produced inside a named scenario run.
- **UNKNOWN**: no defensible value exists.

`MANUAL_OVERRIDE` is an `observationMethod` plus an immutable audit event. The overridden fact still carries one of the seven evidence modes describing what kind of evidence the replacement value is.

`Live` is a freshness statement, not a source type. It may only appear when the active observation is within the property’s configured freshness SLA.

## 7. Naming conventions

- Product and UI: `BloodGrid`.
- Code namespace: `bloodgrid`.
- Identifiers: lower-case typed prefixes plus ULID, for example `fac_`, `edge_`, `req_`, `inv_`, `run_`, `world_`, `rec_`.
- Property codes: dot-separated lower snake case, for example `facility.storage.red_cells.capacity_units`.
- API enumerations: upper snake case.
- Timestamps: ISO 8601 UTC.
- Money: integer paise plus ISO currency code.
- Duration: integer seconds.
- Distance: integer metres.
- Coordinates: WGS84 longitude/latitude.
- Blood/component quantity: integer component units unless a specifically named volume measurement is used.

## 8. Definition of implementation-ready

This specification is implementation-ready when:

- Every MVP feature is connected to an exact requirement ID and acceptance test.
- Every model input has a registered semantic role and evidence envelope.
- Every headline KPI has an exact numerator, denominator, exclusion rule, segmentation, and uncertainty rule.
- Every clinical or physical hard constraint is isolated from business-cost objectives.
- Every API mutation is idempotent and auditable.
- The Four Worlds share one initial state and one exogenous shock tape.
- The map and route stack requires no API key in the judging build.
- All synthetic and simulated values are visibly labelled.
- Solver timeout, degraded mode, infeasibility, missing data, and stale data have explicit behavior.
- The judging demo can run offline on the inspected Ryzen 5 5600H / 16 GB laptop.

## 9. Core glossary

| Term | Definition |
|---|---|
| BloodGrid | The complete system model, operating workflow, control logic, and evidence layer. |
| Grid governance | Shared state, transfer authority, accountability, reimbursement rules, and service-level ownership that allow coordinated action. |
| BloodNet operator | The useful operational subset: forecasting, FEFO-aware allocation, transfers, cold-chain constraints, and inventory decisions. It is not a competing top-level architecture. |
| Physical node | A facility or site with real location/capability. |
| Service-zone node | A district/catchment aggregation used for planning and equity; it never owns physical inventory. |
| Edge | A typed relationship. Only explicitly physical edges may carry inventory. |
| Truth state | The actual state inside simulation. |
| Observed state | What a policy can see after reporting delay/error. |
| Policy pack | Versioned clinical, regulatory, operating, SLA, and costing rules. |
| Shock tape | Pre-generated exogenous events shared across counterfactual worlds. |
| Run manifest | Immutable record of data version, seed, policy/model/solver versions, scenario, and hashes. |
| Structural deficit | Repeated shortage that remains after feasible redistribution and tactical collection actions. |
| Efficiency dividend | Modeled improvement in useful system output or cost under a paired baseline; never treated as audited cash saving without real financial validation. |
