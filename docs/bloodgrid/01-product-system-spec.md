# BloodGrid Product and System Specification

Version: 1.0.0  
Status: canonical implementation contract  
Working name: BloodGrid  

## 1. Purpose

This document defines what BloodGrid is, who uses it, what decisions it supports, what it must prove, and what the first implementation must and must not do. Detailed fields, formulas, algorithms, APIs, and implementation tasks are owned by the companion specifications.

## 2. Problem definition

The product does not begin from the claim that India simply lacks donations, blood, or funding. Public national totals use different denominators, reporting coverage varies, component units are not interchangeable with donations, and a national total does not reveal whether the right component is available in the right place at the required time.

BloodGrid addresses a narrower, testable systems problem:

> Independent facilities, demand points, collection programmes, logistics resources, budgets, and reporting systems are not continuously operated as one attributed network. This can create simultaneous surplus and shortage, preventable expiry, emergency movement, poorly placed collection, underused capacity, data distrust, and repeated structural deficits.

The system therefore models the network, observes it imperfectly, recommends bounded actions, records whether those actions are accepted, and evaluates competing operating policies in a paired simulation.

## 3. Product principles

### BG-PRINCIPLE-001 — System before feature

BloodGrid has one state model and one decision hierarchy. Expiry, donor timing, cold-chain risk, route disruption, capacity, funding, and equity are signals, constraints, outcomes, or actions inside that system—not thirteen disconnected products.

### BG-PRINCIPLE-002 — Falsifiable by design

The simulator must be able to show that BloodGrid fails, has no material advantage, or is worse under a scenario. The UI may not hide or restyle a negative result.

### BG-PRINCIPLE-003 — Same world, different policy

Comparisons are valid only when the initial state and exogenous event tape are identical. Policy-specific endogenous consequences may diverge afterward.

### BG-PRINCIPLE-004 — Clinical safety is not an objective weight

Compatibility, released status, licence/capability, non-expiry, custody, and cold-chain validity are hard constraints. The optimizer cannot exchange safety for lower cost.

### BG-PRINCIPLE-005 — Human authority survives

The system proposes, explains, and records. Licensed centres, clinicians, and authorized regional operators retain their existing approval and release responsibilities.

### BG-PRINCIPLE-006 — Uncertainty is a first-class state

Missing, stale, imputed, and conflicting data must change confidence, robust planning, and UI behavior. Unknown is never silently treated as zero.

### BG-PRINCIPLE-007 — Evidence mode is always visible

Observed, derived, estimated, imputed, synthetic, simulated, and unknown values are distinguishable at the record, API, UI, KPI, and export layers. Manual override is an observation method and audit fact, not a competing evidence mode.

### BG-PRINCIPLE-008 — Simple model earns complexity

Seasonal/statistical baselines and min-cost-flow/MILP are the starting tools. ML or graph-learning methods are activated only after backtesting demonstrates incremental value.

### BG-PRINCIPLE-009 — No-key and offline-capable

The judging build must function without Google Maps, billing, runtime geocoding, external tiles, or internet connectivity.

## 4. System boundary

### 4.1 BloodGrid owns

- A versioned graph representation of facilities, zones, routes, logical relationships, capacity, inventory, demand, collection, budget, and evidence quality.
- A facility/request/inventory normalization layer.
- Forecast generation and calibration metadata.
- Operational, tactical, and strategic decision recommendations.
- A human approval/refusal workflow.
- A discrete-event digital twin and counterfactual comparator.
- Exact KPI calculation and evidence bundles.
- A map-centric operating and experiment workspace.
- Audit, provenance, configuration, and run reproducibility.

### 4.2 BloodGrid integrates with but does not own

- Licensed blood-centre inventory and laboratory processes.
- Clinical ordering and transfusion systems.
- eRaktKosh or another government inventory/reporting system.
- Transport operators and cold-chain hardware.
- Government/SBTC/NHM authority and financial settlement.
- Facility licensing and clinical policy.

