# GridAtlas — 8,760-Hour Optimal Grid Dispatch (`HiGHS` LP)

> Illustrative East Japan 50 Hz stylized hourly dispatch optimized with exact cyclic storage & dual LMP shadow prices.

_Generated 2026-12-21T21:29:52Z · 4 × `113,880`-variable LPs solved in **7.65s**._

| Scenario | Demand (TWh) | Curtail (TWh) | Zero-¥ hrs | Avg / p95 LMP (¥/kWh) | CO₂ (g/kWh) | BESS cyc | Unserved (MWh) |
|---|---:|---:|---:|---:|---:|---:|---:|
| `baseline_2026` | 261.7 | 0.00 | 0 | 13.82 / 14.80 | 447 | 322.4 | 0.0 |
| `high_vre_60pct` | 277.4 | 0.62 | 241 | 12.52 / 14.80 | 229 | 340.9 | 0.0 |
| `winter_dunkelflaute_peak` | 293.1 | 0.00 | 0 | 14.31 / 14.80 | 448 | 216.0 | 0.0 |
| `n1_hvdc_outage` | 272.2 | 0.00 | 0 | 13.96 / 14.80 | 445 | 303.8 | 0.0 |
