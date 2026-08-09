# BloodGrid

> A local-first operations workspace for exploring how a regional blood network can coordinate supply, demand, routes, inventory confidence, and safe decisions.

BloodGrid is a presentation-quality simulation and decision-support prototype for Jharkhand. It turns a static “dashboard” into an operator workflow: intake a de-identified need, verify it, inspect a governed safe-plan candidate, follow a transfer, and replay the decision later.

**This project is simulation-only.** It is not a clinical allocation system and never accepts patient-identifying data, authorizes compatibility/crossmatch, issues blood, dispatches product, or makes a transfusion decision.

## What you can do

| Surface | Purpose |
| --- | --- |
| **Operations** | See the current network state on a local Jharkhand district map, select components/groups, inspect state layers, and review a safe-plan candidate. |
| **Request triage** | Create a controlled, de-identified demand record and progress it through verify → match → reserve → dispatch → reconcile. |
| **Inventory** | Compare usable stock, reserve, expected demand, ageing cohorts, freshness, and provenance per facility. |
| **Dispatch board** | Follow recommended and in-flight transfers through an auditable physical-flow view. |
| **Scenario + World test** | Build a deterministic disruption tape, then compare four governance worlds from the same starting state. |
| **Method + Audit** | Read the falsifiable claim, the measurement definitions, boundaries, and append-only decision chain. |

## Highlights

- **No Maps API required.** Jharkhand ADM2 geometry is bundled locally; the UI makes no runtime map, geocoding, or tiles request.
- **A real local workflow.** Component, blood-group, and map-mode controls change the simulated operational state; safe-plan buttons open the governed request review.
- **Reproducible evidence.** The Four Worlds artifact uses a shared event tape and 30 paired seeds, with explicit safety checks.
- **CPU-only ML baseline.** A local ridge demand forecast is trained and checked from deterministic synthetic data. It is clearly labelled as workflow proof, not clinical evidence.
- **Offline-ready presentation.** Inter typography, dark/light themes, responsive rail behaviour, a contextual facility dossier, and no cloud runtime requirement.

## Live Demo

🌐 **Live Website**: [https://bloodgrid.thukranaditya.workers.dev](https://bloodgrid.thukranaditya.workers.dev)

## Quick start

Requirements: **Node.js 22.13+** and Python 3 for the optional model/engine checks.

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

There is no Google Maps key, billing account, GPU, cloud service, or external data feed required for the demo.

## Validation

```powershell
# UI / server shell
npm run lint
npm test

# Local, deterministic scenario evidence
npm run engine:check

# Local CPU forecast artifact
npm run ml:check
```

## Architecture

```text
Controlled request intake
          │
          ▼
Triage + safe-plan review ──► Dispatch board ──► Reconciliation / audit
          │
          ├── Inventory, provenance, route and FEFO guardrails
          ├── Local ridge forecast artifact
          └── Deterministic scenario tape ──► Four Worlds comparison
```

## Repository guide

```text
app/             React workspace, workflow surfaces, local map UI
db/ + drizzle/   Local D1 / SQLite request and audit storage
engine/          Deterministic Four Worlds comparison and verifier
ml/              CPU-only ridge training, prediction, and verification
public/          Bundled icon, map-facing assets, engine and model artifacts
docs/bloodgrid/  Full product, data, engine, UI, API, and validation specs
research/        Local source register and research artifacts
scripts/         Reproducible build helpers, including map-geometry generation
tests/           Rendered shell verification
```

## Boundaries

BloodGrid deliberately makes the following limits explicit:

- Synthetic local state is not a live statewide feed.
- Forecasts and scenario results are not clinical evidence.
- Compatibility, crossmatch, issue, dispatch, and clinical authorization remain with licensed facilities.
- No patient name, phone number, diagnosis, ABHA, or free-text clinical note is accepted.
- The project models readiness and logistics; it never treats blood as a commercial product.

## Local map attribution

The bundled Jharkhand district geometry was generated from the [geoBoundaries India ADM2 (2021) release](https://www.geoboundaries.org/api/current/gbOpen/IND/ADM2/). The release credits Pathways Data / `lgdirectory.gov.in` and is licensed under ODbL 1.0. `scripts/generate-jharkhand-map.mjs` is the reproducible converter; no runtime map provider is used.

The sidebar drop icon is the locally bundled [Icons8 Matisse blood-drop asset](https://icons8.com/icon/wFFJqjFjqf37/drop-of-blood).

## License

This hackathon project is licensed under the [PolyForm Noncommercial License 1.0.0](file:///c:/Users/thukr/OneDrive/Desktop/bloodgrid-master/LICENSE). It is granted strictly for non-commercial purposes, hackathon evaluation, academic research, and non-profit prototype exploration.

## Authors & Project Owners

BloodGrid is created and owned by:
- **Aditya Yadav**
- **Kashish Singh**
- **Rudra**


