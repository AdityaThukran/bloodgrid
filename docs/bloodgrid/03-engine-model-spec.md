# BloodGrid Forecasting, Optimization, and Simulation Engine Specification

Version: 1.0.0  
Status: normative  
Runtime target: Python 3.12, CPU-first  

## 1. Engine responsibility

The engine receives immutable, validated snapshots and returns immutable forecasts, plans, simulations, comparisons, and explanations. The web/data service remains the transactional source of truth; the engine does not maintain a competing mutable operational database.

The engine answers:

1. What will likely happen if the network continues under a named policy?
2. Which feasible action best satisfies the decision hierarchy?
3. How sensitive is that action to uncertain demand, stock, travel, refusal, and failures?
4. Why was it selected, and why were alternatives rejected?
5. Does the full BloodGrid system outperform fragmented operation under identical exogenous events?

It is decision support, not clinical authorization.

## 2. Technology and module boundary

### 2.1 Frozen runtime

- Python 3.12 virtual environment.
- FastAPI and Pydantic v2 for service contracts.
- Polars preferred for large transformations; Pandas acceptable for small analysis.
- NumPy/SciPy for numeric work.
- scikit-learn for statistical/CPU models.
- Optional CPU LightGBM only if environment compatibility/backtesting gates pass.
- OR-Tools SimpleMinCostFlow for sparse operational matching.
- HiGHS through highspy for tactical/strategic MILP.
- NetworkX for topology validation/diagnostics only, not primary optimization.
- pytest and Hypothesis.
- JSON Schema artifacts generated from Pydantic and checked against TypeScript contracts.

### 2.2 Target package layout

~~~text
services/engine/
  pyproject.toml
  src/bloodgrid_engine/
    api/                 routes, schemas, errors, idempotency
    domain/              entities, enums, units, property registry
    policy/              clinical/operating/SLA/cost packs
    ingest/              snapshot normalization and validation
    graph/               topology, candidate routes, cut sets
    forecast/            features, baselines, learned models, calibration
    optimize/
      operational.py
      rebalancing.py
      tactical.py
      strategic.py
      robust.py
      explain.py
      fallback.py
    simulate/
      events.py
      reducer.py
      clocks.py
      policies.py
      shocks.py
      replay.py
    compare/             Four Worlds, paired aggregation
    metrics/             shared KPI implementation
    artifacts/           manifests, hashes, checkpoints, exports
  tests/
    unit/
    property/
    golden/
    integration/
    performance/
~~~

### 2.3 Purity rules

- Every engine command references an immutable snapshot or run checkpoint.
- Engine output never silently changes the input snapshot.
- Randomness is injected through named deterministic streams.
- Wall-clock time is not used in model logic; as_of is an explicit input.
- All collections are canonically sorted before hashing/solving.
- Every run returns input hash, policy/model/solver versions, configuration, warnings, and result hash.

Canonical bytes use RFC 8785 JSON Canonicalization Scheme (JCS), UTF-8, NFC-normalized strings, UTC timestamps with exactly millisecond precision, integers for money/units/metres/seconds, and no NaN/Infinity or semantically significant floating point outside declared decimal strings. Schemas declare which arrays are ordered; set-like arrays sort by canonical ID before serialization. `manifestHash` excludes its own field and hashes `SHA-256(JCS(manifest_without_hash))`. Python and TypeScript must pass the same golden vectors.

## 3. State and observation formalization

At time t, BloodGrid is a directed temporal attributed multigraph:

G_t = (V, E_t, P_t)

The complete physical/system state is:

S_t = (G_t, I_t, Q_t, R_t, C_t, L_t, K_t, F_t, D_t)

Where:

- G_t: topology, typed relationships, capabilities.
- I_t: physical inventory units/cohorts.
- Q_t: valid request queue.
- R_t: reservations, approved plans, in-transit movements.
- C_t: storage, processing, staff, vehicle, consumable, and collection capacity.
- L_t: route/logistics state.
- K_t: governance, transfer authority, budget, and policy.
- F_t: forecasts and uncertainty.
- D_t: provenance, freshness, confidence, and quality findings.

The engine policy observes O^w_t, an imperfect view produced from that world’s S^w_t through its frozen observation adapter. Every world starts with `S^w_0 = S_0`. After `t0`, each world evolves an independent truth state `S^w_t`; only the initial-state hash, physical/clinical rules, and pre-generated exogenous tape are shared. This is required because endogenous choices change later inventory, queues, and transfers.

