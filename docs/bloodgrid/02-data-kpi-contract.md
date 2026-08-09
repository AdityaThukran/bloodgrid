# BloodGrid Data, Property, Provenance, and KPI Contract

Version: 1.0.0  
Status: normative  

## 1. Data contract goals

This contract ensures that the user requirement “every node and every edge property matters” becomes an enforceable system design rather than an oversized JSON object or an indiscriminate ML feature vector.

Every decision-relevant value has:

- a definition and canonical unit;
- an entity and grain;
- a valid-time range and acquisition time;
- a source and immutable source record;
- an evidence/truth mode;
- freshness and quality state;
- uncertainty;
- one or more explicit downstream roles;
- a versioned validation and aggregation rule.

Unknown is never zero. `OBSERVED`, `DERIVED`, `ESTIMATED`, `IMPUTED`, `SYNTHETIC`, `SIMULATED`, and `UNKNOWN` remain distinguishable in storage, computation, APIs, UI, KPIs, and exports. Manual override is recorded independently as observation method and audit provenance.

## 2. Normative conventions

- All internal timestamps are UTC; UI renders Asia/Kolkata by default.
- Analytical windows are half-open: [start_at, end_at).
- Coordinates are WGS84 longitude/latitude.
- Distances are integer metres.
- Durations are integer seconds.
- Temperature is degrees Celsius.
- Volume is millilitres.
- Money is integer paise plus ISO currency code INR.
- Blood product quantity is an integer product-unit count. Volume is stored separately when known.
- Product-unit operational data is preferred. Aggregated expiry cohorts are allowed only with honest source mode and retained lineage.
- The physical/manufacturer label expiry controls real operational use. Simulation defaults are versioned policy assumptions.
- No KPI combines donations, whole-blood-equivalent estimates, and issued component units as if they were the same quantity.

## 3. Entity taxonomy

| Entity | Purpose | ID prefix |
|---|---|---|
| ADMIN_AREA | State, district, block, municipality, or planning area | adm_ |
| SERVICE_ZONE | District/catchment macro node for planning/equity; never owns inventory | zone_ |
| EXTERNAL_BOUNDARY_NODE | Coarse out-of-state import/export endpoint with explicit jurisdiction and permitted-flow policy; not part of pilot coverage KPIs | ext_ |
| BLOOD_CENTRE | Licensed collection/testing/processing/storage/issue facility | fac_ |
| BLOOD_STORAGE_UNIT | Satellite storage/issue location | fac_ |
| HOSPITAL_DEMAND_POINT | De-identified demand endpoint | fac_ |
| COLLECTION_SITE | Fixed or temporary camp site | site_ |
| MOBILE_COLLECTION_UNIT | Mobile collection capacity | asset_ |
| LOGISTICS_DEPOT | Vehicle/cold-box base | fac_ |
| REFERENCE_LAB | External testing/confirmatory facility | fac_ |
| DONOR_CATCHMENT | Aggregate non-identifying donor geography | catch_ |
| STORAGE_DEVICE | Refrigerator, freezer, platelet incubator/agitator, or cold room | dev_ |
| VEHICLE | Owned/contracted transport capacity | veh_ |
| PRODUCT_TYPE | Versioned component/modifier definition | prod_ |
| PRODUCT_UNIT | Uniquely identified blood component | unit_ |
| INVENTORY_COHORT | Computation-safe grouping with member lineage | cohort_ |
| COMPONENT_REQUEST | Verified de-identified request header | req_ |
| REQUEST_LINE | Component/group/quantity demand line | line_ |
| RESERVATION | Time-bounded hold on product quantity | res_ |
| TRANSFER_ORDER | Approved physical movement | xfer_ |
| COLLECTION_PLAN | Tactical collection/camp action | collect_ |
| INVESTMENT_OPTION | Strategic capacity/resource action | invest_ |
| SCENARIO | Versioned counterfactual specification | scn_ |
| RUN | Forecast, optimization, simulation, or comparison execution | run_ |
| COMPARISON | One scenario version evaluated across selected worlds and replications | cmp_ |
| SHOCK_EVENT | Exogenous scenario event | shock_ |
| RECOMMENDATION | Explained proposed action | rec_ |

A facility label does not imply capability. A hospital can contain a blood centre; a centre can operate a depot; a storage unit can have specific authorized issue capability. Capabilities are explicit records.

## 4. Graph layers

| Edge layer | Meaning | Carries inventory? |
|---|---|---:|
| ADMIN_CONTAINS | Administrative containment | No |
| ZONE_MEMBERSHIP | Physical facility belongs to a service zone | No |
| ROAD_ROUTE | Candidate physical road journey | Yes, only through an authorized transfer relation |
| TRANSFER_ELIGIBILITY | Contract/legal/operating permission to supply destination | Logical gate |
| MOTHER_CENTRE_AFFILIATION | Storage-unit supply relationship | Logical gate |
| SERVICE_RELATION | Normal facility-to-hospital service relation | Logical gate |
| REFERRAL_RELATION | Demand/referral escalation | No |
| COLLECTION_FEED | Collection site feeds processing centre | Yes |
| ASSET_SHARING | Shared vehicle/lab/equipment relation | No direct inventory |
| DATA_FEED | Reporting dependency | No |
| POWER_DEPENDENCY | Power/backup dependency | No |
| GOVERNANCE | Owner, approver, or coordination authority | No |

Road geometry and transfer authority are always separate. A route on a map does not prove that a transfer is licensed, contractually permitted, staffed, or cold-chain feasible.

## 5. Property registry

### 5.1 PropertyDefinition

