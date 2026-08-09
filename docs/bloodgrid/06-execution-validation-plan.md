# BloodGrid Execution, Validation, and Winning-Demo Plan

Version: 1.0.0  
Status: normative delivery plan  

## 1. Execution rule

Implementation proceeds in dependency order. A downstream feature may use fixtures only after its upstream contract is frozen and validated. No team member builds a competing data shape, metric formula, or world definition inside a component.

Priority:

- P0: required for the scientific demonstration.
- P1: required for implementation-grade completeness/reliability.
- P2: valuable after the canonical demo passes.

The first shippable target is DEMO_LOCAL, not production or national scale.

## 2. Frozen canonical demo configuration

| Parameter | Value |
|---|---|
| Geography | Jharkhand, all 24 districts |
| Physical facilities | 20–30 identity-resolved facilities selected by the documented coverage/capability criteria |
| Zone layer | 24 district service zones |
| Demand endpoints | Facility/hospital aggregate when reviewed; district demand node otherwise |
| Products | `prod_whole_blood`, `prod_red_cells` (PRBC display alias), `prod_platelets_random_donor`, `prod_platelets_single_donor`, `prod_fresh_frozen_plasma`, `prod_cryoprecipitate` |
| Group dimension | ABO/Rh as supported by product policy |
| Primary horizon | 7 days |
| Operational rebalancing | 48 hours, 3-hour buckets |
| Simulator | Discrete-event, exact event times |
| Presentation comparison | 1 fixed seed × 4 worlds, compute <15 s; event-compressed ~100 s playback |
| Evidence comparison | 30 paired seeds × 4 worlds, async/precomputed target <10 min |
| Worlds | W0 Fragmented, W1 Advice Only, W2 Grid Control, W3 Full BloodGrid |
| Primary crisis | Platelet surge + monsoon corridor disruption + cold-chain degradation + camp under-yield |
| Map | MapLibre + local Jharkhand PMTiles |
| Routes | Precomputed OSRM matrix/geometries; no live dependency |
| Engine | Python 3.12 CPU, OR-Tools/HiGHS, statistical/CPU forecast |
| Operational data mode | Synthetic latent truth calibrated to reviewed public anchors |
| Patient data | None |
| Primary KPI | Timely full fulfilment, with weighted unmet unit-hours and expiry/equity guardrails |
| Demo runtime | 3–4 minutes |
| Connectivity | Airplane-mode capable |
| Runtime semantics | `OFFLINE_DEMO + SIMULATION + FROZEN_SNAPSHOT`; fallback uses `PRECOMPUTED_REPLAY` |

Facility selection is an execution/data-steward task, not an architectural choice. Criteria:

1. Resolve one or more valid facility identities per district where public evidence permits.
2. Prefer current, licensed/officially listed records with coordinates and component capability.
3. Include a mix of hubs, storage units, ownership types, and access conditions.
4. Do not fabricate a named real facility. If a district lacks an adequately resolved physical facility, retain the real service-zone demand node and add a clearly synthetic facility only in the latent demo layer.
5. Record inclusion reason, excluded aliases, evidence quality, and source.

## 3. Workstream ownership

Assign people, not architecture, to these roles:

- Product/integration lead: scope, decisions, merge order, demo.
- Data/quality lead: sources, identity, property registry, synthetic calibration.
- Engine lead: forecast, optimizer, simulator, determinism.
- Frontend/map lead: shell, MapLibre, inspector, compare.
- QA/evidence lead: contracts, invariants, paired evaluation, offline release.

One person may own multiple roles. Every workstream consumes the same contracts.

## 4. Milestone 0 — specification and repository freeze

### BG-TASK-0001 P0 — Adopt canonical documentation

Deliver:

- docs/bloodgrid set committed/available.
- team review records accepted deviations as ADRs.

Acceptance:

- No active design document contradicts Four Worlds, evidence labels, no-key map, or human authority.

### BG-TASK-0002 P0 — Rename working product

