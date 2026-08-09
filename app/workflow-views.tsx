import type { ChangeEvent } from "react";
import { auditSeed, components, facilities, networkEdges, type Facility } from "./bloodgrid-data";

type RequestLike = {
  id: number;
  hospital: string;
  component: string;
  bloodGroup: string;
  units: number;
  urgency: string;
  status: string;
  centre: string;
  etaMinutes: number;
};

type ScenarioShocksLike = { demand: boolean; route: boolean; cold: boolean; camp: boolean; confidence: boolean };

const componentFactors: Record<(typeof components)[number], number> = {
  "Red cells": 1.24,
  Platelets: 0.82,
  "Fresh frozen plasma": 0.72,
  Cryoprecipitate: 0.58,
  "Whole blood": 0.93,
};

function inventoryFor(facility: Facility, component: (typeof components)[number]) {
  const factor = componentFactors[component];
  const available = Math.max(1, Math.round(facility.available * factor));
  const demand = Math.max(1, Math.round(facility.demand * factor));
  const expiring = Math.max(0, Math.round(facility.expiring * Math.max(.45, factor)));
  const reserve = Math.max(3, Math.round(demand * .28));
  return { available, demand, expiring, reserve, gap: available - demand };
}

export function WorkflowRequestsView({ requests, loading, onOpen, onNew, evidenceMetric }: { requests: RequestLike[]; loading: boolean; onOpen: (item: RequestLike) => void; onNew: () => void; evidenceMetric?: number }) {
  const open = requests.filter(request => request.status !== "Delivered" && request.status !== "Closed");
  return <div className="triage-page">
    <section className="triage-intro">
      <div><p className="eyebrow">THE OPERATING QUEUE</p><h2>Start with a need. End with a reconciled hand-off.</h2><p>A <b>verified</b> request is not an automatic dispatch. It means the receiving hospital, component, group, quantity, and urgency have been checked, so an operator can safely assess a plan.</p></div>
      <div className="triage-progress"><span><b>{open.length}</b> needs awaiting a decision</span><span><b>{evidenceMetric === undefined ? "—" : `${evidenceMetric.toFixed(1)}%`}</b> simulated timely fulfilment</span></div>
      <button className="primary-button" onClick={onNew}>+ Intake a need</button>
    </section>
    <section className="triage-steps" aria-label="Request workflow"><span className="done"><b>1</b> Verify need</span><i/><span className="active"><b>2</b> Review safe plan</span><i/><span><b>3</b> Dispatch &amp; reconcile</span></section>
    <section className="request-cards">
      <header><div><p className="eyebrow">LIVE QUEUE</p><h2>Needs ready for review</h2></div><span>{loading ? "Refreshing local state…" : `${open.length} open`}</span></header>
      {loading ? <div className="table-empty">Loading local records…</div> : requests.length === 0 ? <div className="table-empty">No requests are stored locally yet. Intake a need to begin the governed workflow.</div> : requests.map(request => <button className={`request-card ${request.status.toLowerCase().replaceAll(" ", "-")}`} key={request.id} onClick={() => onOpen(request)}><div className="request-card-number">REQ-{String(request.id).padStart(4, "0")}</div><div><span className="request-need">{request.units}u {request.component} · {request.bloodGroup}</span><h3>{request.hospital}</h3><p>{request.urgency} · source candidate {request.centre} · {request.etaMinutes} min corridor</p></div><span className={`status-chip ${request.status.toLowerCase().replaceAll(" ", "-")}`}>{request.status}</span><span className="request-card-action">Review <b>→</b></span></button>)}
    </section>
  </div>;
}