~~~text
property_key
entity_types[]
display_name
description
data_type
json_schema
canonical_unit
allowed_units[]
nullable
required_when
null_semantics
role_set[]
valid_range
enum_values[]
aggregation_method
source_precedence[]
freshness_policy_id
uncertainty_model
sensitivity_class
is_hard_constraint
ui_format
transformation_version
effective_from
effective_to
schema_version
~~~

Allowed property roles:

- OBSERVED_STATE
- HARD_CONSTRAINT
- SOFT_CONSTRAINT
- FORECAST_FEATURE
- OBJECTIVE_COEFFICIENT
- SCENARIO_PARAMETER
- DISPLAY_METADATA
- PROVENANCE_METADATA

A property may have several roles. Adding/removing HARD_CONSTRAINT requires an approved policy version. The engine build produces a coverage report showing every property and every consumer. A decision-relevant property cannot be silently ignored.

### 5.2 PropertyValue envelope

~~~json
{
  "observationId": "obs_...",
  "entityId": "fac_...",
  "propertyKey": "facility.storage.red_cells.capacity_units",
  "value": 120,
  "canonicalValue": 120,
  "unit": "unit",
  "validFrom": "2026-08-08T00:00:00Z",
  "validTo": null,
  "observedAt": "2026-08-08T05:45:00Z",
  "ingestedAt": "2026-08-08T05:47:12Z",
  "sourceId": "src_...",
  "sourceRecordId": "row_...",
  "evidenceMode": "OBSERVED",
  "observationMethod": "AUTHORIZED_FILE_IMPORT",
  "confidence": {
    "score": 0.82,
    "sourceReliability": 0.9,
    "identityMatch": 1.0,
    "schemaValidity": 1.0,
    "internalConsistency": 0.8,
    "crossSourceAgreement": 0.6,
    "freshness": 0.72,
    "coverage": 0.7
  },
  "freshnessState": "CURRENT",
  "uncertainty": {
    "type": "RELATIVE_MULTIPLIER",
    "lowerMultiplier": 0.9,
    "upperMultiplier": 1.0,
    "support": {"minimum": 0, "maximum": null},
    "correlationGroupId": "inventory_report_fac_..."
  },
  "qualityFlags": [],
  "transformationId": null,
  "scenarioId": null,
  "supersedesObservationId": null
}
~~~

Bitemporal behavior:

- validFrom/validTo describe when the fact applied in the represented world.
- ingestedAt describes when BloodGrid learned it.
- Late or corrected reports append new observations and supersession links. History is never rewritten.

Confidence is a `[0,1]` review-priority score, not a clinical probability. `confidence_policy_v1` uses the weighted components shown in the envelope: source reliability .25, identity match .15, schema validity .15, internal consistency .15, cross-source agreement .10, freshness .15, and coverage .05. If a component is inapplicable, its weight is renormalized over applicable components; if required but missing, its value is zero and a quality flag is emitted. APIs may filter on this exact score only when the policy ID is supplied.

`uncertainty` is a discriminated union: `EXACT`, `ABSOLUTE_INTERVAL`, `RELATIVE_MULTIPLIER`, `QUANTILES`, `NORMAL`, `LOGNORMAL`, or `EMPIRICAL`. Every variant carries canonical unit, complete parameters, physical support, and optional correlation-group ID. Relative bounds are multipliers of the canonical value; absolute bounds are values in the canonical unit.

## 6. Facility node property catalogue

### 6.1 Identity, governance, and authority

| Property family | Required properties |
|---|---|
| Identity | canonical_name, aliases, facility_type, operating_status, ownership_type, organization_id |
| Licensing | licence_number, licence_authority, valid_from, valid_to, verification_at |
| External keys | eRaktKosh ID when available, HFR ID when reviewed, local source IDs |
| Affiliations | mother_centre_ids, parent organization, service zones |
| Authority | transfer approval role, medical approval role, reporting authority |
| Operations | operating hours, 24×7 status, emergency availability |
| Contacts | public contact plus protected dispatch-contact reference; never embed secrets/PII in general node payload |

### 6.2 Geography and access

- structured address;
- longitude, latitude, coordinate accuracy in metres, geocode method/source;
- state, district, block, urban/rural/tribal classification;
- elevation;
- nearest primary road distance;
- ambulance/loading access;
- monsoon, flood, and landslide access-risk classes;
- mobile network and power reliability;
- catchment population, vintage, area, and travel-time population coverage;
- facility label-visibility/precision policy for public views.

### 6.3 Collection and processing capability

- whole-blood collection;
- apheresis platelet/plasma collection;
- mobile collection support;
- maximum/routine daily collection;
- camp capacity and donor beds;
- donor-screening throughput;
- component separation and producible products;
- centrifuge/separator counts and status;
- processing throughput and turnaround distributions;
- TTI testing methods and throughput;
- grouping/crossmatch capability and hours;
- optional irradiation, leukoreduction, washing, pathogen reduction, rare-group identification;
- consumables and active bottlenecks.

### 6.4 Storage, cold chain, and resilience

- storage capacity by product/temperature band;
- refrigerator, freezer, incubator/agitator, cold-room, and validated cold-box counts;
- device IDs and device state;
- continuous or manual temperature monitoring;
- alarm coverage and response;
- generator/UPS availability and backup duration;
- outage history/distribution;
- cold-chain SOP version;
- excursion rate;
- device downtime;
- emergency relocation capacity.

### 6.5 Workforce

- medical officers, blood-bank officers, technicians, nurses, counsellors, drivers, and data-entry FTE;
- shift roster and minimum safe staffing;
- current shift staffing;
- absence rate;
- overtime capacity/cost;
- training/certification currency;
- dispatch/approval response-time distribution.

