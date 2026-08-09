# BloodGrid UI, Map, Visualization, and Demo Specification

Version: 1.0.0  
Status: normative  
Primary viewport: 1440×900 desktop  

## 1. Experience goal

BloodGrid is an artifact-first scientific operations workspace. The map, experiment, graph, or evidence artifact dominates the centre. The left rail provides orientation. The right inspector explains the selected artifact. Contextual controls float over or dock beside the workspace without turning it into a card grid.

Within ten seconds an operator should answer:

1. Where is shortage, expiry, or access risk forming?
2. Is the underlying data current and trustworthy?
3. What action is proposed at which decision level?
4. Why did that action win?
5. What changes if it is refused or an input is wrong?

The visual reference is the spatial discipline of the supplied Catalyst repository: collapsed/expanded project rail, dominant central canvas, contextual right inspector, restrained dark tokens, progressive property disclosure, and compact overlay controls. BloodGrid reuses that design language, not its scientific domain, logo, assets, or exact product identity.

## 2. Frozen UX decisions

- Map-centric statewide command centre.
- MapLibre GL JS renderer.
- Local Jharkhand PMTiles in final demo.
- OpenFreeMap permitted only as a development convenience.
- Precomputed OSRM route/time matrix and geometries for offline judging.
- Visible OpenStreetMap attribution in all map modes/exports.
- No Google key, SDK, billing, logos, assets, or copied Google trade dress.
- Dark desktop-first shell.
- Working brand name BloodGrid; naming remains replaceable through tokens/copy constants.
- Four synchronized worlds are the signature experiment.
- Every displayed datum exposes value, unit, time, source, confidence, and evidence mode.
- Forecast predicts; optimizer recommends; simulator evaluates; UI explains.
- Clinical and final release authority remains with licensed facilities.

## 3. User roles in the interface

| Contract role ID | Human label | UI capability |
|---|---|---|
| `PUBLIC_VIEWER` | Public/Judge Viewer | Read frozen public/precomputed artifacts; cannot run/reset |
| `DEMO_OPERATOR` | Demo Operator | Run/reset/branch approved simulations only; no operational writes |
| `PLANNER` | Planner/Analyst | Scenario authoring, comparison, tactical/investment planning, export |
| `CENTRE_OPERATOR` | Centre Coordinator | Own-facility request, response, dispatch/receipt confirmation |
| `REGIONAL_OPERATOR` | Regional Control Operator | Regional monitor and scoped action approval/refusal |
| `DISPATCHER` | Dispatcher | Authorized dispatch and movement reconciliation |
| `DATA_STEWARD` | Data Steward | Identity/source/conflict/freshness resolution |
| `AUDITOR` | Auditor | Read-only history/manifests/decisions/exports |
| `ADMIN` | Administrator | Users, policy/configuration/version/retention |

Simulation commands never appear as operational commands. Role checks are server-authoritative; disabled UI alone is insufficient.

## 4. Information architecture

~~~text
BloodGrid
├─ OPERATE
│  ├─ Command Centre
│  ├─ Requests
│  ├─ Inventory
│  └─ Movements
├─ EXPERIMENT
│  ├─ Scenario Lab
│  ├─ Runs
│  └─ Four Worlds Compare
├─ PLAN
│  ├─ Tactical Planner
│  ├─ Investment Planner
│  └─ Finance
├─ TRUST
│  ├─ Data Health
│  ├─ Evidence & Method
│  └─ Audit
└─ ADMIN
   ├─ Sources
   ├─ Policies
   ├─ Users
   └─ Settings
~~~

Canonical routes:

~~~text
/operate
/operate/requests
/operate/inventory
/operate/movements
/experiment
/experiment/scenarios/:scenarioId
/experiment/runs/:runId
/experiment/compare/:comparisonId
/plan/tactical
/plan/investment
/plan/finance
/trust/data
/trust/evidence
/trust/audit
/settings/sources
/settings/policies
/settings/users
/settings/general
~~~

Geography, snapshot/run, time, component, group, layer mode, world, selected object, and compare state are bookmarkable URL query/state where practical.