System transition:

S_(t+1) = T(S_t, A_t, W_(t+1))

- A_t: approved endogenous actions.
- W_(t+1): exogenous request arrivals, donation yield, testing outcome, route/weather conditions, facility/equipment failures, and declared shocks. Transfer refusal and approval delay are endogenous governance outcomes produced by the world adapter, not universally shared exogenous events.
- T: deterministic reducer given the state, event, and named random draw.

## 4. Action catalogue

Every action contains ID/type, affected entities, product identity (`productTypeId`, `abo`, `rhD`, modifiers), quantity, time window, preconditions, `proposalFeasible`, required/pending approvals, hard-constraint results, server-derived `planValidUntil`, expected policy-derived `commitmentUntil`, expected KPI delta, uncertainty, rationale, rejected alternatives, and source plan. A Plan is immutable computation output containing RecommendedActions; approval/refusal occurs per action.

### 4.1 Operational: now to 48 hours

- reserve/release inventory;
- allocate direct source to verified request;
- split fulfilment across sources;
- transfer/rebalance inventory;
- select a policy-permitted product/group alternative;
- dispatch/reroute;
- reconcile partial/failed receipt;
- initiate testing/processing where capacity exists;
- escalate no-safe-match;
- request an authorized exception.

### 4.2 Tactical: 1–28 days

- change safety-stock target;
- schedule/move/cancel targeted collection camp;
- change collection target by group;
- change component-production mix;
- change staff/processing shift;
- reposition vehicle/cold box;
- extend operating hours;
- create recurring redistribution lane;
- allocate operating/readiness budget.

### 4.3 Strategic: 1–36 months

- add storage, testing, processing, separator, apheresis, vehicle, staff, mobile collection, storage unit, or facility capacity;
- upgrade route/logistics/cold chain;
- fund readiness;
- consolidate/retire persistently inefficient capacity.

### 4.4 Escalation contract

A higher-level action is valid only when its result includes:

- lower levels considered;
- feasibility/results of those levels;
- remaining structural deficit;
- time horizon and persistence threshold;
- marginal benefit, cost, equity, and uncertainty;
- lead time and reversibility.

## 5. Planning horizons and trigger model

| Planner | Resolution/horizon | Primary decisions | Target runtime |
|---|---|---|---:|
| Immediate matcher | continuous time, 0–6 h | request source/reservation | p95 < 750 ms |
| Rolling rebalancer | 3-hour buckets, 48 h | expiry/stockout repositioning | p95 < 2 s |
| Tactical planner | daily, 28 d | camps, shifts, stocks, vehicles | 10–30 s |
| Strategic planner | monthly, 36 mo | funding/capacity | async, ≤120 s |

Re-solve triggers:

- new emergency/urgent verified request;
- material inventory/reconciliation update;
- refusal, failed dispatch, partial receipt;
- route closure/travel change beyond threshold;
- cold-chain/facility/equipment outage;
- forecast revision beyond threshold;
- scheduled 15-minute operational cadence;
- daily tactical cadence;
- monthly or manual strategic cadence.

Each proposed action has a server-derived `planValidUntil` TTL. Approval revalidates the current aggregate/policy versions and, if successful, creates a reservation/transfer order with a policy-derived `commitmentUntil`. A caller may request a window only inside policy bounds. Re-solving may revise uncommitted future actions but cannot silently modify a committed reservation/dispatch.

## 6. Forecast subsystem

### 6.1 Separate targets

Forecast distributions are separate for:

- verified request arrival count by facility/zone, product, group, urgency;
- requested quantity;
- collection/camp yield and group mix;
- testing/reactive release yield;
- processing turnaround;
- transfer acceptance/refusal and approval delay;
- route travel multiplier/closure;
- equipment/facility uptime.

Issued units are censored fulfilled demand, not automatically true need. Training data includes stockout and unmet-demand indicators where available.

### 6.2 Model ladder

The simplest backtested eligible model is active:

1. seasonal naïve/moving average;
2. Croston/TSB for intermittent series;
3. Poisson or negative-binomial regression;
4. histogram gradient boosting or CPU LightGBM quantile model;
5. hierarchical reconciliation across facility, district, and state.