### 6.6 Operations and inventory summaries

These are projections from unit/cohort/event records, never independent truth:

- available, reserved, quarantined, inbound, and outbound units by product/group;
- expiry exposure at 6, 24, 48, and 72 hours;
- days of cover;
- collection/issue/discard rates;
- open request quantity and oldest request age;
- queue, processing utilization, storage utilization;
- safety-stock target and shortfall;
- projected p10/p50/p90 balance.

### 6.7 Demand, catchment, and external signals

- historical verified request arrivals by product/group/urgency;
- issued quantity with explicit stockout-censoring flag;
- unmet/cancelled quantity where measured;
- aggregate service categories such as trauma/obstetric/thalassemia where allowed;
- seasonal profile;
- disease-signal exposures and lag versions;
- road-trauma/event/holiday indicators;
- planned procedures only when reviewed and de-identified;
- catchment population/demographic vintage;
- demand forecast quantiles and model version.

### 6.8 Finance and resources

- annual/period operating budget and remaining amount;
- transport, collection, maintenance, and approved capital budgets;
- observed collection/testing/processing/storage/transport/overtime costs;
- readiness payment, transfer reimbursement, outcome component, and funding categories where modeled;
- budget period and accounting basis;
- investment candidates, cost, lead time, lifetime, capacity effect;
- actual expenditure separate from modeled shortage penalty.

### 6.9 Reporting and trust

- primary source and reporting method;
- expected reporting cadence;
- last inventory observation/full reconciliation;
- required-field completeness;
- unit-level traceability;
- reporting delay distribution;
- historical revision/conflict rates;
- entity-match confidence;
- source reliability;
- data-quality band and open findings.

## 7. Physical-route and transfer-edge property catalogue

### 7.1 Identity and topology

- edge ID/type/layer;
- origin, destination, directed flag;
- valid-from/to;
- route-candidate IDs;
- verified geometry or estimated-geometry mode;
- route engine/profile/map data version.

### 7.2 Time and disruption

- distance metres;
- free-flow, p50, p90, and p95 travel seconds by time band;
- travel-time distribution;
- current multiplier and observation time;
- road classes, tolls, restricted hours, night-travel permission;
- monsoon/flood/landslide multiplier distribution;
- closure status/reason/expected end;
- loading and handoff time.

### 7.3 Capacity and cost

- transport modes;
- vehicle/cold-box capacity;
- maximum trips/simultaneous movements;
- fixed dispatch, fuel, toll, per-km, per-hour, and per-unit cost;
- operating schedule;
- depot/vehicle availability;
- emissions may be display/guardrail metadata, never a safety trade.

### 7.4 Cold chain and product feasibility

- cold-chain capable flag;
- reliability distribution;
- telemetry support;
- permitted products;
- minimum remaining shelf-life at destination;
- maximum transport duration by product;
- handoff count;
- destination storage preconditions.

### 7.5 Authority and friction

- transfer-agreement ID/status;
- permitted source/destination/product scopes;
- required approver and SLA;
- acceptance probability only for simulation;
- observed refusal and response-delay distributions;
- cross-district/state restrictions;
- data source, verification time, confidence, and quality flags.

Candidate generation and dispatch use different predicates:

~~~text
proposal_feasible = agreement valid
AND route open
AND permitted product
AND released compatible inventory exists
AND reservations and source minimums are preserved
AND destination capability/storage exists
AND predicted arrival is before expiry
AND remaining arrival shelf life meets policy
AND suitable vehicle/cold chain/staff are available

execution_feasible = proposal_feasible
AND every required approval is granted
AND planValidUntil has not passed
AND current aggregate/policy versions still match
AND reservation and dispatch resources were created successfully
~~~

A recommendation may be proposed with approvals pending and may request a conditional reservation. Physical dispatch is forbidden until `execution_feasible=true`.

The requested component/group is a flow/request property. It is not duplicated as an always-present fact about an edge; the edge declares what it can carry.

## 8. Product, inventory, compatibility, and expiry

### 8.1 Initial product classes

- WHOLE_BLOOD
- RED_CELLS
- PLATELETS_RANDOM_DONOR
- PLATELETS_SINGLE_DONOR
- FRESH_FROZEN_PLASMA
- CRYOPRECIPITATE

Modifiers are composable: PACKED, LEUKOREDUCED, WASHED, IRRADIATED, FROZEN, DEGLYCEROLIZED, APHERESIS, POOLED, VOLUME_REDUCED, PATHOGEN_REDUCED, PEDIATRIC_ALIQUOT, CMV_NEGATIVE, and other reviewed policy values.

### 8.2 ProductUnit

Required where source data permits:

~~~text
unit_id
donation_identification_number
product_type_id
source_facility_id
current_facility_id
parent_unit_id
component_class
modifiers[]
collection_method
anticoagulant
additive_solution
nominal_volume_ml
actual_volume_ml
abo_group
rh_d
extended_antigens
collection_at
prepared_at
quality_release_at
expiry_at
storage_min_c
storage_max_c
agitation_required
status
reservation_id
current_device_id
crossmatch_status
tti_release_status
quality_flags[]
~~~

### 8.3 Product state machine

~~~text
COLLECTED
→ TESTING_QUARANTINE
→ QUALITY_RELEASED
→ AVAILABLE
→ RESERVED
→ DISPATCHED
→ IN_TRANSIT
→ RECEIVED_QUARANTINE
→ RECEIVED_AVAILABLE
→ ISSUED
→ terminal external state
~~~