### 4.3 BloodGrid explicitly does not do in MVP

- Store patient names, identifiers, diagnoses, or addresses.
- Perform bedside compatibility, crossmatch, or final clinical release.
- Automatically dispatch a vehicle or mutate an external system.
- Buy, sell, price, broker, or auction blood.
- Operate a donor social network, rare-donor registry, or donor CRM.
- Claim national deployment or real-time national truth.
- Claim audited financial savings from synthetic simulation.
- Continuously scrape an undocumented public page and call it an official API.
- Train or present a GNN merely because the network is a graph.
- Add blockchain, a generic chatbot, or unrelated engagement features.

## 5. Pilot and scale envelope

### 5.1 Pilot geography

Jharkhand is the canonical first geography because it provides one administrative boundary, all 24 districts, meaningful rural/urban variation, long and fragile travel links, uneven capability/reporting, and a systems story that is more distinctive than dense urban dispatch.

### 5.2 Pilot topology

- 24 `SERVICE_ZONE` macro nodes, one per district.
- Approximately 20–30 identity-resolved physical blood facilities.
- A bounded set of hospital/demand endpoints; district-level aggregation is allowed when reviewed hospital data is not available.
- Explicit external-boundary nodes for imports/exports rather than pretending the pilot is a closed state.
- Sparse directed physical routes generated from authorized candidate relations and precomputed road travel.

### 5.3 Target interactive scale

- Up to 100 physical/demand nodes.
- Up to 2,000 visible edge/event features in the UI.
- Up to 5,000 active inventory cohorts.
- Up to 1,000 open/scheduled requests.
- Six initial product families and eight ABO/Rh group values, stored sparsely.
- Up to 50 uncertainty scenarios interactively and larger paired evidence runs asynchronously.

## 6. Users and authority

| Role | Scope | Allowed decisions |
|---|---|---|
| Demo Viewer / Judge | Frozen demo project | Run approved scenarios, inspect evidence, reset; no operational writes. |
| Regional Control Operator | Authorized region | Monitor, review, accept/reject operational recommendations, record coordination outcomes. |
| Centre Coordinator | Own facility | Confirm own reported state, accept/refuse transfers, record dispatch/receipt and readiness. |
| Planner / Analyst | Authorized scenarios | Create scenarios, run policy/investment comparisons, export results; cannot mutate live operations. |
| Data Steward | Authorized sources/entities | Resolve identities and conflicts, approve/quarantine values, manage source quality. |
| Administrator | Deployment | Manage role scope, policies, configuration, retention, and versions. |
| Auditor | Read-only | Inspect histories, run manifests, sources, decisions, overrides, and exports. |

### BG-AUTH-001

Simulation and operational states are separate tenants/namespaces. A simulation command cannot mutate an operational table or external integration.

### BG-AUTH-002

Every state-changing action records actor, role, time, reason, idempotency key, previous version, resulting version, and correlation/causation IDs.

### BG-AUTH-003

Human refusal is a modeled outcome, not a system error. It requires a structured reason, releases affected reservations when appropriate, and triggers re-planning.

## 7. Decision hierarchy and cadences

### Level 0 — Validate and understand

Before recommending action, BloodGrid validates request legitimacy, active inventory evidence, policy version, route/capability feasibility, and data confidence. If the network state is too weak for safe advice, it returns an explicit information request or constrained scenario rather than false precision.

### Level 1 — Forecast

Estimate distributions for component requests, collection yield, processing release, route time, acceptance, and outage. Forecasts describe uncertainty and remain separate from verified requests.

### Level 2 — Move

Within 0–48 hours, allocate or rebalance usable released inventory while preserving hard rules and declared safety stock. Actions include reserve, direct issue recommendation, transfer, split fulfilment, reroute, and release reservation.

### Level 3 — Collect and operate

Within 1–28 days, adjust safety-stock targets, collection/camp location, component-production mix, rosters, operating hours, vehicles, and cold boxes where movement alone cannot cover likely demand.

