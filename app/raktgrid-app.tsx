"use client";
/* eslint-disable @next/next/no-img-element -- exact local user-supplied rail asset; no remote image optimization. */

import { FormEvent, useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  Boxes,
  Columns3,
  DatabaseZap,
  FileCheck2,
  FlaskConical,
  History,
  Radar,
  Route,
  ScrollText,
  Send,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { jharkhandDistricts, jharkhandPositions } from "./jharkhand-map-data";
import { WorkflowAuditView, WorkflowEvidenceView, WorkflowInventoryView, WorkflowMovementsView, WorkflowRequestsView, WorkflowRunsView, WorkflowScenarioView } from "./workflow-views";
import {
  auditSeed,
  bloodGroups,
  components,
  facilities,
  networkEdges,
  scenarioEvents,
  sourceHealth,
  worldMetrics,
  worlds,
  type Facility,
  type WorldId,
} from "./bloodgrid-data";

type View =
  | "command"
  | "requests"
  | "inventory"
  | "movements"
  | "scenario"
  | "runs"
  | "compare"
  | "ml"
  | "tactical"
  | "investment"
  | "finance"
  | "data-health"
  | "evidence"
  | "audit"
  | "settings";

type RequestStatus = "Verified" | "Matching" | "Reserved" | "In transit" | "Delivered" | "Closed";
type ScenarioShocks = { demand: boolean; route: boolean; cold: boolean; camp: boolean; confidence: boolean };
type BloodRequest = {
  id: number;
  hospital: string;
  component: string;
  bloodGroup: string;
  units: number;
  urgency: string;
  status: RequestStatus;
  centre: string;
  etaMinutes: number;
  createdAt: string;
  verificationRef?: string;
};
type MlEvaluation = {
  status: "PASS" | "FAIL";
  model_type: string;
  evidence_mode: string;
  warning: string;
  generated_at: string;
  model_fingerprint: string;
  training_rows: number;
  test_rows: number;
  mae: number;
  rmse: number;
  baseline_mae: number;
  baseline_rmse: number;
  mae_improvement_percent: number;
  sample_predictions: Array<{ facility_id: string; district: string; day: number; actual: number; predicted: number }>;
};
type EngineMetrics = {
  timely_full_request_percent: number;
  unit_fulfilment_percent: number;
  weighted_unmet_unit_hours: number;
  expiry_units: number;
  modeled_cost_rupees: number;
  transport_cost_rupees: number;
  safety_violations: number;
};
type EngineArtifact = {
  artifact_hash: string;
  manifest: { comparison_id: string; manifest_hash: string; policy_version: string; solver_type: string; seeds: number[] };
  canonical: { seed: number; tape_hash: string; worlds: Record<WorldId, { metrics: EngineMetrics; solver_status: string }> };
  paired_summary: Record<WorldId, Record<keyof EngineMetrics, { mean: number; p05: number; p50: number; p95: number }>>;
  paired_claim: { probability_w3_better: number; w3_minus_w0_timely_full_request_points: { mean: number; p05: number; p50: number; p95: number } };
};

const navigation: Array<{ label: string; items: Array<{ id: View; label: string; icon: LucideIcon }> }> = [
  { label: "OPERATE", items: [
    { id: "command", label: "Operations", icon: Radar },
    { id: "requests", label: "Request triage", icon: Send },
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "movements", label: "Dispatch board", icon: Route },
  ] },
  { label: "TEST", items: [
    { id: "scenario", label: "Scenario", icon: FlaskConical },
    { id: "compare", label: "World test", icon: Columns3 },
    { id: "runs", label: "Decision history", icon: History },
  ] },
  { label: "TRUST", items: [
    { id: "evidence", label: "Method", icon: FileCheck2 },
    { id: "data-health", label: "Data health", icon: DatabaseZap },
    { id: "audit", label: "Audit trail", icon: ScrollText },
  ] },
];

const viewTitles: Record<View, { eyebrow: string; title: string; description: string }> = {
  command: { eyebrow: "JHARKHAND · OPERATIONS", title: "Operations", description: "Triage a request, review a safe plan, then dispatch and reconcile it." },
  requests: { eyebrow: "REQUEST-TO-DISPATCH", title: "Request triage", description: "A verified request is a hospital need checked for component, group, quantity, and urgency before any plan is proposed." },
  inventory: { eyebrow: "PHYSICAL STATE", title: "Inventory", description: "Component availability, expiry cohorts, reserves, lineage, and confidence." },
  movements: { eyebrow: "TRANSFER CONTROL", title: "Movements", description: "Recommended, approved, dispatched, in-transit, and reconciled movements." },
  scenario: { eyebrow: "COUNTERFACTUAL BUILDER", title: "Scenario", description: "Choose a disruption tape, validate the assumptions, and create a child experiment." },
  runs: { eyebrow: "REPRODUCIBLE HISTORY", title: "Decision history", description: "Every comparison, forecast, plan, and dispatch outcome has a replayable record." },
  compare: { eyebrow: "SIGNATURE EXPERIMENT", title: "World test", description: "Same supply and same disruption tape. Test whether coordination changes the outcome." },
  ml: { eyebrow: "FORECAST QUALITY", title: "Demand forecast", description: "Inspect the local CPU forecast only when you need to assess its fit and limits." },
  tactical: { eyebrow: "1–28 DAY HORIZON", title: "Tactical planner", description: "Move first, then collect and operate where movement cannot close the gap." },
  investment: { eyebrow: "1–36 MONTH HORIZON", title: "Investment planner", description: "Build only where repeated evidence shows a structural deficit." },
  finance: { eyebrow: "MODELED READINESS ECONOMICS", title: "Finance", description: "Readiness, logistics, and capability—not a market for blood." },
  "data-health": { eyebrow: "PROVENANCE & QUALITY", title: "Data health", description: "Coverage, freshness, conflicts, identity resolution, and source fitness." },
  evidence: { eyebrow: "METHOD & LIMITATIONS", title: "Evidence", description: "Exact metrics, model versions, assumptions, source register, and caveats." },
  audit: { eyebrow: "APPEND-ONLY CONTROL", title: "Audit", description: "Every material observation, decision, action, and simulation branch." },
  settings: { eyebrow: "LOCAL RUNTIME", title: "Settings", description: "Simulation-only policy pack, offline assets, and role boundaries." },
};