export function WorkflowInventoryView({ query, setQuery, component, setComponent, onSelect }: { query: string; setQuery: (value: string) => void; component: (typeof components)[number]; setComponent: (value: (typeof components)[number]) => void; onSelect: (facility: Facility) => void }) {
  const filtered = facilities.filter(item => `${item.name} ${item.district} ${item.type}`.toLowerCase().includes(query.toLowerCase()));
  const totals = filtered.reduce((sum, facility) => { const state = inventoryFor(facility, component); return { available: sum.available + state.available, demand: sum.demand + state.demand, expiring: sum.expiring + state.expiring }; }, { available: 0, demand: 0, expiring: 0 });
  return <div className="inventory-page">
    <section className="inventory-toolbar"><div className="segmented">{components.map(item => <button className={component === item ? "active" : ""} key={item} onClick={() => setComponent(item)}>{item}</button>)}</div><input value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="Find a district or facility" aria-label="Search inventory"/></section>
    <section className="inventory-brief"><div><p className="eyebrow">COHORT-AWARE REGIONAL STOCK</p><h2>{component}, where it can safely move.</h2><p>Each line separates usable availability, safety reserve, seven-day demand, and the oldest units first.</p></div><div className="inventory-totals"><span><b>{totals.available}</b> usable units</span><span><b>{totals.demand}</b> 7d demand</span><span className={totals.expiring > 20 ? "warn-text" : ""}><b>{totals.expiring}</b> at risk</span></div></section>
    <section className="inventory-ledger"><header><div><p className="eyebrow">FACILITY CELLS</p><h2>Open a facility to review the full dossier</h2></div><span>{filtered.length} matching facilities</span></header><div className="inventory-list">{filtered.map(facility => { const state = inventoryFor(facility, component); const pressure = Math.min(100, Math.round(state.demand / Math.max(state.available, 1) * 100)); return <button className={`inventory-row ${state.gap < 0 ? "short" : ""}`} key={facility.id} onClick={() => onSelect(facility)}><div className="inventory-site"><b>{facility.district}</b><small>{facility.type} · {facility.freshnessMinutes}m fresh</small></div><div className="stock-meter"><div><i style={{ width: `${Math.min(100, state.available / 55 * 100)}%` }}/><em style={{ left: `${Math.min(92, pressure)}%` }}/></div><span><b>{state.available}u</b> usable <small>reserve {state.reserve}u · demand {state.demand}u</small></span></div><div className="inventory-risk"><b className={state.expiring ? "warn-text" : ""}>{state.expiring}u</b><small>oldest at risk</small></div><div className="inventory-evidence"><i className={`evidence-icon ${facility.evidenceMode.toLowerCase()}`}>{facility.evidenceMode[0]}</i><span>{facility.evidenceMode}</span></div><span className="row-arrow">→</span></button>; })}</div></section>
  </div>;
}

export function WorkflowMovementsView({ onInspect }: { onInspect: (facility: Facility) => void }) {
  const moves = networkEdges.slice(0, 9).map((edge, index) => ({ ...edge, units: 2 + index % 7, state: ["RECOMMENDED", "AWAITING APPROVAL", "RESERVED", "IN TRANSIT", "RECEIVED"][index % 5], fromNode: facilities.find(f => f.id === edge.from)!, toNode: facilities.find(f => f.id === edge.to)! }));
  const primary = moves.slice(0, 3);
  return <div className="dispatch-page">
    <section className="dispatch-hero"><div><p className="eyebrow">PHYSICAL FLOW, WITH HUMAN CONTROL</p><h2>Nothing moves until a safe plan is approved.</h2><p>Track the hand-off from source reserve to receiving confirmation. Select any movement to inspect its source facility.</p></div><div className="dispatch-counter"><span><i/> 2 on the road</span><span>1 waiting for approval</span></div></section>
    <section className="movement-stage">{primary.map((move, index) => <button className={`movement-card ${move.state.toLowerCase().replaceAll(" ", "-")}`} key={move.id} onClick={() => onInspect(move.fromNode)}><div className="movement-card-head"><span>XFER-{301 + index}</span><b>{move.state}</b></div><div className="movement-route"><strong>{move.fromNode.district}</strong><i><em style={{ width: `${index === 0 ? 76 : index === 1 ? 45 : 23}%` }}/></i><strong>{move.toNode.district}</strong></div><p>{index % 2 ? "Red cells · O+" : "Platelets · A+"} <span>{move.units} units</span></p><footer><span>{move.distanceKm} km · p50 {move.minutes}m</span><b>Inspect →</b></footer></button>)}</section>
    <section className="dispatch-ledger"><header><div><p className="eyebrow">MOVEMENT LEDGER</p><h2>Every state change is auditable</h2></div><span>9 local fixture movements</span></header>{moves.map((move, index) => <button className="movement-row" key={move.id} onClick={() => onInspect(move.fromNode)}><span className={`movement-state ${move.state.toLowerCase().replaceAll(" ", "-")}`}/><div><b>{move.fromNode.district} <i>→</i> {move.toNode.district}</b><small>{index % 3 === 0 ? "Safe-plan candidate" : "Operator-reviewed corridor"} · reliability {Math.round(move.reliability * 100)}%</small></div><span>{index % 2 ? "Red cells · O+" : "Platelets · A+"}</span><span><b>{move.units}u</b><small>{move.minutes} min</small></span><span className={`status-chip ${move.state.toLowerCase().replaceAll(" ", "-")}`}>{move.state}</span></button>)}</section>
  </div>;
}