Exception/terminal states include reactive discard, expiry, temperature discard, damage, recall, return, loss, and unknown. A returned unit cannot become available without an explicit reacceptance event and required cold-chain evidence.

### 8.4 Optimization cohorts

Cohorts group only units with the same facility, product/modifier signature, ABO/Rh/special-antigen signature, release status, expiry bucket, and reservation class. Member IDs are retained. Aggregated quantities reconcile exactly.

Recommended resolution:

- platelets and any short-lived/open product: exact hour or 6-hour bucket;
- red cells: calendar day for planning, exact expiry for dispatch;
- frozen plasma/cryo: calendar week for long-range planning, exact expiry for dispatch.

### 8.5 Compatibility policy

Compatibility is a versioned, expert-approved rules engine, not hardcoded UI logic.

~~~json
{
  "ruleId": "compat_...",
  "policyVersion": "jharkhand_demo_clinical_v1",
  "productTypeId": "prod_red_cells",
  "donorPhenotype": {"abo": "O", "rhD": "NEG"},
  "recipientContext": {"abo": "A", "rhD": "NEG"},
  "tier": "COMPATIBLE_ROUTINE",
  "allowed": true,
  "requiresCrossmatch": true,
  "requiresMedicalOverride": false,
  "preferencePenalty": 8,
  "authoritySource": "..."
}
~~~

Tiers:

1. EXACT_PREFERRED
2. COMPATIBLE_ROUTINE
3. COMPATIBLE_EXCEPTION
4. EMERGENCY_OVERRIDE_ONLY
5. PROHIBITED_OR_UNKNOWN

The policy accounts for the reversal of ABO direction between red-cell and plasma compatibility and for product-specific platelet/whole-blood rules. Unknown group, unresolved required testing, quarantine, recall, failed crossmatch, or expiry makes inventory ineligible. Final crossmatch and release remain outside BloodGrid authority.

#### `jharkhand_demo_clinical_v1` compatibility fixture