## 5. Global application shell

### 5.1 Desktop geometry

- Collapsed left rail: 52 px.
- Expanded left navigator: 260 px.
- Top context bar: 60–64 px.
- Central canvas: flexible, minimum useful width 640 px.
- Right inspector: 384 px default, resizable 340–520 px, collapsible.
- Bottom timeline/action drawer: 64 px collapsed, up to 300 px expanded.
- Floating command/scenario control: bottom centre, max width 800 px, safe-area offset.

At 1440 px, default is collapsed navigation plus docked inspector. At 1920 px, expanded navigator is acceptable. Avoid nested card-on-card framing; map/graph is a working canvas.

### 5.2 Left rail

Top:

- BloodGrid mark/name.
- collapse/expand.

Primary modes:

- Operate.
- Experiment.
- Plan.
- Trust.

Bottom:

- runtime/data-context status;
- help/method;
- settings/profile.

Expanded navigator shows section groups, recent scenarios/runs, saved views, and source-health alert count. It does not duplicate inspector content.

### 5.3 Top context bar

Required:

- Jharkhand → district → facility geography breadcrumb/selector.
- `runtimeMode`: CONNECTED_LOCAL, OFFLINE_DEMO, or HOSTED_REPLAY.
- `dataContext`: LIVE_VIEW, FROZEN_SNAPSHOT, or PRECOMPUTED_REPLAY.
- `workspaceNamespace`: OPERATIONAL or SIMULATION, shown separately as a watermark when simulated.
- Snapshot/run ID and as-of time.
- Freshness/coverage summary.
- Component and blood-group filter.
- command/search (Ctrl/Cmd+K).
- alerts.
- role/profile.

Persistent safety:

- Simulation has a visible SIMULATION — NO LIVE WRITES watermark.
- Stale/incomplete snapshot has a persistent amber banner.
- Offline demo is a neutral status, not an error.
- No view implies healthy when required data is missing.

### 5.4 Right inspector

Inspector is contextual and tabbed. General tabs:

- Overview.
- Components/State.
- Capabilities.
- Flows.
- Properties.
- Evidence.
- Actions/Review.

Properties use progressive disclosure:

1. identity and operating summary;
2. four to six key metrics;
3. grouped property tabs;
4. provenance/confidence;
5. deep detail/lineage.

No selection shows network summary, top risks/recommendations, data health, and a scenario entry action.

### 5.5 Floating command/scenario control

Collapsed command pill shows active mode, current time, play/pause or command placeholder. Expanded:

- quick search/command;
- mode chips: Inspect, Operate, Simulate, Compare;
- active filters;
- attach/select scenario;
- contextual actions.

It overlays without reserving a fixed row and must never cover attribution, selected controls, or timeline events.

## 6. Command Centre screen

### 6.1 Layout

~~~text
┌ rail ┬ top context bar                                      ┐
│      ├ KPI strip                                             │
│      │                                                       │
│      │                  statewide map       right inspector  │
│      │                                                       │
│      ├ timeline / alerts / recommendation ledger             │
└──────┴───────────────────────────────────────────────────────┘
~~~

### 6.2 KPI strip

Cards are contract-backed; the UI never invents formulas:

| Card | Contract |
|---|---|
| Timely full fulfilment | `metric.timely_full_request_rate.v1` |
| Weighted unmet unit-hours | `metric.weighted_unmet_unit_hours.v1` |
| Expiry rate / expiring risk | `metric.expiry_rate.v1`; the 24/48-hour quantity is a clearly labelled current state count |
| Active urgent requests | state count from `RequestView`, not a KPI/delta claim |
| Transfers in progress | state count from `TransferView`, not a KPI/delta claim |
| Districts below reserve | `metric.districts_below_reserve.v1` with policy denominator |
| Stale critical inputs | `metric.stale_operational_input_rate.v1` plus the affected-property count |

