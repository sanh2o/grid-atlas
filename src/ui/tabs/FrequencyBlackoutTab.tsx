import React, { useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Compass,
  Play,
  RotateCcw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  BLACK_START_STEPS,
  FREQUENCY_PRESETS,
  simulateFrequencyEvent,
} from '../../sim/frequencyBlackoutEngine';
import type { FrequencySimConfig, FrequencyTracePoint } from '../../types/grid';

export const FrequencyBlackoutTab: React.FC = () => {
  const [config, setConfig] = useState<FrequencySimConfig>(() => ({
    ...FREQUENCY_PRESETS[1],
  }));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activeBlackStartStep, setActiveBlackStartStep] = useState<number>(4);
  const [synchroAngleDeg, setSynchroAngleDeg] = useState<number>(38);
  const [synchroSpinning, setSynchroSpinning] = useState<boolean>(true);
  const [breakerAttemptMsg, setBreakerAttemptMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const simResult = useMemo(() => simulateFrequencyEvent(config), [config]);

  // Synchroscope live phase slip animation
  useEffect(() => {
    if (!synchroSpinning) return;
    const stepObj = BLACK_START_STEPS[activeBlackStartStep - 1];
    // Speed proportional to frequency slip (steps 1-2 dead/cranking, step 4 slow slip for manual sync)
    const degPerTick = stepObj.step === 4 ? 3.2 : stepObj.step >= 3 ? 1.8 : 0.4;
    const id = window.setInterval(() => {
      setSynchroAngleDeg((prev) => (prev + degPerTick) % 360);
    }, 45);
    return () => window.clearInterval(id);
  }, [synchroSpinning, activeBlackStartStep]);

  const applyPreset = (preset: FrequencySimConfig) => {
    setConfig({ ...preset });
    setHoveredIdx(null);
  };

  // D3 Oscilloscope 1: Frequency (Hz)
  const oscW = 660;
  const oscH = 270;
  const oscPad = { top: 18, right: 24, bottom: 32, left: 54 };

  const duration = simResult.trace[simResult.trace.length - 1]?.tSec ?? 25;
  const freqX = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, duration])
        .range([oscPad.left, oscW - oscPad.right]),
    [duration]
  );
  const freqY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([47.0, 50.5])
        .range([oscH - oscPad.bottom, oscPad.top]),
    []
  );

  const freqPath = useMemo(() => {
    const gen = d3
      .line<FrequencyTracePoint>()
      .x((d) => freqX(d.tSec))
      .y((d) => freqY(Math.max(47.0, Math.min(50.5, d.freqHz))));
    return gen(simResult.trace) ?? '';
  }, [simResult.trace, freqX, freqY]);

  // D3 Oscilloscope 2: ROCOF (Hz/s) + Power Balance (MW)
  const balW = 660;
  const balH = 270;
  const balPad = { top: 18, right: 54, bottom: 32, left: 56 };

  const maxPowerScale = useMemo(() => {
    const maxImb = d3.max(simResult.trace, (d) =>
      Math.max(
        Math.abs(d.powerImbalanceMw),
        d.bessPowerMw + d.v2gPowerMw + d.uflsShedMw,
        config.disturbanceMw
      )
    );
    return Math.max(3000, (maxImb ?? 4000) * 1.15);
  }, [simResult.trace, config.disturbanceMw]);

  const powY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-maxPowerScale, maxPowerScale])
        .range([balH - balPad.bottom, balPad.top]),
    [maxPowerScale]
  );

  const rocofExtent = useMemo(() => {
    const maxAbs = Math.max(1.2, Math.abs(simResult.maxRocofHzPerSec) * 1.15);
    return maxAbs;
  }, [simResult.maxRocofHzPerSec]);

  const rocofY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-rocofExtent, rocofExtent])
        .range([balH - balPad.bottom, balPad.top]),
    [rocofExtent]
  );

  const ffrPath = useMemo(() => {
    const gen = d3
      .line<FrequencyTracePoint>()
      .x((d) => freqX(d.tSec))
      .y((d) => powY(d.bessPowerMw + d.v2gPowerMw));
    return gen(simResult.trace) ?? '';
  }, [simResult.trace, freqX, powY]);

  const uflsPath = useMemo(() => {
    const gen = d3
      .line<FrequencyTracePoint>()
      .x((d) => freqX(d.tSec))
      .y((d) => powY(d.uflsShedMw));
    return gen(simResult.trace) ?? '';
  }, [simResult.trace, freqX, powY]);

  const imbPath = useMemo(() => {
    const gen = d3
      .line<FrequencyTracePoint>()
      .x((d) => freqX(d.tSec))
      .y((d) => powY(d.powerImbalanceMw));
    return gen(simResult.trace) ?? '';
  }, [simResult.trace, freqX, powY]);

  const rocofPath = useMemo(() => {
    const gen = d3
      .line<FrequencyTracePoint>()
      .x((d) => freqX(d.tSec))
      .y((d) => rocofY(d.rocofHzPerSec));
    return gen(simResult.trace) ?? '';
  }, [simResult.trace, freqX, rocofY]);

  const currentStepObj = BLACK_START_STEPS[activeBlackStartStep - 1];
  const signedPhaseDeg = synchroAngleDeg > 180 ? synchroAngleDeg - 360 : synchroAngleDeg;
  const inSyncWindow = Math.abs(signedPhaseDeg) <= 10;

  const handleCloseBreaker = () => {
    if (currentStepObj.step < 3) {
      setBreakerAttemptMsg({
        ok: true,
        text: `Step ${currentStepObj.step} permissive OK: Dead-bus & cranking checks passed.`,
      });
      return;
    }
    if (inSyncWindow) {
      setSynchroSpinning(false);
      setBreakerAttemptMsg({
        ok: true,
        text: `SYNCHRONIZED! Breaker closed at δ = ${signedPhaseDeg.toFixed(1)}° (< ±10° limit). Zero shaft shock!`,
      });
    } else {
      setBreakerAttemptMsg({
        ok: false,
        text: `OUT-OF-PHASE TRIP! Closing at δ = ${signedPhaseDeg.toFixed(1)}° creates ΔT ∝ sin(δ) shaft torque spike! Wait for 12 o'clock.`,
      });
    }
  };

  // Rotor animation speed class based on inertia & blackout
  const synchronousSharePct = Math.max(0, 100 - config.renewableSharePct);
  const rotorDurationSec = simResult.blackoutTriggered
    ? 0
    : Math.max(1.2, 6.5 - synchronousSharePct * 0.045);

  const hoverPt = hoveredIdx !== null ? simResult.trace[hoveredIdx] : null;

  return (
    <div className="lab-page">
      <div className="lab-header">
        <div>
          <div className="lab-eyebrow">Chapter 1 &amp; 4 · Swing Equation, Inertia &amp; Black Start</div>
          <h1 className="lab-title">50 Hz Frequency Stability, ROCOF &amp; Blackout Lab</h1>
          <p className="lab-subtitle">
            Simulate the East Japan 50 Hz Swing Equation (2H·df/dt = P_m − P_e − D·Δf) at 0.05 s
            resolution. Test how inverter-heavy midday grids collapse to 47.5 Hz without Fast
            Frequency Response, and how BESS + V2G arrest the nadir.
          </p>
        </div>

        {/* 4 Preset Buttons */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {FREQUENCY_PRESETS.map((preset) => {
            const isSelected = config.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`btn ${
                  isSelected
                    ? preset.id === 'sunny_low_inertia_collapse'
                      ? 'btn--danger'
                      : 'btn--primary'
                    : ''
                }`}
                onClick={() => applyPreset(preset)}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={`callout-banner ${
          simResult.blackoutTriggered
            ? 'callout-banner--danger'
            : simResult.statusLevel === 'ufls_saved'
            ? 'callout-banner--warn'
            : 'callout-banner--ok'
        }`}
      >
        {simResult.blackoutTriggered ? (
          <AlertOctagon size={20} color="#EF4444" style={{ flexShrink: 0, marginTop: 1 }} />
        ) : (
          <CheckCircle2 size={20} color="var(--sage)" style={{ flexShrink: 0, marginTop: 1 }} />
        )}
        <div>
          <strong>
            {simResult.blackoutTriggered
              ? `BLACKOUT TRIGGERED (${simResult.blackoutTimeSec?.toFixed(2)} s)`
              : simResult.statusLevel === 'ufls_saved'
              ? 'SAVED BY UNDER-FREQUENCY LOAD SHEDDING (UFLS)'
              : 'FREQUENCY ARRESTED SAFELY'}
            :
          </strong>{' '}
          {simResult.verdict}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Frequency Nadir</div>
          <div
            className={`kpi-value ${
              simResult.blackoutTriggered
                ? 'kpi-value--danger'
                : simResult.nadirHz < 49.2
                ? 'kpi-value--ochre'
                : 'kpi-value--teal'
            }`}
          >
            {simResult.nadirHz.toFixed(2)} Hz
          </div>
          <div className="kpi-delta">at t = {simResult.nadirTimeSec.toFixed(2)} s</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Max ROCOF (df/dt)</div>
          <div
            className={`kpi-value ${
              Math.abs(simResult.maxRocofHzPerSec) > 0.8 ? 'kpi-value--terracotta' : ''
            }`}
          >
            {simResult.maxRocofHzPerSec.toFixed(2)} Hz/s
          </div>
          <div className="kpi-delta">t=0+ initial slope</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">System Inertia</div>
          <div className="kpi-value">{simResult.totalInertiaGws.toFixed(1)} GW·s</div>
          <div className="kpi-delta">H_sys = {simResult.initialInertiaHSec.toFixed(2)} s</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">UFLS Shedding</div>
          <div
            className={`kpi-value ${
              simResult.totalUflsShedMw > 0 ? 'kpi-value--ochre' : 'kpi-value--sage'
            }`}
          >
            {simResult.totalUflsShedMw.toLocaleString()} MW
          </div>
          <div className="kpi-delta">
            {simResult.uflsStagesTriggered.length > 0
              ? `Stages tripped: ${simResult.uflsStagesTriggered.join(', ')}`
              : 'No UFLS stage triggered'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Final Frequency</div>
          <div className="kpi-value">
            {simResult.blackoutTriggered ? '0.00 Hz' : `${simResult.finalFreqHz.toFixed(2)} Hz`}
          </div>
          <div className="kpi-delta">
            {simResult.blackoutTriggered ? 'All generators locked out <47.5 Hz' : 'Settled post-event'}
          </div>
        </div>
      </div>

      {/* Controls Sidebar + Dual Oscilloscopes */}
      <div className="grid-sidebar-main">
        {/* Interactive Sliders */}
        <div className="editorial-card" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="editorial-card-header" style={{ marginBottom: 4 }}>
            <h2 className="editorial-card-title">Event &amp; Inertia Parameters</h2>
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Disturbance Trip (ΔP)</span>
              <span className="control-val">{config.disturbanceMw} MW</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={500}
              max={6000}
              step={100}
              value={config.disturbanceMw}
              onChange={(e) =>
                setConfig((c) => ({ ...c, id: undefined, disturbanceMw: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Inverter Renewable Share</span>
              <span className="control-val">{config.renewableSharePct}%</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={95}
              step={2}
              value={config.renewableSharePct}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  id: undefined,
                  renewableSharePct: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Grid BESS FFR (150 ms)</span>
              <span className="control-val">{config.bessFfrMw} MW</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={3000}
              step={100}
              value={config.bessFfrMw}
              onChange={(e) =>
                setConfig((c) => ({ ...c, id: undefined, bessFfrMw: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>V2G Fleet FFR (150 ms)</span>
              <span className="control-val">{config.v2gFfrMw} MW</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={3500}
              step={100}
              value={config.v2gFfrMw}
              onChange={(e) =>
                setConfig((c) => ({ ...c, id: undefined, v2gFfrMw: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Synchronous Condensers</span>
              <span className="control-val">{config.syncCondenserGws} GW·s</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={40}
              step={2}
              value={config.syncCondenserGws}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  id: undefined,
                  syncCondenserGws: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>System Load Base</span>
              <span className="control-val">{(config.totalSystemLoadMw / 1000).toFixed(0)} GW</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={20000}
              max={60000}
              step={1000}
              value={config.totalSystemLoadMw}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  id: undefined,
                  totalSystemLoadMw: Number(e.target.value),
                }))
              }
            />
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 10px',
              background: 'var(--bg-secondary)',
              borderRadius: 6,
              border: '1px solid var(--border-hairline)',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <span>UFLS Relays (49.2 / 48.8 / 48.2 Hz)</span>
            <input
              type="checkbox"
              checked={config.uflsEnabled}
              onChange={(e) =>
                setConfig((c) => ({ ...c, id: undefined, uflsEnabled: e.target.checked }))
              }
            />
          </label>

          <div className="formula-box">
            2H · (df/dt)/f₀ = (P_m − P_e − D·Δf) / S_base
          </div>
        </div>

        {/* Dual Oscilloscope Stack */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Oscilloscope 1: Frequency Trace */}
          <div className="editorial-card">
            <div className="editorial-card-header">
              <div>
                <h2 className="editorial-card-title">
                  Oscilloscope A — System Frequency (50.00 Hz Nominal) &amp; UFLS Thresholds
                </h2>
                <div className="editorial-card-meta">
                  Protection bands: 49.2 Hz (UFLS Stg 1), 48.8 Hz (Stg 2), 48.2 Hz (Stg 3/4), 47.5 Hz (Turbine Lockout)
                </div>
              </div>
              {hoverPt && (
                <span className="font-mono" style={{ fontSize: 11.5, color: 'var(--teal)' }}>
                  t={hoverPt.tSec.toFixed(2)}s · {hoverPt.freqHz.toFixed(3)} Hz · df/dt=
                  {hoverPt.rocofHzPerSec.toFixed(2)}
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${oscW} ${oscH}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Lockout Zone <47.5 Hz */}
              <rect
                x={oscPad.left}
                y={freqY(47.5)}
                width={oscW - oscPad.left - oscPad.right}
                height={oscH - oscPad.bottom - freqY(47.5)}
                fill="rgba(239, 68, 68, 0.14)"
              />

              {/* Threshold Lines */}
              {[
                { hz: 50.0, label: '50.0 Hz Nominal', color: '#1A6B6D', dash: '2 2' },
                { hz: 49.2, label: '49.2 Hz UFLS 1', color: '#D97706', dash: '5 3' },
                { hz: 48.8, label: '48.8 Hz UFLS 2', color: '#EA580C', dash: '5 3' },
                { hz: 48.2, label: '48.2 Hz UFLS 3/4', color: '#C0553A', dash: '5 3' },
                { hz: 47.5, label: '47.5 Hz BLACKOUT', color: '#EF4444', dash: 'none' },
              ].map((band) => {
                const y = freqY(band.hz);
                return (
                  <g key={band.hz}>
                    <line
                      x1={oscPad.left}
                      x2={oscW - oscPad.right}
                      y1={y}
                      y2={y}
                      stroke={band.color}
                      strokeWidth={band.hz === 47.5 ? 1.8 : 1.1}
                      strokeDasharray={band.dash === 'none' ? undefined : band.dash}
                    />
                    <text
                      x={oscPad.left - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize={10}
                      fontFamily="var(--font-mono)"
                      fill={band.color}
                      fontWeight={band.hz === 47.5 ? 700 : 500}
                    >
                      {band.hz.toFixed(1)}
                    </text>
                    <text
                      x={oscW - oscPad.right - 4}
                      y={y - 3}
                      textAnchor="end"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill={band.color}
                    >
                      {band.label}
                    </text>
                  </g>
                );
              })}

              {/* Frequency Trace */}
              <path
                d={freqPath}
                fill="none"
                stroke={simResult.blackoutTriggered ? '#EF4444' : '#0288D1'}
                strokeWidth={2.8}
              />

              {/* X-axis ticks */}
              {[0, 5, 10, 15, 20, 25].map((sec) => {
                if (sec > duration) return null;
                return (
                  <text
                    key={sec}
                    x={freqX(sec)}
                    y={oscH - 10}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    {sec}s
                  </text>
                );
              })}

              {/* Scrub crosshair */}
              {hoverPt && (
                <g>
                  <line
                    x1={freqX(hoverPt.tSec)}
                    x2={freqX(hoverPt.tSec)}
                    y1={oscPad.top}
                    y2={oscH - oscPad.bottom}
                    stroke="var(--masthead)"
                    strokeWidth={1.2}
                  />
                  <circle
                    cx={freqX(hoverPt.tSec)}
                    cy={freqY(Math.max(47.0, Math.min(50.5, hoverPt.freqHz)))}
                    r={4.5}
                    fill={simResult.blackoutTriggered ? '#EF4444' : '#0288D1'}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                </g>
              )}

              {/* Invisible scrub bars */}
              {simResult.trace.map((pt, i) =>
                i % 3 === 0 ? (
                  <rect
                    key={i}
                    x={freqX(pt.tSec) - 4}
                    y={oscPad.top}
                    width={8}
                    height={oscH - oscPad.top - oscPad.bottom}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(i)}
                  />
                ) : null
              )}
            </svg>
          </div>

          {/* Oscilloscope 2: ROCOF & Power Balance */}
          <div className="editorial-card">
            <div className="editorial-card-header">
              <div>
                <h2 className="editorial-card-title">
                  Oscilloscope B — ROCOF (Hz/s) &amp; Fast Response Power Injection (MW)
                </h2>
                <div className="editorial-card-meta">
                  Green = BESS+V2G FFR (150 ms) · Amber = UFLS Load Shed · Red = Power Imbalance · Purple Dashed = ROCOF
                </div>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${balW} ${balH}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            >
              {/* Zero Line */}
              <line
                x1={balPad.left}
                x2={balW - balPad.right}
                y1={powY(0)}
                y2={powY(0)}
                stroke="var(--ink-secondary)"
                strokeDasharray="3 3"
              />

              {/* Left MW ticks */}
              {[-maxPowerScale * 0.7, 0, maxPowerScale * 0.7].map((mw, idx) => (
                <text
                  key={idx}
                  x={balPad.left - 6}
                  y={powY(mw) + 3.5}
                  textAnchor="end"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {Math.round(mw)}MW
                </text>
              ))}

              {/* Right ROCOF ticks */}
              {[-rocofExtent * 0.7, 0, rocofExtent * 0.7].map((r, idx) => (
                <text
                  key={idx}
                  x={balW - balPad.right + 6}
                  y={rocofY(r) + 3.5}
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                  fill="var(--v-reactive)"
                >
                  {r.toFixed(1)}Hz/s
                </text>
              ))}

              <path d={imbPath} fill="none" stroke="var(--terracotta)" strokeWidth={1.8} />
              <path d={ffrPath} fill="none" stroke="var(--v-reverse)" strokeWidth={2.2} />
              <path d={uflsPath} fill="none" stroke="var(--v-curtail)" strokeWidth={2} />
              <path
                d={rocofPath}
                fill="none"
                stroke="var(--v-reactive)"
                strokeWidth={1.7}
                strokeDasharray="4 3"
              />

              {[0, 5, 10, 15, 20, 25].map((sec) => {
                if (sec > duration) return null;
                return (
                  <text
                    key={sec}
                    x={freqX(sec)}
                    y={balH - 10}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    {sec}s
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Row: Inertia Flywheel Visualizer + 6-Step Black Start & Synchroscope */}
      <div className="grid-2col">
        {/* Synchronous Inertia Flywheel vs Inverter Grid */}
        <div className="editorial-card">
          <div className="editorial-card-header">
            <div>
              <h2 className="editorial-card-title">
                Synchronous Inertia Flywheel vs. Inverter-Dominated Grid
              </h2>
              <div className="editorial-card-meta">
                Physical rotating steel vs. Grid-Following (GFL) &amp; Grid-Forming (GFM) electronics
              </div>
            </div>
            <span className="badge badge--info">
              {synchronousSharePct}% Sync · {config.renewableSharePct}% IBR
            </span>
          </div>

          <svg viewBox="0 0 560 220" style={{ width: '100%', height: 'auto', display: 'block' }}>
            {/* Left Side: Rotating Turbine-Generator Flywheel */}
            <rect
              x={10}
              y={10}
              width={255}
              height={200}
              rx={8}
              fill="var(--bg-secondary)"
              stroke="var(--border-strong)"
            />
            <text x={24} y={32} fontSize={12} fontWeight={700} fill="var(--ink-primary)">
              Synchronous Rotor ({synchronousSharePct}% + {config.syncCondenserGws} GW·s)
            </text>
            <g transform="translate(135, 115)">
              <circle
                cx={0}
                cy={0}
                r={56}
                fill="none"
                stroke={simResult.blackoutTriggered ? '#EF4444' : 'var(--teal)'}
                strokeWidth={8}
                strokeDasharray="18 6"
                style={{
                  animation:
                    rotorDurationSec > 0
                      ? `spinSlow ${rotorDurationSec}s linear infinite`
                      : 'none',
                }}
              />
              <circle cx={0} cy={0} r={34} fill="var(--masthead)" />
              <line
                x1={-34}
                x2={34}
                y1={0}
                y2={0}
                stroke="#F59E0B"
                strokeWidth={4}
                style={{
                  animation:
                    rotorDurationSec > 0
                      ? `spinSlow ${rotorDurationSec}s linear infinite`
                      : 'none',
                }}
              />
              <text
                x={0}
                y={4}
                textAnchor="middle"
                fontSize={11}
                fontFamily="var(--font-mono)"
                fontWeight={700}
                fill="#FFFFFF"
              >
                {simResult.blackoutTriggered ? 'TRIPPED' : `${simResult.nadirHz.toFixed(1)}Hz`}
              </text>
            </g>
            <text x={24} y={196} fontSize={10.5} fill="var(--ink-secondary)">
              Instant 0 ms magnetic coupling: E_k = H · S
            </text>

            {/* Right Side: Inverter Grid (Solar / BESS / V2G) */}
            <rect
              x={285}
              y={10}
              width={265}
              height={200}
              rx={8}
              fill="var(--bg-secondary)"
              stroke="var(--border-strong)"
            />
            <text x={299} y={32} fontSize={12} fontWeight={700} fill="var(--ink-primary)">
              Inverter Fleet ({config.renewableSharePct}% IBR)
            </text>

            {/* IGBT Block */}
            <rect
              x={315}
              y={56}
              width={205}
              height={68}
              rx={6}
              fill="#232C32"
              stroke="var(--v-hvdc)"
              strokeWidth={1.5}
            />
            <text
              x={417}
              y={78}
              textAnchor="middle"
              fontSize={11}
              fontFamily="var(--font-mono)"
              fill="#7DD3FC"
            >
              IGBT + PLL / GFM Controller
            </text>
            <text
              x={417}
              y={96}
              textAnchor="middle"
              fontSize={10.5}
              fontFamily="var(--font-mono)"
              fill="#FFFFFF"
            >
              FFR Ready: {config.bessFfrMw + config.v2gFfrMw} MW @ 150ms
            </text>
            <text
              x={417}
              y={114}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="var(--font-mono)"
              fill={config.bessFfrMw + config.v2gFfrMw > 0 ? '#6EE7B7' : '#FCA5A5'}
            >
              {config.bessFfrMw + config.v2gFfrMw > 0
                ? 'SYNTHETIC DROOP ACTIVE'
                : 'ZERO INERTIA (GFL ONLY)'}
            </text>

            {/* Waveform */}
            <path
              d="M 315 162 Q 340 134, 365 162 T 415 162 T 465 162 T 515 162"
              fill="none"
              stroke={config.bessFfrMw + config.v2gFfrMw > 0 ? '#00C853' : '#F59E0B'}
              strokeWidth={2.5}
              className="flow-particle"
            />
            <text x={299} y={196} fontSize={10.5} fill="var(--ink-secondary)">
              Requires 150 ms FFR or Grid-Forming firmware
            </text>
          </svg>
        </div>

        {/* 6-Step Black Start Restoration Lab + Live Synchroscope */}
        <div className="editorial-card">
          <div className="editorial-card-header">
            <div>
              <h2 className="editorial-card-title">
                6-Step Black-Start Restoration &amp; Synchroscope Dial
              </h2>
              <div className="editorial-card-meta">
                Step through how East Japan rebuilds 50 Hz from total blackout without out-of-phase damage
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSynchroSpinning((s) => !s);
                  setBreakerAttemptMsg(null);
                }}
              >
                <Play size={13} />
                {synchroSpinning ? 'Pause Dial' : 'Resume Dial'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setActiveBlackStartStep(1);
                  setSynchroSpinning(true);
                  setBreakerAttemptMsg(null);
                }}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>
          </div>

          {/* 6 Step Selector Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5, marginBottom: 12 }}>
            {BLACK_START_STEPS.map((st) => (
              <button
                key={st.step}
                type="button"
                className={`segmented-btn ${activeBlackStartStep === st.step ? 'is-active' : ''}`}
                style={{
                  border: '1px solid var(--border-hairline)',
                  padding: '6px 4px',
                  fontSize: 11,
                }}
                onClick={() => {
                  setActiveBlackStartStep(st.step);
                  setBreakerAttemptMsg(null);
                }}
              >
                Step {st.step}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '175px 1fr', gap: 14, alignItems: 'center' }}>
            {/* Live Synchroscope SVG Dial */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <svg viewBox="0 0 160 160" style={{ width: 156, height: 156 }}>
                <circle cx={80} cy={80} r={72} fill="#232C32" stroke="#B8B2A4" strokeWidth={3} />
                {/* Permissive ±10 deg arc around 12 o'clock */}
                <path
                  d="M 68 18 A 62 62 0 0 1 92 18"
                  fill="none"
                  stroke="#00C853"
                  strokeWidth={6}
                />
                <text x={80} y={32} textAnchor="middle" fontSize={8.5} fill="#6EE7B7" fontFamily="var(--font-mono)">
                  SYNC 0°
                </text>
                <text x={28} y={84} fontSize={8.5} fill="#A7B4BE" fontFamily="var(--font-mono)">
                  SLOW
                </text>
                <text x={110} y={84} fontSize={8.5} fill="#A7B4BE" fontFamily="var(--font-mono)">
                  FAST
                </text>

                {/* Synchroscope Needle */}
                <g transform={`translate(80, 80) rotate(${synchroAngleDeg})`}>
                  <line
                    x1={0}
                    y1={14}
                    x2={0}
                    y2={-58}
                    stroke={inSyncWindow ? '#00C853' : '#F59E0B'}
                    strokeWidth={3.2}
                    strokeLinecap="round"
                  />
                  <polygon
                    points="-5,-48 5,-48 0,-62"
                    fill={inSyncWindow ? '#00C853' : '#F59E0B'}
                  />
                </g>
                <circle cx={80} cy={80} r={7} fill="#F2EFE8" />
                <text
                  x={80}
                  y={122}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontFamily="var(--font-mono)"
                  fontWeight={700}
                  fill={inSyncWindow ? '#6EE7B7' : '#FCD34D'}
                >
                  δ = {signedPhaseDeg >= 0 ? '+' : ''}
                  {signedPhaseDeg.toFixed(0)}°
                </text>
              </svg>

              <button
                type="button"
                className={`btn ${inSyncWindow ? 'btn--primary' : 'btn--danger'}`}
                style={{ width: '100%', justifyContent: 'center', fontSize: 11.5 }}
                onClick={handleCloseBreaker}
              >
                <Compass size={13} />
                Close Breaker
              </button>
            </div>

            {/* Step Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 16 }}>
                  {currentStepObj.step}. {currentStepObj.title}
                </strong>
                <span className="badge badge--info">
                  {currentStepObj.targetFreqHz.toFixed(2)} Hz · {currentStepObj.targetVoltageKv} kV
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--teal)', fontWeight: 600 }}>
                <Activity size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {currentStepObj.subsystem}
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-primary)' }}>
                {currentStepObj.description}
              </p>
              <div
                style={{
                  fontSize: 11.5,
                  padding: '6px 9px',
                  borderRadius: 6,
                  background: 'rgba(192, 85, 58, 0.1)',
                  borderLeft: '3px solid var(--terracotta)',
                  color: 'var(--ink-primary)',
                }}
              >
                <ShieldAlert size={13} style={{ verticalAlign: 'middle', marginRight: 5, color: 'var(--terracotta)' }} />
                <strong>Hazard:</strong> {currentStepObj.hazardWarning}
              </div>
              <div className="formula-box" style={{ fontSize: 11 }}>
                <Zap size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {currentStepObj.physicsDetail}
              </div>

              {breakerAttemptMsg && (
                <div
                  className={`callout-banner ${
                    breakerAttemptMsg.ok ? 'callout-banner--ok' : 'callout-banner--danger'
                  }`}
                  style={{ padding: '7px 10px', fontSize: 12 }}
                >
                  {breakerAttemptMsg.text}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