Deliver:

- New product copy says BloodGrid.
- Existing RaktGrid references are tagged legacy/migration only.
- Brand/name remains a replaceable constant.

Acceptance:

- No user-facing MVP route presents mixed names.

### BG-TASK-0003 P0 — Create target folders and contract package

Deliver:

- packages/contracts, services/engine, data, scripts, and component structure.

Acceptance:

- Existing app still builds before behavior migration.

### BG-TASK-0004 P0 — Pin supported toolchain

Deliver:

- Node lock retained.
- Python 3.12 environment and locked engine dependencies.
- version check script.

Acceptance:

- Ryzen laptop creates environment and runs hello health endpoint.

## 5. Milestone 1 — canonical contracts and policy fixtures

### BG-TASK-0101 P0 — Implement IDs, enums, units, evidence envelope

Dependencies: 0003.

Acceptance:

- JSON Schema and TS/Python fixtures round-trip.
- Unknown enum/version error is explicit.
- ULID regex/byte ordering, seven evidence modes, orthogonal runtime/context/namespace, and separate domain/lifecycle enums are golden-tested.

### BG-TASK-0102 P0 — Implement property registry

Deliver:

- PropertyDefinition/PropertyValue schema.
- Initial facility/edge/request/product catalog.
- coverage report command.

Acceptance:

- Missing unit/time/source/evidence mode rejects decision input.
- Every required property has at least one declared role.

### BG-TASK-0103 P0 — Implement versioned policy pack

Sections:

- component/product;
- compatibility;
- expiry/storage/transport;
- SLA/urgency;
- safety stock;
- transfer authority;
- freshness/confidence;
- objective tiers;
- cost/demo assumptions.

Acceptance:

- No clinically relevant constant is hidden in UI or optimizer code.
- `jharkhand_demo_clinical_v1` contains the exact simulation ABO/Rh tiers, exception approvals, expiry/storage conditions, and arrival-shelf-life minima from the data contract.
- The fixture cites the authority/effective date, is prominently `SIMULATION_ONLY`, and every operational profile fails closed until a transfusion-medicine expert signs a successor pack.

### BG-TASK-0104 P0 — Implement manifest/hash utility

Acceptance:

- RFC 8785/JCS, UTF-8/NFC, timestamp/numeric/array rules, and manifest self-hash exclusion.
- Same input yields identical SHA-256 across Python/Node fixtures.

### BG-TASK-0105 P1 — ADR/checklist automation

Acceptance:

- CI checks dead links, duplicate requirement/task IDs, banned user-facing RaktGrid, missing doc files, enum fixtures, and one-to-one coverage of `07-requirement-traceability.csv`.

## 6. Milestone 2 — data foundation

### BG-TASK-0201 P0 — Freeze source snapshot

Deliver:

- Immutable copies/checksums of reviewed facility/source inputs.
- Source manifest and licensing/quality notes.

Acceptance:

- Every published observed anchor maps to source ID/record/time.

### BG-TASK-0202 P0 — Resolve facility identities

Deliver:

- canonical facilities, aliases, source keys, district, coordinates, evidence quality.
- inclusion/exclusion ledger.

Acceptance:

- No unresolved duplicate in the canonical demo.
- Every physical facility is within Jharkhand or explicitly external-boundary.

### BG-TASK-0203 P0 — Build 24-zone layer

Deliver:

- official/reviewed boundaries and district codes/vintage.
- facility membership and demand aggregation.

Acceptance:

- Exactly 24 canonical district zones.
- Zones own no physical inventory.

### BG-TASK-0204 P0 — Build route cache

Deliver:

- PMTiles.
- route matrix and verified geometries.
- route manifest with OSM/OSRM versions.
- labelled estimated exceptions.

Acceptance:

- Candidate route outliers reviewed.
- Offline byte-range loading works.
- Attribution visible.

### BG-TASK-0205 P0 — Normalize facility/capability/edge observations