No GNN is in MVP. A future graph model requires at least twelve months of reliable longitudinal graph state and rolling-origin evidence of material incremental value over simpler baselines.

### 6.3 Feature catalogue

- hour/day/week/month;
- holidays and reviewed local events;
- recent valid request counts/quantity;
- lags, trend, and seasonal history;
- facility/catchment characteristics;
- planned procedure aggregate if available;
- disease-season indicators and lag version;
- weather/disruption signals where licensed;
- camp calendar/yield history;
- referral/capability changes;
- stockout/censoring flags;
- reporting freshness/missingness.

Current inventory is not used as an unexamined proxy for demand.

### 6.4 Temporal evaluation

- rolling-origin splits only;
- no feature may occur after forecast origin;
- compare against seasonal/intermittent baseline;
- measure WAPE/MASE, quantile pinball loss, interval coverage, bias;
- segment by product, group, facility/district, horizon, and season;
- cold-start series use hierarchical priors with wider intervals;
- weak or degrading model automatically falls back.

### 6.5 Activation gate

A learned model is active only when:

- primary declared metric improves over baseline;
- interval calibration is acceptable;
- no temporal leakage exists;
- important zones/products do not degrade materially behind an aggregate gain;
- training cutoff, evidence coverage, and model version are stored.

Otherwise use the simpler model and expose fallbackUsed = true.

### 6.6 Forecast artifact

~~~json
{
  "forecastId": "forecast_...",
  "targetKey": "request_units",
  "entityId": "fac_...",
  "product": {
    "productTypeId": "prod_red_cells",
    "abo": "O",
    "rhD": "POS",
    "modifiers": []
  },
  "generatedAt": "2026-08-08T06:00:00Z",
  "trainingCutoff": "2026-08-07T23:59:59Z",
  "buckets": [
    {
      "start": "2026-08-08T06:00:00Z",
      "end": "2026-08-08T09:00:00Z",
      "p10": 0,
      "p50": 1,
      "p90": 3
    }
  ],
  "modelVersion": "seasonal_nb_v1",
  "backtest": {"wape": 0.24, "coverage90": 0.88},
  "calibrationStatus": "ACCEPTED",
  "fallbackUsed": false,
  "inputCoverage": 0.77
}
~~~

## 7. Optimization safety hierarchy

Hard constraints, never traded for cost:

1. product validity, release, recall, and expiry;
2. expert-approved compatibility and required clinical approval;
3. licence/facility capability/authority;
4. non-negative inventory and cohort conservation;
5. committed reservation/dispatch;
6. storage and transport suitability;
7. arrival/cold-chain limits;
8. physical route availability;
9. required transfer approval.

For proposal generation, rules 2/3/9 identify the approval that would be required and may remain pending; every physical/clinical condition must already pass. For execution, all nine must pass after current-state revalidation.

Objectives are lexicographic:

1. minimize urgency-weighted unmet and late demand;
2. minimize worst-zone inequity;
3. minimize preventable expiry and stockout exposure;
4. minimize non-preferred substitution, safety-stock slack, and plan churn;
5. minimize logistics/operating/capital cost.

Implementation uses sequential solves. In a deterministic job, tier loss is `L_k`. In a robust job, uncertainty is evaluated inside every tier as `z_k = E[L_(k,s)] + lambda_k × CVaR_(alpha_k)(L_(k,s))`; the robust term does not replace the lexicographic hierarchy. After tier k, constrain `z_k` to its optimum plus the policy-pack tolerance before optimizing tier k+1. Cost/CVaR in a later tier cannot worsen tier-1 service outside tolerance.

The objective policy pack freezes, per tier, `alpha`, `lambda`, normalization reference, absolute/relative tolerance, rational-to-integer scaling, maximum coefficient, and maximum accumulated objective. Preflight rejects overflow risk or a scale that can reverse priority. Canonical evidence uses integer coefficients after declared rounding and stores the resolved coefficient vector.

## 8. Immediate matching

Candidate generation:

1. Select released, non-expired cohorts of eligible product.
2. Apply compatibility policy.
3. Remove reserved/unusable quantity.
4. Preserve hard minimums and represent soft safety stock.
5. Require a valid transfer agreement and identify pending approver(s); approval is not required to propose.
6. Require route, transport, cold-chain, staff, and destination capacity.
7. Require arrival before deadline, expiry, and minimum shelf-life threshold.
8. Mark the candidate `proposal_feasible`; only approval/current-state revalidation can make it `execution_feasible` for dispatch.
9. Prune to sparse feasible sources by service/risk rank.

