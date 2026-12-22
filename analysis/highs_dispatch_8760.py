#!/usr/bin/env python3
"""Full-year 8,760-hour East Japan 50 Hz optimal dispatch & storage solver (C++ HiGHS LP).

Uses `scipy.sparse.csc_matrix` + `scipy.optimize.linprog(..., method="highs")`
to solve four scenarios simultaneously conserving:
  - Hourly nodal power balance across 8,760 hours
  - Cyclic annual SoC conservation for 4h Lithium BESS and 10h Pumped Hydro
  - HVDC/Frequency-Converter East-West interconnector limits (incl. N-1 outage)
Extracts exact dual shadow prices (LMP ¥/kWh), curtailment, zero-price hours,
storage equivalent full cycles & arbitrage margin, CO2 intensity, and monthly rollups.
"""
from __future__ import annotations

from datetime import datetime, timezone
import json
import math
from pathlib import Path
import sys
import time
from typing import Any

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csc_matrix, coo_matrix

MAIN_DIR = Path(__file__).resolve().parent.parent
META_SCRIPTS = MAIN_DIR.parent.parent / "Meta" / "scripts"
if META_SCRIPTS.is_dir():
    sys.path.insert(0, str(META_SCRIPTS))
    from compute_yield import urgent_compute_claim  # noqa: E402
else:
    from contextlib import nullcontext
    urgent_compute_claim = lambda *_a, **_kw: nullcontext()  # type: ignore[misc]

OUT_JSON = MAIN_DIR / "public" / "data" / "highs_8760_dispatch.json"
OUT_MD = MAIN_DIR / "docs" / "HIGHS_8760_REPORT.md"

HOURS_PER_MONTH = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744]