Acceptance:

- Property coverage/quality report generated.
- Road route and transfer authority remain separate.

### BG-TASK-0206 P0 — Build immutable raw/ingestion/quality pipeline

Acceptance:

- Pre-persistence size/type/DLP gate plus schema, identity, duplicate, geography, temporal, integrity, provenance gates.
- Prohibited PII is rejected before immutable storage; only the separately encrypted/expiring incident quarantine may retain it.

### BG-TASK-0207 P0 — Generate latent truth and reported views

Deliver:

- Synthetic unit/cohort inventory.
- Request arrivals, collections, processing, failures, reporting error.
- generator manifest and seeds.

Acceptance:

- No impossible state.
- Enforced margins reproduce within tolerance.
- Truth/report modes remain separate.

### BG-TASK-0208 P0 — Produce canonical snapshot

Acceptance:

- Snapshot validates/hashes.
- Quality/coverage report attached.
- All values labelled.

### BG-TASK-0209 P1 — Implement full normalized persistence

Acceptance:

- Drizzle migrations for canonical MVP tables.
- Projection rebuild and event/hash checks pass.

## 7. Milestone 3 — shell and no-key map

### BG-TASK-0301 P0 — Build canonical workspace shell

Deliver:

- 52 px rail, context bar, central canvas, 384 px inspector, floating control.

Acceptance:

- Operate/Experiment/Plan/Trust routing.
- 1440×900 layout passes.

### BG-TASK-0302 P0 — Register PMTiles/MapLibre

Acceptance:

- No API key.
- No external tile/font request offline.
- attribution visible.
- neutral district fallback.

### BG-TASK-0303 P0 — Implement map view-model adapter

Acceptance:

- Generated MapProjection/Node/Edge/Zone/Disruption/Coverage/Legend/Metric/RunFrame/Presentation/Comparison schemas and null semantics.
- UI never infers evidence/solver states.

### BG-TASK-0304 P0 — Implement layers, glyph grammar, legend

Acceptance:

- Shape/type, balance fill, freshness ring, separate evidence/override/conflict badges, route styles, unknown semantics.
- One primary thematic encoding at a time.

### BG-TASK-0305 P0 — Implement linked inspector/property ledger

Acceptance:

- Any node/edge opens grouped properties, provenance, roles, freshness, confidence.

### BG-TASK-0306 P0 — Implement filtering/search/list equivalent

Acceptance:

- Map/table/KPI/inspector synchronize.
- Keyboard user reaches every facility.

### BG-TASK-0307 P0 — Responsive/accessibility foundation

Acceptance:

- focus, keyboard, reduced motion, screen-reader summaries, grayscale, four-map active-world focus, table parity, and batched announcements.

## 8. Milestone 4 — state, events, requests, and audit

### BG-TASK-0401 P0 — Implement inventory/event reducer

Acceptance:

- one state/location; nonnegative; no direct untracked edit; exact transition audit.

### BG-TASK-0402 P0 — Implement request schema/workflow

Acceptance:

- no PII or free-text note fields; opaque verification token and controlled reason codes;
- verification separate from forecast;
- separate request/recommendation/reservation/transfer/product state machines and named KPI timestamps.

### BG-TASK-0403 P0 — Implement reservations and concurrency

Acceptance:

- atomic/versioned/idempotent;
- double reservation test blocked.

### BG-TASK-0404 P0 — Implement recommendation decision and transfer events

Acceptance:

- per-recommendation approval revalidates `planValidUntil` and current state, then creates policy-derived `commitmentUntil`;
- refusal reason/replan;
- partial receipt reconciliation.

### BG-TASK-0405 P0 — Implement audit/outbox/idempotency

Acceptance:

- every write traceable; OPERATIONAL/SIMULATION streams are database-isolated with run/world/stream sequence fields;
- replay/outbox recovery tests.

### BG-TASK-0406 P1 — Complete request/inventory/movement UI

Acceptance:

- lists, filters, states, timelines, alternatives, map linking.

## 9. Milestone 5 — forecast and operational optimizer

### BG-TASK-0501 P0 — Implement forecast baselines

Deliver:

- seasonal naïve, intermittent fallback, negative-binomial/Poisson option.

Acceptance:

- rolling-origin evaluation, quantiles, coverage, fallback metadata.

### BG-TASK-0502 P1 — Implement eligible CPU learned model

Acceptance:

- baseline improvement/calibration gates.
- automatic fallback.
- no GNN.

### BG-TASK-0503 P0 — Implement candidate generator

Acceptance:

- compatibility/release/expiry/reserve/route/cold-chain/authority/destination gates; separate `proposal_feasible` and `execution_feasible`.
- sparse route selection.

### BG-TASK-0504 P0 — Implement min-cost-flow matcher

Acceptance:

- known optimum and brute-force fixtures.
- no-safe-match through explicit unmet arc.
- p95 budget.

### BG-TASK-0505 P0 — Implement rolling rebalancer/MILP

Acceptance:

- exact inventory/in-transit/arrival-lag/expiry-bucket/partial-arrival/joint-release/deadline/terminal-value equations and rounding fixtures.
- lexicographic tiers.
- timeout/infeasible/degraded statuses.
- independent solver-output balance validator and frozen HiGHS settings.

### BG-TASK-0506 P0 — Implement explanation and why-not

Acceptance:

- constraints, alternatives, uncertainty, lower levels, refusal consequence.

### BG-TASK-0507 P0 — Implement tactical feasibility and lower-level proof

Acceptance:

- 1–28-day camps/shifts/stock/vehicle feasibility, lower-level proof, and deterministic tactical objective needed by W3.

### BG-TASK-0508 P0 — Implement robust lexicographic scenario planner

Acceptance:

- CVaR inside every lexicographic tier, correlated scenario set, p10/p50/p90, coefficient/tolerance/overflow guards, recommendation stability.
- Later-tier cost/tail objectives cannot worsen tier-1 service beyond policy tolerance.

### BG-TASK-0509 P1 — Implement 36-month strategic MILP

Acceptance:

- Investment/lead-time/budget decisions, 120-second exploratory ceiling, lower-level counterfactual proof, and no effect on P0 W3 acceptance.

## 10. Milestone 6 — digital twin and Four Worlds

### BG-TASK-0601 P0 — Implement deterministic event queue/reducer

Acceptance:

- `event_priority_v1`, half-open boundaries, and the four same-time boundary goldens;
- counter-based RNG;
- exact replay hash.

### BG-TASK-0602 P0 — Implement truth-versus-observation adapter

Acceptance:

- identical initial truth hash; world-specific observation adapters; independent post-`t0` truth states driven by endogenous actions.

### BG-TASK-0603 P0 — Implement shock catalogue

Acceptance:

- default four shared exogenous shocks plus versioned parameters/labels; refusal/approval delay stays inside world governance adapters.

### BG-TASK-0604 P0 — Implement W0 fragmented policy

Acceptance:

- local/reactive behavior, fixed camp, friction, explicit illustrative label.

### BG-TASK-0605 P0 — Implement W1 advice-only

Acceptance:

- optimizer recommendations under identical fragmented observation/execution.

### BG-TASK-0606 P0 — Implement W2 grid-control heuristic

Acceptance:

- shared state/governance, transparent compatible urgency/FEFO/travel policy.

### BG-TASK-0607 P0 — Implement W3 full system

Acceptance:

- dependencies 0507 and 0508; shared governance plus forecasts, robust rolling optimizer, tactical feasibility, and replan.

### BG-TASK-0608 P0 — Implement shared KPI module

Acceptance:

- exact formulas and hard guardrails;
- one implementation across worlds.

### BG-TASK-0609 P0 — Implement paired comparison

Acceptance:

- `ScenarioVersion → Comparison → Replication(seed) → WorldRun` identity and separate lifecycles;
- equal initial/tape hashes with permitted post-`t0` state divergence;
- one-seed presentation and 30-paired-seed evidence jobs;
- intervals/probability of improvement.

### BG-TASK-0610 P0 — Prepare frames/SSE

Acceptance:

- comparison-level multiplexed SSE, smooth event-compressed timeline, resume/poll fallback, and frames reconcile with events.

## 11. Milestone 7 — scenario, compare, planning, and trust UI

### BG-TASK-0701 P0 — Scenario builder/validator

Acceptance:

- six steps, inline errors, no silent repairs.

### BG-TASK-0702 P0 — Four Worlds 2×2 compare

Acceptance:

- synchronized camera/filter/time/selection/scale/legend; explicit `THIS SEED` versus `30 PAIRED SEEDS` views.
- accessible active-world focus, comparison-table parity, batched announcements, and narrow-mode world tabs.

### BG-TASK-0703 P0 — Recommendation explanation/branch controls

Acceptance:

- pause divergence, why-not, What if input wrong?, immutable child branch with parent/tape/manifest lineage; no in-place shock injection.

### BG-TASK-0704 P0 — Data Health/Evidence

Acceptance:

- coverage/conflict/freshness/identity/source;
- metric/policy/model/manifest/limitations;
- provenance popovers.

### BG-TASK-0705 P1 — Tactical/investment planner

Acceptance:

- horizon separation, marginal value, lower-level alternatives, equity/sensitivity.

### BG-TASK-0706 P1 — Audit and export

Acceptance:

- event/decision history and evidence bundle; watermark/mode/source coverage.

### BG-TASK-0707 P1 — Complete Finance and Admin routes

Acceptance:

- `/plan/finance`, `/settings/sources`, `/settings/policies`, `/settings/users`, and `/settings/general` consume their canonical APIs and RBAC matrix.
- Finance is modeled cost/readiness analysis only; no payment/procurement action.

## 12. Milestone 8 — hardening and release

### BG-TASK-0801 P0 — Canonical scenario freeze

Acceptance:

- scenario/seed/snapshot/policy/model/route hashes fixed.

### BG-TASK-0802 P0 — Live and fallback replay parity

Acceptance:

- canonical, refusal, and degraded-confidence branches have matching live/precomputed manifests and exact configured metrics.
- `fallbackCapabilities` enables only bundled branch controls and labels replay as precomputed.

### BG-TASK-0803 P0 — Offline preflight/release package

Acceptance:

- airplane hard refresh twice;
- no external request/console error;
- map/routes/fonts/evidence present.

### BG-TASK-0804 P0 — Performance pass

Acceptance:

- engine/UI budgets on target laptop.
- memory remains within ceiling.

### BG-TASK-0805 P0 — Safety/privacy/security pass

Acceptance:

- pre-persistence and release-archive DLP scans prove no PII/secrets; DEMO_LOCAL rejects P2 imports and free text;
- operational/simulation isolation;
- hard constraints/invariants;
- auth/CSRF/path/upload checks.

### BG-TASK-0806 P0 — Accessibility/visual regression

Acceptance:

- keyboard, contrast, grayscale, reduced motion;
- 1440×900, 1920×1080, 768×1024, 390×844.

### BG-TASK-0807 P0 — Evidence review

Acceptance:

- no unsupported real-world claim;
- synthetic/illustrative labels;
- paired results/uncertainty;
- no lives-saved claim.

### BG-TASK-0808 P0 — Demo rehearsal and reset

Acceptance:

- four-minute run;
- reset <2 s;
- clean restart;
- presenter can answer property/constraint/source/why-not questions.

## 13. Test pyramid

### 13.1 Contract tests

- JSON Schema round-trip.
- enum/version compatibility.
- error/success envelope.
- property registry coverage.
- policy pack validation.
- manifest hash cross-language.
- seven evidence-mode fixture and orthogonal runtime/context/namespace fixture.
- generated map/metric/presentation/comparison schemas and nullable cases.

