import type {
  BlackStartStep,
  FrequencySimConfig,
  FrequencySimResult,
  FrequencyTracePoint,
} from '../types/grid';

export const FREQUENCY_PRESETS: FrequencySimConfig[] = [
  {
    id: 'conventional_evening',
    name: 'Conventional Evening (High Inertia)',
    disturbanceMw: 2200,
    totalSystemLoadMw: 45000,
    renewableSharePct: 20,
    bessFfrMw: 400,
    v2gFfrMw: 0,
    syncCondenserGws: 0,
    uflsEnabled: true,
    governorDroopPct: 5,
    durationSec: 25,
  },
  {
    id: 'sunny_low_inertia_collapse',
    name: 'Sunny Low-Inertia Collapse',
    disturbanceMw: 3300,
    totalSystemLoadMw: 28000,
    renewableSharePct: 84,
    bessFfrMw: 0,
    v2gFfrMw: 0,
    syncCondenserGws: 0,
    uflsEnabled: false,
    governorDroopPct: 5,
    durationSec: 25,
  },
  {
    id: 'v2g_bess_saved_nadir',
    name: 'V2G + BESS Saved Nadir',
    disturbanceMw: 3300,
    totalSystemLoadMw: 28000,
    renewableSharePct: 84,
    bessFfrMw: 1600,
    v2gFfrMw: 2200,
    syncCondenserGws: 20,
    uflsEnabled: true,
    governorDroopPct: 5,
    durationSec: 25,
  },
  {
    id: 'earthquake_ufls_save',
    name: 'M7.1 Quake + UFLS Defense',
    disturbanceMw: 4400,
    totalSystemLoadMw: 44000,
    renewableSharePct: 48,
    bessFfrMw: 800,
    v2gFfrMw: 400,
    syncCondenserGws: 8,
    uflsEnabled: true,
    governorDroopPct: 5,
    durationSec: 25,
  },
];