export function WorkflowScenarioView({ shocks, setShocks, onRun }: { shocks: ScenarioShocksLike; setShocks: (value: ScenarioShocksLike) => void; onRun: () => void }) {
  const shockRows: Array<[keyof ScenarioShocksLike, string, string, number]> = [["demand", "Platelet demand surge", "Ranchi + East Singhbhum · +65%", 2], ["route", "Monsoon route disruption", "Palamu–Latehar · p90 +104m", 4], ["cold", "Cold-chain degradation", "Bokaro · −38% capacity", 6], ["camp", "Collection camp under-yield", "Giridih · −42%", 10], ["confidence", "Degraded inventory confidence", "five facility reports stale", 3]];
  const enabled = Object.values(shocks).filter(Boolean).length;
  return <div className="scenario-workbench"><section className="scenario-canvas"><div className="scenario-canvas-top"><div><p className="eyebrow">BUILD A WORLD TEST</p><h2>Jharkhand monsoon platelet crisis</h2><p>Turn deterministic events on or off. A run creates a separate comparison; the canonical world is never overwritten.</p></div><span className="scenario-count"><b>{enabled}</b> events on</span></div><div className="scenario-tape">{shockRows.map(([key, label, detail, hour]) => <label className={shocks[key] ? "on" : ""} key={key}><input type="checkbox" checked={shocks[key]} onChange={event => setShocks({ ...shocks, [key]: event.target.checked })}/><span className="shock-index">T+{hour}h</span><span><b>{label}</b><small>{detail}</small></span><em>{shocks[key] ? "ON" : "OFF"}</em></label>)}</div><footer><span>All changes are deterministic and recorded in the child manifest.</span><button className="primary-button" onClick={onRun}>Validate &amp; run world test →</button></footer></section><aside className="scenario-proof"><p className="eyebrow">RUN PREVIEW</p><h3>Same starting state. Four ways to operate it.</h3><div className="scenario-worlds"><span><b>W0</b> Fragmented</span><span><b>W1</b> Shared information</span><span><b>W2</b> Coordinated plan</span><span><b>W3</b> Full Grid</span></div><div className="scenario-meta"><span>Snapshot <b>08 Aug 2026</b></span><span>Horizon <b>7 days</b></span><span>Paired evidence <b>30 seeds</b></span><span>Clinical mode <b>simulation only</b></span></div><div className="validation-ok">✓ Constraint checks ready</div></aside></div>;
}

export function WorkflowRunsView({ onOpen }: { onOpen: () => void }) {
  const runs = [["CMP-2408", "Monsoon platelet crisis", "COMPLETED", "4 worlds · seed 481516", "12.4s", "08 Aug 08:42"], ["CMP-2407", "Degraded-confidence branch", "COMPLETED", "4 worlds · seed 481516", "13.1s", "08 Aug 08:12"], ["EVD-0091", "30-seed evidence comparison", "COMPLETED", "120 world runs", "6m 18s", "08 Aug 07:48"], ["RUN-1831", "Tactical feasibility · W3", "FEASIBLE", "28d · heuristic", "21.8s", "08 Aug 07:21"], ["RUN-1828", "Request match REQ-0412", "FEASIBLE", "safe min-cost heuristic", "184ms", "08 Aug 06:59"]];
  return <div className="history-page"><section className="history-intro"><div><p className="eyebrow">REPLAYABLE DECISIONS</p><h2>See what happened, then open the reasoning behind it.</h2><p>These are immutable records of a world test, evidence comparison, plan, or request match—not a generic job queue.</p></div><button className="primary-button" onClick={onOpen}>Open latest world test</button></section><section className="history-stream"><header><p className="eyebrow">TODAY · 08 AUG</p><span>manifest, tape, metric and decision records</span></header>{runs.map((run, index) => <button className="history-event" key={run[0]} onClick={onOpen}><span className={`history-marker ${index === 0 ? "current" : ""}`}/><div className="history-copy"><span>{run[5]} · {run[0]}</span><h3>{run[1]}</h3><p>{index === 0 ? "A four-world comparison finished. Review how coordinated decisions changed the simulated outcome." : index === 2 ? "Paired evidence was refreshed from the same seeds across every world." : "Record is complete and can be opened without changing operating state."}</p></div><div className="history-meta"><span className="status-chip completed">{run[2]}</span><small>{run[3]} · {run[4]}</small></div><b className="row-arrow">→</b></button>)}</section></div>;
}