Every `MetricValue` card shows definition ID, value, unit, window, numerator/denominator, comparison delta/direction, evidence coverage, uncertainty, provenance action, and click-to-filter contributors. State-count cards omit scientific-delta decoration.

### 6.3 Map toolbar

- select/pointer;
- search facility/location;
- reset extent;
- layers/legend;
- filters;
- timeline;
- compare;
- presentation mode;
- optional measure;
- Branch with shock only in simulation; it creates a new immutable child comparison and is disabled for published evidence.

### 6.4 Facility inspector

Overview:

- name/type/district/operating status;
- selected component/group balance;
- demand, safety stock, expiry exposure;
- capability/readiness;
- evidence mode and as-of.

Components:

- product × group matrix;
- available, reserved, quarantined, inbound/outbound, expiring, forecast p10/p50/p90;
- rows remain separate across component types.

Capabilities:

- collection, testing, separation, storage, cold chain, staff, hours, logistics;
- missing capability differs from unknown capability.

Flows:

- inbound/outbound transfers;
- active recommendations;
- acceptance/refusal/response history.

Properties:

- complete property ledger grouped by identity, geography, capability, inventory, demand, resources, finance, trust;
- value, unit, source, valid/observed time, confidence, evidence mode, roles.

Actions:

- propose transfer;
- mark/confirm outage;
- simulate failure;
- open planner;
- role-gated and mode-aware.

### 6.5 Edge inspector

- origin/destination and edge layer/type;
- road geometry versus transfer authority;
- route source/version;
- distance and p50/p90/p95 time;
- current multiplier/closure;
- cost/capacity/mode;
- cold-chain reliability;
- permitted products and minimum shelf life;
- approval/friction;
- active/planned flows;
- complete edge property/provenance ledger.

### 6.6 Recommendation inspector

Required:

- action/quantity/deadline;
- expected benefit and p10/p50/p90;
- affected request/risk;
- selected source and remaining reserve;
- constraints;
- alternatives and why they lost;
- consequence if ignored/refused;
- stale/weak evidence;
- What if this input is wrong?;
- Why not another source/collect/build?;
- approve/refuse/simulate based on role/mode.

## 7. Map visual grammar

### 7.1 Layer order

| Z | Layer | Behavior |
|---:|---|---|
| 0 | basemap | Local PMTiles roads/water/land/labels |
| 10 | district fill | Neutral or selected metric choropleth |
| 11 | district boundaries | State/district outline |
| 20 | coverage surface | Travel-time/service accessibility |
| 25 | demand heat | Optional; never dominate with choropleth simultaneously |
| 30 | network edge base | Authorized/logical facility relations |
| 35 | candidate route | Dashed potential routes |
| 40 | disruptions | closure/flood/outage |
| 50 | recommended route | Proposed optimizer movement |
| 55 | active transfer | Approved/in-transit movement |
| 60 | facility cluster | Low-zoom aggregation |
| 70 | facility nodes | Physical facilities |
| 75 | hospital demand nodes | Aggregated demand endpoints |
| 80 | alert badges | Critical alerts |
| 90 | selection focus | Selected/compared objects |
| 100 | BloodGrid labels | Product-specific labels |

### 7.2 Zoom rules

- Below 6.5: state/district summaries and major flows.
- 6.5–8: districts, clusters, critical hubs.
- 8–10: individual selected facilities and major routes.
- Above 10: permitted facility nodes and detailed verified route geometry.
- Patient/request address is never shown.

### 7.3 Node encoding

Shape:

- circle: licensed blood centre;
- square: storage unit;
- diamond: collection-only site;
- rounded cross: hospital/demand endpoint;
- hexagon: logistics/processing hub if separately modeled.

Size: three bounded capacity classes; no false continuous precision.

Fill for balance mode:

- teal: adequate;
- amber: constrained;
- red: critical;
- grey: unknown/offline.

Freshness outer ring:

- solid: CURRENT;
- long dash: AGING;
- short dash: STALE;
- broken/red notch: EXPIRED/unusable;
- grey open ring: UNKNOWN.