### Level 4 — Build and fund

Within 1–36 months, recommend readiness funding, storage, testing, component separation, vehicles, staff, storage units, or facility capacity only when repeated simulation shows a structural deficit after feasible lower-level interventions.

### BG-DECISION-001

Every recommendation displays its level and a `lower_levels_considered` list. A Level 3 or Level 4 action is invalid unless the result states why feasible Level 2 action was insufficient.

### BG-DECISION-002

Immediate dispatch, tactical planning, and capital planning are never presented as one unexplained ranking. They use separate horizons, objective profiles, budget rules, and approval paths.

## 8. Canonical user journeys

### 8.1 Inspect network risk

1. Operator opens Command Centre.
2. Shell displays geography, runtime mode, workspace namespace, data context, `as_of`, and a mixed-artifact evidence summary.
3. Operator selects component/group and thematic layer.
4. Map, KPI strip, ledger, and inspector update from one filter state.
5. Facility glyph communicates balance class and evidence quality without implying unknown data is healthy.
6. Operator opens the full node/edge property ledger and provenance.

Acceptance:

- `BG-FR-001`: Any visible facility or edge can expose all registered properties and their consumption roles.
- `BG-FR-002`: The network view always identifies snapshot/run, runtime mode, workspace namespace, data context, evidence summary, and time.
- `BG-FR-003`: Unknown, stale, conflicting, imputed, synthetic, and simulated states have distinct UI and API values.

### 8.2 Create and match a verified request

1. Authorized user enters receiving facility, component, group, quantity, urgency, required-by time, and de-identified verification reference.
2. Request validation runs.
3. `/requests/:id/match` creates one immutable plan through the same planning service used everywhere else; the plan contains safe recommended actions and, where feasible, at least three ranked alternatives.
4. Result shows source, quantity, ETA, expiry suitability, source safety-stock effect, cold-chain/route risk, data confidence, and rejection reason for alternatives.
5. Operator approves or refuses one recommended action. Approval revalidates current state, creates its reservations/transfer orders, and leaves sibling recommendations immutable and unapproved.
6. Status advances through reservation, dispatch, transit, receipt, and closure events.

Acceptance:

- `BG-FR-010`: No request requires or accepts patient name/address in MVP.
- `BG-FR-011`: Forecast rows cannot be promoted into verified requests without explicit authorized validation.
- `BG-FR-012`: No safe match is a valid result with binding constraints; the system does not fabricate supply.
- `BG-FR-013`: Each recommendation carries a server-derived `planValidUntil`; approval is rejected after that TTL or on aggregate-version conflict. Successful approval creates a policy-derived `commitmentUntil` for the resulting reservation/transfer order. A client may request a window only inside policy bounds.
- `BG-FR-014`: Refusal and partial receipt release/reconcile quantity and trigger a new plan.

### 8.3 Review an operational recommendation

Every recommendation answers:

- What triggered this?
- What action, quantity, route, and deadline are proposed?
- Which verified requests or forecast risks does it address?
- Which sources and alternatives were considered?
- Why was this source/action chosen?
- What inventory and safety stock remain?
- Which constraints are binding?
- What happens if the action is refused or delayed?
- Which uncertain inputs could change the decision?
- Why not collect more, choose another centre, or build capacity?

Acceptance:

- `BG-FR-020`: Recommendation payloads contain expected KPI delta, uncertainty range, assumptions, warnings, binding constraints, rejected alternatives, and action provenance.
- `BG-FR-021`: A `why_not` request can force/forbid an alternative and report objective delta or violated constraints.
- `BG-FR-022`: Timed-out or heuristic plans are never labelled optimal.

### 8.4 Build and run a scenario