### 13.2 Domain unit/property tests

- inventory conservation/nonnegative/single state.
- compatibility/release/expiry.
- reservation concurrency.
- event reducer.
- freshness/confidence.
- KPI numerator/denominator/exclusions.
- source precedence/conflict.
- stale-inventory conservative usable quantity and operational block.
- separate request/recommendation/reservation/transfer/product transitions.

### 13.3 Solver/model tests

- brute-force optimality small cases.
- independent hard-constraint validator.
- lexicographic objective.
- timeout/infeasibility/fallback.
- rolling-origin leakage/calibration/baseline.
- robust scenario tails.
- independent time-lag/in-transit/expiry/joint-production balance validator.
- robust lexicographic tolerance and coefficient-overflow guard.

### 13.4 Simulation/comparator tests

- exact seeded replay.
- equal initial/tape hashes.
- independent post-`t0` state evolution with paired exogenous IDs/draws.
- world-policy isolation.
- arrival-at-expiry, closure-at-dispatch, recovery-at-request, simultaneous release/request.
- checkpoint resume.
- paired metric reproducibility.
- golden crises.

### 13.5 API/storage tests

- authentication/authorization/scope.
- idempotency same/different body.
- optimistic concurrency conflict.
- approval precondition revalidation.
- event/outbox/projection recovery.
- cursor/SSE resume.
- comparison-stream multiplexing and scenario/run/solver/playback status separation.
- artifact path/security.

### 13.6 UI/e2e

- boot/mode/as-of.
- map filter/select/property.
- request/match/approve/refuse.
- scenario validate/run.
- synchronized compare.
- THIS SEED/30 PAIRED SEEDS scope isolation.
- explanation/why-not/branch.
- data health/evidence/export.
- failure states.

### 13.7 Accessibility/visual/offline

- automated accessibility plus manual keyboard/screen-reader smoke.
- color/grayscale/reduced motion.
- viewport screenshots.
- outbound request detector.
- PMTiles range/attribution.
- clean airplane restart.
- packaged refusal/degraded-confidence branch controls and fallbackCapabilities.

### 13.8 Performance

- target hardware benchmark fixture.
- candidate/solve/simulation/four-world.
- map/frame/table interaction.
- cold/warm start.
- memory/disk artifact size.

## 14. Golden scenario catalogue

| ID | Scenario | Expected invariant/outcome |
|---|---|---|
| GS-01 | Exact local match | No transfer; correct cohort |
| GS-02 | Compatible remote match | Safe route and reserve |
| GS-03 | No safe match | Explicit unmet/binding reason |
| GS-04 | Arrival at expiry | Unit unusable |
| GS-05 | Platelet surge | World policies diverge |
| GS-06 | Stale stock overstatement | W1 advice can fail; uncertainty visible |
| GS-07 | Route closure | Replan/cut-set |
| GS-08 | Cold-chain failure | Quarantine/replan |
| GS-09 | Transfer refusal | release/replan/audit |
| GS-10 | Split fulfilment | quantity reconciles |
| GS-11 | Double reservation | second transaction blocked |
| GS-12 | Rural disconnection | unmet/equity visible |
| GS-13 | Camp under-yield | tactical forecast adapts |
| GS-14 | Testing bottleneck | collected stock not prematurely usable |
| GS-15 | Separator outage | component output constrained |
| GS-16 | Expiring surplus/shortage | FEFO-aware transfer |
| GS-17 | Structural deficit | investment only after lower levels fail |
| GS-18 | Transfer-solvable deficit | no collection/investment recommendation |
| GS-19 | All at hard reserve | no unsafe transfer |
| GS-20 | No compatible product | no fabricated substitution |
| GS-21 | Closure exactly at dispatch | closure executes first; dispatch blocked |
| GS-22 | Recovery exactly at request | recovery executes first; request sees restored capacity |
| GS-23 | Release exactly at request | release executes first; request may consider newly released stock |
| GS-24 | Same tape, different decisions | post-t0 truth states diverge while exogenous IDs/draws stay paired |