Evidence badge is independent of freshness: O observed, D derived, E estimated, I imputed, Y synthetic, S simulated, ? unknown. Synthetic and simulated use distinct violet badges; derived/estimated use neutral analytic badges. `MANUAL_OVERRIDE` appears as a separate audit-pencil marker while preserving the value’s evidence badge. Conflict/quality flags use a third warning overlay. Required cross-product fixtures include stale-observed, current-imputed, stale-synthetic, current-manual-override-estimated, and unknown.

Additional:

- alert badge count;
- white/focus-blue selection ring;
- labels/icons repeat status; color is never sole signal.

Only one primary metric controls fill/size at once. Freshness, evidence mode, and conflict are independent semantic axes; do not overload type, inventory, expiry, confidence, capability, and alert in one glyph.

### 7.4 Edge encoding

- arrowheads: direction;
- width: bounded flow class;
- solid: verified route;
- dashed: candidate;
- dotted: estimated straight relation;
- orange interruption mark: degraded/blocked;
- opacity: reliability/confidence class;
- animated dash/pulse: active movement, with static accessible fallback;
- every estimated line says Estimated — route geometry unavailable.

### 7.5 Thematic modes

Exactly one primary mode:

- supply-demand balance;
- expiry risk;
- accessibility/travel time;
- cold-chain reliability;
- data confidence/freshness;
- capability gap;
- transfer flows;
- scenario delta;
- investment priority.

Secondary toggles:

- districts;
- facilities;
- hospitals;
- routes;
- coverage;
- disruptions;
- alerts;
- labels.

Legend updates with mode and states units, time, encoding, evidence window, and unknown semantics.

### 7.6 Interactions

- Hover tooltip within 120 ms.
- Click selects and opens inspector.
- Shift-click multi-selects.
- Escape clears selection/closes top surface.
- Search offers complete non-pointer access.
- Map selection highlights table/chart peers; table selection centres map.
- Camera/filter/time selection sync across worlds.
- Comparison offers explicit unlink cameras.
- Keyboard map pan/zoom and list/table equivalent.

Tooltip:

- name/type/district;
- selected component/group;
- current status;
- last update and evidence mode;
- confidence;
- Inspect action.

## 8. Requests, matching, and transfer screens

The screen renders separate linked state machines from the data contract:

- Request: `DRAFT → VERIFIED → MATCHING → OPEN → FULFILLED → CLOSED`, with `NO_SAFE_MATCH`, `CANCELLED`, and `EXPIRED` terminals.
- Recommended action: `PROPOSED → APPROVED | REFUSED | EXPIRED | SUPERSEDED | FAILED`.
- Reservation: `PENDING → ACTIVE → CONSUMED | RELEASED | EXPIRED | FAILED`.
- Transfer: `PROPOSED → APPROVED → DISPATCHED → IN_TRANSIT → ARRIVED → RECONCILED → CLOSED`, with refusal/cancel/failure/cold-chain-review terminals.

The request row never impersonates transfer state; linked badges and the event timeline show causality.

List columns:

- request ID;
- receiving facility;
- component/group/quantity;
- urgency/deadline/SLA;
- age;
- match confidence;
- state;
- ETA;
- data warning.

Creation form:

- receiving facility;
- authorized contact reference;
- component/group/units;
- urgency/required-by;
- opaque verification token generated/validated by the authorized source; it contains no patient, EMR, ABHA, phone, or diagnosis semantics;
- controlled administrative reason codes only; no free-text note in DEMO_LOCAL;
- Verify and find safe options.

Results show at least three alternatives when available:

- source and quantity;
- p50/p90 ETA;
- expiry/remaining shelf-life suitability;
- source safety-stock impact;
- cold-chain/route risk;
- evidence quality;
- selected/rejected reason.

Refusal requires structured reason and triggers re-planning. Status timeline is event-backed, not a manually advanced fake UI.

## 9. Inventory and movements

Inventory screen:

- product/group/status filters;
- facility/zone search;
- cohort/expiry view;
- aggregate matrix with drill-down to unit/cohort lineage;
- explicit available/reserved/quarantined/in-transit/expired/discard categories;
- freshness/confidence/source columns;
- projected p10/p50/p90 balance;
- reconciliation finding panel.

