import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Radio,
  ShieldAlert,
  Sun,
  WifiOff,
  Zap,
} from 'lucide-react';
import { evaluateCommsRace } from '../../sim/commsLatencyEngine';
import {
  computeBalconyBreakerBlindness,
  simulateDistributionFeeder,
} from '../../sim/distributionV2gEngine';
import type {
  FeederNodeState,
  GlobalSimState,
  V2gSimResult,
} from '../../types/grid';

export interface V2gCommsTabProps {
  simState: GlobalSimState;
  setSimState: React.Dispatch<React.SetStateAction<GlobalSimState>>;
  feederSim: V2gSimResult;
}

export const V2gCommsTab: React.FC<V2gCommsTabProps> = ({
  simState,
  setSimState,
}) => {
  // Section A local feeder sliders (synced to simState for V2G, balcony solar, hour, Volt-VAR)
  const [rooftopSolarPct, setRooftopSolarPct] = useState<number>(65);
  const [phaseUnbalancePct, setPhaseUnbalancePct] = useState<number>(15);
  const [hoveredHouse, setHoveredHouse] = useState<{
    node: FeederNodeState;
    clientX: number;
    clientY: number;
  } | null>(null);

  // Balcony Breaker Blindness Lab controls
  const [branchLoadWatts, setBranchLoadWatts] = useState<number>(2600);
  const [balconySolarWatts, setBalconySolarWatts] = useState<number>(800);
  const [mcbRatingA, setMcbRatingA] = useState<number>(20);
  const [wireAmpacityA, setWireAmpacityA] = useState<number>(20);

  // Section C: Comms vs Grid Race controls
  const [distanceKm, setDistanceKm] = useState<number>(120);
  const [blackoutHours, setBlackoutHours] = useState<number>(0);
  const [jitterStress, setJitterStress] = useState<number>(1.0);
  const [selectedEventIdx, setSelectedEventIdx] = useState<number>(1); // 15ms Fault Clearing default
  const [raceRunTick, setRaceRunTick] = useState<number>(1);

  const localFeederSim = useMemo(
    () =>
      simulateDistributionFeeder({
        v2gPenetrationPct: simState.v2gPenetrationPct,
        pluginSolarPct: simState.pluginSolarPct,
        rooftopSolarPct,
        hourOfDay: simState.hourOfDay,
        phaseUnbalancePct,
        smartInverterVoltVar: simState.smartInverterVoltVar,
        inductionCooktopOn: simState.inductionCooktopOn,
        inductionPowerKw: simState.inductionPowerKw,
      }),
    [
      simState.v2gPenetrationPct,
      simState.pluginSolarPct,
      rooftopSolarPct,
      simState.hourOfDay,
      phaseUnbalancePct,
      simState.smartInverterVoltVar,
      simState.inductionCooktopOn,
      simState.inductionPowerKw,
    ]
  );

  const blindness = useMemo(
    () =>
      computeBalconyBreakerBlindness(
        branchLoadWatts,
        balconySolarWatts,
        mcbRatingA,
        wireAmpacityA,
        100
      ),
    [branchLoadWatts, balconySolarWatts, mcbRatingA, wireAmpacityA]
  );

  const commsResults = useMemo(
    () => evaluateCommsRace(distanceKm, blackoutHours, jitterStress),
    [distanceKm, blackoutHours, jitterStress]
  );

  const activeRace = commsResults[selectedEventIdx] ?? commsResults[0];

  // D3 Chart 1: 12-House Radial Voltage Profile (SVG 660x260)
  const vW = 660;
  const vH = 260;
  const vPad = { top: 20, right: 24, bottom: 38, left: 54 };
  const vX = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, 325])
        .range([vPad.left, vW - vPad.right]),
    []
  );
  const vY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([180, 222])
        .range([vH - vPad.bottom, vPad.top]),
    []
  );
  const voltagePath = useMemo(() => {
    const pts: Array<{ d: number; v: number }> = [
      { d: 0, v: 200 },
      ...localFeederSim.nodes.map((n) => ({ d: n.distanceM, v: n.voltageV })),
    ];
    const gen = d3
      .line<{ d: number; v: number }>()
      .x((p) => vX(p.d))
      .y((p) => vY(p.v));
    return gen(pts) ?? '';
  }, [localFeederSim.nodes, vX, vY]);

  // D3 Chart 2: Hardware CapEx Bar Chart (SVG 560x240)
  const capW = 560;
  const capH = 240;
  const capPad = { top: 18, right: 20, bottom: 52, left: 60 };
  const maxItemCost = useMemo(
    () =>
      Math.max(
        500,
        d3.max(localFeederSim.upgradeItems, (d) => d.perHomeCostUsd) ?? 500
      ),
    [localFeederSim.upgradeItems]
  );
  const capX = useMemo(
    () =>
      d3
        .scaleBand<string>()
        .domain(localFeederSim.upgradeItems.map((i) => i.id))
        .range([capPad.left, capW - capPad.right])
        .padding(0.25),
    [localFeederSim.upgradeItems]
  );
  const capY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, maxItemCost * 1.1])
        .range([capH - capPad.bottom, capPad.top]),
    [maxItemCost]
  );

  // D3 Chart 3: Log-Scale Latency Comparison (SVG 660x260)
  const logW = 660;
  const logH = 260;
  const logPad = { top: 20, right: 24, bottom: 34, left: 112 };
  const logX = useMemo(
    () =>
      d3
        .scaleLog()
        .domain([0.1, 1000000])
        .range([logPad.left, logW - logPad.right]),
    []
  );
  const logY = useMemo(
    () =>
      d3
        .scaleBand<string>()
        .domain(activeRace.scores.map((s) => s.channelName))
        .range([logPad.top, logH - logPad.bottom])
        .padding(0.28),
    [activeRace.scores]
  );

  const statusColor = (st: 'works_as_is' | 'needs_upgrade' | 'must_replace') =>
    st === 'works_as_is' ? '#4B7957' : st === 'needs_upgrade' ? '#B58129' : '#C0553A';

  return (
    <div className="lab-page">
      <div className="lab-header">
        <div>
          <div className="lab-eyebrow">Chapter 5–8 · Edge Distribution, V2G &amp; Telecom Physics</div>
          <h1 className="lab-title">V2G, Balcony Solar &amp; 6G-vs-Grid Physics Lab</h1>
          <p className="lab-subtitle">
            Explore what happens when millions of EVs and balcony panels push power backward through
            100/200 V feeders, why plug-in solar can overheat branch wiring without tripping the
            breaker, what upgrades 10,000 homes require, and why 6G cannot replace autonomous grid relays.
          </p>
        </div>
      </div>

      {/* SECTION A: DISTRIBUTION FEEDER PHYSICS SANDBOX */}
      <div className="editorial-card">
        <div className="editorial-card-header">
          <div>
            <div className="lab-eyebrow" style={{ marginBottom: 2 }}>Section A · 12-House 6.6 kV → 100/200 V Radial Feeder</div>
            <h2 className="editorial-card-title">Distribution Feeder Voltage, Transformer Thermal &amp; Breaker Blindness</h2>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${simState.smartInverterVoltVar ? 'btn--primary' : ''}`}
              onClick={() =>
                setSimState((s) => ({ ...s, smartInverterVoltVar: !s.smartInverterVoltVar }))
              }
            >
              <Cpu size={14} />
              Smart Inverter Volt-VAR: {simState.smartInverterVoltVar ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                setSimState((s) => ({
                  ...s,
                  v2gPenetrationPct: 90,
                  pluginSolarPct: 80,
                  hourOfDay: 13,
                  smartInverterVoltVar: false,
                }))
              }
            >
              <Sun size={14} />
              Stress: Reverse Overvoltage
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                setSimState((s) => ({
                  ...s,
                  v2gPenetrationPct: 90,
                  hourOfDay: 23,
                  smartInverterVoltVar: false,
                }))
              }
            >
              <BatteryCharging size={14} />
              Stress: Night EV Sag
            </button>
          </div>
        </div>

        {/* Sliders Row */}
        <div className="grid-3col" style={{ marginBottom: 14 }}>
          <div className="control-group">
            <div className="control-label-row">
              <span>V2G EV Penetration</span>
              <span className="control-val">{simState.v2gPenetrationPct}%</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={100}
              step={5}
              value={simState.v2gPenetrationPct}
              onChange={(e) =>
                setSimState((s) => ({ ...s, v2gPenetrationPct: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Plug-in Balcony Solar</span>
              <span className="control-val">{simState.pluginSolarPct}%</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={100}
              step={5}
              value={simState.pluginSolarPct}
              onChange={(e) =>
                setSimState((s) => ({ ...s, pluginSolarPct: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Rooftop Solar Penetration</span>
              <span className="control-val">{rooftopSolarPct}%</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={100}
              step={5}
              value={rooftopSolarPct}
              onChange={(e) => setRooftopSolarPct(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Feeder Hour of Day</span>
              <span className="control-val">
                {String(Math.round(simState.hourOfDay)).padStart(2, '0')}:00
              </span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={23}
              step={1}
              value={Math.round(simState.hourOfDay)}
              onChange={(e) =>
                setSimState((s) => ({ ...s, hourOfDay: Number(e.target.value) }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>3φ Phase Unbalance</span>
              <span className="control-val">{phaseUnbalancePct}%</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={40}
              step={2}
              value={phaseUnbalancePct}
              onChange={(e) => setPhaseUnbalancePct(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              className={`badge ${
                localFeederSim.overvoltageCount > 0 || localFeederSim.undervoltageCount > 0
                  ? 'badge--danger'
                  : 'badge--ok'
              }`}
            >
              {localFeederSim.overvoltageCount} Overvoltage · {localFeederSim.undervoltageCount} Undervoltage
            </span>
            {localFeederSim.reversePowerFlow && (
              <span className="badge badge--ok">Reverse Flow Active</span>
            )}
          </div>
        </div>

        {/* Voltage Profile Chart + 50 kVA Transformer Gauge */}
        <div className="grid-2col">
          <div className="editorial-card editorial-card--secondary">
            <div className="editorial-card-header">
              <div>
                <h3 className="editorial-card-title">D3 12-House Radial Voltage Profile (200 V ±6%)</h3>
                <div className="editorial-card-meta">
                  Statutory Japan/IEEE limits: 188 V (-6%) to 212 V (+6%) along 25 m–300 m feeder
                </div>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${vW} ${vH}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            >
              {/* Safe band 188..212 V */}
              <rect
                x={vPad.left}
                y={vY(212)}
                width={vW - vPad.left - vPad.right}
                height={vY(188) - vY(212)}
                fill="rgba(75, 121, 87, 0.12)"
              />

              {[180, 188, 200, 212, 220].map((v) => (
                <g key={v}>
                  <line
                    x1={vPad.left}
                    x2={vW - vPad.right}
                    y1={vY(v)}
                    y2={vY(v)}
                    stroke={v === 212 || v === 188 ? '#EF4444' : v === 200 ? '#1A6B6D' : '#D3CEC2'}
                    strokeWidth={v === 212 || v === 188 ? 1.5 : 1}
                    strokeDasharray={v === 212 || v === 188 ? '5 3' : undefined}
                  />
                  <text
                    x={vPad.left - 6}
                    y={vY(v) + 4}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill={v === 212 || v === 188 ? '#EF4444' : 'var(--ink-secondary)'}
                  >
                    {v}V
                  </text>
                </g>
              ))}

              <path d={voltagePath} fill="none" stroke="var(--v-200v)" strokeWidth={2.5} />

              {localFeederSim.nodes.map((node) => {
                const cx = vX(node.distanceM);
                const cy = vY(Math.max(180, Math.min(222, node.voltageV)));
                const color =
                  node.status === 'overvoltage'
                    ? '#EF4444'
                    : node.status === 'undervoltage'
                    ? '#EA580C'
                    : '#00C853';
                return (
                  <g
                    key={node.houseIndex}
                    style={{ cursor: 'pointer' }}
                    onMouseMove={(e) =>
                      setHoveredHouse({ node, clientX: e.clientX, clientY: e.clientY })
                    }
                    onMouseLeave={() => setHoveredHouse(null)}
                  >
                    <circle cx={cx} cy={cy} r={6} fill={color} stroke="#FFFFFF" strokeWidth={1.6} />
                    <text
                      x={cx}
                      y={vH - 14}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-secondary)"
                    >
                      H{node.houseIndex}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 50 kVA Pole Transformer Hot-Spot & Arrhenius Life Gauge */}
          <div className="editorial-card editorial-card--secondary">
            <div className="editorial-card-header">
              <div>
                <h3 className="editorial-card-title">50 kVA Pole Transformer Hot-Spot &amp; Arrhenius Life</h3>
                <div className="editorial-card-meta">
                  IEEE C57.91 thermal aging: every +6 °C above 110 °C doubles insulation loss of life
                </div>
              </div>
              <span
                className={`badge ${
                  localFeederSim.transformerHotSpotC > 110
                    ? 'badge--danger'
                    : localFeederSim.transformerHotSpotC > 90
                    ? 'badge--warn'
                    : 'badge--ok'
                }`}
              >
                {localFeederSim.transformerHotSpotC.toFixed(1)} °C Hot-Spot
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '185px 1fr', gap: 14, alignItems: 'center' }}>
              <svg viewBox="0 0 180 130" style={{ width: '100%', height: 'auto' }}>
                <path
                  d="M 20 105 A 70 70 0 0 1 160 105"
                  fill="none"
                  stroke="#D3CEC2"
                  strokeWidth={14}
                  strokeLinecap="round"
                />
                {/* Gauge Fill */}
                {(() => {
                  const pct = Math.min(1, Math.max(0.05, localFeederSim.poleTransformerLoadPct / 150));
                  const angle = -180 + pct * 180;
                  const rad = (angle * Math.PI) / 180;
                  const nx = 90 + 54 * Math.cos(rad);
                  const ny = 105 + 54 * Math.sin(rad);
                  const gaugeColor =
                    localFeederSim.transformerHotSpotC > 110
                      ? '#EF4444'
                      : localFeederSim.poleTransformerLoadPct > 90
                      ? '#F59E0B'
                      : '#1A6B6D';
                  return (
                    <>
                      <path
                        d={`M 20 105 A 70 70 0 0 1 ${90 + 70 * Math.cos(rad)} ${105 + 70 * Math.sin(rad)}`}
                        fill="none"
                        stroke={gaugeColor}
                        strokeWidth={14}
                        strokeLinecap="round"
                      />
                      <line
                        x1={90}
                        y1={105}
                        x2={nx}
                        y2={ny}
                        stroke="#1F272D"
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                      <circle cx={90} cy={105} r={6} fill="#1F272D" />
                    </>
                  );
                })()}
                <text
                  x={90}
                  y={84}
                  textAnchor="middle"
                  fontSize={16}
                  fontFamily="var(--font-mono)"
                  fontWeight={700}
                  fill="var(--ink-primary)"
                >
                  {localFeederSim.poleTransformerLoadPct.toFixed(0)}%
                </text>
                <text
                  x={90}
                  y={124}
                  textAnchor="middle"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {localFeederSim.poleTransformerLoadKva.toFixed(1)} / 50 kVA
                </text>
              </svg>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Net Feeder Power:</span>
                  <strong className="font-mono">
                    {localFeederSim.totalNetExportKw >= 0 ? '+' : ''}
                    {localFeederSim.totalNetExportKw.toFixed(1)} kW
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>IEEE Aging Factor (V_aa):</span>
                  <strong
                    className="font-mono"
                    style={{
                      color:
                        localFeederSim.transformerAgingFactor > 2 ? 'var(--terracotta)' : 'var(--teal)',
                    }}
                  >
                    {localFeederSim.transformerAgingFactor.toFixed(2)}×
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Expected Insulation Life:</span>
                  <strong className="font-mono">
                    {localFeederSim.transformerExpectedLifeYears.toFixed(1)} yrs
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Neutral Return Current (I_N):</span>
                  <strong className="font-mono">{localFeederSim.neutralCurrentAmps.toFixed(1)} A</strong>
                </div>
                <div className="formula-box" style={{ fontSize: 11 }}>
                  V_aa = exp(15000/383 − 15000/(T_hs + 273))
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Balcony Plug-In Solar Breaker Blindness Lab */}
        <div
          className="editorial-card editorial-card--secondary"
          style={{ marginTop: 14, borderColor: blindness.blindnessDanger ? '#EF4444' : undefined }}
        >
          <div className="editorial-card-header">
            <div>
              <h3 className="editorial-card-title">
                Interactive Balcony Plug-In Solar Breaker Blindness Lab (100 V Branch Circuit)
              </h3>
              <div className="editorial-card-meta">
                Proves why feeding solar into a wall socket creates hidden current: I_wire = I_mcb + I_solar
              </div>
            </div>
            <span
              className={`badge ${
                blindness.blindnessDanger
                  ? 'badge--danger'
                  : blindness.mcbTrips
                  ? 'badge--warn'
                  : 'badge--ok'
              }`}
            >
              {blindness.blindnessDanger
                ? 'HIDDEN WIRE OVERLOAD!'
                : blindness.mcbTrips
                ? 'MCB TRIPPED SAFELY'
                : 'WIRE SAFE'}
            </span>
          </div>

          <div className="grid-2col" style={{ alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="control-group">
                <div className="control-label-row">
                  <span>Branch Appliance Load (Kettle + Microwave)</span>
                  <span className="control-val">{branchLoadWatts} W</span>
                </div>
                <input
                  type="range"
                  className="editorial-slider"
                  min={400}
                  max={3600}
                  step={100}
                  value={branchLoadWatts}
                  onChange={(e) => setBranchLoadWatts(Number(e.target.value))}
                />
              </div>

              <div className="control-group">
                <div className="control-label-row">
                  <span>Plug-In Balcony Solar Injection</span>
                  <span className="control-val">{balconySolarWatts} W</span>
                </div>
                <input
                  type="range"
                  className="editorial-slider"
                  min={0}
                  max={1600}
                  step={100}
                  value={balconySolarWatts}
                  onChange={(e) => setBalconySolarWatts(Number(e.target.value))}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <div className="control-group" style={{ flex: 1 }}>
                  <div className="control-label-row">
                    <span>Panel MCB Rating</span>
                    <span className="control-val">{mcbRatingA} A</span>
                  </div>
                  <input
                    type="range"
                    className="editorial-slider"
                    min={15}
                    max={30}
                    step={5}
                    value={mcbRatingA}
                    onChange={(e) => setMcbRatingA(Number(e.target.value))}
                  />
                </div>
                <div className="control-group" style={{ flex: 1 }}>
                  <div className="control-label-row">
                    <span>Wall Wire Ampacity</span>
                    <span className="control-val">{wireAmpacityA} A</span>
                  </div>
                  <input
                    type="range"
                    className="editorial-slider"
                    min={15}
                    max={30}
                    step={5}
                    value={wireAmpacityA}
                    onChange={(e) => setWireAmpacityA(Number(e.target.value))}
                  />
                </div>
              </div>

              <div
                className={`callout-banner ${
                  blindness.blindnessDanger
                    ? 'callout-banner--danger'
                    : blindness.mcbTrips
                    ? 'callout-banner--warn'
                    : 'callout-banner--ok'
                }`}
                style={{ fontSize: 12.5 }}
              >
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>{blindness.verdict}</div>
              </div>
            </div>

            {/* Live Circuit Diagram */}
            <svg viewBox="0 0 540 190" style={{ width: '100%', height: 'auto', display: 'block' }}>
              {/* Panel MCB */}
              <rect x={14} y={56} width={96} height={64} rx={6} fill="#232C32" stroke="#B8B2A4" />
              <text x={62} y={78} textAnchor="middle" fontSize={10.5} fill="#FFFFFF" fontWeight={700}>
                {mcbRatingA}A MCB
              </text>
              <text x={62} y={96} textAnchor="middle" fontSize={11} fontFamily="var(--font-mono)" fill="#7DD3FC">
                {Math.abs(blindness.gridImportAmps).toFixed(1)} A
              </text>
              <text
                x={62}
                y={111}
                textAnchor="middle"
                fontSize={9}
                fontFamily="var(--font-mono)"
                fill={blindness.mcbTrips ? '#FCA5A5' : '#6EE7B7'}
              >
                {blindness.mcbTrips ? 'TRIPPED' : 'CLOSED (BLIND)'}
              </text>

              {/* Segment 1: MCB -> Junction */}
              <line
                x1={110}
                y1={88}
                x2={215}
                y2={88}
                stroke="var(--v-100v)"
                strokeWidth={4}
                className="flow-particle"
              />
              <text x={162} y={76} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)" fill="var(--v-100v)">
                I_mcb = {blindness.gridImportAmps.toFixed(1)}A
              </text>

              {/* Balcony Solar Injection */}
              <rect x={165} y={136} width={110} height={44} rx={6} fill="#0D9488" />
              <text x={220} y={156} textAnchor="middle" fontSize={10} fill="#FFFFFF" fontWeight={700}>
                Balcony PV ({balconySolarWatts}W)
              </text>
              <text x={220} y={171} textAnchor="middle" fontSize={10} fontFamily="var(--font-mono)" fill="#D1FAE5">
                +{blindness.solarInjectedAmps.toFixed(1)} A
              </text>
              <line
                x1={220}
                y1={136}
                x2={220}
                y2={88}
                stroke="#00C853"
                strokeWidth={3.5}
                className="flow-particle"
              />
              <circle cx={220} cy={88} r={6} fill="#1F272D" />

              {/* Segment 2: Combined Wall Wire -> Heavy Load */}
              <line
                x1={220}
                y1={88}
                x2={395}
                y2={88}
                stroke={blindness.wireOverloaded ? '#EF4444' : '#0288D1'}
                strokeWidth={blindness.wireOverloaded ? 6.5 : 4}
                className={blindness.wireOverloaded ? 'flow-particle--fast' : 'flow-particle'}
              />
              <text
                x={308}
                y={66}
                textAnchor="middle"
                fontSize={11}
                fontFamily="var(--font-mono)"
                fontWeight={700}
                fill={blindness.wireOverloaded ? '#EF4444' : 'var(--ink-primary)'}
              >
                I_wire = {blindness.wireCurrentAmps.toFixed(1)} A ({blindness.estimatedWireTempC.toFixed(0)} °C)
              </text>
              <text x={308} y={108} textAnchor="middle" fontSize={9.5} fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                Limit: {wireAmpacityA} A (2.0 mm VVF)
              </text>

              {/* Heavy Load Appliance */}
              <rect x={395} y={56} width={130} height={64} rx={6} fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth={1.5} />
              <text x={460} y={80} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--ink-primary)">
                Appliance Load
              </text>
              <text x={460} y={98} textAnchor="middle" fontSize={11} fontFamily="var(--font-mono)" fill="var(--terracotta)">
                {branchLoadWatts} W @ 100V
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* SECTION B: HARDWARE UPGRADE & CAPEX ESTIMATOR */}
      <div className="editorial-card">
        <div className="editorial-card-header">
          <div>
            <div className="lab-eyebrow" style={{ marginBottom: 2 }}>Section B · Fleet Infrastructure Audit (10,000 Homes)</div>
            <h2 className="editorial-card-title">What Existing Grid Hardware Works vs. Needs Replacement for V2G</h2>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge badge--info">
              CapEx: ${(localFeederSim.totalUpgradeCapex10kUsd / 1e6).toFixed(2)}M ($
              {localFeederSim.perHomeUpgradeCapexUsd.toLocaleString()}/home)
            </span>
            <span className="badge badge--ok">
              Avoided Peaker Savings: ${(localFeederSim.avoidedPeakerSavings10kUsd / 1e6).toFixed(2)}M
            </span>
            <span
              className={`badge ${
                localFeederSim.netEconomics10kUsd >= 0 ? 'badge--ok' : 'badge--warn'
              }`}
            >
              Net Economics: {localFeederSim.netEconomics10kUsd >= 0 ? '+' : '-'}$
              {(Math.abs(localFeederSim.netEconomics10kUsd) / 1e6).toFixed(2)}M
            </span>
          </div>
        </div>

        <div className="grid-2col" style={{ alignItems: 'start' }}>
          {/* D3 CapEx Bar Chart */}
          <svg viewBox={`0 0 ${capW} ${capH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
            {[0, 0.5, 1].map((f) => {
              const val = Math.round(maxItemCost * f);
              return (
                <g key={f}>
                  <line
                    x1={capPad.left}
                    x2={capW - capPad.right}
                    y1={capY(val)}
                    y2={capY(val)}
                    stroke="var(--border-hairline)"
                  />
                  <text
                    x={capPad.left - 6}
                    y={capY(val) + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    ${val}
                  </text>
                </g>
              );
            })}

            {localFeederSim.upgradeItems.map((item) => {
              const bx = capX(item.id) ?? 0;
              const bw = capX.bandwidth();
              const by = capY(item.perHomeCostUsd);
              const bh = capH - capPad.bottom - by;
              return (
                <g key={item.id}>
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={Math.max(3, bh)}
                    rx={3}
                    fill={statusColor(item.status)}
                    fillOpacity={0.86}
                  />
                  <text
                    x={bx + bw / 2}
                    y={by - 4}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-primary)"
                  >
                    ${item.perHomeCostUsd}
                  </text>
                  <text
                    x={bx + bw / 2}
                    y={capH - capPad.bottom + 14}
                    textAnchor="middle"
                    fontSize={9}
                    fill="var(--ink-secondary)"
                  >
                    {item.componentName.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Itemized Table */}
          <div className="editorial-table-wrap">
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Hardware (§)</th>
                  <th>Verdict</th>
                  <th>Per Home</th>
                  <th>10k Fleet</th>
                </tr>
              </thead>
              <tbody>
                {localFeederSim.upgradeItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.componentName}</strong>{' '}
                      <span className="font-mono" style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                        ({item.sectionRef})
                      </span>
                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>{item.reason}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          item.status === 'works_as_is'
                            ? 'badge--ok'
                            : item.status === 'needs_upgrade'
                            ? 'badge--warn'
                            : 'badge--danger'
                        }`}
                      >
                        {item.status === 'works_as_is'
                          ? 'Works As-Is'
                          : item.status === 'needs_upgrade'
                          ? 'Upgrade'
                          : 'Replace'}
                      </span>
                    </td>
                    <td className="font-mono">${item.perHomeCostUsd}</td>
                    <td className="font-mono">${(item.fleetCostFor10kHomesUsd / 1e6).toFixed(2)}M</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION C: CAN INTERNET OR 6G BEAT THE GRID? */}
      <div className="editorial-card">
        <div className="editorial-card-header">
          <div>
            <div className="lab-eyebrow" style={{ marginBottom: 2 }}>Section C · Speed-of-Light Protection vs. Telecom Networks</div>
            <h2 className="editorial-card-title">Can Public Internet or 6G Replace Grid Protection Relays?</h2>
            <div className="editorial-card-meta">
              Test propagation delay, P99 routing jitter, and cell-tower battery exhaustion during blackouts across all 5 grid events
            </div>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setRaceRunTick((t) => t + 1)}
          >
            <Zap size={14} />
            Re-Run Fault Race #{raceRunTick}
          </button>
        </div>

        {/* Sliders */}
        <div className="grid-3col" style={{ marginBottom: 14 }}>
          <div className="control-group">
            <div className="control-label-row">
              <span>Line / Protection Distance</span>
              <span className="control-val">{distanceKm} km</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={10}
              max={500}
              step={10}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Blackout Duration (Battery Test)</span>
              <span className="control-val">{blackoutHours.toFixed(1)} h</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0}
              max={12}
              step={0.5}
              value={blackoutHours}
              onChange={(e) => setBlackoutHours(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <span>Congestion / Jitter Stress</span>
              <span className="control-val">{jitterStress.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              className="editorial-slider"
              min={0.5}
              max={3.0}
              step={0.25}
              value={jitterStress}
              onChange={(e) => setJitterStress(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Event Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          {commsResults.map((res, idx) => (
            <button
              key={res.event.id}
              type="button"
              className={`segmented-btn ${selectedEventIdx === idx ? 'is-active' : ''}`}
              style={{ border: '1px solid var(--border-strong)' }}
              onClick={() => setSelectedEventIdx(idx)}
            >
              {res.event.name} ({res.event.requiredWindowMs >= 1000
                ? `${res.event.requiredWindowMs / 1000}s`
                : `${res.event.requiredWindowMs}ms`})
            </button>
          ))}
        </div>

        <div className="callout-banner" style={{ marginBottom: 14 }}>
          <Radio size={18} color="var(--teal)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{activeRace.event.name}:</strong> {activeRace.event.description}{' '}
            <span style={{ color: 'var(--ink-secondary)' }}>{activeRace.event.physicsExplanation}</span>
          </div>
        </div>

        <div className="grid-2col">
          {/* D3 Log-Scale Latency Chart */}
          <div className="editorial-card editorial-card--secondary">
            <div className="editorial-card-header">
              <h3 className="editorial-card-title">D3 Log-Scale P99 Latency vs. Required Deadline</h3>
              <span className="editorial-card-meta">
                Deadline: {activeRace.event.requiredWindowMs} ms
              </span>
            </div>

            <svg viewBox={`0 0 ${logW} ${logH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              {[0.1, 1, 10, 100, 1000, 10000, 100000, 1000000].map((ms) => {
                const x = logX(ms);
                return (
                  <g key={ms}>
                    <line
                      x1={x}
                      x2={x}
                      y1={logPad.top}
                      y2={logH - logPad.bottom}
                      stroke="var(--border-hairline)"
                    />
                    <text
                      x={x}
                      y={logH - 12}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-secondary)"
                    >
                      {ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`}
                    </text>
                  </g>
                );
              })}

              {/* Required Deadline Vertical Line */}
              <line
                x1={logX(Math.max(0.1, Math.min(1000000, activeRace.event.requiredWindowMs)))}
                x2={logX(Math.max(0.1, Math.min(1000000, activeRace.event.requiredWindowMs)))}
                y1={logPad.top - 6}
                y2={logH - logPad.bottom}
                stroke="#EF4444"
                strokeWidth={2.2}
                strokeDasharray="5 3"
              />

              {activeRace.scores.map((sc) => {
                const y = logY(sc.channelName) ?? 0;
                const bh = logY.bandwidth();
                const barEnd = logX(Math.max(0.15, Math.min(1000000, sc.p99LatencyMs)));
                const barW = Math.max(4, barEnd - logPad.left);
                const fill = !sc.survivedBlackout
                  ? '#6C767E'
                  : sc.passesWindow
                  ? '#1A6B6D'
                  : '#C0553A';
                return (
                  <g key={sc.channelId}>
                    <text
                      x={logPad.left - 8}
                      y={y + bh / 2 + 4}
                      textAnchor="end"
                      fontSize={10.5}
                      fontWeight={600}
                      fill="var(--ink-primary)"
                    >
                      {sc.channelName}
                    </text>
                    <rect
                      x={logPad.left}
                      y={y}
                      width={barW}
                      height={bh}
                      rx={3}
                      fill={fill}
                      fillOpacity={0.88}
                    />
                    <text
                      x={Math.min(logW - 55, barEnd + 5)}
                      y={y + bh / 2 + 3.5}
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill={fill}
                      fontWeight={700}
                    >
                      {!sc.survivedBlackout ? 'DEAD' : `${sc.p99LatencyMs.toFixed(1)}ms`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Animated Fault-Wave vs Packet Race Track */}
          <div className="editorial-card editorial-card--secondary">
            <div className="editorial-card-header">
              <h3 className="editorial-card-title">Fault-Wave vs. 6G / Internet Race Verdict</h3>
              <span className="editorial-card-meta">
                {blackoutHours > 0
                  ? `${blackoutHours.toFixed(1)}h blackout active`
                  : 'Grid power normal'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeRace.scores.map((sc) => {
                const progressPct = !sc.survivedBlackout
                  ? 0
                  : Math.min(100, Math.round((activeRace.event.requiredWindowMs / Math.max(0.1, sc.p99LatencyMs)) * 100));
                return (
                  <div
                    key={`${sc.channelId}-${raceRunTick}`}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 6,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                      <strong>{sc.channelName}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="font-mono" style={{ fontSize: 11 }}>
                          P99: {sc.p99LatencyMs.toFixed(2)} ms
                        </span>
                        {!sc.survivedBlackout ? (
                          <span className="badge badge--danger">
                            <WifiOff size={11} />
                            Tower Dead
                          </span>
                        ) : sc.passesWindow ? (
                          <span className="badge badge--ok">
                            <CheckCircle2 size={11} />
                            PASS
                          </span>
                        ) : (
                          <span className="badge badge--danger">
                            <AlertTriangle size={11} />
                            TOO SLOW
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Race Track */}
                    <div
                      style={{
                        height: 6,
                        background: 'var(--border-hairline)',
                        borderRadius: 999,
                        overflow: 'hidden',
                        marginTop: 5,
                      }}
                    >
                      <div
                        style={{
                          width: `${!sc.survivedBlackout ? 8 : Math.max(10, progressPct)}%`,
                          height: '100%',
                          background: !sc.survivedBlackout
                            ? '#6C767E'
                            : sc.passesWindow
                            ? '#00C853'
                            : '#EF4444',
                          transition: 'width 0.35s ease',
                        }}
                      />
                    </div>
                    {sc.failureReason && (
                      <div style={{ fontSize: 10.5, color: 'var(--terracotta)', marginTop: 3 }}>
                        {sc.failureReason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Hover Tooltip for 12-House Chart */}
      {hoveredHouse && (
        <div
          className="atlas-tooltip"
          style={{
            left: Math.min(window.innerWidth - 300, hoveredHouse.clientX + 14),
            top: Math.max(12, hoveredHouse.clientY - 20),
          }}
        >
          <div className="atlas-tooltip-title">
            {hoveredHouse.node.label} ({hoveredHouse.node.distanceM} m)
          </div>
          <div className="font-mono">
            Voltage: {hoveredHouse.node.voltageV.toFixed(1)} V (
            {hoveredHouse.node.voltageDeviationPct >= 0 ? '+' : ''}
            {hoveredHouse.node.voltageDeviationPct.toFixed(2)}%)
          </div>
          <div className="font-mono">
            Load: {hoveredHouse.node.loadKw.toFixed(1)} kW · Solar:{' '}
            {hoveredHouse.node.solarExportKw.toFixed(1)} kW · V2G:{' '}
            {hoveredHouse.node.v2gPowerKw.toFixed(1)} kW
          </div>
        </div>
      )}
    </div>
  );
};
