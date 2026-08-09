export type EvidenceMode = "OBSERVED" | "DERIVED" | "ESTIMATED" | "IMPUTED" | "SYNTHETIC" | "SIMULATED" | "UNKNOWN";
export type FacilityStatus = "ADEQUATE" | "CONSTRAINED" | "CRITICAL" | "UNKNOWN";
export type Facility = {
  id: string;
  district: string;
  name: string;
  type: "Blood centre" | "Storage unit" | "Hospital hub";
  x: number;
  y: number;
  status: FacilityStatus;
  available: number;
  demand: number;
  expiring: number;
  confidence: number;
  freshnessMinutes: number;
  evidenceMode: EvidenceMode;
  capabilities: string[];
};

const facilitySeeds: Array<[string, number, number, Facility["type"]]> = [
  ["Ranchi", 47, 58, "Blood centre"], ["Bokaro", 57, 45, "Blood centre"],
  ["Dhanbad", 69, 38, "Hospital hub"], ["East Singhbhum", 73, 78, "Blood centre"],
  ["West Singhbhum", 51, 82, "Storage unit"], ["Seraikela-Kharsawan", 64, 70, "Storage unit"],
  ["Hazaribagh", 44, 34, "Blood centre"], ["Ramgarh", 49, 43, "Hospital hub"],
  ["Giridih", 61, 28, "Blood centre"], ["Koderma", 49, 21, "Storage unit"],
  ["Deoghar", 75, 17, "Blood centre"], ["Dumka", 84, 25, "Blood centre"],
  ["Jamtara", 78, 34, "Storage unit"], ["Godda", 89, 13, "Storage unit"],
  ["Pakur", 91, 27, "Storage unit"], ["Sahibganj", 94, 13, "Blood centre"],
  ["Palamu", 20, 34, "Blood centre"], ["Garhwa", 10, 43, "Storage unit"],
  ["Latehar", 27, 49, "Storage unit"], ["Chatra", 31, 25, "Storage unit"],
  ["Lohardaga", 36, 59, "Storage unit"], ["Gumla", 31, 69, "Blood centre"],
  ["Khunti", 48, 71, "Hospital hub"], ["Simdega", 34, 85, "Storage unit"],
];

const statusCycle: FacilityStatus[] = ["ADEQUATE", "ADEQUATE", "CONSTRAINED", "ADEQUATE", "CRITICAL", "CONSTRAINED"];

export const facilities: Facility[] = facilitySeeds.map(([district, x, y, type], index) => {
  const available = 12 + ((index * 13) % 43);
  const demand = 9 + ((index * 7) % 31);
  const status = index === 14 ? "UNKNOWN" : statusCycle[index % statusCycle.length];
  return {
    id: `fac_jh_${String(index + 1).padStart(2, "0")}`,
    district,
    name: `${district} District ${type === "Storage unit" ? "Storage Unit" : "Blood Centre"}`,
    type,
    x,
    y,
    status,
    available,
    demand,
    expiring: (index * 5) % 9,
    confidence: index === 14 ? 0.42 : 0.68 + ((index * 11) % 29) / 100,
    freshnessMinutes: index === 14 ? 420 : 12 + ((index * 17) % 150),
    evidenceMode: index % 7 === 0 ? "OBSERVED" : index % 5 === 0 ? "IMPUTED" : "SYNTHETIC",
    capabilities: index % 3 === 0
      ? ["Collection", "Testing", "Component separation", "Cold chain", "24×7 issue"]
      : index % 3 === 1
        ? ["Storage", "Cold chain", "Issue"]
        : ["Hospital demand", "Crossmatch", "Emergency issue"],
  };
});

const edgePairs = [
  [0, 7], [7, 1], [1, 2], [1, 5], [5, 3], [5, 4], [0, 20], [20, 21], [21, 23],
  [20, 18], [18, 16], [16, 17], [16, 19], [19, 6], [6, 7], [6, 8], [8, 9], [8, 10],
  [10, 11], [11, 12], [11, 13], [11, 14], [13, 15], [12, 2], [0, 22], [22, 5], [22, 4],
  [3, 4], [2, 12], [9, 19], [18, 21], [0, 6], [3, 23], [10, 13],
] as const;

export const networkEdges = edgePairs.map(([from, to], index) => {
  const a = facilities[from];
  const b = facilities[to];
  const distance = Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 4.1);
  return {
    id: `edge_jh_${String(index + 1).padStart(2, "0")}`,
    from: a.id,
    to: b.id,
    minutes: Math.max(24, Math.round(distance * 1.45)),
    distanceKm: distance,
    reliability: 0.78 + ((index * 7) % 20) / 100,
    status: index === 9 ? "DEGRADED" as const : index === 18 ? "CANDIDATE" as const : "OPEN" as const,
  };
});