def generate_profiles(n_hours: int = 8760) -> dict[str, np.ndarray]:
    """Deterministic realistic East Japan 50 Hz hourly demand, solar PV, and wind profiles."""
    h = np.arange(n_hours, dtype=np.float64)
    hod = h % 24.0
    doy = (h // 24.0) % 365.0
    dow = (h // 24.0) % 7.0

    # Seasonal twin-peak demand (summer AC + winter heating) in GW (range ~28-55 GW)
    season = 1.0 + 0.16 * np.cos(2.0 * math.pi * (doy - 210.0) / 365.0) + 0.14 * np.cos(2.0 * math.pi * (doy - 20.0) / 365.0)
    diurnal = 0.84 + 0.14 * np.sin(2.0 * math.pi * (hod - 8.0) / 24.0) + 0.08 * np.sin(2.0 * math.pi * (hod - 17.5) / 24.0)
    weekend = np.where(dow >= 5, 0.91, 1.0)
    demand_gw = 36.5 * season * diurnal * weekend

    # Solar PV capacity factor (peak noon, longer summer day, multi-day cloudy spells)
    daylen = 12.0 + 2.4 * np.sin(2.0 * math.pi * (doy - 80.0) / 365.0)
    sun_phase = np.cos(math.pi * (hod - 12.0) / np.maximum(8.0, daylen))
    clear_sky = np.maximum(0.0, sun_phase) ** 1.35
    clouds = 0.72 + 0.25 * np.sin(2.0 * math.pi * doy / 9.5) * np.cos(2.0 * math.pi * doy / 23.0)
    solar_cf = np.clip(clear_sky * np.clip(clouds, 0.20, 1.0), 0.0, 0.88)

    # Wind capacity factor (stronger winter, synoptic waves + January dunkelflaute lull)
    wind_base = 0.30 + 0.10 * np.cos(2.0 * math.pi * (doy - 15.0) / 365.0)
    wind_wave = 0.18 * np.sin(2.0 * math.pi * h / 118.0) + 0.10 * np.cos(2.0 * math.pi * h / 43.0)
    dunkelflaute = np.where((doy >= 14) & (doy <= 20), 0.20, 1.0)
    wind_cf = np.clip((wind_base + wind_wave) * dunkelflaute, 0.03, 0.86)

    return {
        "demand_gw": demand_gw,
        "solar_cf": solar_cf,
        "wind_cf": wind_cf,
    }


SCENARIOS: dict[str, dict[str, float | str]] = {
    "baseline_2026": {
        "label": "Baseline 2026 (East Japan 50 Hz)",
        "demand_mult": 1.00,
        "solar_gw": 26.0,
        "wind_gw": 6.5,
        "nuclear_gw": 4.2,
        "coal_gw": 14.5,
        "ccgt_gw": 21.0,
        "ocgt_gw": 7.5,
        "hvdc_gw": 2.1,
        "bess_gw": 2.5,
        "bess_hours": 4.0,
        "phes_gw": 5.5,
        "phes_hours": 10.0,
    },
    "high_vre_60pct": {
        "label": "High VRE Expansion (Solar 52 GW + Wind 18 GW + 10 GW BESS)",
        "demand_mult": 1.06,
        "solar_gw": 52.0,
        "wind_gw": 18.0,
        "nuclear_gw": 6.0,
        "coal_gw": 9.0,
        "ccgt_gw": 19.0,
        "ocgt_gw": 6.5,
        "hvdc_gw": 3.0,
        "bess_gw": 10.0,
        "bess_hours": 4.0,
        "phes_gw": 6.0,
        "phes_hours": 10.0,
    },
    "winter_dunkelflaute_peak": {
        "label": "Cold-Snap Dunkelflaute (+12% Demand, -35% Wind)",
        "demand_mult": 1.12,
        "solar_gw": 26.0,
        "wind_gw": 4.2,
        "nuclear_gw": 4.2,
        "coal_gw": 14.5,
        "ccgt_gw": 21.0,
        "ocgt_gw": 7.5,
        "hvdc_gw": 2.1,
        "bess_gw": 2.5,
        "bess_hours": 4.0,
        "phes_gw": 5.5,
        "phes_hours": 10.0,
    },
    "n1_hvdc_outage": {
        "label": "N-1 East-West HVDC Outage (FC Cap 0.6 GW)",
        "demand_mult": 1.04,
        "solar_gw": 26.0,
        "wind_gw": 6.5,
        "nuclear_gw": 4.2,
        "coal_gw": 14.5,
        "ccgt_gw": 21.0,
        "ocgt_gw": 7.5,
        "hvdc_gw": 0.6,
        "bess_gw": 2.5,
        "bess_hours": 4.0,
        "phes_gw": 5.5,
        "phes_hours": 10.0,
    },
}


def solve_dispatch(
    scenario_id: str,
    cfg: dict[str, float | str],
    profiles: dict[str, np.ndarray],
    n_hours: int | None = None,
) -> dict[str, Any]:
    """Build and solve the nodal + cyclic-storage LP using HiGHS."""
    T = int(n_hours or len(profiles["demand_gw"]))
    demand = profiles["demand_gw"][:T] * float(cfg["demand_mult"])
    vre_avail = profiles["solar_cf"][:T] * float(cfg["solar_gw"]) + profiles["wind_cf"][:T] * float(cfg["wind_gw"])

    # Variables per hour (11 * T):
    # 0: nuc, 1: coal, 2: ccgt, 3: ocgt, 4: hvdc_imp, 5: bess_dis, 6: bess_ch,
    # 7: phes_dis, 8: phes_ch, 9: curt, 10: unserved, 11: bess_soc, 12: phes_soc
    N_VARS = 13 * T
    def idx(k: int) -> np.ndarray:
        return np.arange(k * T, (k + 1) * T, dtype=np.int32)

    i_nuc, i_coal, i_ccgt, i_ocgt = idx(0), idx(1), idx(2), idx(3)
    i_hvdc = idx(4)
    i_bd, i_bc = idx(5), idx(6)
    i_pd, i_pc = idx(7), idx(8)
    i_curt, i_ens = idx(9), idx(10)
    i_bsoc, i_psoc = idx(11), idx(12)

    # Objective costs in ¥/kWh (= billion ¥ / TWh, or thousand ¥ / MWh; here GW * h = GWh, multiply by 1e6 for ¥ -> report M¥)
    # Using ¥/kWh directly means objective value * 1e6 = ¥; shadow price (dual) = ¥/kWh!
    c = np.zeros(N_VARS, dtype=np.float64)
    c[i_nuc] = 2.8
    c[i_coal] = 10.5
    c[i_ccgt] = 14.8
    c[i_ocgt] = 29.0
    c[i_hvdc] = 17.5
    c[i_bd] = 0.25
    c[i_pd] = 0.15
    c[i_curt] = 0.0
    c[i_ens] = 300.0  # VOLL ¥300/kWh

    # Variable upper bounds
    ub = np.empty(N_VARS, dtype=np.float64)
    ub[i_nuc] = float(cfg["nuclear_gw"])
    ub[i_coal] = float(cfg["coal_gw"])
    ub[i_ccgt] = float(cfg["ccgt_gw"])
    ub[i_ocgt] = float(cfg["ocgt_gw"])
    ub[i_hvdc] = float(cfg["hvdc_gw"])
    ub[i_bd] = float(cfg["bess_gw"])
    ub[i_bc] = float(cfg["bess_gw"])
    ub[i_pd] = float(cfg["phes_gw"])
    ub[i_pc] = float(cfg["phes_gw"])
    ub[i_curt] = vre_avail
    ub[i_ens] = demand
    bess_e = float(cfg["bess_gw"]) * float(cfg["bess_hours"])
    phes_e = float(cfg["phes_gw"]) * float(cfg["phes_hours"])
    ub[i_bsoc] = bess_e
    ub[i_psoc] = phes_e

    eta_b = 0.938   # round-trip ~0.88
    eta_p = 0.883   # round-trip ~0.78

    # Equality rows (3 * T):
    # [0..T): power balance: nuc+coal+ccgt+ocgt+hvdc+bd-bc+pd-pc-curt+ens = demand - vre_avail
    # [T..2T): BESS cyclic SoC: soc[t] - soc[t-1] - eta_b*bc[t] + (1/eta_b)*bd[t] = 0
    # [2T..3T): PHES cyclic SoC: soc[t] - soc[t-1] - eta_p*pc[t] + (1/eta_p)*pd[t] = 0
    t_arr = np.arange(T, dtype=np.int32)
    t_prev = np.roll(t_arr, 1)

    rows = np.concatenate([
        # power balance
        t_arr, t_arr, t_arr, t_arr, t_arr, t_arr, t_arr, t_arr, t_arr, t_arr, t_arr,
        # bess soc
        T + t_arr, T + t_arr, T + t_arr, T + t_arr,
        # phes soc
        2 * T + t_arr, 2 * T + t_arr, 2 * T + t_arr, 2 * T + t_arr,
    ])
    cols = np.concatenate([
        i_nuc, i_coal, i_ccgt, i_ocgt, i_hvdc, i_bd, i_bc, i_pd, i_pc, i_curt, i_ens,
        i_bsoc, i_bsoc[t_prev], i_bc, i_bd,
        i_psoc, i_psoc[t_prev], i_pc, i_pd,
    ])
    data = np.concatenate([
        np.ones(T), np.ones(T), np.ones(T), np.ones(T), np.ones(T),
        np.ones(T), -np.ones(T), np.ones(T), -np.ones(T), -np.ones(T), np.ones(T),
        np.ones(T), -np.ones(T), np.full(T, -eta_b), np.full(T, 1.0 / eta_b),
        np.ones(T), -np.ones(T), np.full(T, -eta_p), np.full(T, 1.0 / eta_p),
    ])
    A_eq = coo_matrix((data, (rows, cols)), shape=(3 * T, N_VARS)).tocsc()
    b_eq = np.concatenate([demand - vre_avail, np.zeros(2 * T, dtype=np.float64)])

    t0 = time.monotonic()
    res = linprog(c, A_eq=A_eq, b_eq=b_eq, bounds=list(zip(np.zeros(N_VARS), ub)), method="highs")
    solve_s = round(time.monotonic() - t0, 3)
    if not res.success:
        raise RuntimeError(f"HiGHS failed for {scenario_id}: {res.message}")

    x = res.x
    # Verify exact energy balance residual
    residual_max = float(np.max(np.abs(A_eq @ x - b_eq)))
    lmp = res.eqlin.marginals[:T]  # ¥/kWh shadow price of nodal demand
    # Flip sign if solver uses opposite dual convention
    if float(np.mean(lmp)) < 0:
        lmp = -lmp
    lmp = np.maximum(0.0, lmp)

    def twh(vec_idx: np.ndarray) -> float:
        return round(float(np.sum(x[vec_idx])) / 1000.0, 3)

    nuc_twh, coal_twh, ccgt_twh, ocgt_twh = twh(i_nuc), twh(i_coal), twh(i_ccgt), twh(i_ocgt)
    hvdc_twh, curt_twh = twh(i_hvdc), twh(i_curt)
    ens_mwh = round(float(np.sum(x[i_ens])) * 1000.0, 1)
    vre_used_twh = round(float(np.sum(vre_avail - x[i_curt])) / 1000.0, 3)
    demand_twh = round(float(np.sum(demand)) / 1000.0, 3)

    # CO2 intensity (gCO2/kWh): coal 820, ccgt 380, ocgt 540, hvdc 420
    co2_mt = coal_twh * 0.820 + ccgt_twh * 0.380 + ocgt_twh * 0.540 + hvdc_twh * 0.420
    co2_g_kwh = round((co2_mt * 1e6) / max(1e-6, demand_twh * 1e3), 1)

    bess_dis_gwh = float(np.sum(x[i_bd]))
    phes_dis_gwh = float(np.sum(x[i_pd]))
    bess_cycles = round(bess_dis_gwh / max(1e-6, bess_e), 1)
    phes_cycles = round(phes_dis_gwh / max(1e-6, phes_e), 1)
    bess_arb_b_yen = round(float(np.sum(lmp * (x[i_bd] - x[i_bc]))) / 1e3, 2)  # GWh * ¥/kWh = M¥ -> /1e3 = B¥
    phes_arb_b_yen = round(float(np.sum(lmp * (x[i_pd] - x[i_pc]))) / 1e3, 2)

    # Monthly summary (compact)
    monthly = []
    if T == 8760:
        cur = 0
        for m, mh in enumerate(HOURS_PER_MONTH, 1):
            sl = slice(cur, cur + mh)
            monthly.append({
                "month": m,
                "demand_twh": round(float(np.sum(demand[sl])) / 1000.0, 2),
                "vre_twh": round(float(np.sum(vre_avail[sl] - x[i_curt][sl])) / 1000.0, 2),
                "curtail_twh": round(float(np.sum(x[i_curt][sl])) / 1000.0, 3),
                "avg_lmp_jpy_kwh": round(float(np.mean(lmp[sl])), 2),
            })
            cur += mh

    return {
        "scenario_id": scenario_id,
        "label": str(cfg["label"]),
        "hours": T,
        "variables": N_VARS,
        "constraints": 3 * T,
        "solve_s": solve_s,
        "max_balance_residual_gw": round(residual_max, 9),
        "demand_twh": demand_twh,
        "generation_twh": {
            "nuclear": nuc_twh,
            "vre_used": vre_used_twh,
            "coal": coal_twh,
            "ccgt": ccgt_twh,
            "ocgt": ocgt_twh,
            "hvdc_import": hvdc_twh,
        },
        "curtailment_twh": curt_twh,
        "curtailment_hours": int(np.sum(x[i_curt] > 1e-3)),
        "zero_price_hours": int(np.sum(lmp < 0.05)),
        "unserved_mwh": ens_mwh,
        "avg_lmp_jpy_kwh": round(float(np.mean(lmp)), 2),
        "p95_lmp_jpy_kwh": round(float(np.percentile(lmp, 95)), 2),
        "max_lmp_jpy_kwh": round(float(np.max(lmp)), 2),
        "co2_intensity_g_kwh": co2_g_kwh,
        "storage": {
            "bess_cycles_per_yr": bess_cycles,
            "bess_arbitrage_b_jpy": bess_arb_b_yen,
            "phes_cycles_per_yr": phes_cycles,
            "phes_arbitrage_b_jpy": phes_arb_b_yen,
        },
        "monthly": monthly,
    }


def main() -> int:
    t0 = time.monotonic()
    with urgent_compute_claim("GridAtlas", ttl_min=15, reason="HiGHS 8760h grid dispatch"):
        profiles = generate_profiles(8760)
        results = [solve_dispatch(sid, cfg, profiles, n_hours=8760) for sid, cfg in SCENARIOS.items()]
    total_s = round(time.monotonic() - t0, 2)

    report = {
        "schema_version": "1.0",
        "solver": "SciPy HiGHS LP (method='highs')",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total_elapsed_s": total_s,
        "note": "Illustrative East Japan 50 Hz stylized hourly dispatch optimized with exact cyclic storage & dual LMP shadow prices.",
        "scenarios": results,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_MD.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    md = [
        "# GridAtlas — 8,760-Hour Optimal Grid Dispatch (`HiGHS` LP)",
        "",
        f"> {report['note']}",
        "",
        f"_Generated {report['generated_at']} · 4 × `113,880`-variable LPs solved in **{total_s}s**._",
        "",
        "| Scenario | Demand (TWh) | Curtail (TWh) | Zero-¥ hrs | Avg / p95 LMP (¥/kWh) | CO₂ (g/kWh) | BESS cyc | Unserved (MWh) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for r in results:
        md.append(
            f"| `{r['scenario_id']}` | {r['demand_twh']:.1f} | {r['curtailment_twh']:.2f} | "
            f"{r['zero_price_hours']} | {r['avg_lmp_jpy_kwh']:.2f} / {r['p95_lmp_jpy_kwh']:.2f} | "
            f"{r['co2_intensity_g_kwh']:.0f} | {r['storage']['bess_cycles_per_yr']:.1f} | {r['unserved_mwh']:.1f} |"
        )
    md.append("")
    OUT_MD.write_text("\n".join(md), encoding="utf-8")
    print(f"Wrote {OUT_JSON} and {OUT_MD} ({total_s}s)")
    for r in results:
        print(f"  {r['scenario_id']:26s} solve={r['solve_s']:.2f}s res={r['max_balance_residual_gw']:.2e} curt={r['curtailment_twh']}TWh co2={r['co2_intensity_g_kwh']}g/kWh lmp={r['avg_lmp_jpy_kwh']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