Movement screen:

- recommended, awaiting approval, reserved, dispatched, in-transit, received, failed/refused;
- route/status/time/cold-chain;
- event ledger;
- quantity reconciliation;
- approval/refusal reason;
- map linkage.

Unknown quantity is a visible state, never an empty/zero cell.

## 10. Scenario Lab

Status axes are separate:

- `ScenarioStatus`: `DRAFT → VALIDATING → READY → ARCHIVED`; editing READY creates a new version.
- `RunStatus`: `QUEUED → RUNNING → SUCCEEDED | FAILED | CANCELLED`.
- `SolverStatus`: `OPTIMAL | FEASIBLE | FEASIBLE_TIMEOUT | DEGRADED_HEURISTIC | INFEASIBLE | INVALID_INPUT | CANCELLED | FAILED`.
- client-only `PlaybackState`: `STOPPED | PLAYING | PAUSED | SCRUBBING | ENDED`.

Playback pause/scrub never pauses or mutates the computed run. Canonical/published evidence runs cannot be edited or injected; Branch with shock creates a child version/comparison.

Builder steps:

1. Initial world: snapshot, geography, horizon, component/group.
2. Demand/supply: multipliers, outbreak/event, camp/collection yield.
3. Infrastructure: closure, vehicle, cold chain, facility/staff/capacity.
4. Data uncertainty: report delay, missing report, measurement error/confidence.
5. Governance/policy: safety stock, approval delay, refusal, collection response, budget.
6. Experiment: `presentationSeed`, `evidenceReplicationCount` (30 canonical), Four Worlds, validation summary.

Validation names affected fields for missing stock, invalid policy, negative quantity, essential disconnection, missing travel matrix, shock outside horizon, contradictory rules, or missing provenance. It never silently “fixes” assumptions.

## 11. Four Worlds compare

### 11.1 Desktop layout

- 2×2 synchronized maps.
- Shared timeline/playback speed/event cursor.
- Identical camera/scale/legend/filter.
- KPI strip per world.
- Cross-world absolute/delta table.
- event/action ledger;
- linked selected-node sparkline;
- metric-scope toggle: `THIS SEED` (`PresentationRunView`) versus `30 PAIRED SEEDS` (`ComparisonSummaryView`).
- bootstrap interval, improvement probability, and `n=30` appear only in the completed aggregate evidence scope; seed frames never inherit aggregate intervals.

Selecting a facility/edge/action links counterparts. Selecting a transfer pauses and opens explanation.

### 11.2 World labels

- Fragmented.
- Advice Only.
- Grid Control.
- Full BloodGrid.

Each subtitle states observation, decision, and execution differences. Do not use “AI” as the only differentiator.

### 11.3 Canonical crisis choreography

1. T+0h stable snapshot.
2. T+2h platelet-demand surge in configured districts.
3. T+4h primary corridor disruption.
4. T+6h cold-chain degradation at a hub.
5. T+10h collection camp under-yields.
6. Worlds adapt from the same event tape.

All events visibly say simulated and carry exact ISO timestamps in the manifest. Exact locations/multipliers live in scenario configuration. The presentation uses an approximately 100-second event-compressed timeline: it advances continuously near events and explicitly jumps quiet intervals while always showing actual simulated time and a `quiet interval skipped` marker. It is not a literal constant-speed rendering of seven days.

### 11.4 Demonstration flow

1. Start OFFLINE DEMO; show snapshot/source time.
2. Show confidence layer and one weak-data node.
3. Open canonical crisis and manifest.
4. Start the event-compressed one-seed Four Worlds presentation.
5. Pause first divergence.
6. Inspect one W3 recommendation and alternatives.
7. Resume through route/cold-chain shocks.
8. Switch visibly from `THIS SEED` to the completed `30 PAIRED SEEDS` evidence summary; show W0/W1/W2 attribution.
9. Branch to the degraded-confidence challenge (or refusal branch) and label live computation versus packaged precomputed fallback.
10. Reset canonical seed.