Min-cost-flow graph:

- source supplies are eligible cohort quantities;
- request lines are demands;
- arcs represent feasible source-to-request movement;
- costs include lateness, compatibility preference, travel, safety-stock slack, expiry benefit, friction, uncertainty;
- a dominant-penalty unmet arc guarantees a mathematically complete result and exposes unfulfilled quantity.

Use SimpleMinCostFlow only when unit flows are integer/divisible and no fixed vehicle/activation decision is needed. Escalate to MILP for fixed dispatch, vehicle assignment, multi-stop route, approval binaries, shifts, joint production, investment, or scenario coupling.

## 9. MILP formulation

Indices:

- i, j: physical facilities;
- c: product;
- g: blood group/subtype;
- e: expiry cohort;
- t: time bucket;
- r: verified request line;
- s: uncertainty scenario;
- m: transport mode;
- p: collection/processing recipe;
- q: investment option.

Core decisions:

- x(i,j,c,g,e,t): transfer departure quantity;
- y(i,r,c,g,e,t): allocation to request;
- u(r): unfulfilled quantity;
- d(i,c,g,e,t): discard/expiry;
- z(i,p,t): collection/processing volume;
- v(i,j,m,t): dispatch activation binary;
- h(i,k,t): shift/capacity activation;
- b(i,q): strategic investment binary;
- slack(i,c,g,t): declared safety-stock shortfall.
- H(i,j,c,g,e,t): quantity physically in transit at the start of bucket t.
- rel(i,c,g,e,t): tested/processed quantity released into usable inventory at t.

### 9.1 Time, lag, and conservation equations

Buckets are half-open `[tau_t, tau_(t+1))`. A decision timestamp exactly on `tau_t` belongs to t. For an arc departing at `tau_t`, deterministic arrival uses p50 duration and robust feasibility uses the configured scenario duration. The optimization arrival bucket is conservatively rounded up:

`arrivalBucket(i,j,t,s) = min u such that tau_u >= tau_t + loadSeconds + travelSeconds(i,j,t,s) + handoffSeconds`.

The simulator retains the exact timestamp. No arrival is rounded earlier. If the computed arrival is outside the horizon, it remains terminal in-transit inventory and cannot fulfil an in-horizon request.

For every facility/product/group/cohort/bucket:

~~~text
I[i,c,g,e,t+1] =
  carryEligible[i,c,g,e,t]
  + rel[i,c,g,e,t+1]
  + Σ_j arrivals[j,i,c,g,e,t+1]
  - Σ_j x[i,j,c,g,e,t+1]
  - Σ_r y[i,r,c,g,e,t+1]
  - dOther[i,c,g,e,t+1]
~~~

`carryEligible` maps a cohort to the next remaining-life bucket after subtracting bucket duration. If `expiryAt <= tau_(t+1)`, residual quantity is moved exactly once to `dExpiry` at its expiry event and never carried. Operational matching uses exact expiry timestamps; bucket planners may allocate only at a decision instant strictly before expiry. Every expiry-bucket mapping is a generated fixture tested at boundaries.

In-transit conservation is:

~~~text
H[i,j,c,g,e,t+1] = H[i,j,c,g,e,t]
  + x[i,j,c,g,e,t]
  - arrival[i,j,c,g,e,t+1]
  - transitLoss[i,j,c,g,e,t+1]
0 <= arrival <= previously dispatched and due quantity
Σ_t arrival + terminalInTransit + Σ_t transitLoss = initialInTransit + Σ_t x
~~~

Partial arrival is represented by an arrival event/variable for the actual quantity; the undisclosed remainder stays in transit until a later arrival, loss, return, or reconciliation event. It is never cloned or silently discarded.

Initial conditions are projections of the immutable snapshot: `I[...,0]`, `H[...,0]`, open requests, active reservations, capacities, and committed actions must reconcile to their member units/events. Terminal inventory is conserved as on-hand, in-transit, expired/discarded, or fulfilled. A bounded horizon-end value may appear only in objective tier 5, uses `terminal_value_v1` based on capped forecast consumption and remaining shelf life, and cannot relax any higher service/safety tier.