1. Analyst chooses immutable initial snapshot and horizon.
2. Analyst chooses demand/supply, infrastructure, data-quality, and governance shocks.
3. Validator rejects contradictions and names affected fields.
4. System creates the exogenous shock tape from the master seed.
5. Four policy worlds start from the same initial-state hash and tape, then evolve independent truth states under their own endogenous actions.
6. User observes synchronized playback, pauses divergence, inspects actions, and views final paired metrics.
7. Evidence bundle stores manifest, hashes, metrics, events, limitations, and source references.

Acceptance:

- `BG-FR-030`: Initial snapshot and exogenous event hashes are identical across worlds; post-`t0` truth-state hashes may and normally do diverge.
- `BG-FR-031`: Scenario event labels remain visibly simulated in every map, chart, tooltip, and export.
- `BG-FR-032`: Canonical seeded replay reproduces the same final state and result hashes.
- `BG-FR-033`: A single animated run is presentation evidence, not the statistical claim; claim summaries require paired replications.
- `BG-FR-034`: A world may fail independently; successful worlds remain inspectable and the failed world can retry with the same seed.

### 8.5 Plan a tactical or strategic intervention

1. Planner selects horizon, objective profile, budget, candidate actions, and uncertainty set.
2. System evaluates movement first, then collection/operations, then investment.
3. Plan displays marginal outcome, cost, equity, uncertainty, lead time, and why alternatives lost.
4. Planner exports a proposal; no real procurement/payment occurs.

Acceptance:

- `BG-FR-040`: Strategic capacity is eligible only after repeated structural deficit is demonstrated.
- `BG-FR-041`: Investment results include lower-level counterfactuals and marginal value.
- `BG-FR-042`: Budget values identify observed/derived/synthetic mode and currency/time basis.
- `BG-FR-043`: Plasma value recovery is optional modeled upside, never a guaranteed revenue foundation.

### 8.6 Steward unreliable data

1. Steward opens Data Health.
2. System shows identity duplicates, stale critical observations, geocode confidence, missing required fields, source conflicts, and source health.
3. Steward chooses active evidence, quarantines a bad field/source, merges aliases, or records an unresolved issue.
4. Downstream snapshots continue to retain raw history and the resolution audit.

Acceptance:

- `BG-FR-050`: Data quarantine never deletes source history.
- `BG-FR-051`: Identity merge uses stable canonical IDs and preserves aliases/source keys.
- `BG-FR-052`: Required property coverage report identifies unused, missing, conflicted, or stale inputs before an evidence run.

## 9. Four Worlds operating contract

| World | Observation adapter | Forecast access | Decision policy | Authority and execution | Replan cadence |
|---|---|---|---|---|---|
| `W0_FRAGMENTED` | `fragmented_v1`: local/incomplete reports with configured lag/error | None beyond local historical routine | `reactive_calls_v1`: local fulfilment, sequential calls, fixed camp plan | `bilateral_v1`: modeled approval delay and endogenous refusal | On new verified request or failed call |
| `W1_ADVICE_ONLY` | The identical `fragmented_v1` observations supplied to W0 | No future demand distribution; current verified queue only | `safe_lexicographic_mcf_v1` recommendations | The identical `bilateral_v1` authority, delay, and refusal model used by W0; advice is non-binding | On new verified request, refusal, or stale-state refresh |
| `W2_GRID_CONTROL` | `shared_verified_v1`: shared observations with the same confidence envelopes later supplied to W3 | No demand forecast; verified queue only | `governed_fefo_travel_v1`: common safety eligibility, then urgency → FEFO → travel time | `grid_sla_v1`: shared acknowledgement, transfer rules, and settlement; endogenous refusal follows the governed model | Every 3 hours and on material event |
| `W3_FULL_GRID` | The identical `shared_verified_v1` observations/confidence supplied to W2 | Versioned quantile demand, supply, delay, and failure distributions | `robust_rolling_v1`: lexicographic robust optimization plus tactical feasibility | The identical `grid_sla_v1` governance used by W2 | Every 3 hours and on material event |

Optional `W4_ORACLE` uses perfect future information as an upper bound only and must never appear as a deployable product result.

Attribution:

- `W1 − W0`: advice under unchanged institutional friction.
- `W2 − W0`: shared visibility/governance/control value.
- `W3 − W2`: incremental forecasting/optimization value.
- `W3 − W0`: complete BloodGrid intervention.
- `W4 − W3`: residual information/decision gap.

### BG-EXP-001

Every world has `S^w_0 = S_0`, identical physical/clinical rules, and the same pre-generated exogenous tape. After `t0`, each world evolves its own `S^w_t` because decisions change inventory and service. Exogenous facility/route unavailability is shared; transfer acceptance/refusal and approval delay are endogenous governance outcomes and therefore follow the frozen world factor matrix rather than the shared tape.

### BG-EXP-002

Baseline delay, refusal, reporting lag, and local behavior must be calibrated from reviewed evidence before being described as current reality. Before calibration, copy must say **illustrative fragmented baseline**.

### BG-EXP-003

The default crisis contains a platelet-demand surge, route disruption, cold-chain degradation, and under-yielding collection event. Exact districts, times, and multipliers live in the versioned scenario file, not UI source code.

## 10. Product requirements by capability

### Network model

- `BG-NET-001`: Support typed node and edge classes; only physical route/collection-feed edges carry inventory.
- `BG-NET-002`: Support directed, time-varying route properties and closures.
- `BG-NET-003`: Support facility capability composition rather than inferring capability from facility label.
- `BG-NET-004`: Support explicit external-boundary flow.
- `BG-NET-005`: Support macro zones without treating them as inventory owners.

### Inventory and request control

- `BG-INV-001`: Prefer cohort/lot inventory; support honest aggregate expiry buckets when lot detail is unavailable.
- `BG-INV-002`: Track available, reserved, in-transit, quarantined, issued, discarded, and terminal states by audited events.
- `BG-INV-003`: Prohibit direct quantity edits outside a reconciliation event.
- `BG-INV-004`: Prevent double allocation and negative inventory.
- `BG-REQ-001`: Support full and partial fulfilment without hiding the remainder.
- `BG-REQ-002`: Preserve verified requests separately from forecasts and synthetic arrivals.

### Forecast and optimization

- `BG-MODEL-001`: Return quantiles/calibration/fallback status, not only a point forecast.
- `BG-MODEL-002`: Benchmark any learned model against declared simple baselines.
- `BG-OPT-001`: Use lexicographic clinical service, equity, expiry, plan-stability, and cost tiers.
- `BG-OPT-002`: Return explicit unmet demand through a dominant-penalty dummy option; never force unsafe flow.
- `BG-OPT-003`: Respect commitments and plan freeze windows.
- `BG-OPT-004`: Return infeasibility/degraded/timeout status and diagnostics.

### Simulation and evidence

- `BG-SIM-001`: Use a deterministic pure state reducer and append-only events.
- `BG-SIM-002`: Separate truth state and policy-observed state.
- `BG-SIM-003`: Generate exogenous tape before policy runs.
- `BG-SIM-004`: Use shared KPI code across worlds.
- `BG-SIM-005`: Store manifest and hashes sufficient for exact replay.
- `BG-SIM-006`: Report paired uncertainty for evidence claims.
- `BG-SIM-007`: Keep `ScenarioStatus`, `RunStatus`, `SolverStatus`, and client `PlaybackState` separate; playback controls never mutate computation state.
- `BG-SIM-008`: A challenge creates an immutable child scenario/comparison branch with a new manifest/tape hash; canonical and published evidence runs are never injected in place.

### Map and experience

- `BG-MAP-001`: Render MapLibre with local PMTiles and visible attribution.
- `BG-MAP-002`: Load a complete offline demo with no external request.
- `BG-MAP-003`: Distinguish routed and estimated geometry.
- `BG-MAP-004`: Provide a table/list equivalent for all actionable map objects.
- `BG-UX-001`: Use one canonical left rail + artifact/map canvas + contextual right inspector shell.
- `BG-UX-002`: Keep scenario controls contextual and simulation mode unmistakable.
- `BG-UX-003`: Synchronize selection, filters, time, KPIs, map, and inspector.
- `BG-UX-004`: Keep `runtimeMode`, `workspaceNamespace`, `dataContext`, property evidence mode, freshness, and quality flags as orthogonal values.

