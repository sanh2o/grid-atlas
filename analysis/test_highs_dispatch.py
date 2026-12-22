"""Tests for GridAtlas HiGHS 8,760-hour optimal grid dispatch solver."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from highs_dispatch_8760 import SCENARIOS, generate_profiles, solve_dispatch  # noqa: E402


def test_week_dispatch_exact_balance_and_monotonicity() -> None:
    prof = generate_profiles(168)
    base = solve_dispatch("baseline_2026", SCENARIOS["baseline_2026"], prof, n_hours=168)
    hvre = solve_dispatch("high_vre_60pct", SCENARIOS["high_vre_60pct"], prof, n_hours=168)
    assert base["max_balance_residual_gw"] < 1e-5
    assert hvre["max_balance_residual_gw"] < 1e-5
    assert base["avg_lmp_jpy_kwh"] >= 0.0
    assert hvre["curtailment_twh"] >= base["curtailment_twh"]
    assert hvre["co2_intensity_g_kwh"] <= base["co2_intensity_g_kwh"]