Collection/processing recipe p started at t releases joint outputs only at `releaseBucket(i,p,t,s)` after collection, testing, and processing lag. For every input donation quantity, all child yields share one recipe balance; `Σ output_component_yield` is bounded by the versioned recipe and cannot create independent whole-blood and component supply. Failed/reactive yield becomes explicit unusable output.

For each request line r:

~~~text
Σ eligible y[i,r,c,g,e,t where serviceTime(i,r,t) <= deadline_r] + u[r] = requestedQuantity[r]
~~~

`serviceTime` is local accepted issue time or reconciled destination-arrival time. Allocation after the deadline is tracked as late fulfilment and cannot reduce timely `u`; it may reduce final-unfulfilled quantity in a separate balance. Minimum useful partial quantity and split permission are explicit integer/binary constraints.

Constraints:

- exact cohort conservation and non-negativity;
- compatibility/required approval;
- release/recall/expiry;
- time-lagged transfer arrival;
- deadline/minimum shelf life;
- storage/processing/testing/staff/consumables;
- vehicle/cold-box/trip capacity;
- operating calendars;
- transfer agreement and route closure;
- joint component-production yield;
- budget and investment lead time;
- committed actions and freeze windows;
- maximum plan churn;
- optional soft safety-stock slack.

### 9.2 Solver limits and independent validation

| Job | HiGHS settings |
|---|---|
| Interactive tactical | one thread, relative MIP gap 0.5%, absolute gap 0, 250,000-node limit, 20-second hard ceiling |
| Canonical evidence | one thread, relative/absolute gap 0, deterministic 2,000,000-node limit; result is publishable only when optimal |
| Strategic exploratory | one thread, relative MIP gap 2%, absolute gap 0, 2,000,000-node limit, 120-second ceiling |

The manifest stores all resolved solver settings. A solver-independent balance validator reconstructs every facility/cohort/time and in-transit equation from returned decisions, checks arrival/deadline/expiry rounding and joint-production lineage, and blocks publication on any nonzero residual.

FEFO is a strong preference, not an unconditional rule: a different cohort may be safer due to destination shelf-life, compatibility, or future high-priority need. The explanation names the reason.

## 10. Collection and component production

Model staged production:

~~~text
expected donation
→ successful collection
→ testing/quarantine
→ released whole blood/product
→ versioned component recipe
→ child product cohorts
~~~

Recipe fields:

- eligible input;
- joint output products/yields;
- processing/testing time;
- staff/equipment/consumables;
- failure/reactive probability;
- shelf-life rule;
- cost and capacity.

Joint outputs prevent one donation from becoming independent unconstrained sources. Collection recommendations use expected eligible yield, group mix, lead time, processing/storage capacity, existing regional stock/expiry, demand uncertainty, and cost. A low local stock does not justify collection when a safe transfer is superior.

## 11. Robust planning

Uncertainty sources:

- demand and quantity;
- camp yield/group mix;
- stale inventory overstatement;
- route travel/closure;
- refusal/approval delay;
- processing/testing delay;
- equipment/power/cold-chain failure;
- forecast error.

Freshness widens uncertainty; it does not rewrite the observed fact.

Scenario generation uses correlated paths. A district/day latent shock may affect demand, travel, outage, and reporting simultaneously.

Defaults:

- 20 scenarios for interactive tactical planning;
- up to 50 for evidence planning;
- retain p50/p90 tails and explicit versioned branch shocks;
- reduce redundant scenarios.

Two-stage structure:

- First stage before uncertainty: repositioning, camps, staffing, vehicle placement, investment.
- Second-stage recourse: allocation, reroute, emergency transfer, substitution.

For each lexicographic tier k, the tail-risk objective is:

`z_k = expected tier loss + lambda_k × CVaR_alpha_k(tier loss)`

Alpha, lambda, normalization, tolerance, weights, scaling, bounds, and uncertainty distributions are versioned configuration. Every robust plan reports each tier’s expected/tail value, p10/p50/p90 outcome summaries, worst retained scenario, key uncertainty drivers, and whether reasonable uncertainty changes the recommendation.

## 12. Deterministic digital-twin simulator

### 12.1 Event model

Core events:

- request create/validate/cancel;
- inventory observe/correct;
- collection start/complete;
- testing/release/quarantine/reactive;
- component preparation;
- reservation create/release/expire;
- transfer propose/approve/refuse;
- dispatch/start/arrival/partial arrival;
- route delay/closure;
- cold-chain excursion;
- equipment/staff/power outage/recovery;
- issue;
- expiry/discard/recall/return;
- policy decision/replan;
- manual override;
- KPI checkpoint.

Equal-time order uses `event_priority_v1`; lower number executes first:

| Priority | Event family | Boundary rule |
|---:|---|---|
| 10 | recovery/reopen/availability restored | disruption interval is `[start,end)`, so recovery at `end` applies before new work |
| 20 | route closure, outage/failure start, recall/cold-chain invalidation | unavailability applies before same-time decision or dispatch |
| 30 | product/reservation expiry | product validity is `[release,expiry)`; expiry wins over same-time arrival/issue |
| 40 | transfer arrival/partial arrival/receipt reconciliation | makes reconciled quantity available only after this event |
| 50 | test/quality release and component preparation completion | release wins over a request created at the same instant |
| 60 | request create/verify/cancel/deadline | updates the eligible queue |
| 70 | forecast/policy decision/replan | observes all earlier same-time physical/request events |
| 80 | recommendation decision and reservation create/release | approval still revalidates current state |
| 90 | dispatch/transfer start | blocked by any same-time closure/outage/expiry |
| 100 | issue/use/discard/return | terminal physical movement |
| 110 | KPI checkpoint | sees every state transition at that timestamp |

Events sort by `(occurredAt, priority, exogenousRank, eventType, eventId)`; exogenous rank is first inside a priority. IDs are stable, so replay is deterministic. Golden cases cover arrival-at-expiry, closure-at-dispatch, recovery-at-request, and simultaneous release/request.

### 12.2 SimulationEvent

~~~json
{
  "comparisonId": "cmp_...",
  "replicationIndex": 0,
  "seed": 481516,
  "runId": "run_...",
  "worldId": "W3_FULL_GRID",
  "eventId": "evt_...",
  "sequence": 1042,
  "occurredAt": "2026-08-09T04:15:00Z",
  "priority": 30,
  "type": "ROUTE_CLOSED",
  "entityIds": ["edge_..."],
  "payload": {},
  "causationId": "shock_...",
  "correlationId": "crisis_...",
  "exogenous": true,
  "rngKey": "route_closure|edge_...|0",
  "stateHashAfter": "sha256:..."
}
~~~

### 12.3 Determinism

- Canonically sort all input collections.
- Use UTC, integer units, paise, metres, and seconds.
- Pin data, dependency, model, policy, generator, and solver versions.
- Generate the shock tape before running worlds.
- Use counter-based random draws keyed by master seed + process + entity + occurrence index.
- Evidence solvers use one thread/fixed deterministic limits.
- Store input/scenario/policy/config/result hashes.
- Write periodic state checkpoints.
- Replay from checkpoint plus append-only events.

Wall-clock-limited exploratory MILP output may vary and is labelled potentially non-reproducible. Canonical evidence runs use deterministic node/gap limits.

## 13. Four Worlds implementation

Identity is frozen as:

~~~text
ScenarioVersion
  → Comparison
    → Replication(seed)
      → WorldRun(one world, one seed)
~~~

One `runId` identifies exactly one world and one seed. A comparison owns the selected world × seed matrix. Every frame/event records `comparisonId`, `replicationIndex`, `seed`, `runId`, and `worldId`. All worlds share the initial snapshot hash, demand arrivals, donation/camp yield, road/weather events, equipment failures, clinical/physical constraints, master-seed derivation, and exogenous tape; their post-`t0` truth states are independent.

| World | Observation adapter | Forecast | Decision policy | Authority/refusal model | Replan |
|---|---|---|---|---|---|
| W0_FRAGMENTED | `fragmented_v1` | none | `reactive_calls_v1` | `bilateral_v1` | request/failure |
| W1_ADVICE_ONLY | identical `fragmented_v1` view as W0 | none beyond verified queue | `safe_lexicographic_mcf_v1` | identical `bilateral_v1`; recommendations may fail/refuse | request/refusal/refresh |
| W2_GRID_CONTROL | `shared_verified_v1` with confidence envelopes | none beyond verified queue | `governed_fefo_travel_v1`, with the same safety eligibility rules | `grid_sla_v1` | 3-hour/material event |
| W3_FULL_GRID | identical `shared_verified_v1` view as W2 | versioned quantile distributions | `robust_rolling_v1` plus tactical feasibility | identical `grid_sla_v1` | 3-hour/material event |
| W4_ORACLE | perfect future information | realized future | hindsight upper-bound policy only | same physical/governance constraints declared by its oracle | offline only |