export function WorkflowEvidenceView() {
  const metrics = [
    ["Timely full request", "Higher is better", "Accepted valid requests received complete and on time."],
    ["Weighted unmet unit-hours", "Lower is better", "Urgency-weighted gap between a verified need and fulfilled stock."],
    ["Expiry rate", "Lower is better", "Usable units lost before they can be safely issued or transferred."],
    ["Worst-district service", "Higher is better", "The floor: the least-served district, not a flattering state average."],
  ];
  return <div className="method-page">
    <section className="method-thesis"><p className="eyebrow">THE CLAIM WE CAN TRY TO BREAK</p><h2>Does operating the same network as one system improve useful output from the same physical supply?</h2><p>Every world begins from the same starting state and disruption tape. Only information, decision policy, and execution governance change. Neutral or negative outcomes remain visible.</p><div><span>24 districts</span><span>30 paired seeds</span><span>7-day horizon</span><span>0 safety violations allowed</span></div></section>
    <section className="method-grid"><article className="method-panel"><p className="eyebrow">WHAT STAYS FIXED</p><h3>The experiment is a fair comparison.</h3><div className="method-pairs"><span><b>Same</b> inventory, demand tape, route graph and random seed</span><span><b>Different</b> information visibility, allocation policy and execution control</span><span><b>Not claimed</b> live clinical advice, lives saved, or audited financial savings</span></div></article><article className="method-panel"><p className="eyebrow">HOW TO READ A RESULT</p><h3>Better is not enough. It must be safer too.</h3><p className="method-copy">Every headline is paired with a directional definition. A run only passes if hard safety constraints still hold.</p><button>Export local evidence bundle</button></article></section>
    <section className="metric-notes"><header><div><p className="eyebrow">MEASUREMENT NOTES</p><h2>Four numbers that matter</h2></div><span>definitions, not decorative KPIs</span></header>{metrics.map((metric, index) => <article key={metric[0]}><span className="metric-index">0{index + 1}</span><div><h3>{metric[0]}</h3><p>{metric[2]}</p></div><span className={metric[1].startsWith("Higher") ? "metric-positive" : "metric-caution"}>{metric[1]}</span></article>)}</section>
    <section className="method-boundary"><span>SIMULATION BOUNDARY & AUTHORSHIP</span><p>BloodGrid is created and owned by <strong>Aditya Yadav</strong>, <strong>Kashish Singh</strong>, and <strong>Rudra</strong>. The state is a deterministic local fixture designed to demonstrate governance and workflow support.</p></section>
  </div>;
}

export function WorkflowAuditView() {
  return <div className="audit-page"><section className="audit-hero"><div><p className="eyebrow">APPEND-ONLY DECISION CHAIN</p><h2>A clear story of how this state came to be.</h2><p>Observations, approvals, simulation branches and dispatch actions become sequential local records. Nothing silently overwrites a previous decision.</p></div><div><span>SHA-256 chained</span><button>Export JSONL</button></div></section><section className="audit-stream"><header><p className="eyebrow">TODAY · LOCAL DEMO STREAM</p><span>5 material events</span></header>{auditSeed.map((row, index) => <article className="audit-event" key={row[0]}><span className={`audit-node ${index === 0 ? "current" : ""}`}/><span className="audit-id">{1042 - index}</span><div><h3>{row[1]}</h3><p>{row[3]}</p></div><div className="audit-actor"><b>{row[2]}</b><small>{row[0]} IST</small></div><span className={`audit-kind ${row[4].toLowerCase()}`}>{row[4]}</span></article>)}</section><footer className="audit-chain">Stream <b>SIMULATION/cmp_jh_monsoon_v1</b> · previous hash <b>91ae…cb20</b> · current hash <b>a012…94e1</b></footer></div>;
}