### Trust and safety

- `BG-SAFE-001`: Do not present output as clinical authorization.
- `BG-SAFE-002`: Require versioned expert-approved policy before operational compatibility use.
- `BG-SAFE-003`: Store no patient PII in MVP.
- `BG-SAFE-004`: Never expose secret credentials in client bundles or evidence exports.
- `BG-SAFE-005`: Never call synthetic data live or audited.

## 11. North-star and guardrail summary

Primary outcome:

- Timely full fulfilment rate for valid requests, reported separately by request and unit.

Primary diagnostic outcomes:

- Clinically weighted unmet unit-hours.
- Avoidable expiry.
- Time to acknowledgement/reservation/dispatch/receipt.

Guardrails:

- Exactly zero policy/safety violations.
- Safety-stock shortfall and emergency substitution exposure.
- Worst-zone and rural/urban service gap.
- Cold-chain incidents.
- Data-confidence coverage.
- Operational burden, refusal, cost, and plan churn.

Exact formulas and exclusions are in the data/KPI contract. `Lives saved` is prohibited product copy unless a separately reviewed causal clinical-outcome model exists.

## 12. Economic model boundary

Blood itself is not the commercial object. The system may model:

- Fixed readiness payments for capability, reporting, minimum service level, and emergency availability.
- Existing regulated processing charges that remain with the existing system.
- Transfer/logistics reimbursement so cooperative facilities are not financially punished.
- Limited outcome-linked payment for audited service measures.
- Hospital-network coordination contracts.
- CSR/grants for capital assets and pilots, not as an assumed permanent operating base.
- Qualified surplus-plasma value recovery as a separately caveated upside.

The primary economic quantity is the cost and useful output of operating the network, not unit price. Synthetic simulation can demonstrate mechanism and sensitivity; it cannot validate the real size of the efficiency dividend.

## 13. Product-level failure behavior

| Condition | Product behavior |
|---|---|
| Critical state too stale | Preserve last report, mark stale, widen uncertainty/conservative bound, block claims that require current state. |
| Missing inventory | Display unknown; optimizer excludes unless a declared imputation/robust assumption is active. |
| No feasible route | Show unmet demand and disconnected/cut-set explanation. |
| Forecast unavailable | Use named fallback with wider interval. |
| Optimizer timeout | Return incumbent and gap with `FEASIBLE_TIMEOUT`. |
| No incumbent | Run deterministic safety-first heuristic and label `DEGRADED_HEURISTIC`. |
| Infeasible | Explain hard conflicts and only declared soft relaxations. |
| Basemap unavailable | Render neutral district canvas with nodes; do not lose operational data. |
| Route geometry absent | Use labeled estimate; never draw it as verified road route. |
| Simulation world failure | Keep other results, mark failure, retry with same manifest. |
| Offline | Enter explicit offline demo mode; retain the canonical run plus packaged refusal and degraded-confidence challenge branches. Controls unavailable in `fallbackCapabilities` are disabled and labelled, never simulated client-side. |

## 14. Product acceptance gate

The product scope is complete only when a judge or reviewer can, without developer tools:

1. Identify what is observed versus simulated.
2. Inspect any node/edge property, source, time, confidence, and role.
3. Trigger the canonical crisis.
4. Watch four synchronized worlds diverge from the same event tape.
5. Pause and explain one recommendation, alternatives, binding constraints, and uncertainty.
6. Challenge one assumption and create a child branch; in fallback replay, run one of the packaged refusal or degraded-confidence branches and label it precomputed.
7. Inspect exact KPI definitions and paired results.
8. Reset the experience to the canonical seed in under two seconds.
9. Refresh in airplane mode and repeat the demonstration.