This fixture is frozen for simulation and software testing only. Its authority sources are India’s [National Standards for Blood Centres and Blood Transfusion Services, 2nd edition](https://clinicalestablishments.mohfw.gov.in/sites/default/files/2023-03/1491_0.pdf) and the WHO [ABO compatibility training module](https://cdn.who.int/media/docs/default-source/blood-transfusion-safety/guidelines-and-principles-for-safe-blood-transfusion-practice-module-3-.pdf). `effectiveFrom=2026-08-08`; `effectiveTo=null`; `operationalApprovalStatus=SIMULATION_ONLY`. An operational profile fails closed until a transfusion-medicine expert signs a locally applicable successor pack.

Red-cell ABO eligibility (`donor → recipient`): `O→O,A,B,AB`; `A→A,AB`; `B→B,AB`; `AB→AB`. Same ABO/RhD is `EXACT_PREFERRED`. An eligible non-identical ABO pairing is `COMPATIBLE_ROUTINE` and requires the external laboratory crossmatch result. RhD-negative red cells may serve RhD-negative or RhD-positive recipients; RhD-positive red cells may routinely serve RhD-positive recipients only. Any RhD exception is `EMERGENCY_OVERRIDE_ONLY`, is not auto-recommended in the demo, and requires recorded external medical acknowledgement.

Plasma ABO eligibility (`donor → recipient`): `AB→O,A,B,AB`; `A→O,A`; `B→O,B`; `O→O`. Same ABO is `EXACT_PREFERRED`; another eligible pairing is `COMPATIBLE_ROUTINE`. RhD does not create a hard plasma incompatibility in this fixture.

Platelets: ABO-identical is `EXACT_PREFERRED`. Any ABO-nonidentical platelet issue is `COMPATIBLE_EXCEPTION`; RhD-positive platelets to an RhD-negative recipient are also `COMPATIBLE_EXCEPTION`. Both require an explicit external approval record. If visible red-cell contamination is present or contamination status is unknown, group-specific/crossmatched handling is required and the candidate is blocked until confirmed. The fixture never infers titre, paediatric, pregnancy, or anti-D decisions.

Whole blood: same ABO and RhD only in routine demo planning. Every non-identical whole-blood pairing is `EMERGENCY_OVERRIDE_ONLY` and excluded from optimizer candidates; no low-titre group-O protocol is assumed. Cryoprecipitate has no hard ABO/RhD gate in this fixture but same ABO receives preference tier 1.

All red-cell and whole-blood execution requires recorded external crossmatch/release. BloodGrid’s `allowed=true` means policy-eligible to propose, never clinically cleared to issue.

### 8.6 Expiry policy

The product label/manufacturer/regulator rule always controls real inventory. The frozen demo policy uses the following simulation defaults from India’s National Standards; every row is a policy record keyed by product, anticoagulant/additive, open/closed state, process, temperature, and effective date.

| Fixture rule | Storage condition | Maximum simulated shelf life |
|---|---|---:|
| Whole blood CPD | 4 ± 2 °C | 21 days from collection |
| Whole blood CPDA-1 | 4 ± 2 °C | 35 days from collection |
| Red cells, closed, inherited anticoagulant | 4 ± 2 °C | same as originating whole blood |
| Red cells with SAGM/ADSOL/NUTRICEL | 4 ± 2 °C | 42 days from collection |
| Red cells, open system | 4 ± 2 °C | 24 hours after opening/separation |
| Washed or deglycerolized red cells | 4 ± 2 °C | 24 hours after processing |
| Platelets, closed system | 22 ± 2 °C with continuous agitation | manufacturer/regulator value, fixture default 5 days |
| Platelets, open system | policy-controlled | 4 hours after opening |
| Granulocytes | 22 ± 2 °C | 24 hours; use as soon as possible |
| Fresh frozen plasma | ≤ −30 °C | 12 months |
| Cryoprecipitate | ≤ −30 °C | 12 months |
| Thawed FFP | 1–6 °C | 24 hours |
| Irradiated red cells | original storage condition | earlier of original expiry or 28 days after irradiation |

Collection day is day zero. When source metadata cannot identify the applicable row, the unit is `UNKNOWN` and unavailable to execution; the system does not choose the longest shelf life.

Minimum remaining shelf life at destination for the canonical demo is a conservative simulation policy, not a national clinical rule: whole blood/red cells 24 hours; platelets 6 hours; frozen FFP/cryo 24 hours; thawed/open products 2 hours. Emergency requests may not reduce these minima automatically; a changed minimum requires a new policy pack and branch.

Every opening, processing, thawing, excursion, or irradiation event invokes a versioned expiry recalculation and records the rule ID. Inventory is valid on [released_at, expiry_at); arrival exactly at expiry is unusable.

## 9. Requests, reservations, and transfers

### 9.1 ComponentRequest

~~~text
request_id
receiving_facility_id
created_at
required_by
urgency
status
verification_reference
source_mode
cancelled_at
closure_reason
~~~

### 9.2 RequestLine

~~~text
line_id
request_id
product_type_id
recipient_abo
recipient_rh
special_requirements
quantity
minimum_useful_partial_quantity
allow_split_delivery
clinical_priority
substitution_policy_id
~~~

No patient identity is accepted in MVP. Forecast demand is stored in forecast tables, not request tables.

### 9.3 Reservation and transfer

A reservation references source cohort/unit, request line, quantity, start, expiry, status, and policy. Transfer orders reference authorized route, source/destination, planned/actual times, vehicle/cold-chain resources, items/cohorts, approvals, and outcome.

State machines are separate; no reducer advances two aggregates by changing one shared status string:

| Aggregate | Canonical states | Key terminal states |
|---|---|---|
| Request | `DRAFT → VERIFIED → MATCHING → OPEN → FULFILLED → CLOSED` | `CANCELLED`, `EXPIRED`, `NO_SAFE_MATCH` |
| Plan | `COMPUTING → READY` | `INVALID`, `INFEASIBLE`, `CANCELLED`, `FAILED` |
| Recommended action | `PROPOSED → APPROVED` or `PROPOSED → REFUSED`; approved action may become `SUPERSEDED` before dispatch only through policy | `REFUSED`, `EXPIRED`, `SUPERSEDED`, `FAILED` |
| Reservation | `PENDING → ACTIVE → CONSUMED` | `RELEASED`, `EXPIRED`, `FAILED` |
| Transfer | `PROPOSED → APPROVED → DISPATCHED → IN_TRANSIT → ARRIVED → RECONCILED → CLOSED` | `REFUSED`, `CANCELLED`, `FAILED`, `COLD_CHAIN_REVIEW` |
| Product unit | The state machine in §8.3 | discard/recall/issue terminal states |

`RequestVerified`, `PlanReady`, `RecommendationApproved`, `ReservationActivated`, `TransferDispatched`, `TransferArrived`, and `RequestClosed` each update exactly one aggregate and emit causally linked events for follow-on transitions. A request closes automatically only after all lines are fulfilled/reconciled or an authorized closure reason is recorded. SLA/KPI timestamps use those named events, never ambiguous shared status-change time. Partial receipt reconciles the transfer, adjusts the request remainder, and may cause a new plan.

## 10. Evidence modes, freshness, and confidence

### 10.1 Evidence modes

| Mode | Meaning |
|---|---|
| OBSERVED | Direct report, file, or measurement; review status is a separate quality field |
| DERIVED | Deterministic transformation with identified inputs/version |
| ESTIMATED | Statistical/model estimate |
| IMPUTED | Explicit missing-value replacement |
| SYNTHETIC | Generated to create a plausible demonstration world |
| SIMULATED | Generated inside a named scenario run |
| UNKNOWN | No defensible value |

`observationMethod` includes `AUTHORIZED_FILE_IMPORT`, `DIRECT_LEDGER`, `TELEMETRY`, `DERIVATION`, `MODEL`, and `MANUAL_OVERRIDE`. A manual override does not erase whether the replacement is observed, estimated, imputed, or synthetic.

### 10.2 Freshness

For field half-life h and observation age a:

freshness_score = exp(−ln(2) × a / h)

States:

- CURRENT: age ≤ warning threshold
- AGING: warning < age ≤ stale
- STALE: stale < age ≤ unusable
- EXPIRED: age > unusable
- UNKNOWN: no defensible timestamp

Provisional demo thresholds:

| Property | Warning | Stale | Operationally unusable |
|---|---:|---:|---:|
| Direct unit-ledger inventory | 30 min | 2 h | 8 h |
| Public stock snapshot | 24 h | 48 h | 7 d |
| Vehicle/device availability | 30 min | 2 h | 8 h |
| Route closure/traffic | 15 min | 1 h | 6 h |
| Staff roster | 4 h | 12 h | 48 h |
| Facility capability | 90 d | 180 d | 365 d |
| Weekly disease signal | 14 d | 28 d | 56 d |
| Population/census | 3 y | 5 y | policy review |

Thresholds are policy configuration, not clinical truth. `freshness_use_v1` is normative for allocation:

- `EXPIRED`/operationally unusable inventory contributes zero dispatchable units.
- `STALE` cohort-level inventory is dispatchable only after explicit confirmation.
- For an unconfirmed stale aggregate, `conservative_usable = max(0, reported_available − known_post_report_outflows − ceil(q95_consumption_rate × age_hours))`; it may support a proposal but not `execution_feasible` dispatch.
- `CURRENT`/`AGING` inventory remains subject to reconciliation, confidence, reservation, and policy gates.
- Stochastic stale quantities may be sampled in planning/simulation only and are never labelled confirmed dispatchable stock.

Stale data remains visible and widens uncertainty; the UI shows both the reported value and conservative usable value with the policy ID.

### 10.3 Confidence

Store the vector: source reliability, identity match, schema validity, internal consistency, cross-source agreement, freshness, and coverage. A display score may prioritize review, but it is not treated as the probability a fact is correct. Optimization uncertainty uses observed error distributions or declared ranges.

## 11. Source register and precedence

Observation precedence default:

1. Signed/direct facility unit ledger or authorized official export.
2. Verified facility reconciliation snapshot.
3. Official eRaktKosh reviewed record/export.
4. Official facility/licensing/government aggregate.
5. Open licensed geospatial/administrative data.
6. Peer-reviewed research.
7. Calibrated synthetic data.
8. Hand-authored demo assumption.

Policy authority is separate: applicable regulation → expert-approved clinical pack → approved facility/operating policy. `PropertyDefinition.sourcePrecedence[]` is normative for observation selection and may override the default list for a property family.

Conflicting candidates never overwrite one another. `observation_resolution` records `selectedObservationId`, `competingObservationIds[]`, `ruleId`, `reasonCode`, actor/time, and validity range. Snapshot construction fails for a required hard-constraint property, or emits `CONFLICTED` for a permitted display/planning property, when no deterministic active value exists. Golden fixtures cover inventory, licensing, route geometry, and demographics.

The existing source register is canonical seed evidence. The eRaktKosh monthly form is useful as a field/schema anchor, but public completeness and timeliness are not assumed. No undocumented public API is claimed.

Minimum import contracts:

| Import | Required grain/fields |
|---|---|
| facilities.csv | source facility ID, name, type/status, district, address, lat/lon, licence, source time |
| aliases.csv | source, source key, alias, alias type |
| capabilities.csv | facility, capability code, value/unit, effective time, source time |
| assets.csv | asset, facility, type, capacity/status/service time |
| staff_capacity.csv | facility, role, shift, available FTE |
| product_units.csv | unit, facility, component/modifiers, ABO/Rh, collection/expiry/release/status |
| inventory_events.csv | event, unit/cohort, facility, type, quantity, time, reason |
| inventory_snapshots.csv | facility, product_type_id, ABO, RhD, modifiers, available/reserved/quarantined, snapshot time |
| requests.csv | request, facility, created/deadline, urgency/status |
| request_lines.csv | line, request, product/ABO/Rh, quantity |
| transfers.csv/items.csv | transfer route/status/times and unit/cohort members |
| routes.geojson | source/destination, geometry, distance/time, calculation version |
| costs.csv | entity/edge, cost type, integer paise, effective interval |
| disease_weekly.csv | district, week, signal, unit/source |
| admin_boundaries.geojson | official code/name/level/geometry/vintage |

## 12. Ingestion and data-quality gates

Pipeline:

~~~text
INTAKE SIZE/TYPE/DLP GATE
→ LAND → HASH → IMMUTABLE RAW
→ PARSE → NORMALIZE → ENTITY RESOLUTION
→ VALIDATE → QUARANTINE/WARN
→ CANONICAL STORE
→ GRAPH/FEATURE/SNAPSHOT PROJECTIONS
→ PUBLISH WITH QUALITY REPORT
~~~

Every run stores checksum, source, schema/parser versions, start/end, row counts, rejected rows, warnings, and lineage. Untrusted input is scanned before canonical persistence. A payload containing patient/donor identifiers, unexpected secrets, executable content, or prohibited fields is rejected without storage; if security investigation requires retention, it enters a separately encrypted, access-restricted quarantine with automatic expiry and never the immutable source store. Release archives receive an independent DLP/secret scan.

| Gate | Rule | Failure |
|---|---|---|
| Schema | Required fields/types/version | Reject import |
| Identity | One canonical facility/unit/event | Quarantine ambiguous row |
| Duplicate | Stable event/unit/request/transfer key | Ignore exact replay or reject conflict |
| Geography | Pilot entities require Jharkhand coordinate/buffer; `EXTERNAL_BOUNDARY_NODE` is exempt from that locality check but requires jurisdiction, coarse location, route, and authority validation | Quarantine |
| Enum | Controlled product/group/status/event | Quarantine |
| Quantity | Non-negative integer units; valid physical values | Quarantine |
| Temporal | Expiry after collection; arrival after dispatch; valid horizon | Quarantine |
| Product safety | Expired/reactive/recalled/unreleased unavailable | Critical and block |
| Integrity | No orphan entity/reference | Quarantine |
| Conservation | Ledger reconciles with physical state | Critical |
| Compatibility | Approved policy and required approval | Block |
| Capacity | Storage/vehicle/staff limits | Block |
| Cold chain | Suitable monitored equipment/state | Block or reviewed exception |
| Freshness | Within use threshold or declared robust assumption | Confirm/robust/block |
| Privacy | No patient/donor PII in demo | Reject before canonical persistence; security quarantine only under incident procedure |
| Provenance | Source/time/mode present | Do not publish |

Severity:

- CRITICAL: could enable unsafe flow, corrupt grain, or invalidate evidence.
- HIGH: materially biases optimization/KPIs.
- MEDIUM: localized limitation requiring warning.
- LOW: cosmetic/known sparsity.

No silent reconciliation adjustment exists. Corrections are explicit events with actor, reason, approval, and before/after balance.

## 13. Synthetic-world generation and calibration

Three explicit layers:

1. Observed anchor: reviewed identities, locations, public capabilities, public snapshot values.
2. Latent operational truth: synthetic unit inventory, requests, staff, transfers, failures.
3. Reported view: delayed/missing/inaccurate observations exposed differently by world.

Demand generation uses hierarchical intermittent count distributions by facility, component, group, time, season, and reviewed external signals. Supply generation models donation count, group mix, component yield, testing release delay, and processing. Travel uses precomputed base time plus correlated weather/congestion/closure multipliers. Failures model facility/device/power, transfer refusal, and reporting delay.

Calibration sequence:

1. Lock source snapshot/checksums.
2. Resolve facility/district identity.
3. Fit/shrink rates toward peer/district priors.
4. Rake synthetic margins only to defensible controls.
5. Calibrate temporal patterns.
6. Calibrate reporting error separately from physical truth.
7. Backtest forecasts and stock trajectories.
8. Review scenario ranges.
9. Freeze generator, policy, and seeds.

Acceptance:

- Enforced source marginals reproduce within rounding tolerance.
- No impossible inventory, expiry, compatibility, or capacity state.
- Every synthetic value is labelled.
- Published uncertainty is sampled, not copied as exact truth.
- Every scenario emits manifest, assumptions, versions, seed, sources, and hashes.
- Train/validation/test periods are chronological.

Named shocks:

- DENGUE_PLATELET_SURGE
- MASS_CASUALTY
- MONSOON_ROUTE_CLOSURE
- COLD_STORAGE_FAILURE
- POWER_OUTAGE
- STAFF_SHORTAGE
- REPORTING_OUTAGE
- CAMP_UNDER_YIELD
- VEHICLE_BREAKDOWN
- TTI_REACTIVE_SPIKE
- FUEL_COST_SPIKE

## 14. KPI dictionary

Let request line i have requested units qᵢ, fixed pre-run urgency/equity weight wᵢ, creation cᵢ, deadline dᵢ, and cumulative compatible, released, unexpired accepted arrival Aᵢ(t). Define fᵢ = min(qᵢ, Aᵢ(dᵢ)). A transfer refusal is an endogenous governance decision, not a universally shared exogenous shock. Challenge branches may force a named refusal through that world’s governance adapter and must record the branch manifest.

Every published metric is a `metric_definition` fixture with ID/version, display name, `improvementDirection` (`+1` higher is better, `−1` lower is better), canonical/display unit, grain, window, eligibility, numerator, denominator, exclusions, zero-denominator behavior, segment dimensions, uncertainty/comparison rules, and computation version. A `MetricValue` references that definition and carries its evaluated numerator/denominator/window/segment, null reason, evidence coverage, and uncertainty.

### 14.1 Primary outcomes

North star — `metric.timely_full_request_rate.v1`:

~~~text
TimelyFullRequestRate =
  count(valid requests whose every non-cancelled line is fully accepted by required_by)
  / count(valid requests)
~~~

Eligible requests are `VERIFIED` before their deadline and have at least one valid line. A request cancelled for source-data/input error before work begins is excluded and counted separately; cancellation after reservation, user withdrawal, expiry, no-safe-match, partial fulfilment, or late fulfilment remains in the denominator and is not timely-full. For local issue, accepted time is the immutable issue/hand-off event; for transfer, it is reconciled destination arrival. A multi-line request succeeds only when every eligible line succeeds. Zero denominator returns null with `NO_ELIGIBLE_REQUESTS`.

Co-primary diagnostic — Timely Compatible Fulfilment Rate:

TCFR = Σ(wᵢ × fᵢ) / Σ(wᵢ × qᵢ)

Report weighted/unweighted and request-level/unit-level separately. Zero denominator returns null.

Timely Full Request Rate:

count(valid requests fully received by deadline) / count(valid requests)

Weighted Unmet Unit-Hours:

WUUH = [Σ wᵢ × ∫ max(0, qᵢ − Aᵢ(t)) dt_seconds] / 3600 over `[cᵢ, min(closed_at, horizon_end))`.

Worst-zone service:

- TCFR_d for each district with sufficient denominator.
- WorstDistrictTCFR = min_d(TCFR_d).
- EquityGap = max_d(TCFR_d) − min_d(TCFR_d).
- Report rural/tribal versus urban gap and excluded low-denominator zones.

### 14.2 Inventory and wastage

ExpiryRate:

expired units / (opening usable + newly released + received transfers + accepted returns)

TotalDiscardRate uses all discard reasons in the numerator and must break out expiry, reactive, damage, temperature, and other.

StockoutHours is duration with usable available quantity equal to zero by facility/product.

DaysOfCover = usable available / max(epsilon, trailing 28-day valid issue rate), with stockout-censoring warning.

FEFOViolationRate:

allocations where an older eligible unit with sufficient arrival shelf life existed / all allocations.

AvoidableExpiry is not all expiry:

~~~text
AvoidableExpiry = max(0, actual_expired_units − hindsight_minimum_expired_units)
~~~

The versioned `expiry_hindsight_oracle_v1` uses the same initial physical state and realized exogenous tape over the seven-day evidence horizon, gains perfect future information only, obeys the same clinical, capacity, route, governance, commitment, budget, and action-availability constraints, and lexicographically minimizes expiry only after fixing every higher-priority service tier within its configured tolerance (default exact for safety and timely full-request count; 0.1% relative tolerance for weighted unit fulfilment). It cannot invent transfers, approvals, collection, or capacity. Store oracle solver/config/manifest/result hashes and label the metric `DERIVED_ORACLE`; a failed/non-optimal oracle returns null rather than overstating avoidability.

### 14.3 Service and logistics

- RequestFillRate = Σ min(requested, finally fulfilled) / Σ requested.
- Allocation/Acknowledgement/Dispatch/Arrival time distributions.
- OnTimeTransferRate = on-time completed transfers / completed transfers.
- TransferAcceptanceRate = approved eligible transfer requests / reviewed eligible requests.
- DistancePerTimelyUnit = loaded route kilometres / timely fulfilled units.
- TransportCostPerTimelyUnit = observed/modelled transport cost / timely fulfilled units, with cost mode.
- ColdChainBreachUnitRate = confirmed-excursion units / monitored transported units.
- TelemetryCoverage = monitored transported units / transported units.
- Missing telemetry remains unknown, never “no breach.”

### 14.4 Data health

- `RequiredFieldCompleteness = present valid required property cells / expected required property cells`, by entity/property set.
- `FacilityProductCellCoverage = current non-conflicted inventory cells / expected active facility-product cells`.
- `DemandWeightedInventoryCoverage = Σ trailing-28-day valid requested units for covered cells / Σ trailing-28-day valid requested units for all expected cells`; never weight by currently represented inventory.
- `UnitTraceabilityRate = eligible product units with complete collection→current-state lineage / eligible product units`.
- `ProvenanceCoverage = displayed/published values with complete evidence envelope / displayed/published values`.
- `EntityResolutionRate = source entity rows deterministically linked / source entity rows requiring identity resolution`.
- `DuplicateEventRate = duplicate or conflicting event rows / parsed event rows`.
- `StaleOperationalInputRate = required active operational properties in STALE or EXPIRED / required active operational properties`.
- Each uses an explicit expected population, exclusion code, zero-denominator null, and `metric_definition` fixture. Both cell coverage and trailing-demand-weighted coverage accompany primary KPIs.

### 14.5 Forecast/model

- WAPE, MASE, quantile pinball loss, 90% interval coverage, and bias.
- Report by facility, product, group, horizon, season, and evidence coverage.
- Use rolling-origin validation; random time-series split is prohibited.

### 14.6 Optimizer/simulator

- FeasibleRecommendationRate.
- RecommendationAcceptanceRate.
- SolveTime and solver gap.
- Fallback/timeout frequency.
- Realized regret where hindsight is computed.
- RecoveryTime after shock.
- RawPairedDelta(seed) = FullGridMetric(seed) − BaselineMetric(seed).
- SignedImprovement(seed) = metric.improvementDirection × RawPairedDelta(seed), so positive always means better.
- Report mean/median paired delta, 95% interval, probability of improvement, and seed count.
- Relative reduction for lower-is-better metric = 1 − Grid/Baseline; baseline zero returns null.

### 14.7 Hard guardrails

Published/evidence runs require:

- incompatible allocation rate = 0;
- expired/reactive/recalled/unreleased allocation = 0;
- unapproved exception allocation = 0;
- inventory conservation violations = 0;
- missing run manifest/seed/evidence mode = 0;
- hard-constraint feasibility = 100%.

Modeled penalty and actual monetary cost are always separate. No lives-saved KPI exists.

## 15. Privacy and security classification

| Class | Examples | MVP policy |
|---|---|---|
| P0 PUBLIC | Public facility identity and map | Allowed |
| P1 INTERNAL | Synthetic operations and model output | Allowed |
| P2 CONFIDENTIAL_OPERATIONS | Real inventory, roster, agreements, vehicles | Disabled in `DEMO_LOCAL`; permitted only in a separately authenticated pilot profile with approved legal basis, retention, incident response, and export controls |
| P3 PERSONAL_HEALTH | Patient identity, diagnosis, ABHA | Excluded |
| P4 DONOR/RARE_REGISTRY | Donor identity/contact/rare phenotype identity | Excluded |
| SECRET | Credentials/signing keys | Environment/secret store only |

Rare phenotype/small-area counts may re-identify individuals. `DEMO_LOCAL` uses synthetic rare-phenotype values only. Any later public pilot view suppresses/coarsens cells below `k=5` unless a stricter approved policy applies; no donor contact is stored.

Minimum controls:

- OIDC/passwordless authentication and MFA for privileged operational roles.
- Facility-scoped authorization and export logging.
- Dual approval for policy exceptions and dangerous manual overrides.
- TLS and encrypted persistence/backups.
- No secrets/PII in URL, analytics, logs, source, or client bundle.
- Append-only audit for read/export, mutation, approval, policy change, and override.
- Strict schema validation, rate limits, idempotency, CSRF protection.
- Dependency locks, SBOM, secret/vulnerability scanning.
- Point-in-time recovery and offline frozen demo.
- Model/data/policy version pinning and rollback.
- Data-poisoning monitors for identity, volume, missingness, and distribution shifts.
- No automatic execution of recommendations.

Real deployment requires legal/organizational review under applicable Indian privacy, health-data, facility, and blood-service rules. This architecture is not a claim of certification.

## 16. Data acceptance gates

The data layer is implementation complete when:

- Property registry validates every used property.
- Facility identities and aliases resolve deterministically.
- Graph layers cannot confuse a road with transfer authority.
- Unit/cohort quantities reconcile and retain lineage.
- Requests and forecasts occupy separate schemas.
- Source/raw imports are immutable and checksummed.
- Critical quality failures block publication/optimization.
- Snapshot manifests list coverage, conflict, freshness, truth mode, and quality findings.
- Synthetic truth and reported views are reproducible from seed.
- Every headline KPI has a deterministic tested implementation.
- No patient/donor PII exists in canonical demo data.