## 15. Requirement traceability

[`07-requirement-traceability.csv`](./07-requirement-traceability.csv) is the machine-checkable source of truth. It contains exactly one row per requirement ID with spec section, priority, owning task, schema/API surface, named automated/manual test, and release-evidence path. CI fails on a missing/duplicate requirement, unknown task/schema, wildcard ID, or empty P0 test/evidence cell.

No P0 requirement may ship without a linked automated or documented manual test.

## 16. Scientific evidence gate

Before presenting results:

1. Freeze snapshot/scenario/world/policy/model/KPI definitions.
2. Confirm common initial-state and exogenous-tape hashes; allow endogenous truth states to diverge after `t0`.
3. Confirm baseline does not use W3 outcomes.
4. Run at least 30 paired seeds.
5. Report absolute values and paired deltas.
6. Report interval and probability of improvement.
7. Report source/trust coverage.
8. Report all zero-tolerance guardrails.
9. Separate observed facts, synthetic assumptions, and simulated outcomes.
10. State limitations and failed/neutral results.

Approved language:

- modeled requests fulfilled within SLA;
- modeled unmet unit-hours reduced;
- modeled avoidable expiry;
- under this scenario/configuration;
- illustrative until operational calibration.

Prohibited:

- lives saved;
- real-time statewide truth without authorized feed;
- government funding is already sufficient;
- audited rupees saved from simulation;
- BloodGrid clinically authorizes issue;
- AI proved optimal when result timed out/used heuristic.

## 17. Demo script

### 0:00–0:20 — Thesis

> Blood is free; readiness is not. BloodGrid tests whether the same blood, facilities, and funding perform better when the network is operated as one system.

Show OFFLINE DEMO, snapshot time, source coverage, and Jharkhand.

### 0:20–0:45 — Trust

Switch to confidence/freshness layer. Click one stale/uncertain node. Show observed versus synthetic/derived property ledger. State that the system does not pretend public reports are perfect.

### 0:45–1:10 — Crisis and fairness

Open canonical crisis and manifest. Show same seed/events and four locked worlds. Start playback.

### 1:10–1:55 — Divergence

Pause after platelet surge. Inspect W3 transfer. Explain hard reserve, route, expiry, rejected alternative, and why it moves before collecting.

### 1:55–2:35 — System pressure

Resume through route closure/cold-chain outage/camp under-yield. Show W1 advice fail due to stale/refusal friction and W2 governance benefit before W3 optimizer increment.

### 2:35–3:10 — Evidence

Show this-seed results, then visibly switch to the completed 30-paired-seed evidence summary for intervals, equity, cost, expiry, and zero safety violations. Explicitly say simulated/illustrative.

### 3:10–3:35 — Falsifiability

Open the packaged degraded-confidence or refusal branch (or compute it live when healthy). Show parent/child manifest lineage and that the result can worsen/change.

### 3:35–4:00 — Multi-timescale close

Show Now / Next Week / Next Quarter hierarchy and one structural-capacity recommendation only after movement/collection fail.

Close:

> BloodGrid is not another logistics dashboard. It is a falsifiable operating model for the whole blood network: move before collecting, collect before building, and make every recommendation explainable.

## 18. Q&A evidence cards

Prepare one-click cards:

- Why Jharkhand?
- Why no Google Maps/API?
- Why not a GNN?
- What is real versus synthetic?
- How is safety protected?
- Why is W1 different from W3?
- How do we know governance adds value?
- What happens when data is stale?
- How is “avoidable expiry” calculated?
- Is this eRaktKosh replacement?
- How does it make money/save cost without selling blood?
- Can current laptop run it?

Each card links to source/definition/run artifact.

## 19. Risk register

