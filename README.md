# GridAtlas — East Japan 50 Hz Observatory

Satellite-to-socket interactive simulator of East Japan's 50 Hz island grid (500 kV & ±250 kV HVDC down to 6.6 kV distribution poles, home MCB/RCCB panels, and a 3 kW induction cooktop): 2.5D grid view, 56-part book index, 18 physics micro-animations, nuclear/coal market & curtailment lab, swing-equation blackout & black-start simulator, and V2G / balcony-solar / 6G latency labs.

- **Live Observatory (GitHub Pages):** https://sanh2o.github.io/grid-atlas/

## 8,760-Hour Optimal Grid Dispatch (`HiGHS` LP)

- `analysis/highs_dispatch_8760.py` — solves four full-year East Japan 50 Hz dispatch scenarios (`baseline_2026`, `high_vre_60pct`, `winter_dunkelflaute_peak`, `n1_hvdc_outage`; 4 × `113,880`-variable sparse LPs) via `scipy.optimize.linprog(..., method="highs")` with cyclic 4 h Li-ion BESS and 10 h pumped-hydro storage conservation, HVDC/frequency-converter limits, exact dual shadow prices (LMP ¥/kWh), curtailment, and CO₂ intensity (`0.00e+00` balance residual).
- Report & output: `docs/HIGHS_8760_REPORT.md`, `public/data/highs_8760_dispatch.json`.
- Run locally (requires `numpy` and `scipy`):
  ```bash
  python analysis/highs_dispatch_8760.py
  pytest -q analysis/test_highs_dispatch.py
  ```