Paired evaluation:

- presentation comparison: one seed × four worlds, computed in under 15 seconds and played on an event-compressed timeline;
- evidence comparison: 30 paired seeds × four worlds, asynchronous/precomputed, target completion under 10 minutes on the reference laptop;
- 100+ target for more stable report;
- paired mean/median deltas;
- 95% bootstrap interval;
- probability of improvement;
- no significance claim from one animation.

Baseline parameters remain illustrative until calibrated from actual workflow evidence.

## 14. Explanation engine

Every plan/action explanation contains:

- trigger and relevant state;
- action, quantity, route, start/deadline;
- addressed request/forecast risks;
- selected source and expected remaining stock;
- candidate sources/actions considered;
- infeasible candidates and exact failed rules;
- feasible rejected candidates and lexicographic deltas;
- binding constraints and soft slack;
- expected KPI delta and uncertainty;
- consequence of refusal/delay;
- lower-level actions considered;
- evidence coverage and stale inputs;
- solver status/version/runtime/gap;
- policy/model/config IDs.

Why-not analysis:

1. User selects alternative/constraint.
2. Engine forces or forbids it.
3. Re-solve under short deterministic budget.
4. Return infeasibility conflict or objective-tier deltas.
5. Never mutate approved plan.

Example response:

> Move 8 units of `prod_red_cells` (O, RhD positive, no modifiers) from Centre A to Centre B before 14:20. The action fully covers request `req_…` for 6 units and partially covers the next eligible request by 2 units, retains Centre A’s hard minimum, and uses a verified 52-minute route. Centre C was rejected because p90 arrival violates the configured remaining-shelf-life rule. If Centre A refuses, projected timely fulfilment falls 7.4 points (p10–p90: 3.1–10.8).

## 15. Lifecycle and solver-status contract

- `ScenarioStatus`: `DRAFT`, `VALIDATING`, `READY`, `ARCHIVED`. Editing a READY scenario creates a new version.
- `RunStatus`: `QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`, `CANCELLED`.
- `ComparisonStatus`: `QUEUED`, `RUNNING`, `SUCCEEDED`, `PARTIAL_FAILED`, `FAILED`, `CANCELLED`.
- Client-only `PlaybackState`: `STOPPED`, `PLAYING`, `PAUSED`, `SCRUBBING`, `ENDED`. Pausing playback never pauses or mutates computation.
- Canonical and published evidence runs are immutable after start. Branching creates a child ScenarioVersion/Comparison with parent IDs, a new tape/manifest hash, and the changed future shock applied consistently across selected worlds.

`SolverStatus`:

- OPTIMAL
- FEASIBLE
- FEASIBLE_TIMEOUT
- DEGRADED_HEURISTIC
- INFEASIBLE
- INVALID_INPUT
- CANCELLED
- FAILED

Heuristic/timeout output is useful but never represented as optimal. An infeasible run may relax only explicitly declared soft constraints. Safety, compatibility, release, non-expiry, and conservation are never relaxed.

## 16. Degraded behavior

| Failure | Response |
|---|---|
| Stale inventory | Retain report, widen bounds, compute conservative usable quantity, warn/confirm |
| Missing inventory | Unknown; exclude unless declared imputation/scenario |
| Route engine unavailable | Use versioned cached matrix; then labelled estimate for visualization, not unsafe optimization |
| Disconnected graph | Return unmet demand and cut-set diagnostic |
| Forecast fails | Named seasonal/intermittent fallback |
| MILP timeout | Return incumbent, gap, FEASIBLE_TIMEOUT |
| No incumbent | Deterministic safety-first heuristic, DEGRADED_HEURISTIC |
| Infeasible | Conflict/binding report; soft relaxations only |
| Duplicate update | Idempotent replay/dedup |
| Transfer refused | Release/reconcile reservation, emit event, re-plan |
| Partial receipt | Reconcile actual quantity/state and re-plan remainder |
| Cold-chain excursion | Quarantine affected inventory pending authorized review |
| Facility outage | Disable capability for interval and re-plan |
| Event-store interruption | Resume checkpoint, verify hash |
| Invalid unit/timestamp | Reject snapshot/event |
| Manual override | Actor, reason, time, affected constraints, approval, audit |