export const BLACK_START_STEPS: BlackStartStep[] = [
  {
    step: 1,
    title: 'Dead-Bus Isolation & Breaker Open',
    subsystem: '500/275 kV Substations & Protection Relays',
    targetFreqHz: 0.0,
    targetVoltageKv: 0.0,
    phaseAngleDeg: 0,
    description:
      'Open all distribution feeders and generator circuit breakers so black-start units do not energize a dead short or unmanageable cold-load pickup.',
    hazardWarning:
      'Closing onto un-isolated city loads causes immediate overcurrent trip and magnetic inrush collapse.',
    physicsDetail:
      'Cold-load pickup (motors, refrigerators, HVAC compressors) draws 3×–5× steady-state current for 10–30 s.',
  },
  {
    step: 2,
    title: 'Hydro / Black-Start Crank (Diesel & Pumped Hydro)',
    subsystem: 'Gunma Kannagawa / Tamahara Pumped Hydro',
    targetFreqHz: 50.0,
    targetVoltageKv: 18.0,
    phaseAngleDeg: 0,
    description:
      'Station DC batteries and auxiliary diesels spin up reversible hydro governor oil pumps and exciter field flashing without external grid power.',
    hazardWarning:
      'Without DC station batteries, circuit breakers cannot trip and exciters cannot build terminal flux.',
    physicsDetail:
      'Isochronous governor mode holds f = 50.00 Hz while AVR ramps stator terminal voltage smoothly to 1.0 pu.',
  },
  {
    step: 3,
    title: '500 kV Crank Path & Shunt Reactor Compensation',
    subsystem: 'Gunma → Tokyo 500 kV Corridor & Shunt Reactors',
    targetFreqHz: 50.0,
    targetVoltageKv: 500.0,
    phaseAngleDeg: 4,
    description:
      'Energize lightly loaded 500 kV lines toward Chiba/Yokohama LNG stations while switching in Shunt Reactors to absorb line charging VARs.',
    hazardWarning:
      'Ferranti voltage rise on unloaded 500 kV cables/lines can exceed 1.15 pu and self-excite hydro generators!',
    physicsDetail:
      'Unloaded capacitance generates Q_c = ω·C·V²; shunt reactors consume Q_L = V²/(ω·L) to prevent overvoltage.',
  },
  {
    step: 4,
    title: 'Thermal Cranking & Synchroscope Phase Lock',
    subsystem: 'Tokyo Bay LNG CCGT & Synchroscope',
    targetFreqHz: 50.02,
    targetVoltageKv: 275.0,
    phaseAngleDeg: 3,
    description:
      'Use cranking power to start LNG boiler feed pumps and cooling water, then synchronize the incoming turbine when the synchroscope needle passes 12 o’clock (<5°).',
    hazardWarning:
      'Closing out-of-phase (>15°) creates violent electromagnetic torque ΔT ∝ sin(δ), capable of shearing the turbine shaft.',
    physicsDetail:
      'Synchroscope checks Δf < 0.05 Hz, ΔV < 2%, and phase angle δ within ±5° before permissive close.',
  },
  {
    step: 5,
    title: 'Staged City Feeder Pickup (66 → 6.6 kV)',
    subsystem: 'Tokyo Metro 275/66 kV & 6.6 kV Feeders',
    targetFreqHz: 49.95,
    targetVoltageKv: 66.0,
    phaseAngleDeg: 2,
    description:
      'Restore hospitals, rail traction, and water pumps first in 100–300 MW blocks, monitoring frequency dip and waiting 3 minutes between blocks.',
    hazardWarning:
      'Pickup blocks larger than 5% of online rotating capacity can drag frequency below 49.2 Hz and re-trigger UFLS.',
    physicsDetail:
      'Each block pickup creates step ΔP_e; online inertia H must arrest Δf while governors restore balance.',
  },
  {
    step: 6,
    title: 'Island Resynchronization & DER / V2G Reconnect',
    subsystem: 'Shin-Shinano HVDC & 6.6 kV Smart Inverters',
    targetFreqHz: 50.0,
    targetVoltageKv: 500.0,
    phaseAngleDeg: 0,
    description:
      'Tie restored islands together via synchro-check relays, wait 300 s for IEEE 1547 anti-islanding timers, then allow solar & V2G inverters to ramp smoothly.',
    hazardWarning:
      'Uncontrolled simultaneous rooftop/V2G reconnection causes sudden net-load drop and over-frequency trip.',
    physicsDetail:
      'Randomizing inverter soft-start ramp (10–20%/min) avoids secondary frequency overshoot above 50.3 Hz.',
  },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function simulateFrequencyEvent(
  config: FrequencySimConfig
): FrequencySimResult {
  const f0 = 50.0;
  const dt = 0.05;
  const durationSec = config.durationSec ?? 25;
  const totalLoad = Math.max(2000, config.totalSystemLoadMw);
  const renewableFrac = clamp(config.renewableSharePct / 100, 0, 0.97);
  const syncFrac = 1 - renewableFrac;

  // Synchronous inertia: typical H_sync = 5.0 s on synchronous MVA base
  const syncInertiaGws = (totalLoad * syncFrac * 5.0) / 1000;
  const totalInertiaGws = Math.max(3.5, syncInertiaGws + config.syncCondenserGws);
  const initialInertiaHSec = (totalInertiaGws * 1000) / totalLoad;

  // Swing constant: M = 2 * H_sys * S_base / f0  (MW * s / Hz)
  const M = (2 * totalInertiaGws * 1000) / f0;
  const D_mwPerHz = totalLoad * 0.025; // 2.5% load change per Hz (~1.25 pu)

  const droop = clamp((config.governorDroopPct ?? 5) / 100, 0.02, 0.12);
  const govGainMwPerHz = (totalLoad * syncFrac) / (f0 * droop);
  const govHeadroomMw = totalLoad * syncFrac * 0.18;
  const tauGov = 3.2; // turbine + governor lag (s)
  const tauFfr = 0.15; // 150 ms inverter fast frequency response

  // UFLS stages: 49.2 Hz (5%), 48.8 Hz (7%), 48.2 Hz (10%), 47.8 Hz (12%)
  const uflsThresholds = [
    { stage: 1, hz: 49.2, pct: 0.05 },
    { stage: 2, hz: 48.8, pct: 0.07 },
    { stage: 3, hz: 48.2, pct: 0.10 },
    { stage: 4, hz: 47.8, pct: 0.12 },
  ];
  const triggeredStages = new Set<number>();
  let uflsShedMw = 0;

  let freq = f0;
  let govMw = 0;
  let bessMw = 0;
  let v2gMw = 0;
  let blackoutTriggered = false;
  let blackoutTimeSec: number | null = null;

  let nadirHz = f0;
  let nadirTimeSec = 0;
  let maxRocofHzPerSec = 0;

  const trace: FrequencyTracePoint[] = [];
  const totalSteps = Math.round(durationSec / dt);

  for (let i = 0; i <= totalSteps; i++) {
    const t = Math.round(i * dt * 100) / 100;
    const faultActive = t >= 1.0;

    if (blackoutTriggered) {
      // Collapse trace cleanly after 47.5 Hz generator lockout
      freq = Math.max(0, freq - 4.5 * dt);
      trace.push({
        tSec: t,
        freqHz: Math.round(freq * 1000) / 1000,
        rocofHzPerSec: -4.5,
        mechPowerMw: 0,
        elecLoadMw: 0,
        bessPowerMw: 0,
        v2gPowerMw: 0,
        uflsShedMw: Math.round(uflsShedMw),
        powerImbalanceMw: 0,
      });
      continue;
    }

    // Check UFLS (latched once triggered)
    if (config.uflsEnabled && faultActive) {
      for (const st of uflsThresholds) {
        if (!triggeredStages.has(st.stage) && freq <= st.hz) {
          triggeredStages.add(st.stage);
          uflsShedMw += totalLoad * st.pct;
        }
      }
    }

    const df = freq - f0;

    // FFR targets: deadband 49.88 Hz, full ramp by 49.40 Hz (0.48 Hz span)
    const ffrActivation =
      faultActive && freq < 49.88
        ? clamp((49.88 - freq) / 0.48, 0, 1)
        : 0;
    const bessTarget = config.bessFfrMw * ffrActivation;
    const v2gTarget = config.v2gFfrMw * ffrActivation;

    // Governor target (only responds to under-frequency drop)
    const govTarget = faultActive
      ? clamp(-df * govGainMwPerHz, 0, govHeadroomMw)
      : 0;

    // Helper for RK4 derivative of [freq, govMw, bessMw, v2gMw]
    const deriv = (fCur: number, gCur: number, bCur: number, vCur: number) => {
      const trip = faultActive ? config.disturbanceMw : 0;
      const loadNow = totalLoad - uflsShedMw + D_mwPerHz * (fCur - f0);
      const genNow = totalLoad - trip + gCur + bCur + vCur;
      const imbalance = genNow - loadNow;
      const dfdt = imbalance / M;
      const dgdt = (govTarget - gCur) / tauGov;
      const dbdt = (bessTarget - bCur) / tauFfr;
      const dvdt = (v2gTarget - vCur) / tauFfr;
      return { dfdt, dgdt, dbdt, dvdt, imbalance, genNow, loadNow };
    };

    const k1 = deriv(freq, govMw, bessMw, v2gMw);

    if (freq < nadirHz) {
      nadirHz = freq;
      nadirTimeSec = t;
    }
    if (Math.abs(k1.dfdt) > Math.abs(maxRocofHzPerSec)) {
      maxRocofHzPerSec = k1.dfdt;
    }

    trace.push({
      tSec: t,
      freqHz: Math.round(freq * 1000) / 1000,
      rocofHzPerSec: Math.round(k1.dfdt * 1000) / 1000,
      mechPowerMw: Math.round(k1.genNow - bessMw - v2gMw),
      elecLoadMw: Math.round(k1.loadNow),
      bessPowerMw: Math.round(bessMw),
      v2gPowerMw: Math.round(v2gMw),
      uflsShedMw: Math.round(uflsShedMw),
      powerImbalanceMw: Math.round(k1.imbalance),
    });

    // Check 47.5 Hz generator lockout blackout threshold
    if (freq <= 47.5) {
      blackoutTriggered = true;
      blackoutTimeSec = t;
      nadirHz = Math.min(nadirHz, freq);
      continue;
    }

    // RK4 step
    const k2 = deriv(
      freq + 0.5 * dt * k1.dfdt,
      govMw + 0.5 * dt * k1.dgdt,
      bessMw + 0.5 * dt * k1.dbdt,
      v2gMw + 0.5 * dt * k1.dvdt
    );
    const k3 = deriv(
      freq + 0.5 * dt * k2.dfdt,
      govMw + 0.5 * dt * k2.dgdt,
      bessMw + 0.5 * dt * k2.dbdt,
      v2gMw + 0.5 * dt * k2.dvdt
    );
    const k4 = deriv(
      freq + dt * k3.dfdt,
      govMw + dt * k3.dgdt,
      bessMw + dt * k3.dbdt,
      v2gMw + dt * k3.dvdt
    );

    freq += (dt / 6) * (k1.dfdt + 2 * k2.dfdt + 2 * k3.dfdt + k4.dfdt);
    govMw += (dt / 6) * (k1.dgdt + 2 * k2.dgdt + 2 * k3.dgdt + k4.dgdt);
    bessMw += (dt / 6) * (k1.dbdt + 2 * k2.dbdt + 2 * k3.dbdt + k4.dbdt);
    v2gMw += (dt / 6) * (k1.dvdt + 2 * k2.dvdt + 2 * k3.dvdt + k4.dvdt);
  }

  const finalFreqHz = trace[trace.length - 1]?.freqHz ?? freq;
  const uflsStagesTriggered = Array.from(triggeredStages).sort((a, b) => a - b);

  let statusLevel: FrequencySimResult['statusLevel'] = 'stable';
  let verdict = `Frequency arrested at ${nadirHz.toFixed(2)} Hz with zero load shedding.`;

  if (blackoutTriggered) {
    statusLevel = 'blackout';
    verdict = `SYSTEM BLACKOUT at t=${blackoutTimeSec?.toFixed(2)}s: Frequency breached 47.5 Hz generator lockout (ROCOF ${maxRocofHzPerSec.toFixed(2)} Hz/s).`;
  } else if (uflsStagesTriggered.length > 0) {
    statusLevel = 'ufls_saved';
    verdict = `UFLS Stages [${uflsStagesTriggered.join(', ')}] shed ${Math.round(uflsShedMw)} MW to arrest nadir at ${nadirHz.toFixed(2)} Hz.`;
  } else if (nadirHz < 49.4) {
    statusLevel = 'stressed';
    verdict = `Frequency dipped to ${nadirHz.toFixed(2)} Hz (ROCOF ${maxRocofHzPerSec.toFixed(2)} Hz/s) and recovered via FFR & governor droop.`;
  }

  return {
    config,
    trace,
    initialInertiaHSec: Math.round(initialInertiaHSec * 100) / 100,
    totalInertiaGws: Math.round(totalInertiaGws * 10) / 10,
    nadirHz: Math.round(nadirHz * 1000) / 1000,
    nadirTimeSec: Math.round(nadirTimeSec * 100) / 100,
    maxRocofHzPerSec: Math.round(maxRocofHzPerSec * 1000) / 1000,
    finalFreqHz: Math.round(finalFreqHz * 1000) / 1000,
    totalUflsShedMw: Math.round(uflsShedMw),
    uflsStagesTriggered,
    blackoutTriggered,
    blackoutTimeSec,
    verdict,
    statusLevel,
  };
}