Target: 3–4 minutes. Reset <2 seconds.

## 12. Tactical and investment planning

Tabs by horizon:

- NOW: transfer, reserve, reroute.
- NEXT WEEK: stock target, collection, production, roster, vehicle.
- NEXT QUARTER+: equipment, storage, staff, vehicle, site/facility.

Planner:

- budget/horizon;
- candidate interventions;
- hard constraints/guardrails;
- affected map nodes/edges;
- baseline/optimized outcome;
- marginal value;
- equity;
- uncertainty/sensitivity;
- lower-level alternatives;
- Why not invest elsewhere?;
- proposal export.

Never combine immediate movement and capital investment in an unexplained list.

## 13. Data Health, Evidence, and Audit

Data Health:

- source coverage;
- facility identity queue;
- duplicate/conflict queue;
- freshness distribution;
- geocode confidence;
- required-field matrix;
- observed/derived/imputed/synthetic proportions;
- ingest status and last success;
- quarantine without delete.

Evidence:

- KPI definitions;
- model/policy/solver versions;
- clinical/operating assumptions;
- source register;
- limitations;
- experiment manifest/hashes;
- change log;
- JSON/CSV/print-friendly export.

Audit:

- actor/role/time/action;
- before/after version;
- approval/refusal/override reason;
- correlation/causation;
- export/read logs where required.

Every metric/chart/property has a provenance popover.

## 14. Design system

### 14.1 Direction

- Calm, technical, dense without cramped.
- Centre artifact first; right side explains; left side orients.
- Subtle borders and spatial hierarchy instead of excessive card shadows.
- Soft 8–12 px radii; 16 px only for major modal/surface.
- Restrained gradients as background accents, never data encodings.
- Blood/brand red is sparse; ordinary controls are neutral/info blue.

### 14.2 Tokens

~~~css
:root {
  --bg-0: #07090d;
  --bg-1: #0b1016;
  --surface-1: #0f151d;
  --surface-2: #141c26;
  --surface-3: #1a2430;
  --border-subtle: rgba(255,255,255,.07);
  --border-strong: #3a495b;

  --text-primary: #f3f6f8;
  --text-secondary: #a7b2c0;
  --text-tertiary: #738092;

  --brand: #e5484d;
  --critical: #f04444;
  --warning: #f0a33a;
  --success: #32b88a;
  --info: #4aa8ff;
  --simulation: #a78bfa;
  --unknown: #7b8794;
  --focus: #91b8ff;

  --rail-collapsed: 52px;
  --rail-expanded: 260px;
  --inspector: 384px;
  --composer-max: 800px;
  --radius-control: 8px;
  --radius-card: 12px;
  --radius-panel: 16px;
}
~~~

Typography:

- self-hosted Inter/Geist-compatible sans plus system fallback;
- mono for IDs/data;
- display 32/38 at 650;
- H1 26/32;
- H2 20/26;
- body 14/21;
- compact data 12/17;
- eyebrow 10/14 uppercase, 0.12em;
- tabular numeric metrics/timestamps.

Spacing: 4, 8, 12, 16, 20, 24, 32, 40 px.

Motion:

- hover/focus 100–150 ms;
- panels 180–240 ms;
- camera 250–400 ms;
- flow loop ~1.2 s;
- one-cycle shock emphasis;
- no flashing >3 Hz;
- reduced-motion disables flow particles/pulse/camera animation.

Rules:

- one dominant primary action per panel;
- icon-only buttons have accessible name/tooltip;
- status uses icon/shape/text plus color;
- virtualize long tables;
- destructive action is not brand-primary;
- tooltips do not contain essential-only information.

## 15. Loading, empty, degraded, and error states