export const components = ["Red cells", "Platelets", "Fresh frozen plasma", "Cryoprecipitate", "Whole blood"] as const;
export const bloodGroups = ["All groups", "O+", "O−", "A+", "A−", "B+", "B−", "AB+", "AB−"] as const;

export const scenarioEvents = [
  { hour: 0, label: "Stable network snapshot", type: "STATE", detail: "24 service zones · 24 synthetic facility nodes" },
  { hour: 2, label: "Platelet demand surge", type: "DEMAND", detail: "Ranchi and East Singhbhum · +65%" },
  { hour: 4, label: "Monsoon corridor disruption", type: "ROUTE", detail: "Palamu–Latehar corridor · p90 +104 min" },
  { hour: 6, label: "Cold-chain degradation", type: "CAPACITY", detail: "Bokaro hub · 38% capacity unavailable" },
  { hour: 10, label: "Collection camp under-yield", type: "SUPPLY", detail: "Giridih camp · 42% below plan" },
] as const;

export type WorldId = "W0_FRAGMENTED" | "W1_ADVICE_ONLY" | "W2_GRID_CONTROL" | "W3_FULL_GRID";
export const worlds: Array<{ id: WorldId; label: string; short: string; color: string; description: string }> = [
  { id: "W0_FRAGMENTED", label: "Fragmented", short: "W0", color: "#8b95a5", description: "Local reports · reactive calls · bilateral friction" },
  { id: "W1_ADVICE_ONLY", label: "Advice Only", short: "W1", color: "#e5a94d", description: "Optimizer advice · unchanged fragmented execution" },
  { id: "W2_GRID_CONTROL", label: "Grid Control", short: "W2", color: "#4ba6dd", description: "Shared state · governed FEFO + travel heuristic" },
  { id: "W3_FULL_GRID", label: "Full BloodGrid", short: "W3", color: "#49c69d", description: "Forecast · robust rolling control · shared governance" },
];

export function worldMetrics(world: WorldId, hour: number) {
  const shock = Math.max(0, hour - 2);
  const profiles: Record<WorldId, { fulfil: number; unmet: number; expiry: number; cost: number; recover: number }> = {
    W0_FRAGMENTED: { fulfil: 72, unmet: 118, expiry: 29, cost: 178, recover: 18 },
    W1_ADVICE_ONLY: { fulfil: 77, unmet: 91, expiry: 24, cost: 166, recover: 15 },
    W2_GRID_CONTROL: { fulfil: 86, unmet: 53, expiry: 17, cost: 151, recover: 10 },
    W3_FULL_GRID: { fulfil: 93, unmet: 28, expiry: 10, cost: 139, recover: 6 },
  };
  const p = profiles[world];
  const disruption = Math.min(1, shock / 8);
  return {
    fulfilment: Math.round((98 - (98 - p.fulfil) * disruption) * 10) / 10,
    unmetHours: Math.round(p.unmet * disruption),
    expiryUnits: Math.round(p.expiry * (0.35 + disruption * 0.65)),
    costThousands: Math.round(p.cost * (0.55 + disruption * 0.45)),
    recoveryHours: p.recover,
  };
}

export const auditSeed = [
  ["08:42:11", "Scenario comparison completed", "SYSTEM", "cmp_jh_monsoon_v1", "SIMULATION"],
  ["08:41:53", "Recommendation rec_031 approved", "DEMO_OPERATOR", "Ranchi → Bokaro · 8 platelet units", "SIMULATION"],
  ["08:39:28", "Observation resolution recorded", "DATA_STEWARD", "Pakur inventory · synthetic lower bound", "SYNTHETIC"],
  ["08:34:04", "Canonical snapshot validated", "SYSTEM", "snap_jh_2026_08_08 · sha256:74c…9a1", "DERIVED"],
  ["08:31:17", "Route cache verified", "SYSTEM", "34 authorised candidate corridors", "OBSERVED"],
] as const;

export const sourceHealth = [
  { name: "Facility identity register", coverage: 100, freshness: "CURRENT", mode: "OBSERVED", findings: 0 },
  { name: "Synthetic inventory ledger", coverage: 100, freshness: "CURRENT", mode: "SYNTHETIC", findings: 0 },
  { name: "eRaktKosh public anchors", coverage: 71, freshness: "STALE", mode: "OBSERVED", findings: 8 },
  { name: "OSM route snapshot", coverage: 96, freshness: "AGING", mode: "OBSERVED", findings: 2 },
  { name: "Facility capability evidence", coverage: 82, freshness: "AGING", mode: "IMPUTED", findings: 5 },
] as const;