export default function BloodGridApp() {
  const [view, setView] = useState<View>("command");
  const [component, setComponent] = useState<(typeof components)[number]>("Platelets");
  const [bloodGroup, setBloodGroup] = useState<(typeof bloodGroups)[number]>("All groups");
  const [mapMode, setMapMode] = useState("Supply–demand");
  const [selectedFacility, setSelectedFacility] = useState<Facility>(facilities[0]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [requestLoading, setRequestLoading] = useState(true);
  const [requestModal, setRequestModal] = useState(false);
  const [activeRequest, setActiveRequest] = useState<BloodRequest | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [hour, setHour] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [metricScope, setMetricScope] = useState<"THIS SEED" | "30 PAIRED SEEDS">("THIS SEED");
  const [scenarioShocks, setScenarioShocks] = useState<ScenarioShocks>({ demand: true, route: true, cold: true, camp: true, confidence: false });
  const [planningBudget, setPlanningBudget] = useState(180);
  const [collapsed, setCollapsed] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [lightTheme, setLightTheme] = useState(false);
  const [engineArtifact, setEngineArtifact] = useState<EngineArtifact | null>(null);

  const navigate = useCallback((next: View) => {
    setView(next);
    if (typeof window !== "undefined") {
      window.location.hash = next;
      const workspace = document.querySelector<HTMLElement>(".workspace");
      if (workspace) workspace.scrollTop = 0;
    }
  }, []);

  const toggleRail = useCallback(() => {
    if (collapsed && typeof window !== "undefined" && window.innerWidth < 1500) setInspectorOpen(false);
    setCollapsed(!collapsed);
  }, [collapsed]);

  const toggleInspector = useCallback(() => {
    if (!collapsed && typeof window !== "undefined" && window.innerWidth < 1500) setCollapsed(true);
    setInspectorOpen(value => !value);
  }, [collapsed]);

  const reviewSafePlan = useCallback(() => {
    const request = requests.find(item => item.status !== "Delivered" && item.status !== "Closed");
    setInspectorOpen(false);
    if (request) setActiveRequest(request);
    else navigate("requests");
  }, [navigate, requests]);

  useEffect(() => {
    const hash = window.location.hash.slice(1) as View;
    if (hash && hash in viewTitles) queueMicrotask(() => setView(hash));
    if (window.matchMedia("(min-width: 1181px)").matches) queueMicrotask(() => setInspectorOpen(true));
    if (window.localStorage.getItem("bloodgrid-theme") === "light") queueMicrotask(() => setLightTheme(true));
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const response = await fetch("/api/requests", { cache: "no-store" });
      const data = await response.json() as { requests?: BloodRequest[] };
      setRequests(data.requests ?? []);
    } catch {
      setRequests([]);
    } finally {
      setRequestLoading(false);
    }
  }, []);

  useEffect(() => { queueMicrotask(() => void loadRequests()); }, [loadRequests]);
  useEffect(() => {
    queueMicrotask(() => { void fetch("/engine/canonical-comparison.json", { cache: "no-store" }).then(response => response.ok ? response.json() as Promise<EngineArtifact> : Promise.reject()).then(setEngineArtifact).catch(() => setEngineArtifact(null)); });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setHour(value => {
      if (value >= 12) { setPlaying(false); return 12; }
      return value + 1;
    }), 650);
    return () => clearInterval(timer);
  }, [playing]);

  const activeRequests = requests.filter(item => item.status !== "Delivered" && item.status !== "Closed").length;
  const showInspector = view === "command" && inspectorOpen;
  const title = viewTitles[view];

  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) { setToast("Request could not be validated. Check the controlled fields."); return; }
    await loadRequests();
    setRequestModal(false);
    setToast("Verified request created · safe matching plan generated");
  }

  async function advanceRequest(item: BloodRequest) {
    const next: Partial<Record<RequestStatus, RequestStatus>> = {
      Verified: "Matching", Matching: "Reserved", Reserved: "In transit", "In transit": "Delivered", Delivered: "Closed",
    };
    const target = next[item.status];
    if (!target) return;
    const response = await fetch(`/api/requests/${item.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: target, reasonCode: "DEMO_WORKFLOW_CONFIRMED" }),
    });
    if (response.ok) {
      await loadRequests();
      setActiveRequest(null);
      setToast(`Request ${item.id} advanced to ${target}`);
    }
  }

  return (
    <main className={`bg-shell ${collapsed ? "rail-collapsed" : ""} ${showInspector ? "has-inspector" : ""} ${lightTheme ? "theme-light" : ""}`}>
      {!collapsed && <button className="sidebar-backdrop" aria-label="Collapse navigation" onClick={() => setCollapsed(true)} />}
      <Sidebar view={view} navigate={navigate} collapsed={collapsed} onCollapse={toggleRail} />

      <section className="workspace">
        <header className="context-bar">
          <div className="context-title">
            <p className="eyebrow">{title.eyebrow}</p>
            <div><h1>{title.title}</h1><p>{title.description}</p></div>
          </div>
          <div className="context-actions">
            <div className="mode-badges" aria-label="Runtime status">
              <span className="badge neutral">OFFLINE DEMO</span>
              <span className="badge violet">SIMULATION</span>
              <span className="badge">SNAPSHOT · 08 AUG 2026</span>
            </div>
            {view === "command" && <button className="icon-button inspector-toggle" aria-label="Toggle facility inspector" title="Facility inspector" onClick={toggleInspector}>◫</button>}
            <button className="icon-button theme-toggle" aria-label={lightTheme ? "Use dark theme" : "Use light theme"} title={lightTheme ? "Dark theme" : "Light theme"} onClick={() => setLightTheme(value => { const next = !value; window.localStorage.setItem("bloodgrid-theme", next ? "light" : "dark"); return next; })}>{lightTheme ? "☾" : "☼"}</button>
            <button className="icon-button settings-toggle" aria-label="Open settings" onClick={() => navigate("settings")}>⋯</button>
            <button className="primary-button" onClick={() => setRequestModal(true)}>+ Intake request</button>
          </div>
        </header>

        {view === "command" && (
          <CommandCentre
            activeRequests={activeRequests}
            component={component}
            setComponent={setComponent}
            bloodGroup={bloodGroup}
            setBloodGroup={setBloodGroup}
            mapMode={mapMode}
            setMapMode={setMapMode}
            selected={selectedFacility}
            setSelected={facility => { setSelectedFacility(facility); setInspectorOpen(true); }}
            requests={requests}
            onOpenRequest={setActiveRequest}
            navigate={navigate}
            artifact={engineArtifact}
          />
        )}
        {view === "requests" && <WorkflowRequestsView requests={requests} loading={requestLoading} onOpen={setActiveRequest} onNew={() => setRequestModal(true)} evidenceMetric={engineArtifact?.paired_summary.W3_FULL_GRID.timely_full_request_percent.mean} />}
        {view === "inventory" && <WorkflowInventoryView query={query} setQuery={setQuery} component={component} setComponent={setComponent} onSelect={facility => { setSelectedFacility(facility); setInspectorOpen(true); navigate("command"); }} />}
        {view === "movements" && <WorkflowMovementsView onInspect={facility => { setSelectedFacility(facility); setInspectorOpen(true); navigate("command"); }} />}
        {view === "scenario" && <WorkflowScenarioView shocks={scenarioShocks} setShocks={setScenarioShocks} onRun={() => { setHour(0); navigate("compare"); setToast("Child comparison created from immutable canonical scenario"); }} />}
        {view === "runs" && <WorkflowRunsView onOpen={() => navigate("compare")} />}
        {view === "compare" && <CompareView artifact={engineArtifact} hour={hour} setHour={setHour} playing={playing} setPlaying={setPlaying} scope={metricScope} setScope={setMetricScope} onBranch={() => { setScenarioShocks(s => ({ ...s, confidence: true })); setToast("Degraded-confidence child branch loaded · parent unchanged"); }} />}
        {view === "ml" && <MlView />}
        {view === "tactical" && <TacticalView budget={planningBudget} setBudget={setPlanningBudget} />}
        {view === "investment" && <InvestmentView />}
        {view === "finance" && <FinanceView />}
        {view === "data-health" && <DataHealthView />}
        {view === "evidence" && <WorkflowEvidenceView />}
        {view === "audit" && <WorkflowAuditView />}
        {view === "settings" && <SettingsView />}
      </section>

      {showInspector && <FacilityInspector facility={selectedFacility} component={component} onClose={() => setInspectorOpen(false)} onReviewPlan={reviewSafePlan} />}

      {requestModal && <RequestModal onClose={() => setRequestModal(false)} onSubmit={createRequest} />}
      {activeRequest && <RequestDetail request={activeRequest} onClose={() => setActiveRequest(null)} onAdvance={advanceRequest} />}
      {toast && <div className="toast" role="status"><b>✓</b>{toast}</div>}
    </main>
  );
}

function Sidebar({ view, navigate, collapsed, onCollapse }: { view: View; navigate: (view: View) => void; collapsed: boolean; onCollapse: () => void }) {
  return <aside className="sidebar">
    <div className="brand"><button className="brand-mark" onClick={onCollapse} aria-label={collapsed ? "Expand navigation" : "Open command centre"}><img src="/bloodgrid-icon.png" alt="" /></button><div><strong>BloodGrid</strong><small>Regional operations</small></div><button className="brand-toggle" onClick={onCollapse} aria-label="Collapse navigation">‹</button></div>
    <nav>{navigation.map(group => <div className="nav-group" key={group.label}><p>{group.label}</p>{group.items.map(item => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => navigate(item.id)} title={item.label} aria-label={item.label}><i><Icon aria-hidden="true"/></i><span>{item.label}</span></button>; })}</div>)}</nav>
    <div className="rail-footer">
      <div className="health-mini"><span className="health-dot"/><div><b>Offline-ready</b><small>5/5 assets verified</small></div></div>
      <button onClick={() => navigate("settings")}><i><Settings2 aria-hidden="true"/></i><span>Settings</span></button>
    </div>
  </aside>;
}

function CommandCentre(props: {
  activeRequests: number;
  component: string;
  setComponent: (value: (typeof components)[number]) => void;
  bloodGroup: string;
  setBloodGroup: (value: (typeof bloodGroups)[number]) => void;
  mapMode: string;
  setMapMode: (value: string) => void;
  selected: Facility;
  setSelected: (facility: Facility) => void;
  requests: BloodRequest[];
  onOpenRequest: (request: BloodRequest) => void;
  navigate: (view: View) => void;
  artifact: EngineArtifact | null;
}) {
  const [live, setLive] = useState(true);
  const [liveHour, setLiveHour] = useState(0);
  const [rebalancing, setRebalancing] = useState(false);
  const [forecastArtifact, setForecastArtifact] = useState<MlEvaluation | null>(null);
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setLiveHour(value => (value + 1) % 24), 900);
    return () => window.clearInterval(timer);
  }, [live]);
  useEffect(() => {
    fetch("/ml/evaluation.json")
      .then(response => response.ok ? response.json() as Promise<MlEvaluation> : Promise.reject(new Error("forecast artifact unavailable")))
      .then(setForecastArtifact)
      .catch(() => setForecastArtifact(null));
  }, []);
  const runRebalancer = () => {
    setRebalancing(true);
    props.setMapMode("Transfer flows");
    window.setTimeout(() => setRebalancing(false), 1400);
  };
  const nextRequest = props.requests.find(request => request.status !== "Delivered" && request.status !== "Closed");
  return <div className="command-layout">
    <section className="operation-brief" aria-label="Current operator task"><div className="operation-signal"><i/><span>LIVE OPERATIONS</span></div><div><p>NEXT DECISION</p><h2>{nextRequest ? `${nextRequest.hospital} needs ${nextRequest.units}u ${nextRequest.component} · ${nextRequest.bloodGroup}` : "No verified request is waiting"}</h2><span>{nextRequest ? `Request ${nextRequest.id} is ${nextRequest.status.toLowerCase()}. Review the governed plan before dispatch.` : "Use Intake request to enter a hospital need, then the system will generate a safe match."}</span></div><div className="operation-steps" aria-label="Verify, plan, dispatch workflow"><span className="done"><b>1</b><small>Verify</small></span><i/><span className={nextRequest ? "active" : ""}><b>2</b><small>Plan</small></span><i/><span><b>3</b><small>Dispatch</small></span></div><button className="primary-button" onClick={() => nextRequest ? props.onOpenRequest(nextRequest) : props.navigate("requests")}>{nextRequest ? "Open triage" : "Go to requests"}</button></section>

    <section className="map-panel">
      <div className="map-topbar">
        <div className="segmented">
          {components.map(item => <button key={item} className={props.component === item ? "active" : ""} onClick={() => props.setComponent(item)}>{item}</button>)}
        </div>
        <select value={props.bloodGroup} onChange={event => props.setBloodGroup(event.target.value as (typeof bloodGroups)[number])}>{bloodGroups.map(group => <option key={group}>{group}</option>)}</select>
      </div>
      <NetworkMap selected={props.selected} onSelect={props.setSelected} mode={props.mapMode} component={props.component} bloodGroup={props.bloodGroup} hour={liveHour} live={live} rebalancing={rebalancing} forecastPrediction={forecastArtifact?.sample_predictions.at(-1)?.predicted} />
      <div className="live-network-status" aria-live="polite">
        <span className={live ? "live" : ""}><i/>{live ? "LIVE" : "PAUSED"}</span>
        <b>T+{String(liveHour).padStart(2, "0")}h</b>
        <em>{forecastArtifact ? `Ridge ${forecastArtifact.model_fingerprint.slice(0, 8)} · Ranchi ${forecastArtifact.sample_predictions.at(-1)?.predicted.toFixed(1)}u · MAE ${forecastArtifact.mae.toFixed(2)}` : "Loading CPU forecast artifact…"}</em>
      </div>
      <div className="map-live-actions">
        <button onClick={() => setLive(value => !value)}>{live ? "Pause" : "Resume"}</button>
        <button className={`rebalancer-button ${rebalancing ? "running" : ""}`} onClick={runRebalancer}>{rebalancing ? "Computing…" : "Run rebalancer"}</button>
      </div>
      <div className="map-toolbar" aria-label="Map layers">
        {["Supply–demand", "Forecast", "Expiry risk", "Data confidence", "Transfer flows"].map(mode => <button key={mode} className={props.mapMode === mode ? "active" : ""} onClick={() => props.setMapMode(mode)}>{mode}</button>)}
      </div>
      <div className="map-legend"><span><i className="legend-node adequate"/>Adequate</span><span><i className="legend-node constrained"/>Constrained</span><span><i className="legend-node critical"/>Critical</span><span><i className="legend-line"/>Authorized route</span><span><i className="legend-line degraded"/>Degraded</span></div>
    </section>

    <section className="command-bottom">
      <div className="panel recommendation-card">
        <div className="panel-heading"><div><p className="eyebrow">SAFE PLAN · REC_031</p><h3>Rebalance {props.component.toLowerCase()} before the surge peaks</h3></div><span className="solver-chip">FEASIBLE · REVIEW</span></div>
        <div className="recommendation-flow"><div><small>FROM</small><b>Ranchi</b><span>8 units · reserve preserved</span></div><i>→</i><div><small>TO</small><b>Bokaro</b><span>52 min p50 · 81 min p90</span></div><strong>+7.4 pts<small>timely fulfilment</small></strong></div>
        <p className="rationale">Chosen because it protects six urgent units, consumes the oldest eligible cohort, and leaves Ranchi above its hard reserve. Dhanbad was rejected because the p90 route violates remaining shelf-life policy.</p>
        <div className="card-actions"><button onClick={() => props.navigate("compare")}>Why this plan</button><button className="primary-button" onClick={() => nextRequest ? props.onOpenRequest(nextRequest) : props.navigate("requests")}>Review before dispatch</button></div>
      </div>
      <div className="panel queue-card">
        <div className="panel-heading"><div><p className="eyebrow">REQUEST INTAKE</p><h3>What “verified” means</h3></div><button onClick={() => props.navigate("requests")}>Open queue</button></div><p className="queue-explainer">A hospital need becomes verified only after the component, blood group, quantity, urgency, and receiving facility are checked. It does not dispatch blood automatically.</p>{props.requests.length === 0 ? <div className="empty-state">No persisted requests yet. Start with Intake request.</div> : props.requests.slice(0, 2).map(request => <button className="compact-request" key={request.id} onClick={() => props.onOpenRequest(request)}><span className={`priority-dot ${request.urgency.toLowerCase().replaceAll(" ", "-")}`}/><span><b>{request.component} · {request.bloodGroup}</b><small>{request.hospital}</small></span><span>{request.units}u<small>{request.status}</small></span></button>)}
      </div>
    </section>
  </div>;
}

function NetworkMap({ selected, onSelect, mode = "Supply–demand", component = "Platelets", bloodGroup = "All groups", compact = false, world, hour = 0, live = false, rebalancing = false, forecastPrediction }: { selected?: Facility; onSelect?: (facility: Facility) => void; mode?: string; component?: string; bloodGroup?: string; compact?: boolean; world?: WorldId; hour?: number; live?: boolean; rebalancing?: boolean; forecastPrediction?: number }) {
  const visibleFacilities = compact ? facilities.filter((_, index) => index % 2 === 0) : facilities;
  const visibleIds = new Set(visibleFacilities.map(item => item.id));
  const visibleEdges = networkEdges.filter(edge => visibleIds.has(edge.from) && visibleIds.has(edge.to));
  const flowEdgeIds = new Set(["edge_jh_01", "edge_jh_02", "edge_jh_07", "edge_jh_15", "edge_jh_24", "edge_jh_25"]);
  const showFlows = live || mode === "Transfer flows" || rebalancing || (world === "W3_FULL_GRID" && hour >= 2);
  const componentMultiplier: Record<string, number> = { "Red cells": 1.24, Platelets: .82, "Fresh frozen plasma": .72, Cryoprecipitate: .58, "Whole blood": .93 };
  const groupMultiplier = bloodGroup === "All groups" ? 1 : bloodGroup === "O−" ? .34 : bloodGroup === "AB−" ? .4 : .61;
  const metricsFor = (facility: Facility, index: number) => {
    const multiplier = componentMultiplier[component] * groupMultiplier;
    const available = Math.max(1, Math.round(facility.available * multiplier * (.88 + (index % 4) * .08)));
    const demand = Math.max(1, Math.round(facility.demand * multiplier * (.92 + ((index + hour) % 5) * .07)));
    const expiring = Math.max(0, Math.round(facility.expiring * multiplier));
    const gap = demand - available;
    const status = mode === "Expiry risk"
      ? expiring >= 5 ? "critical" : expiring >= 3 ? "constrained" : "adequate"
      : mode === "Data confidence"
        ? facility.confidence < .62 ? "critical" : facility.confidence < .78 ? "constrained" : "adequate"
        : gap >= 8 ? "critical" : gap >= 1 ? "constrained" : "adequate";
    return { available, demand, expiring, gap, status };
  };
  return <div className={`network-map ${compact ? "compact-map" : ""}`} role="img" aria-label={world ? `${world} network map at simulation hour ${hour}` : `Jharkhand network map in ${mode} mode`}>
    <div className="map-terrain">
      <div className="map-grid-lines"/>
      <svg className="district-map" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
        <defs><filter id="district-relief" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="18" stdDeviation="16" floodOpacity=".35"/></filter></defs>
        <g filter="url(#district-relief)">{jharkhandDistricts.map(district => <path className="district-plate" key={district.district} d={district.path}/>)}</g>
        <g>{jharkhandDistricts.map(district => <path className="district-boundary" key={`${district.district}-line`} d={district.path}/>)}</g>
      </svg>
      <svg className="network-routes" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
        <defs><marker id="flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
        {visibleEdges.map(edge => {
          const from = facilities.find(item => item.id === edge.from)!;
          const to = facilities.find(item => item.id === edge.to)!;
          const fromPosition = jharkhandPositions[from.district] ?? { x: from.x * 10, y: from.y * 6.2 };
          const toPosition = jharkhandPositions[to.district] ?? { x: to.x * 10, y: to.y * 6.2 };
          const path = `M ${fromPosition.x} ${fromPosition.y} L ${toPosition.x} ${toPosition.y}`;
          const flowing = showFlows && flowEdgeIds.has(edge.id);
          return <g key={edge.id} className={`${edge.status.toLowerCase()} ${flowing ? "flowing" : ""}`}><path className="route-halo" d={path}/><path className="route-line" d={path} markerEnd={flowing ? "url(#flow-arrow)" : undefined}/>{flowing && live && <circle className="transfer-packet" r="4.5"><animateMotion dur={`${2.2 + (edge.distanceKm % 11) / 10}s`} repeatCount="indefinite" path={path}/></circle>}</g>;
        })}
      </svg>
      {visibleFacilities.map((facility, index) => {
        const metrics = metricsFor(facility, index);
        const position = jharkhandPositions[facility.district] ?? { x: facility.x * 10, y: facility.y * 6.2 };
        const worldStatus = world && hour >= 4 && index % 6 === 4 ? (worlds.findIndex(item => item.id === world) < 2 ? "critical" : "constrained") : metrics.status;
        const forecastPulse = mode === "Forecast" && (facility.id === "fac_jh_01" || metrics.gap > 0 || index % 5 === hour % 5);
        const forecastValue = facility.id === "fac_jh_01" && forecastPrediction !== undefined ? forecastPrediction : metrics.demand * (1.12 + (hour % 5) * .03);
        return <button key={facility.id} aria-label={`${facility.name}, ${worldStatus}`} title={`${facility.name} · ${metrics.available} ${component.toLowerCase()} units`} className={`facility-node ${facility.type.toLowerCase().replaceAll(" ", "-")} ${worldStatus} ${selected?.id === facility.id ? "selected" : ""} ${forecastPulse ? "forecast-pulse" : ""} evidence-${facility.evidenceMode.toLowerCase()}`} style={{ left: `${position.x / 10}%`, top: `${position.y / 6.2}%` }} onClick={() => onSelect?.(facility)}><span>{compact ? "" : metrics.available}</span>{forecastPulse && <i>{forecastValue.toFixed(1)}</i>}</button>;
      })}
    </div>
    {!compact && <><div className="map-context"><b>{component}</b><span>{bloodGroup} · marker number = available units</span></div><div className="attribution">District geometry: geoBoundaries IND ADM2 · local bundle</div></>}
  </div>;
}

function FacilityInspector({ facility, component, onClose, onReviewPlan }: { facility: Facility; component: string; onClose: () => void; onReviewPlan: () => void }) {
  const [tab, setTab] = useState<"overview" | "properties" | "evidence">("overview");
  const balance = facility.available - facility.demand;
  const reserve = Math.max(5, Math.round(facility.demand * .28));
  const oldestHours = 8 + facility.expiring * 3;
  const decision = balance < 0 ? `Cover ${Math.abs(balance)} ${component.toLowerCase()} units before the next demand window.` : `Keep ${balance} units available above the 7-day demand forecast.`;
  return <aside className="inspector">
    <div className="dossier-topbar"><div className="inspector-tabs" role="tablist"><button className={tab === "overview" ? "active" : ""} onClick={() => setTab("overview")}>Brief</button><button className={tab === "properties" ? "active" : ""} onClick={() => setTab("properties")}>Inventory</button><button className={tab === "evidence" ? "active" : ""} onClick={() => setTab("evidence")}>Evidence</button></div><button className="dossier-close" aria-label="Close facility dossier" onClick={onClose}>×</button></div>
    <div className="dossier-scroll">
      <header className="dossier-heading"><p>FACILITY DOSSIER</p><h2>{facility.district}</h2><span>{facility.type} · {facility.id}</span><div className="status-line"><span className={`state-pill ${facility.status.toLowerCase()}`}>{facility.status}</span><span>{facility.freshnessMinutes < 120 ? "Current" : "Stale"} · refreshed {facility.freshnessMinutes}m ago</span></div></header>
      {tab === "overview" && <><section className={`dossier-decision ${balance < 0 ? "needs-action" : ""}`}><p>WHAT TO DO NOW</p><h3>{decision}</h3><span>{balance < 0 ? "A safe transfer can be prepared after review." : "No transfer is required at the current threshold."}</span><button className="primary-button" onClick={onReviewPlan}>Review safe plan</button></section><section className="dossier-measures"><div><span>Available</span><b>{facility.available}<small> units</small></b></div><div><span>7d demand</span><b>{facility.demand}<small> units</small></b></div><div><span>At risk</span><b>{facility.expiring}<small> units</small></b></div></section><section className="dossier-section"><div className="dossier-section-head"><h3>{component} stock</h3><span>FEFO ordered</span></div><div className="cohort-strip"><i style={{ width: `${Math.max(18, facility.available / 55 * 100)}%` }}/><em style={{ width: `${Math.max(5, facility.expiring / Math.max(facility.available, 1) * 100)}%` }}/></div><div className="cohort-labels"><span>Safety reserve {reserve}u</span><span>Oldest cohort {oldestHours}h</span></div></section><section className="dossier-section"><div className="dossier-section-head"><h3>Ready capabilities</h3><span>{facility.capabilities.length} verified</span></div><div className="capability-list">{facility.capabilities.map(item => <span key={item}>✓ {item}</span>)}</div></section></>}
      {tab === "properties" && <section className="dossier-section dossier-ledger"><div className="dossier-section-head"><h3>Operating constraints</h3><span>policy v1</span></div><Property label="Safety reserve" value={`${reserve} units`} propertyRole="hard constraint" /><Property label="Cold-chain reliability" value={`${Math.round((0.82 + facility.confidence * .16) * 100)}%`} propertyRole="soft constraint" /><Property label="Oldest eligible cohort" value={`${oldestHours}h remaining`} propertyRole="FEFO release rule" /><Property label="Service role" value={facility.type} propertyRole="network topology" /></section>}
      {tab === "evidence" && <section className="dossier-section provenance-timeline"><div className="dossier-section-head"><h3>Why this state is trusted</h3><span>{Math.round(facility.confidence * 100)}% confidence</span></div><div><i className="evidence-dot current"/><span><b>Inventory observation</b><small>{facility.evidenceMode} · valid 08 Aug · freshness policy applied</small></span></div><div><i className="evidence-dot"/><span><b>Facility capability record</b><small>Reviewed local register · no identity conflict</small></span></div><div><i className="evidence-dot"/><span><b>Route eligibility</b><small>Local cached corridor graph · not live navigation</small></span></div></section>}
    </div>
  </aside>;
}

// Legacy data-table versions are intentionally kept nearby while the workflow surfaces stabilise.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function RequestsView({ requests, loading, onOpen, onNew, evidenceMetric }: { requests: BloodRequest[]; loading: boolean; onOpen: (item: BloodRequest) => void; onNew: () => void; evidenceMetric?: number }) {
  return <div className="page-stack"><section className="page-summary"><Kpi label="Open verified" value={String(requests.filter(r => r.status !== "Delivered" && r.status !== "Closed").length)} delta="persistent local records" tone="red" meta="current state"/><Kpi label="Median acknowledgement" value="3m 42s" delta="target <5m" tone="green" meta="simulated SLA"/><Kpi label="No safe match" value="2" delta="binding constraints shown" tone="amber" meta="7-day scenario"/><Kpi label="Full & timely" value={evidenceMetric === undefined ? "—" : `${evidenceMetric.toFixed(1)}%`} delta="30 paired seeds" tone="blue" meta="SIMULATED · engine artifact"/></section><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">REQUEST-TO-RECEIPT LEDGER</p><h2>Verified component requests</h2></div><button className="primary-button" onClick={onNew}>+ Create request</button></div><div className="data-table request-table"><div className="data-row data-head"><span>Request</span><span>Need</span><span>Urgency</span><span>Matched source</span><span>ETA</span><span>Status</span><span/></div>{loading ? <div className="table-empty">Loading local records…</div> : requests.length === 0 ? <div className="table-empty">No persisted requests. Create one to exercise the governed workflow.</div> : requests.map(request => <button className="data-row" key={request.id} onClick={() => onOpen(request)}><span><b>REQ-{String(request.id).padStart(4, "0")}</b><small>{request.hospital}</small></span><span><b>{request.component} · {request.bloodGroup}</b><small>{request.units} units</small></span><span><span className={`urgency ${request.urgency.toLowerCase().replaceAll(" ", "-")}`}>{request.urgency}</span></span><span>{request.centre}</span><span>{request.etaMinutes} min</span><span><span className={`status-chip ${request.status.toLowerCase().replaceAll(" ", "-")}`}>{request.status}</span></span><span>›</span></button>)}</div></section></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function InventoryView({ query, setQuery, component, setComponent, onSelect }: { query: string; setQuery: (value: string) => void; component: string; setComponent: (value: (typeof components)[number]) => void; onSelect: (facility: Facility) => void }) {
  const filtered = facilities.filter(item => `${item.name} ${item.district} ${item.type}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="page-stack"><section className="filter-bar"><div className="segmented">{components.map(item => <button className={component === item ? "active" : ""} key={item} onClick={() => setComponent(item)}>{item}</button>)}</div><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search facility or district" aria-label="Search inventory"/></section><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">COHORT-AWARE REGIONAL LEDGER</p><h2>{component} inventory</h2></div><span className="trust-note">24/24 facility cells · 83% trust-qualified</span></div><div className="data-table inventory-table"><div className="data-row data-head"><span>Facility</span><span>Available</span><span>Reserved</span><span>7d demand</span><span>Expiring</span><span>Freshness</span><span>Evidence</span></div>{filtered.map(facility => <button className="data-row" key={facility.id} onClick={() => onSelect(facility)}><span><b>{facility.district}</b><small>{facility.type}</small></span><span><b>{facility.available}</b> units</span><span>{(facility.available * .18 | 0)} units</span><span>{facility.demand} units</span><span className={facility.expiring > 5 ? "warn-text" : ""}>{facility.expiring} units</span><span>{facility.freshnessMinutes} min</span><span><i className={`evidence-icon ${facility.evidenceMode.toLowerCase()}`}>{facility.evidenceMode[0]}</i>{facility.evidenceMode}</span></button>)}</div></section></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function MovementsView({ onInspect }: { onInspect: (facility: Facility) => void }) {
  const moves = networkEdges.slice(0, 9).map((edge, index) => ({ ...edge, units: 2 + index % 7, state: ["RECOMMENDED", "AWAITING APPROVAL", "RESERVED", "IN TRANSIT", "RECEIVED"][index % 5], fromNode: facilities.find(f => f.id === edge.from)!, toNode: facilities.find(f => f.id === edge.to)! }));
  return <div className="page-stack"><section className="movement-pipeline">{["Recommended", "Awaiting approval", "Reserved", "In transit", "Received"].map((state, index) => <div key={state}><small>{state}</small><strong>{moves.filter(move => move.state === state.toUpperCase()).length + (index === 0 ? 3 : 0)}</strong></div>)}</section><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">GOVERNED PHYSICAL FLOW</p><h2>Transfer movements</h2></div><button>Export ledger</button></div><div className="data-table movement-table"><div className="data-row data-head"><span>Movement</span><span>Route</span><span>Product</span><span>Units</span><span>Journey</span><span>State</span></div>{moves.map((move, index) => <button className="data-row" key={move.id} onClick={() => onInspect(move.fromNode)}><span><b>XFER-{301 + index}</b><small>{index % 3 === 0 ? "Optimizer" : "Operator initiated"}</small></span><span><b>{move.fromNode.district} → {move.toNode.district}</b><small>{move.distanceKm} km · reliability {Math.round(move.reliability * 100)}%</small></span><span>{index % 2 ? "Red cells · O+" : "Platelets · A+"}</span><span>{move.units}</span><span>{move.minutes} min</span><span><span className={`status-chip ${move.state.toLowerCase().replaceAll(" ", "-")}`}>{move.state}</span></span></button>)}</div></section></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ScenarioView({ shocks, setShocks, onRun }: { shocks: ScenarioShocks; setShocks: (value: ScenarioShocks) => void; onRun: () => void }) {
  const shockRows = [
    ["demand", "Platelet demand surge", "T+2h · Ranchi + East Singhbhum · +65%"],
    ["route", "Monsoon route disruption", "T+4h · Palamu–Latehar · p90 +104m"],
    ["cold", "Cold-chain degradation", "T+6h · Bokaro · −38% capacity"],
    ["camp", "Collection camp under-yield", "T+10h · Giridih · −42%"],
    ["confidence", "Degraded inventory confidence", "T+3h · five facility reports stale"],
  ] as const;
  return <div className="scenario-layout"><section className="panel scenario-builder"><div className="stepper"><span className="done">1</span><i/><span className="done">2</span><i/><span className="active">3</span><i/><span>4</span><i/><span>5</span></div><p className="eyebrow">STEP 3 OF 5 · SHOCK TAPE</p><h2>Jharkhand monsoon platelet crisis</h2><p className="body-copy">Select deterministic future events. Running creates a new immutable comparison; the canonical scenario remains unchanged.</p><div className="shock-list">{shockRows.map(([key, label, detail]) => <label key={key}><input type="checkbox" checked={shocks[key]} onChange={event => setShocks({ ...shocks, [key]: event.target.checked })}/><i/><span><b>{label}</b><small>{detail}</small></span><em>SIMULATED</em></label>)}</div><div className="scenario-actions"><button>Save draft</button><button className="primary-button" onClick={onRun}>Validate & run four worlds →</button></div></section><aside className="panel manifest-card"><p className="eyebrow">RUN MANIFEST PREVIEW</p><ManifestRow label="Snapshot" value="snap_jh_2026_08_08"/><ManifestRow label="Horizon" value="7 days"/><ManifestRow label="Presentation seed" value="481516"/><ManifestRow label="Evidence seeds" value="30 paired"/><ManifestRow label="Policy pack" value="jharkhand_demo_v1"/><ManifestRow label="Clinical fixture" value="simulation only"/><ManifestRow label="Worlds" value="W0 · W1 · W2 · W3"/><div className="hash-block">sha256<br/><b>74c91ae2…0b3c9a1</b></div><div className="validation-ok">✓ All hard validation checks pass</div></aside></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function RunsView({ onOpen }: { onOpen: () => void }) {
  const runs = [
    ["CMP-2408", "Monsoon platelet crisis", "COMPLETED", "4 worlds · seed 481516", "12.4s", "08 Aug 08:42"],
    ["CMP-2407", "Degraded-confidence branch", "COMPLETED", "4 worlds · seed 481516", "13.1s", "08 Aug 08:12"],
    ["EVD-0091", "30-seed evidence comparison", "COMPLETED", "120 world runs", "6m 18s", "08 Aug 07:48"],
    ["RUN-1831", "Tactical feasibility · W3", "FEASIBLE", "28d · heuristic", "21.8s", "08 Aug 07:21"],
    ["RUN-1828", "Request match REQ-0412", "FEASIBLE", "safe min-cost heuristic", "184ms", "08 Aug 06:59"],
  ];
  return <section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">IMMUTABLE COMPUTATION HISTORY</p><h2>Runs and comparisons</h2></div><div className="mode-badges"><span className="badge">1 presentation</span><span className="badge">1 evidence</span></div></div><div className="data-table runs-table"><div className="data-row data-head"><span>ID</span><span>Name</span><span>Status</span><span>Scope</span><span>Runtime</span><span>Created</span></div>{runs.map(run => <button className="data-row" key={run[0]} onClick={onOpen}><span><b>{run[0]}</b></span><span><b>{run[1]}</b><small>manifest + events + metrics</small></span><span><span className="status-chip completed">{run[2]}</span></span><span>{run[3]}</span><span>{run[4]}</span><span>{run[5]}</span></button>)}</div></section>;
}

function CompareView({ artifact, hour, setHour, playing, setPlaying, scope, setScope, onBranch }: { artifact: EngineArtifact | null; hour: number; setHour: (value: number) => void; playing: boolean; setPlaying: (value: boolean) => void; scope: "THIS SEED" | "30 PAIRED SEEDS"; setScope: (value: "THIS SEED" | "30 PAIRED SEEDS") => void; onBranch: () => void }) {
  return <div className="compare-page"><section className="compare-toolbar"><div><button className={scope === "THIS SEED" ? "active" : ""} onClick={() => setScope("THIS SEED")}>THIS SEED</button><button className={scope === "30 PAIRED SEEDS" ? "active" : ""} onClick={() => setScope("30 PAIRED SEEDS")}>30 PAIRED SEEDS</button></div><span>{artifact ? `${artifact.manifest.comparison_id} · tape ${artifact.canonical.tape_hash.slice(0, 8)}` : "Engine artifact unavailable"}</span><button onClick={onBranch}>◇ Branch with degraded confidence</button></section><section className="world-grid">{worlds.map(world => { const fallback = worldMetrics(world.id, scope === "THIS SEED" ? hour : 12); const source = scope === "THIS SEED" ? artifact?.canonical.worlds[world.id].metrics : artifact?.paired_summary[world.id]; const progress = scope === "THIS SEED" ? Math.max(.08, hour / 12) : 1; const metrics = source ? { fulfilment: scope === "THIS SEED" ? Number((98 - (98 - (source as EngineMetrics).timely_full_request_percent) * progress).toFixed(1)) : (source as EngineArtifact["paired_summary"][WorldId]).timely_full_request_percent.mean, unmetHours: Math.round((scope === "THIS SEED" ? (source as EngineMetrics).weighted_unmet_unit_hours : (source as EngineArtifact["paired_summary"][WorldId]).weighted_unmet_unit_hours.mean) * progress), expiryUnits: Math.round((scope === "THIS SEED" ? (source as EngineMetrics).expiry_units : (source as EngineArtifact["paired_summary"][WorldId]).expiry_units.mean) * progress), costThousands: Math.round((scope === "THIS SEED" ? (source as EngineMetrics).modeled_cost_rupees : (source as EngineArtifact["paired_summary"][WorldId]).modeled_cost_rupees.mean) / 1000 * progress), recoveryHours: fallback.recoveryHours } : fallback; return <article className="world-card" key={world.id} style={{ "--world-color": world.color } as CSSProperties}><header><div><span>{world.short}</span><h3>{world.label}</h3><p>{world.description}</p></div><strong>{metrics.fulfilment}%<small>timely full · SIMULATED</small></strong></header>{scope === "THIS SEED" ? <NetworkMap compact world={world.id} hour={hour}/> : <EvidenceSummary world={world.id}/>}<footer><span><b>{metrics.unmetHours}</b><small>unmet unit-hours</small></span><span><b>{metrics.expiryUnits}</b><small>expiry units</small></span><span><b>₹{metrics.costThousands}k</b><small>modeled cost</small></span><span><b>{metrics.recoveryHours}h</b><small>recovery fixture</small></span></footer></article>; })}</section><section className="playback"><button className="play-button" onClick={() => { if (hour >= 12) setHour(0); setPlaying(!playing); }}>{playing ? "Ⅱ" : "▶"}</button><div className="timeline-track"><input type="range" min="0" max="12" value={hour} onChange={event => { setPlaying(false); setHour(Number(event.target.value)); }}/><div className="event-ticks">{scenarioEvents.map(event => <button key={event.hour} className={hour >= event.hour ? "passed" : ""} style={{ left: `${event.hour / 12 * 100}%` }} onClick={() => setHour(event.hour)} title={event.detail}><i/><span>T+{event.hour}h</span></button>)}</div></div><div className="playback-time"><b>T+{hour}h</b><span>{[...scenarioEvents].reverse().find(event => hour >= event.hour)?.label}</span></div><button onClick={() => { setHour(0); setPlaying(false); }}>Reset</button></section></div>;
}

function EvidenceSummary({ world }: { world: WorldId }) {
  const rank = worlds.findIndex(item => item.id === world);
  const values = [0, 28, 63, 82];
  return <div className="evidence-summary"><div className="interval-plot"><span>W3 improvement probability</span><strong>{rank === 3 ? "97%" : `${44 + rank * 13}%`}</strong><div><i style={{ left: `${12 + rank * 8}%`, width: `${35 + rank * 5}%` }}/><em style={{ left: `${values[rank]}%` }}/></div><small>95% paired bootstrap interval · n=30</small></div><div className="delta-grid"><span><b>{rank === 0 ? "baseline" : `+${4 + rank * 5}.2 pts`}</b>fulfilment delta</span><span><b>{rank === 0 ? "baseline" : `−${18 + rank * 11}%`}</b>unmet hours</span></div></div>;
}

function TacticalView({ budget, setBudget }: { budget: number; setBudget: (value: number) => void }) {
  const actions = [
    ["Recurring Ranchi → Bokaro redistribution", "Move", "₹42k", "+6.8 pts", "HIGH"],
    ["Target O− donor camp · Palamu", "Collect", "₹68k", "+3.1 pts", "MEDIUM"],
    ["Night technician shift · East Singhbhum", "Operate", "₹31k", "+2.4 pts", "HIGH"],
    ["Reposition cold boxes · Deoghar", "Logistics", "₹17k", "+1.8 pts", "HIGH"],
  ];
  return <div className="planner-layout"><section className="panel planner-controls"><p className="eyebrow">POLICY BOUNDS</p><h2>28-day tactical plan</h2><label>Available operating budget <b>₹{budget}k</b><input type="range" min="80" max="320" value={budget} onChange={event => setBudget(Number(event.target.value))}/></label><ManifestRow label="Objective" value="Clinical → equity → expiry → cost"/><ManifestRow label="Scenarios" value="20 correlated paths"/><ManifestRow label="Safety" value="Hard reserve preserved"/><ManifestRow label="Runtime" value="21.8s · 0.3% gap"/><button className="primary-button">Recompute plan</button></section><section className="panel plan-results"><div className="panel-heading"><div><p className="eyebrow">RECOMMENDED ACTION SET</p><h2>Movement closes most of the gap</h2></div><span className="solver-chip">FEASIBLE · ROBUST</span></div><div className="plan-impact"><span><b>+9.7 pts</b>timely fulfilment</span><span><b>−41%</b>unmet unit-hours</span><span><b>−12 units</b>avoidable expiry</span><span><b>₹158k</b>total cost</span></div><div className="action-list">{actions.map((action, index) => <div key={action[0]}><span className="action-rank">{index + 1}</span><span><b>{action[0]}</b><small>{action[1]} · confidence {action[4]}</small></span><span><b>{action[3]}</b><small>{action[2]}</small></span><button>Inspect</button></div>)}</div><div className="lower-level-proof"><b>Why not build?</b><span>93% of projected shortage closes through existing inventory, redistribution, and shifts. Capital capacity is not justified in this horizon.</span></div></section></div>;
}

function InvestmentView() {
  const investments = [
    ["Platelet storage upgrade", "Palamu", "₹18.0L", "9 months", "0.42", "HOLD"],
    ["Component separator", "Dumka", "₹31.5L", "12 months", "0.71", "REVIEW"],
    ["Cold-chain vehicle", "Deoghar", "₹14.2L", "4 months", "0.84", "RECOMMEND"],
    ["New storage unit", "Pakur", "₹26.0L", "14 months", "0.31", "HOLD"],
  ];
  return <div className="page-stack"><section className="structural-proof"><div><p className="eyebrow">LOWER-LEVEL COUNTERFACTUAL</p><h2>Only one structural gap survives</h2><p>Movement, collection, and operating changes were exhausted before capital became eligible.</p></div><div className="proof-steps"><span className="done">Move<i>−58%</i></span><span className="done">Collect<i>−21%</i></span><span className="done">Operate<i>−12%</i></span><span className="active">Build<i>9% remains</i></span></div></section><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">36-MONTH STRUCTURAL PLAN</p><h2>Candidate investments</h2></div><span className="badge">MODELED · NOT PROCUREMENT</span></div><div className="data-table investment-table"><div className="data-row data-head"><span>Intervention</span><span>District</span><span>Capital</span><span>Lead time</span><span>Marginal value</span><span>Verdict</span></div>{investments.map(row => <div className="data-row" key={row[0]}>{row.map((cell, index) => <span key={cell}>{index === 0 ? <b>{cell}</b> : index === 5 ? <span className={`status-chip ${cell.toLowerCase()}`}>{cell}</span> : cell}</span>)}</div>)}</div></section></div>;
}

function FinanceView() {
  return <div className="finance-dashboard"><section className="panel cost-overview"><p className="eyebrow">7-DAY CANONICAL SCENARIO</p><h2>Operate the same network better</h2><div className="big-cost"><span>Fragmented cost<strong>₹178k</strong></span><i>→</i><span>Full-grid cost<strong>₹139k</strong></span><em>−21.9%</em></div><p>Modeled transport, overtime, collection, storage, and readiness costs. Blood itself is never priced.</p></section><section className="panel"><p className="eyebrow">COST COMPOSITION</p><h2>Full-grid operating cost</h2><FundingRow label="Readiness & staffing" pct={42} color="#49c69d"/><FundingRow label="Transport & cold chain" pct={27} color="#4ba6dd"/><FundingRow label="Collection operations" pct={19} color="#e5a94d"/><FundingRow label="Processing & testing" pct={12} color="#a98bea"/></section><section className="panel full-width"><div className="panel-heading"><div><p className="eyebrow">ECONOMIC GUARDRAIL</p><h2>Availability, not unit sales</h2></div><span className="badge violet">MODELED · SIMULATION</span></div><div className="funding-model"><div><strong>70%</strong><b>Fixed readiness</b><span>staffing, quality, cold-chain uptime, emergency availability</span></div><div><strong>20%</strong><b>Verified service</b><span>accepted transfer, dispatch, delivery, reconciliation</span></div><div><strong>10%</strong><b>Audited outcomes</b><span>timeliness, expiry reduction, zero safety regression</span></div></div></section></div>;
}

function DataHealthView() {
  return <div className="page-stack"><section className="page-summary"><Kpi label="Required fields" value="91.4%" delta="+3.2 pts since snapshot" tone="green" meta="24 facilities"/><Kpi label="Current inventory cells" value="83.0%" delta="demand-weighted" tone="blue" meta="not quantity-weighted"/><Kpi label="Conflicted observations" value="7" delta="2 block publication" tone="red" meta="resolution required"/><Kpi label="Stale critical inputs" value="12.5%" delta="conservative bound active" tone="amber" meta="freshness_use_v1"/></section><section className="data-health-grid"><div className="panel source-table"><div className="panel-heading"><div><p className="eyebrow">SOURCE FITNESS</p><h2>Active evidence sources</h2></div><button>Run preflight</button></div>{sourceHealth.map(source => <div className="source-row" key={source.name}><span><b>{source.name}</b><small>{source.mode}</small></span><div><i><em style={{ width: `${source.coverage}%` }}/></i><b>{source.coverage}%</b></div><span className={`freshness ${source.freshness.toLowerCase()}`}>{source.freshness}</span><span>{source.findings ? `${source.findings} findings` : "Clean"}</span></div>)}</div><div className="panel findings"><p className="eyebrow">PRIORITY FINDINGS</p><h2>Resolve before evidence run</h2>{[
    ["CRITICAL", "Pakur inventory timestamp missing", "Execution contribution forced to zero"],
    ["HIGH", "Three facility capabilities conflict", "Property-level precedence unresolved"],
    ["MEDIUM", "Two route coordinates imprecise", "Estimated geometry labelled"],
    ["LOW", "Alias review queue", "5 source names → 2 canonical IDs"],
  ].map(row => <div className="finding" key={row[1]}><span className={row[0].toLowerCase()}>{row[0]}</span><div><b>{row[1]}</b><small>{row[2]}</small></div><button>Resolve</button></div>)}</div></section></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function EvidenceView() {
  const metrics = [
    ["metric.timely_full_request_rate.v1", "Timely full request rate", "Higher is better", "fully accepted valid requests / valid requests"],
    ["metric.weighted_unmet_unit_hours.v1", "Weighted unmet unit-hours", "Lower is better", "Σ urgency weight × unmet units × hours"],
    ["metric.expiry_rate.v1", "Expiry rate", "Lower is better", "expired / opening usable + released + received"],
    ["metric.worst_district_tcfr.v1", "Worst-district service", "Higher is better", "minimum district TCFR with valid denominator"],
  ];
  return <div className="evidence-layout"><section className="panel thesis-card"><p className="eyebrow">FALSIFIABLE THESIS</p><h2>Does operating the network as one system improve useful output from the same physical supply?</h2><p>Every world starts from the same initial-state hash and exogenous event tape. Only information, decision policy, and execution governance differ. Negative or neutral results remain visible.</p><div className="evidence-badges"><span>24 zones</span><span>30 paired seeds</span><span>7-day horizon</span><span>0 safety violations required</span></div></section><section className="panel metric-dictionary"><div className="panel-heading"><div><p className="eyebrow">KPI DICTIONARY</p><h2>Headline definitions</h2></div><button>Export evidence bundle</button></div>{metrics.map(metric => <div className="metric-definition" key={metric[0]}><span><b>{metric[1]}</b><code>{metric[0]}</code></span><span>{metric[2]}</span><span>{metric[3]}</span><button>View formula</button></div>)}</section><section className="panel limitations"><p className="eyebrow">WHAT THIS BUILD DOES NOT CLAIM</p><h2>Scientific boundaries</h2><div className="limitation-grid"><span>✕ No lives-saved claim</span><span>✕ No real-time statewide feed</span><span>✕ No autonomous clinical allocation</span><span>✕ No audited rupee saving</span><span>✕ No Google Maps dependency</span><span>✕ No GNN in MVP</span></div><p>The operational state is synthetic latent truth calibrated to reviewed public anchors. Clinical compatibility is a simulation-only fixture until signed by a transfusion-medicine expert.</p></section></div>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function AuditView() {
  return <section className="panel audit-panel"><div className="panel-heading"><div><p className="eyebrow">APPEND-ONLY EVENT STREAM</p><h2>Decision and evidence audit</h2></div><div className="mode-badges"><span className="badge">SHA-256 chained</span><button>Export JSONL</button></div></div><div className="audit-list">{auditSeed.map((row, index) => <div key={row[0]}><span className="audit-sequence">{1042 - index}</span><span><b>{row[1]}</b><small>{row[3]}</small></span><span><b>{row[2]}</b><small>{row[0]} IST</small></span><span className={`evidence-label ${row[4].toLowerCase()}`}>{row[4]}</span><button>Inspect</button></div>)}</div><footer>Stream `SIMULATION/cmp_jh_monsoon_v1` · previous hash `91ae…cb20` · current hash `a012…94e1`</footer></section>;
}

function MlView() {
  const [evaluation, setEvaluation] = useState<MlEvaluation | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      void fetch("/ml/evaluation.json", { cache: "no-store" })
        .then(response => {
          if (!response.ok) throw new Error("No trained artifact");
          return response.json() as Promise<MlEvaluation>;
        })
        .then(result => setEvaluation(result))
        .catch(() => setLoadError(true));
    });
  }, []);
  return <div className="ml-layout">
    <section className="panel ml-hero">
      <div><span className="ml-kicker">REAL LOCAL MODEL · NO GPU</span><h2>Next-day demand forecast baseline</h2><p>Dependency-free ridge regression trained on a deterministic synthetic 24-facility history. This is an inspectable workflow proof, not clinical evidence.</p></div>
      <span className={`ml-run-state ${evaluation?.status === "PASS" ? "pass" : ""}`}>{loadError ? "NOT TRAINED" : evaluation?.status ?? "LOADING"}</span>
    </section>
    <section className="ml-command-strip" aria-label="ML run commands">
      <div><span>1 · TRAIN</span><code>npm run ml:train</code></div><i>→</i><div><span>2 · VERIFY</span><code>npm run ml:check</code></div><i>→</i><div><span>3 · PREDICT</span><code>npm run ml:predict</code></div>
    </section>
    {loadError ? <section className="panel ml-empty"><h3>No verified artifact found</h3><p>Run <code>npm run ml:train</code>, then reload this page. BloodGrid never invents a model status when the artifact is absent.</p></section> : evaluation ? <>
      <section className="ml-metrics">
        <Kpi label="Rolling holdout MAE" value={evaluation.mae.toFixed(3)} delta={`baseline ${evaluation.baseline_mae.toFixed(3)}`} tone="green" meta={`${evaluation.test_rows.toLocaleString()} unseen rows`} />
        <Kpi label="MAE improvement" value={`${evaluation.mae_improvement_percent.toFixed(1)}%`} delta="against 7-day mean" tone="blue" meta="must exceed 5%" />
        <Kpi label="Training rows" value={evaluation.training_rows.toLocaleString()} delta="days 7–194" tone="neutral" meta="rolling-origin split" />
        <Kpi label="Model fingerprint" value={evaluation.model_fingerprint.slice(0, 8)} delta="SHA-256" tone="neutral" meta="artifact integrity" />
      </section>
      <section className="ml-detail-grid">
        <article className="panel">
          <div className="panel-heading"><div><p className="eyebrow">HOLDOUT INSPECTION</p><h2>Sample predictions</h2></div><span className="badge violet">{evaluation.evidence_mode}</span></div>
          <div className="ml-predictions"><div className="ml-prediction head"><span>District</span><span>Day</span><span>Actual</span><span>Predicted</span><span>Error</span></div>{evaluation.sample_predictions.map(row => <div className="ml-prediction" key={`${row.facility_id}-${row.day}`}><span><b>{row.district}</b><small>{row.facility_id}</small></span><span>{row.day}</span><span>{row.actual}</span><span>{row.predicted}</span><span>{Math.abs(row.actual - row.predicted).toFixed(2)}</span></div>)}</div>
        </article>
        <aside className="panel ml-contract"><p className="eyebrow">WHAT IT ACTUALLY DOES</p><h2>Forecast, not allocation</h2><div><span>Inputs</span><b>lag-1, lag-7, baseline, capacity, confidence, monsoon, weekday, shock</b></div><div><span>Output</span><b>next-day component demand units</b></div><div><span>Evaluation</span><b>rolling holdout · MAE + RMSE</b></div><div><span>Runtime</span><b>Python standard library · CPU</b></div><div><span>Boundary</span><b>optimizer applies safety constraints separately</b></div><p className="ml-warning">{evaluation.warning}</p></aside>
      </section>
    </> : <div className="table-empty">Reading verified local artifact…</div>}
  </div>;
}

function SettingsView() {
  return <div className="settings-grid"><section className="panel"><p className="eyebrow">LOCAL RUNTIME</p><h2>Offline demo</h2><Setting label="Runtime mode" value="OFFLINE_DEMO" status="ready"/><Setting label="Workspace namespace" value="SIMULATION" status="ready"/><Setting label="Data context" value="FROZEN_SNAPSHOT" status="ready"/><Setting label="Persistent store" value="Local D1 / SQLite" status="ready"/><Setting label="External network" value="Not required" status="ready"/></section><section className="panel"><p className="eyebrow">ASSET PREFLIGHT</p><h2>Canonical package</h2><Setting label="Facility snapshot" value="24 nodes" status="ready"/><Setting label="Route graph" value="34 corridors" status="ready"/><Setting label="Four Worlds replay" value="Canonical + 2 branches" status="ready"/><Setting label="Fonts and UI" value="Local bundle" status="ready"/><Setting label="Map provider key" value="None" status="ready"/></section><section className="panel"><p className="eyebrow">POLICY PACKS</p><h2>Safety boundary</h2><Setting label="Operating policy" value="jharkhand_demo_v1" status="ready"/><Setting label="Clinical fixture" value="SIMULATION_ONLY" status="warning"/><Setting label="Freshness use" value="freshness_use_v1" status="ready"/><Setting label="Objective profile" value="clinical_equity_v1" status="ready"/><p className="settings-note">Operational mode remains blocked until the clinical pack is signed by an authorized transfusion-medicine expert.</p></section><section className="panel"><p className="eyebrow">ROLE MATRIX</p><h2>Current local role</h2><div className="role-card"><span>DO</span><div><b>DEMO_OPERATOR</b><small>May run, reset, and branch simulation only</small></div></div><Setting label="Operational writes" value="Blocked" status="ready"/><Setting label="Clinical authorization" value="External only" status="ready"/><Setting label="Patient data" value="Not accepted" status="ready"/></section></div>;
}

function RequestModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <div className="modal-backdrop"><form className="modal" onSubmit={onSubmit}><button type="button" className="modal-close" onClick={onClose}>×</button><p className="eyebrow">DE-IDENTIFIED VERIFIED DEMAND</p><h2>Create component request</h2><p className="body-copy">No patient name, phone, diagnosis, ABHA, or free-text clinical note is accepted.</p><div className="form-grid"><label>Receiving facility<select name="hospital" defaultValue="Ranchi District Hospital">{facilities.filter(f => f.type === "Hospital hub" || f.type === "Blood centre").map(f => <option key={f.id}>{f.district} District Hospital</option>)}</select></label><label>Component<select name="component" defaultValue="Platelets">{components.map(item => <option key={item}>{item}</option>)}</select></label><label>Blood group<select name="bloodGroup" defaultValue="O+">{bloodGroups.slice(1).map(item => <option key={item}>{item}</option>)}</select></label><label>Units<input name="units" type="number" min="1" max="20" defaultValue="4" required/></label><label>Urgency<select name="urgency"><option>Immediate</option><option>Within 4 hours</option><option>Within 12 hours</option><option>Scheduled</option></select></label><label>Opaque verification token<input name="verificationRef" pattern="[A-Za-z0-9_-]{6,32}" defaultValue="VRF-481516" required/></label></div><div className="safety-notice"><b>Decision-support boundary</b><span>Final compatibility, crossmatch, issue, and clinical authorization remain with the licensed facility.</span></div><button className="primary-button full-button">Verify & generate safe options</button></form></div>;
}

