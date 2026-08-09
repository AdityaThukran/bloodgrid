# BloodGrid deterministic comparison engine

This local CPU engine generates one exogenous seven-day tape per seed and runs Fragmented, Advice Only, Grid Control, and Full BloodGrid policies against the same initial state and total collection. It writes a hashed canonical replay plus 30-seed paired evidence.

The current operational allocator is deliberately labeled `GREEDY_MIN_COST_HEURISTIC`. It is not mislabeled as MILP or optimal. Clinical compatibility remains a simulation fixture; every result reports zero required safety violations and explicit unmet demand.

```powershell
npm run engine:run
npm run engine:check
```

Output: `engine/artifacts/canonical-comparison.json` and the UI-readable `public/engine/canonical-comparison.json`.