| Risk | Likelihood/impact | Mitigation | Release signal |
|---|---|---|---|
| Synthetic result presented as real | M/Critical | pervasive evidence labels/export watermark/script | copy/evidence audit |
| Baseline rigged to lose | M/Critical | explicit W0 calibration/assumptions; W1/W2 attribution | comparator review |
| Compatibility error | L/Critical | versioned expert policy/hard validator/no clinical claim | safety suite + review |
| Inventory conservation bug | M/Critical | event ledger, independent invariant validator/property tests | zero violations |
| Public data stale/messy | H/High | truth/reported separation, confidence, conservative bounds | data-health gate |
| No internet during judging | H/High | PMTiles/routes/fonts/precomputed replay | airplane cold test |
| Live solver times out | M/High | sparse model, limits, status, fallback replay | performance/preflight |
| UI becomes feature clutter | M/High | artifact-first shell/progressive disclosure | visual review |
| Map implies invalid route | M/High | road vs authority layers/estimated styling | topology/map tests |
| Economic overclaim | M/High | actual cost vs penalty/synthetic labels | evidence review |
| Team builds conflicting schemas | M/High | generated contracts/merge gates | contract CI |
| Current Python 3.14 incompatibility | H/Medium | pin Python 3.12 venv | bootstrap check |
| PMTiles too large/hosting range issue | M/Medium | local demo; test range/fallback | asset preflight |
| Personal/rare data exposure | L/Critical | no PII; small-cell suppression; scoped access | privacy scan |
| User mistakes simulation for live | M/High | watermark/mode namespace/no writes | UI/e2e |

## 20. Release checklist

### Contracts/data

- [ ] Contract schemas/version pass.
- [ ] Property coverage report clean.
- [ ] Source and quality manifests attached.
- [ ] 24 zones and facility identities reviewed.
- [ ] Route/PMTiles attribution/version attached.
- [ ] Demo data all labelled and PII-free.

### Engine/science

- [ ] Forecast baseline and calibration.
- [ ] Hard constraints/invariants zero failures.
- [ ] Golden scenarios pass.
- [ ] Exact replay hash.
- [ ] Four Worlds share tape.
- [ ] 30 paired runs complete.
- [ ] KPI definitions/intervals/limitations reviewed.

### API/storage/security

- [ ] Idempotency/concurrency/revalidation.
- [ ] Event/outbox/projection recovery.
- [ ] Role/simulation isolation.
- [ ] No secrets/PII/path/code-upload issue.
- [ ] Evidence/export audit.

### UI/map/accessibility

- [ ] All modes/screens/states.
- [ ] Unknown/stale/simulated distinct.
- [ ] Map/table/inspector synchronization.
- [ ] Keyboard/grayscale/reduced motion.
- [ ] Visual viewports.
- [ ] Presentation/reset.

### Offline/performance

- [ ] Clean bootstrap.
- [ ] Airplane hard refresh twice.
- [ ] No failed external call.
- [ ] PMTiles/routes/fonts/evidence.
- [ ] Live engine and replay fallback.
- [ ] Target laptop budgets.

### Presentation

- [ ] Four-minute rehearsal.
- [ ] Q&A cards.
- [ ] No prohibited claim.
- [ ] Negative/neutral result handled honestly.
- [ ] Final archive/checksum contains no secrets/runtime personal data.

## 21. Final definition of done

BloodGrid is done for this build only when:

1. The canonical Jharkhand snapshot is validated, labelled, and offline.
2. The map and complete node/edge property ledger require no API key.
3. The operational matcher and rebalancer satisfy hard constraints and runtime.
4. Forecasts show quantiles, calibration, baseline, and fallback.
5. The discrete-event twin exactly replays.
6. The Four Worlds share the same initial-state/tape hashes, evolve independent truth states, and produce paired evidence.
7. Recommendation explanations survive why-not and refusal.
8. Every headline number has exact definition/provenance/coverage.
9. Security/privacy/accessibility/offline gates pass.
10. A non-developer can deliver the demonstration and reset it without help.