## 17. Performance budgets

Target laptop: Ryzen 5 5600H, 16 GB RAM.

| Operation | Target |
|---|---:|
| Snapshot/schema validation | <500 ms |
| Candidate matching | p95 <300 ms |
| Immediate min-cost-flow plan | p95 <750 ms |
| 48-hour rebalancing | p95 <2 s |
| 7-day single-world simulation | <3 s |
| Presentation comparison, one seed × four worlds | <15 s |
| Evidence comparison, 30 paired seeds × four worlds | <10 min async/precomputed |
| Tactical deterministic MILP | 10 s soft / 20 s hard |
| Tactical robust MILP | 20 s soft / 30 s hard |
| Strategic plan | 120 s async ceiling |
| Forecast inference | <1 s |
| Weekly model training | <120 s |
| Engine memory | <2 GB target / <4 GB ceiling |

Protections:

- sparse authorized route candidates;
- no dense facility × facility × product × group × time tensor;
- horizon-appropriate expiry aggregation with raw lineage;
- warm starts and cached candidate/route/feature data;
- precomputed canonical replay;
- streaming results;
- async robust/strategic work;
- deterministic single-thread evidence runs.

## 18. Verification

### 18.1 Domain invariants

After every event/plan:

- integer non-negative inventory;
- one physical state/location per unit;
- no double allocation;
- departures reconcile with source decrement;
- arrivals never exceed dispatched quantity;
- expired/quarantined/reactive/recalled stock never usable;
- every allocation has a policy-allowed rule/approval;
- storage/transport/staff capacity respected;
- every action has provenance/causation;
- evidence modes remain distinguishable.

### 18.2 Solver tests

- brute-force comparison for small instances;
- independent hard-constraint validation of solver output;
- known golden optimum;
- lexicographic priorities;
- timeout/incumbent status;
- infeasibility diagnostics;
- warm-start equivalence;
- exact replay/hash.

### 18.3 Property/metamorphic tests

For optimally solved small cases:

- adding usable supply cannot worsen tier-1 fulfilment;
- adding a feasible route cannot worsen optimum;
- increased travel cannot create earlier arrival;
- permuting input order cannot change plan;
- removing incompatible stock cannot change feasible flow;
- proportional scaling preserves flows when capacities scale;
- equal policies/tapes produce equal worlds;
- disabling W3 forecast/optimizer reproduces configured heuristic behavior.

### 18.4 Golden crises

1. Exact local match.
2. Compatible remote match.
3. No feasible match.
4. Arrival exactly at expiry.
5. Platelet surge.
6. Stale stock overstatement.
7. Route closure during dispatch.
8. Cold-chain failure.
9. Transfer refusal.
10. Split fulfilment.
11. Double-reservation attempt.
12. Disconnected rural endpoint.
13. Camp under-yield.
14. Testing bottleneck.
15. Separator outage.
16. Expiring surplus beside shortage.
17. Genuine structural deficit.
18. Apparent deficit solved by transfer.
19. All centres at safety stock.
20. No policy-compatible product.

### 18.5 Comparator tests

- equal initial state hash;
- equal exogenous tape hash;
- post-`t0` state divergence permitted and expected while exogenous event IDs/draws remain paired;
- policy-specific endogenous events isolated;
- one KPI implementation shared across worlds;
- paired aggregation reproducible;
- baseline configuration independent of full-grid result.

## 19. Engine definition of done

- Snapshot validates and hashes reproducibly.
- Every decision property is registered and mapped.
- Verified request produces auditable match/reservation/no-safe-match.
- Randomized tests find no safety/conservation violation.
- Rebalancer meets target.
- Forecast exposes quantiles, calibration, baseline comparison, fallback.
- One shock tape runs all Four Worlds.
- Replay reproduces final hash.
- Paired KPI attribution is automatic.
- Plans expose assumptions, uncertainty, constraints, alternatives, why-not.
- Timeout/infeasible/degraded states are distinct.
- Synthetic data is never presented as observed.
- Performance suite passes on the target laptop.