function RequestDetail({ request, onClose, onAdvance }: { request: BloodRequest; onClose: () => void; onAdvance: (request: BloodRequest) => void }) {
  const states: RequestStatus[] = ["Verified", "Matching", "Reserved", "In transit", "Delivered", "Closed"];
  const current = states.indexOf(request.status);
  return <div className="modal-backdrop"><section className="modal request-detail"><button className="modal-close" onClick={onClose}>×</button><p className="eyebrow">REQ-{String(request.id).padStart(4, "0")} · GOVERNED WORKFLOW</p><h2>{request.component} · {request.bloodGroup} · {request.units} units</h2><div className="request-timeline">{states.map((state, index) => <div className={index <= current ? "done" : ""} key={state}><i/><span>{state}</span></div>)}</div><div className="detail-grid"><span>Receiving facility<b>{request.hospital}</b></span><span>Recommended source<b>{request.centre}</b></span><span>Urgency<b>{request.urgency}</b></span><span>p50 journey<b>{request.etaMinutes} minutes</b></span><span>Plan validity<b>18 minutes remaining</b></span><span>Evidence<b>Synthetic · 86% confidence</b></span></div><div className="explanation-box"><b>Why this source?</b><p>Eligible component and group, hard reserve preserved, verified route, adequate destination storage, and earliest safe arrival. Two alternatives were rejected by remaining shelf-life and cold-chain constraints.</p></div>{current < states.length - 1 ? <button className="primary-button full-button" onClick={() => onAdvance(request)}>{request.status === "Verified" ? "Generate match plan" : request.status === "Matching" ? "Approve recommended action" : request.status === "Reserved" ? "Confirm dispatch" : request.status === "In transit" ? "Reconcile arrival" : "Close fulfilled request"}</button> : <div className="validation-ok">✓ Request closed and fully audited</div>}</section></div>;
}

function Kpi({ label, value, delta, tone, meta }: { label: string; value: string; delta: string; tone: string; meta: string }) { return <article className={`kpi-card ${tone}`}><div><small>{label}</small><span title="Open metric definition">ⓘ</span></div><strong>{value}</strong><p>{delta}</p><footer>{meta}</footer></article>; }
function Property({ label, value, propertyRole }: { label: string; value: string; propertyRole: string }) { return <div className="property-row"><span>{label}<small>{propertyRole}</small></span><b>{value}</b></div>; }
function ManifestRow({ label, value }: { label: string; value: string }) { return <div className="manifest-row"><span>{label}</span><b>{value}</b></div>; }
function FundingRow({ label, pct, color }: { label: string; pct: number; color: string }) { return <div className="funding-row"><div><span>{label}</span><b>{pct}%</b></div><i><em style={{ width: `${pct}%`, background: color }}/></i></div>; }
function Setting({ label, value, status }: { label: string; value: string; status: "ready" | "warning" }) { return <div className="setting"><span>{label}</span><b>{value}</b><i className={status}>{status === "ready" ? "✓" : "!"}</i></div>; }