| State | Required behavior |
|---|---|
| App boot | Shell immediately; staged skeleton/map/engine status |
| No selection | Network summary and guidance |
| No filter result | Explain and Clear filters |
| No inventory report | UNKNOWN plus last known value/time separately |
| Stale | Persistent warning and freshness-pattern ring; evidence badge remains independent |
| Offline demo | Neutral runtime badge; canonical plus packaged refusal/degraded-confidence branches. Unpackaged controls are disabled with `Not included in this precomputed replay` |
| Basemap absent | Neutral district canvas plus nodes/edges and retry |
| Route engine absent | Cached matrix; if geometry absent, labelled estimate |
| Forecast absent | Named fallback and model badge |
| Optimizer running | Cancellable stage/elapsed/scenario progress |
| Optimizer infeasible | Binding constraints and assumptions to inspect |
| Partial world failure | Preserve successful worlds and retry same seed |
| Permission denied | Required role; preserve simulation draft |
| Export failure | Preserve artifact and alternative retry/download |
| No safe match | Explicit no-safe-match with binding rules |

Global persistent errors use inline/banner surfaces. Toasts only confirm transient success. Errors include reference ID and expandable technical detail.

## 16. Accessibility

Target WCAG 2.2 AA:

- full keyboard nav/filters/tables/timeline/dialog/inspector;
- visible ≥3:1 focus;
- focus trap/restore;
- 44×44 touch target, 36×36 compact desktop when spaced;
- equivalent sortable list/table for map;
- screen-reader summary for selection, playback, material changes;
- chart text summary and table;
- no color-only meaning;
- reduced motion and pause controls;
- localization-ready number/date/text;
- acronym expansion;
- 200% zoom core task usability;
- grayscale review;
- contrast automated/manual verification.

Four-map compare accessibility is executable: each map is a labelled region (`Fragmented map`, `Advice Only map`, and so on); one shared control set operates all linked maps; `activeWorldId` defines keyboard focus; the comparison table is the primary screen-reader equivalent and has exact filter/selection parity with canvas state. `aria-live` batches announcements only at event pauses, user-selected divergence, and completion—never on every animated frame. Named tests cover keyboard world switching, selection parity, timeline scrub, reduced-motion playback, table-only recommendation inspection, and no announcement storm.

## 17. Responsive and presentation

- 1440×900: primary operations/authoring.
- 1920×1080: presentation.
- 1024–1439: collapsed rail; dock inspector if space.
- 768–1023: inspector bottom sheet.
- 360–767: read-only summary, one map/list, request/status, playback; no scenario authoring/admin.
- Narrow compare: one map with world tabs plus persistent metrics.
- Presentation mode hides editing, enlarges labels, locks canonical camera, and exposes reset.

## 18. Offline demo package

Includes:

- app bundles;
- local fonts/icons/sprites;
- Jharkhand PMTiles;
- boundaries;
- validated facility/demand view models;
- route matrix and geometries;
- canonical snapshot;
- scenarios;
- precomputed fallback outputs;
- model/config manifests;
- source/attribution data.

Rules:

- no external font/tile/geocoder/analytics/CDN;
- startup checks asset hashes;
- explicit orthogonal runtimeMode/workspaceNamespace/dataContext badges;
- precomputed replay labelled with matching config hash;
- canonical, refusal, and degraded-confidence precomputed comparisons plus `fallbackCapabilities`; only packaged branch controls are enabled;
- pinned service-worker/cache version;
- airplane-mode hard refresh;
- visible attribution;
- target package <1 GB unless approved;
- diagnostics panel;
- canonical reset restores camera/filter/seed/time/worlds.

## 19. Frontend view contracts

Generated JSON Schemas in `packages/contracts` are authoritative for:

- `MapProjection`: snapshot/run/time/extent/filter plus nodes, edges, zones, disruptions, coverage surfaces, clusters, and `LegendSpec`.
- `NodeView`, `EdgeView`, `ZoneView`, `DisruptionView`, `CoverageSurfaceView`: explicit geometry/null semantics, status, freshnessState, evidence composition, quality flags, confidence-policy ID, alerts, and properties.
- `Money`: `amountMinor` plus ISO currency; no bare `costPaise` view field.
- `MetricValue`: metric-definition ID, value/unit, numerator/denominator, window, segment, null reason, coverage, uncertainty, comparison basis/direction/version.
- `RunManifestRef`: immutable seed/model/config/route/KPI/policy/hash reference.
- `RunFrame`: schemaVersion, comparisonId, replicationIndex, seed, runId, worldId, stream sequence/correlation, simulation time, state projections, active actions, `eventsSincePrevious`, this-seed metrics, manifest reference, state hash.
- `PresentationRunView`: exactly one seed and its four synchronized WorldRuns.
- `ComparisonSummaryView`: completed paired-replication aggregate, `n`, paired deltas, intervals, improvement probability, exclusions, and evidence manifest.

The frontend never infers evidence mode, freshness, lifecycle, or solver status from style. Python↔TypeScript golden fixtures cover every schema and null case.

## 20. Performance budgets

- shell first paint <1.5 s local;
- map interactive <3 s cold local;
- selection/filter feedback <100 ms;
- inspector open <150 ms;
- prepared-frame scrub <50 ms;
- target 55–60 fps with 100 nodes and 2,000 visible edge/event features;
- one-seed four-world presentation comparison <15 s/cancellable;
- 30-paired-seed evidence comparison is async/precomputed, target <10 minutes on the reference laptop, and never blocks playback;
- precomputed replay <2 s;
- worker/backend computation never blocks UI;
- no console errors/failed external calls offline.

## 21. UI/map acceptance IDs

- BG-UI-001: One canonical rail/canvas/inspector shell.
- BG-UI-002: Geography, runtime mode, workspace namespace, data context, snapshot/run, and as-of visible globally.
- BG-UI-003: Simulation unmistakable from operations.
- BG-UI-004: Bookmarkable view restores.
- BG-UI-005: Every canonical route—including Finance and four Admin routes—exists and enforces the shared role matrix.
- BG-UI-006: Scenario, run, solver, and playback statuses render independently.
- BG-UI-007: `THIS SEED` and `30 PAIRED SEEDS` metric scopes cannot be visually or programmatically conflated.
- BG-UI-008: Branch controls create immutable child comparisons and are capability-gated in replay.
- BG-UIMAP-001: Loads without API key/billing.
- BG-UIMAP-002: Full property/provenance ledger from every mapped node/edge.
- BG-UIMAP-003: Estimated route differs visually/textually.
- BG-UIMAP-004: Legend tracks mode/unit/window/unknown.
- BG-UIMAP-005: Filters synchronize map/table/KPI/inspector.
- BG-UIMAP-006: Keyboard/search reaches every facility.
- BG-UIMAP-007: Unknown never displays as zero/healthy.
- BG-UIMAP-008: Four-world camera/time/selection synchronization.
- BG-A11Y-001: Keyboard-only core workflows pass.
- BG-A11Y-002: Grayscale remains understandable.
- BG-A11Y-003: Reduced motion retains all information.
- BG-A11Y-004: Map has list/table equivalents.
- BG-A11Y-005: Four-map compare has one active-world focus model, table parity, and batched live announcements.
- BG-OFF-001: Airplane-mode hard refresh works.
- BG-OFF-002: Map/routes/evidence/scenario playback have no external dependency.
- BG-OFF-003: Route fallback never fabricates verified geometry.
- BG-OFF-004: Preflight diagnoses missing assets.
- BG-OFF-005: No secret in client bundle.
- BG-OFF-006: Precomputed fallback exposes only declared `fallbackCapabilities` and includes both canonical challenge branches.

## 22. UI definition of done

- All specified routes, screens, and states exist.
- Canonical crisis runs/replays Four Worlds.
- Every KPI/property has provenance.
- Visual regression at 1440×900, 1920×1080, 768×1024, and 390×844.
- Keyboard/reduced-motion/grayscale review passes.
- Offline cold airplane-mode test passes twice.
- Four-minute demo requires no developer tools.
- No hardcoded live metrics are disguised as current data.
- No patient-identifying information exists.
- A judge can challenge one recommendation input and see the counterfactual result.
