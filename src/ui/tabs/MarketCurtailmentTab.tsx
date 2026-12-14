import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import {
  AlertTriangle,
  ArrowRightLeft,
  Flame,
  Radiation,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { SCENARIOS, VOLTAGE_COLORS } from '../../data/gridTopology';
import {
  simulateHour,
  simulateWeek,
  simulateYearMonthly,
} from '../../sim/annualDispatchEngine';
import type {
  DispatchHourResult,
  DispatchUnitResult,
  FuelType,
  GlobalSimState,
  ScenarioId,
} from '../../types/grid';

export interface MarketCurtailmentTabProps {
  simState: GlobalSimState;
  setSimState: React.Dispatch<React.SetStateAction<GlobalSimState>>;
  dispatchHour: DispatchHourResult;
}

const FUEL_COLORS: Record<FuelType, string> = {
  solar: '#F59E0B',
  wind: '#0D9488',
  nuclear: '#7C3AED',
  pumped_hydro: '#0288D1',
  bess: '#00C853',
  coal: '#4C5760',
  lng_ccgt: '#C0553A',
  ocgt_peaker: '#EF4444',
};

const FUEL_LABELS: Record<FuelType, string> = {
  solar: 'Solar PV',
  wind: 'Wind',
  nuclear: 'Nuclear (Xe-135)',
  pumped_hydro: 'Pumped Hydro',
  bess: 'Grid BESS',
  coal: 'Supercritical Coal',
  lng_ccgt: 'LNG CCGT',
  ocgt_peaker: 'OCGT Peaker',
};

interface MeritBlock {
  unit: DispatchUnitResult;
  x0: number;
  x1: number;
  heightVal: number;
}

export const MarketCurtailmentTab: React.FC<MarketCurtailmentTabProps> = ({
  simState,
  setSimState,
  dispatchHour,
}) => {
  const [hoveredUnit, setHoveredUnit] = useState<{
    unit: DispatchUnitResult;
    clientX: number;
    clientY: number;
  } | null>(null);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const counterpartHour = useMemo(
    () =>
      simulateHour({
        ...simState,
        physicalConstraints: !simState.physicalConstraints,
      }),
    [simState]
  );

  const weekSeries = useMemo(() => {
    const { dayOfYear: _d, hourOfDay: _h, ...rest } = simState;
    const startDay = Math.max(1, simState.dayOfYear - 3);
    return simulateWeek(startDay, rest);
  }, [simState]);

  const monthlySummaries = useMemo(() => {
    const { dayOfYear: _d, hourOfDay: _h, ...rest } = simState;
    return simulateYearMonthly(rest);
  }, [simState]);

  // Merit Order Blocks sorted by marginalCostUsdPerMwh (with must-run floor visually highlighted)
  const meritData = useMemo(() => {
    const sorted = [...dispatchHour.units].sort((a, b) => {
      if (a.marginalCostUsdPerMwh !== b.marginalCostUsdPerMwh) {
        return a.marginalCostUsdPerMwh - b.marginalCostUsdPerMwh;
      }
      return b.availableMw - a.availableMw;
    });

    let cursor = 0;
    const blocks: MeritBlock[] = sorted.map((unit) => {
      const width = Math.max(0, unit.availableMw);
      const block: MeritBlock = {
        unit,
        x0: cursor,
        x1: cursor + width,
        heightVal: unit.marginalCostUsdPerMwh,
      };
      cursor += width;
      return block;
    });

    return { blocks, totalAvailMw: Math.max(cursor, dispatchHour.totalDemandMw + 2000) };
  }, [dispatchHour]);

  // D3 Scales for Merit Order Supply Curve (SVG 720x290)
  const meritW = 720;
  const meritH = 290;
  const meritPad = { top: 22, right: 22, bottom: 42, left: 56 };
  const meritX = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, meritData.totalAvailMw])
        .range([meritPad.left, meritW - meritPad.right]),
    [meritData.totalAvailMw]
  );
  const meritY = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-45, 165])
        .range([meritH - meritPad.bottom, meritPad.top]),
    []
  );

  // D3 Scales for 168-Hour Week Chart (SVG 660x260)
  const weekW = 660;
  const weekH = 260;
  const weekPad = { top: 20, right: 48, bottom: 34, left: 54 };
  const maxWeekMw = useMemo(
    () =>
      Math.max(
        60000,
        d3.max(weekSeries, (d) => Math.max(d.totalDemandMw, d.totalDispatchedMw + d.curtailmentMw)) ?? 60000
      ),
    [weekSeries]
  );
  const weekX = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, Math.max(1, weekSeries.length - 1)])
        .range([weekPad.left, weekW - weekPad.right]),
    [weekSeries.length]
  );
  const weekYMw = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, maxWeekMw])
        .range([weekH - weekPad.bottom, weekPad.top]),
    [maxWeekMw]
  );
  const weekYLmp = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([-50, 160])
        .range([weekH - weekPad.bottom, weekPad.top]),
    []
  );

  const weekDemandPath = useMemo(() => {
    const gen = d3
      .line<DispatchHourResult>()
      .x((_, i) => weekX(i))
      .y((d) => weekYMw(d.totalDemandMw));
    return gen(weekSeries) ?? '';
  }, [weekSeries, weekX, weekYMw]);

  const weekNetLoadPath = useMemo(() => {
    const gen = d3
      .line<DispatchHourResult>()
      .x((_, i) => weekX(i))
      .y((d) => weekYMw(Math.max(0, d.netLoadMw)));
    return gen(weekSeries) ?? '';
  }, [weekSeries, weekX, weekYMw]);

  const weekCurtailArea = useMemo(() => {
    const gen = d3
      .area<DispatchHourResult>()
      .x((_, i) => weekX(i))
      .y0(() => weekYMw(0))
      .y1((d) => weekYMw(d.curtailmentMw));
    return gen(weekSeries) ?? '';
  }, [weekSeries, weekX, weekYMw]);

  const weekLmpPath = useMemo(() => {
    const gen = d3
      .line<DispatchHourResult>()
      .x((_, i) => weekX(i))
      .y((d) => weekYLmp(d.tokyoLmpUsdPerMwh));
    return gen(weekSeries) ?? '';
  }, [weekSeries, weekX, weekYLmp]);

  // D3 Scales for 12-Month Seasonal Chart (SVG 620x260)
  const monthW = 620;
  const monthH = 260;
  const monthPad = { top: 20, right: 48, bottom: 34, left: 54 };
  const maxMonthCurtail = useMemo(
    () => Math.max(250000, d3.max(monthlySummaries, (m) => m.totalCurtailmentMwh) ?? 250000),
    [monthlySummaries]
  );
  const monthX = useMemo(
    () =>
      d3
        .scaleBand<string>()
        .domain(monthlySummaries.map((m) => m.monthName))
        .range([monthPad.left, monthW - monthPad.right])
        .padding(0.26),
    [monthlySummaries]
  );
  const monthYCurtail = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, maxMonthCurtail])
        .range([monthH - monthPad.bottom, monthPad.top]),
    [maxMonthCurtail]
  );
  const monthYLmp = useMemo(
    () =>
      d3
        .scaleLinear()
        .domain([0, 120])
        .range([monthH - monthPad.bottom, monthPad.top]),
    []
  );
  const monthLmpLine = useMemo(() => {
    const gen = d3
      .line<(typeof monthlySummaries)[number]>()
      .x((d) => (monthX(d.monthName) ?? 0) + monthX.bandwidth() / 2)
      .y((d) => monthYLmp(d.avgTokyoLmpUsdPerMwh));
    return gen(monthlySummaries) ?? '';
  }, [monthlySummaries, monthX, monthYLmp]);

  const lmpDelta = dispatchHour.tokyoLmpUsdPerMwh - counterpartHour.tokyoLmpUsdPerMwh;
  const curtailDelta = dispatchHour.curtailmentMw - counterpartHour.curtailmentMw;
  const upliftDelta = dispatchHour.upliftCostUsdPerHr - counterpartHour.upliftCostUsdPerHr;

  const formatSignedCurrency = (val: number) =>
    val < 0 ? `-$${Math.abs(val).toFixed(2)}` : `$${val.toFixed(2)}`;

  return (
    <div className="lab-page">
      <div className="lab-header">
        <div>
          <div className="lab-eyebrow">Chapter 1–3 · Merit Order, Must-Run Physics & Congestion</div>
          <h1 className="lab-title">What sets the electricity price?</h1>
          <p className="lab-subtitle">
            Switch off operating limits to see what changes when plants can reduce output freely
            and the northern corridor can carry unlimited power. The model assumes steady nuclear
            generation and a 40% minimum for coal when limits are on.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          <div className="segmented-control" role="group" aria-label="Market constraints mode">
            <button
              type="button"
              className={`segmented-btn ${simState.physicalConstraints ? 'is-active--danger' : ''}`}
              onClick={() => setSimState((s) => ({ ...s, physicalConstraints: true }))}
            >
              Operating limits
            </button>
            <button
              type="button"
              className={`segmented-btn ${!simState.physicalConstraints ? 'is-active--teal' : ''}`}
              onClick={() => setSimState((s) => ({ ...s, physicalConstraints: false }))}
            >
              Ideal market
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              Scenario:
            </label>
            <select
              value={simState.scenarioId}
              onChange={(e) => {
                const scId = e.target.value as ScenarioId;
                const sc = SCENARIOS[scId];
                setSimState((s) => ({
                  ...s,
                  scenarioId: scId,
                  dayOfYear: sc.defaultDayOfYear,
                  hourOfDay: sc.defaultHourOfDay,
                }));
              }}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                borderRadius: 6,
                padding: '4px 8px',
                fontSize: 12,
                color: 'var(--ink-primary)',
                fontWeight: 600,
              }}
            >
              {Object.values(SCENARIOS).map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.label}
                </option>
              ))}
            </select>
            <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              Hour: <span className="font-mono">{String(Math.round(simState.hourOfDay)).padStart(2, '0')}:00</span>
            </label>
            <input
              type="range"
              className="editorial-slider"
              style={{ width: 110 }}
              min={0}
              max={23}
              step={1}
              value={Math.round(simState.hourOfDay)}
              onChange={(e) =>
                setSimState((s) => ({ ...s, hourOfDay: Number(e.target.value) }))
              }
            />
          </div>
        </div>
      </div>

      {/* KPI Delta Strip */}
      <div className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Tokyo Marginal LMP</div>
          <div
            className={`kpi-value ${
              dispatchHour.tokyoLmpUsdPerMwh < 0 ? 'kpi-value--terracotta' : 'kpi-value--teal'
            }`}
          >
            {formatSignedCurrency(dispatchHour.tokyoLmpUsdPerMwh)}/MWh
          </div>
          <div className="kpi-delta">
            vs {simState.physicalConstraints ? 'Idealized' : 'Constrained'}:{' '}
            <span className="font-mono">
              {lmpDelta >= 0 ? '+' : ''}
              {lmpDelta.toFixed(1)} $/MWh
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Tohoku North LMP</div>
          <div
            className={`kpi-value ${
              dispatchHour.tohokuLmpUsdPerMwh < 0 ? 'kpi-value--terracotta' : ''
            }`}
          >
            {formatSignedCurrency(dispatchHour.tohokuLmpUsdPerMwh)}/MWh
          </div>
          <div className="kpi-delta">
            {dispatchHour.corridorCongested
              ? `Congested (${dispatchHour.northCorridorFlowMw}/${dispatchHour.northCorridorLimitMw} MW)`
              : `Uncongested (${dispatchHour.northCorridorFlowMw}/${dispatchHour.northCorridorLimitMw} MW)`}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Renewable Curtailment</div>
          <div
            className={`kpi-value ${
              dispatchHour.curtailmentMw > 0 ? 'kpi-value--ochre' : 'kpi-value--sage'
            }`}
          >
            {dispatchHour.curtailmentMw.toLocaleString()} MW
          </div>
          <div className="kpi-delta">
            Delta vs toggle:{' '}
            <span className="font-mono">
              {curtailDelta >= 0 ? '+' : ''}
              {curtailDelta.toLocaleString()} MW
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Must-Run Uplift Cost</div>
          <div className="kpi-value">
            ${(dispatchHour.upliftCostUsdPerHr / 1000).toFixed(1)}k/hr
          </div>
          <div className="kpi-delta">
            Delta:{' '}
            <span className="font-mono">
              {upliftDelta >= 0 ? '+' : '-'}${Math.abs(Math.round(upliftDelta / 1000))}k/hr
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Grid Inertia &amp; Demand</div>
          <div className="kpi-value kpi-value--teal">
            {dispatchHour.systemInertiaGws.toFixed(1)} GW·s
          </div>
          <div className="kpi-delta">
            Demand {(dispatchHour.totalDemandMw / 1000).toFixed(1)} GW · Ren{' '}
            {dispatchHour.renewableSharePct.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Live constraint notes */}
      {dispatchHour.constraintNotes.length > 0 && (
        <div
          className={`callout-banner ${
            dispatchHour.tokyoLmpUsdPerMwh < 0 || dispatchHour.curtailmentMw > 0
              ? 'callout-banner--warn'
              : ''
          }`}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--ochre)' }} />
          <div>
            <strong>Active System Dispatch Notes:</strong>{' '}
            {dispatchHour.constraintNotes.join(' · ')}
          </div>
        </div>
      )}

      {/* Merit Order Supply Curve */}
      <div className="editorial-card">
        <div className="editorial-card-header">
          <div>
            <h2 className="editorial-card-title">
              Supply curve · Demand after {dispatchHour.westImportMw} MW of imports ({((dispatchHour.totalDemandMw - dispatchHour.westImportMw) / 1000).toFixed(1)} GW)
            </h2>
            <div className="editorial-card-meta">
              Horizontal width = available capacity (MW) · Height = short-run marginal cost ($/MWh) · Hatched base = physical must-run floor
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11 }}>
            {(['solar', 'wind', 'nuclear', 'pumped_hydro', 'bess', 'coal', 'lng_ccgt', 'ocgt_peaker'] as FuelType[]).map(
              (f) => (
                <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: FUEL_COLORS[f],
                      display: 'inline-block',
                    }}
                  />
                  {FUEL_LABELS[f]}
                </span>
              )
            )}
          </div>
        </div>

        <svg
          viewBox={`0 0 ${meritW} ${meritH}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        >
          <defs>
            <pattern
              id="mustRunHatch"
              width="6"
              height="6"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.55)" strokeWidth="2.2" />
            </pattern>
          </defs>

          {/* Y-axis gridlines */}
          {[-40, 0, 40, 80, 120, 160].map((tick) => {
            const yPos = meritY(tick);
            return (
              <g key={tick}>
                <line
                  x1={meritPad.left}
                  x2={meritW - meritPad.right}
                  y1={yPos}
                  y2={yPos}
                  stroke={tick === 0 ? '#1F272D' : '#D3CEC2'}
                  strokeWidth={tick === 0 ? 1.4 : 0.8}
                  strokeDasharray={tick < 0 ? '3 3' : undefined}
                />
                <text
                  x={meritPad.left - 8}
                  y={yPos + 4}
                  textAnchor="end"
                  fontSize={10.5}
                  fontFamily="var(--font-mono)"
                  fill={tick < 0 ? 'var(--terracotta)' : 'var(--ink-secondary)'}
                >
                  ${tick}
                </text>
              </g>
            );
          })}

          {/* X-axis ticks */}
          {[0, 10000, 20000, 30000, 40000, 50000].map((mw) => {
            if (mw > meritData.totalAvailMw) return null;
            const xPos = meritX(mw);
            return (
              <g key={mw}>
                <line
                  x1={xPos}
                  x2={xPos}
                  y1={meritH - meritPad.bottom}
                  y2={meritH - meritPad.bottom + 5}
                  stroke="var(--ink-secondary)"
                />
                <text
                  x={xPos}
                  y={meritH - meritPad.bottom + 18}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {(mw / 1000).toFixed(0)} GW
                </text>
              </g>
            );
          })}

          {/* Merit blocks */}
          {meritData.blocks.map((b) => {
            const x = meritX(b.x0);
            const w = Math.max(1.5, meritX(b.x1) - x);
            const yZero = meritY(0);
            const yTop = meritY(Math.max(2, b.heightVal));
            const barH = Math.max(8, yZero - yTop);
            const floorFrac =
              b.unit.availableMw > 0 ? Math.min(1, b.unit.minFloorMw / b.unit.availableMw) : 0;
            const dispatchFrac =
              b.unit.availableMw > 0 ? Math.min(1, b.unit.dispatchedMw / b.unit.availableMw) : 0;

            return (
              <g
                key={b.unit.unitId}
                style={{ cursor: 'pointer' }}
                onMouseMove={(e) =>
                  setHoveredUnit({ unit: b.unit, clientX: e.clientX, clientY: e.clientY })
                }
                onMouseLeave={() => setHoveredUnit(null)}
              >
                {/* Full available capacity outline */}
                <rect
                  x={x}
                  y={yTop}
                  width={w}
                  height={barH}
                  fill={FUEL_COLORS[b.unit.fuel]}
                  fillOpacity={0.22}
                  stroke={FUEL_COLORS[b.unit.fuel]}
                  strokeWidth={1}
                />
                {/* Dispatched portion */}
                {dispatchFrac > 0 && (
                  <rect
                    x={x}
                    y={yTop}
                    width={w * dispatchFrac}
                    height={barH}
                    fill={FUEL_COLORS[b.unit.fuel]}
                    fillOpacity={0.86}
                  />
                )}
                {/* Curtailed portion if renewable */}
                {b.unit.curtailedMw > 0 && (
                  <rect
                    x={x + w * dispatchFrac}
                    y={yTop}
                    width={Math.max(1, w * (1 - dispatchFrac))}
                    height={barH}
                    fill={VOLTAGE_COLORS.curtailment}
                    fillOpacity={0.45}
                    stroke="#B45309"
                    strokeDasharray="2 2"
                  />
                )}
                {/* Must-run physical floor hatching */}
                {simState.physicalConstraints && floorFrac > 0 && (
                  <rect
                    x={x}
                    y={yTop}
                    width={w * floorFrac}
                    height={barH}
                    fill="url(#mustRunHatch)"
                    stroke="#1F272D"
                    strokeWidth={0.7}
                  />
                )}
              </g>
            );
          })}

          {/* Negative LMP shading when Tokyo LMP < 0 */}
          {dispatchHour.tokyoLmpUsdPerMwh < 0 && (
            <rect
              x={meritPad.left}
              y={meritY(0)}
              width={meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw)) - meritPad.left}
              height={meritY(dispatchHour.tokyoLmpUsdPerMwh) - meritY(0)}
              fill="rgba(192, 85, 58, 0.16)"
              stroke="var(--terracotta)"
              strokeDasharray="3 3"
            />
          )}

          {/* Demand vertical line */}
          <line
            x1={meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw))}
            x2={meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw))}
            y1={meritPad.top - 4}
            y2={meritH - meritPad.bottom}
            stroke="var(--v-500kv)"
            strokeWidth={2.4}
            strokeDasharray="5 3"
          />
          <rect
            x={Math.min(meritW - 160, meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw)) + 6)}
            y={meritPad.top}
            width={150}
            height={36}
            rx={5}
            fill="var(--masthead)"
          />
          <text
            x={Math.min(meritW - 152, meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw)) + 14)}
            y={meritPad.top + 15}
            fontSize={10.5}
            fontFamily="var(--font-mono)"
            fontWeight={700}
            fill="#FFFFFF"
          >
            Demand: {((dispatchHour.totalDemandMw - dispatchHour.westImportMw) / 1000).toFixed(1)} GW
          </text>
          <text
            x={Math.min(meritW - 152, meritX((dispatchHour.totalDemandMw - dispatchHour.westImportMw)) + 14)}
            y={meritPad.top + 29}
            fontSize={10}
            fontFamily="var(--font-mono)"
            fill={dispatchHour.tokyoLmpUsdPerMwh < 0 ? '#FCA5A5' : '#6EE7B7'}
          >
            Tokyo LMP: {formatSignedCurrency(dispatchHour.tokyoLmpUsdPerMwh)}
          </text>

          {/* Axis labels */}
          <text
            x={meritPad.left - 38}
            y={meritH / 2}
            transform={`rotate(-90 ${meritPad.left - 38} ${meritH / 2})`}
            textAnchor="middle"
            fontSize={11}
            fill="var(--ink-secondary)"
            fontWeight={600}
          >
            Marginal Cost ($/MWh)
          </text>
          <text
            x={(meritPad.left + meritW - meritPad.right) / 2}
            y={meritH - 6}
            textAnchor="middle"
            fontSize={11}
            fill="var(--ink-secondary)"
            fontWeight={600}
          >
            Cumulative Available Capacity (GW) — Hover blocks for unit dispatch &amp; must-run floor
          </text>
        </svg>
      </div>

      {/* 168-Hour Week & 12-Month Seasonal Charts */}
      <div className="grid-2col">
        {/* 168-Hour Week Chart */}
        <div className="editorial-card">
          <div className="editorial-card-header">
            <div>
              <h2 className="editorial-card-title">168-Hour Week Dispatch &amp; LMP Trajectory</h2>
              <div className="editorial-card-meta">
                Days {Math.max(1, simState.dayOfYear - 3)}–{Math.max(1, simState.dayOfYear - 3) + 6} ·{' '}
                {SCENARIOS[simState.scenarioId].shortLabel}
              </div>
            </div>
            <span className="badge badge--info">
              {weekSeries.filter((h) => h.tokyoLmpUsdPerMwh < 0).length} neg-LMP hrs
            </span>
          </div>

          <svg
            viewBox={`0 0 ${weekW} ${weekH}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            onMouseLeave={() => setHoveredWeekIdx(null)}
          >
            {/* Gridlines */}
            {[0, 20000, 40000, 60000].map((mw) => (
              <g key={mw}>
                <line
                  x1={weekPad.left}
                  x2={weekW - weekPad.right}
                  y1={weekYMw(mw)}
                  y2={weekYMw(mw)}
                  stroke="var(--border-hairline)"
                />
                <text
                  x={weekPad.left - 6}
                  y={weekYMw(mw) + 3.5}
                  textAnchor="end"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {mw / 1000}GW
                </text>
              </g>
            ))}

            {/* Right LMP ticks */}
            {[-40, 0, 50, 100, 150].map((lmp) => (
              <text
                key={lmp}
                x={weekW - weekPad.right + 6}
                y={weekYLmp(lmp) + 3.5}
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill={lmp < 0 ? 'var(--terracotta)' : 'var(--teal)'}
              >
                ${lmp}
              </text>
            ))}

            {/* $0 LMP reference line */}
            <line
              x1={weekPad.left}
              x2={weekW - weekPad.right}
              y1={weekYLmp(0)}
              y2={weekYLmp(0)}
              stroke="rgba(192,85,58,0.45)"
              strokeDasharray="3 3"
            />

            {/* Curtailment amber fill */}
            <path d={weekCurtailArea} fill="rgba(245, 158, 11, 0.45)" stroke="#D97706" strokeWidth={1} />
            {/* Net Load */}
            <path d={weekNetLoadPath} fill="none" stroke="var(--teal)" strokeWidth={1.6} />
            {/* Total Demand */}
            <path d={weekDemandPath} fill="none" stroke="var(--ink-primary)" strokeWidth={2} />
            {/* Tokyo LMP */}
            <path d={weekLmpPath} fill="none" stroke="var(--terracotta)" strokeWidth={1.6} strokeDasharray="4 2" />

            {/* Day ticks */}
            {[0, 24, 48, 72, 96, 120, 144].map((idx, dIdx) => (
              <text
                key={idx}
                x={weekX(idx + 12)}
                y={weekH - 10}
                textAnchor="middle"
                fontSize={10}
                fontFamily="var(--font-mono)"
                fill="var(--ink-muted)"
              >
                Day {dIdx + 1}
              </text>
            ))}

            {/* Hover scrub overlay */}
            {weekSeries.map((_pt, idx) => (
              <rect
                key={idx}
                x={weekX(idx) - 2}
                y={weekPad.top}
                width={4}
                height={weekH - weekPad.top - weekPad.bottom}
                fill="transparent"
                onMouseEnter={() => setHoveredWeekIdx(idx)}
              />
            ))}

            {hoveredWeekIdx !== null && weekSeries[hoveredWeekIdx] && (
              <g>
                <line
                  x1={weekX(hoveredWeekIdx)}
                  x2={weekX(hoveredWeekIdx)}
                  y1={weekPad.top}
                  y2={weekH - weekPad.bottom}
                  stroke="var(--masthead)"
                  strokeWidth={1.2}
                />
                <circle
                  cx={weekX(hoveredWeekIdx)}
                  cy={weekYMw(weekSeries[hoveredWeekIdx].totalDemandMw)}
                  r={4}
                  fill="var(--ink-primary)"
                />
              </g>
            )}
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11.5,
              color: 'var(--ink-secondary)',
              marginTop: 6,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>
              <strong>Legend:</strong> Black = Demand · Teal = Net Load · Amber = Curtailed · Dashed Red = Tokyo LMP
            </span>
            {hoveredWeekIdx !== null && weekSeries[hoveredWeekIdx] && (
              <span className="font-mono" style={{ color: 'var(--ink-primary)' }}>
                D{Math.floor(hoveredWeekIdx / 24) + 1} {String(hoveredWeekIdx % 24).padStart(2, '0')}:00 · Load{' '}
                {(weekSeries[hoveredWeekIdx].totalDemandMw / 1000).toFixed(1)}GW · Curt{' '}
                {weekSeries[hoveredWeekIdx].curtailmentMw}MW · LMP{' '}
                {formatSignedCurrency(weekSeries[hoveredWeekIdx].tokyoLmpUsdPerMwh)}
              </span>
            )}
          </div>
        </div>

        {/* 12-Month Seasonal Dispatch & Curtailment Chart */}
        <div className="editorial-card">
          <div className="editorial-card-header">
            <div>
              <h2 className="editorial-card-title">12-Month Seasonal Curtailment &amp; Avg LMP</h2>
              <div className="editorial-card-meta">
                Spring duck curve (Apr–May) peaks curtailment while winter/summer drive thermal prices
              </div>
            </div>
            <span className="badge badge--warn">
              {(
                monthlySummaries.reduce((s, m) => s + m.totalCurtailmentMwh, 0) / 1000
              ).toFixed(0)}{' '}
              GWh/yr curtailed
            </span>
          </div>

          <svg
            viewBox={`0 0 ${monthW} ${monthH}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            onMouseLeave={() => setHoveredMonthIdx(null)}
          >
            {[0, 0.33, 0.66, 1].map((frac) => {
              const val = Math.round(maxMonthCurtail * frac);
              const y = monthYCurtail(val);
              return (
                <g key={frac}>
                  <line
                    x1={monthPad.left}
                    x2={monthW - monthPad.right}
                    y1={y}
                    y2={y}
                    stroke="var(--border-hairline)"
                  />
                  <text
                    x={monthPad.left - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    {Math.round(val / 1000)}GWh
                  </text>
                </g>
              );
            })}

            {[0, 40, 80, 120].map((lmp) => (
              <text
                key={lmp}
                x={monthW - monthPad.right + 6}
                y={monthYLmp(lmp) + 3.5}
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill="var(--teal)"
              >
                ${lmp}
              </text>
            ))}

            {monthlySummaries.map((m, idx) => {
              const bx = monthX(m.monthName) ?? 0;
              const bw = monthX.bandwidth();
              const by = monthYCurtail(m.totalCurtailmentMwh);
              const bh = monthH - monthPad.bottom - by;
              const isSelected = hoveredMonthIdx === idx;
              return (
                <g
                  key={m.monthName}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredMonthIdx(idx)}
                  onClick={() =>
                    setSimState((s) => ({
                      ...s,
                      dayOfYear: [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][idx],
                    }))
                  }
                >
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={Math.max(2, bh)}
                    rx={3}
                    fill={m.negativePriceHours > 15 ? 'var(--v-curtail)' : '#D97706'}
                    fillOpacity={isSelected ? 0.95 : 0.72}
                    stroke={isSelected ? 'var(--ink-primary)' : 'none'}
                  />
                  <text
                    x={bx + bw / 2}
                    y={monthH - 12}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    {m.monthName}
                  </text>
                </g>
              );
            })}

            <path d={monthLmpLine} fill="none" stroke="var(--teal)" strokeWidth={2.2} />
            {monthlySummaries.map((m) => (
              <circle
                key={m.monthName}
                cx={(monthX(m.monthName) ?? 0) + monthX.bandwidth() / 2}
                cy={monthYLmp(m.avgTokyoLmpUsdPerMwh)}
                r={3.5}
                fill="var(--teal)"
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            ))}
          </svg>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11.5,
              color: 'var(--ink-secondary)',
              marginTop: 6,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span>Amber Bars = Curtailment (click month to inspect day) · Teal Line = Avg Tokyo LMP</span>
            {hoveredMonthIdx !== null && monthlySummaries[hoveredMonthIdx] && (
              <span className="font-mono" style={{ color: 'var(--ink-primary)' }}>
                {monthlySummaries[hoveredMonthIdx].monthName}:{' '}
                {(monthlySummaries[hoveredMonthIdx].totalCurtailmentMwh / 1000).toFixed(1)} GWh curt ·{' '}
                {monthlySummaries[hoveredMonthIdx].negativePriceHours} neg-LMP hrs · Avg $
                {monthlySummaries[hoveredMonthIdx].avgTokyoLmpUsdPerMwh.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Physical Constraint Explainer Cards */}
      <div className="grid-3col">
        <div className="editorial-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Radiation size={18} color="#7C3AED" />
            <h3 className="editorial-card-title">Why the model holds nuclear output steady</h3>
          </div>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--ink-secondary)' }}>
            Some reactors follow demand. After a power reduction, xenon-135 can build up and absorb neutrons,
            complicating a rapid return to full power. For this exercise, the constrained fleet runs steadily when available.
          </p>
          <div className="formula-box">
            Assumed minimum · 100% of available capacity
          </div>
        </div>

        <div className="editorial-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Flame size={18} color="#C0553A" />
            <h3 className="editorial-card-title">Why Supercritical Coal Holds a 40% Floor</h3>
          </div>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--ink-secondary)' }}>
            Pulverized-coal boilers cannot extinguish burners for a 3-hour sunny midday dip: thick
            steel steam drums crack under rapid thermal cycling, cold restarts take{' '}
            <strong>8–12 hours</strong> and burn expensive startup fuel, and SCR NOx catalysts fail
            below ~320 °C exhaust temperature.
          </p>
          <div className="formula-box">
            P_min = 0.40 × P_rated · Cold start = 10h · Startup = $95k–$165k
          </div>
        </div>

        <div className="editorial-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ArrowRightLeft size={18} color="#0288D1" />
            <h3 className="editorial-card-title">Congestion &amp; Negative LMP Mechanics</h3>
          </div>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: 'var(--ink-secondary)' }}>
            When Tohoku/Fukushima wind &amp; solar plus must-run nuclear/coal exceed local load plus
            the <strong>5,200 MW Soma–Ibaraki 500 kV bottleneck</strong>, northern buses price at{' '}
            <strong>-$25 to -$45/MWh</strong> (curtailing solar) even while Tokyo inside the
            bottleneck may still dispatch LNG!
          </p>
          <div className="formula-box">
            ΔLMP = LMP_Tokyo − LMP_Tohoku = Shadow Congestion Rent ($/MWh)
          </div>
        </div>
      </div>

      {/* Unit Dispatch Table */}
      <div className="editorial-card">
        <div className="editorial-card-header">
          <h2 className="editorial-card-title">Generator Merit Stack &amp; Physical Commitment</h2>
          <span className="editorial-card-meta">
            <TrendingDown size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Ordered by Short-Run Marginal Cost ·{' '}
            <Zap size={13} style={{ verticalAlign: 'middle', margin: '0 4px 0 8px' }} />
            Synchronous Inertia: {dispatchHour.systemInertiaGws.toFixed(1)} GW·s
          </span>
        </div>
        <div className="editorial-table-wrap">
          <table className="editorial-table">
            <thead>
              <tr>
                <th>Unit</th>
                <th>Region</th>
                <th>Marginal Cost</th>
                <th>Available</th>
                <th>Min Floor</th>
                <th>Dispatched</th>
                <th>Curtailed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {meritData.blocks.map(({ unit }) => (
                <tr key={unit.unitId}>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 9,
                        height: 9,
                        borderRadius: 2,
                        background: FUEL_COLORS[unit.fuel],
                        marginRight: 7,
                      }}
                    />
                    <strong>{unit.name}</strong>
                  </td>
                  <td className="font-mono">{unit.region}</td>
                  <td className="font-mono">${unit.marginalCostUsdPerMwh}/MWh</td>
                  <td className="font-mono">{unit.availableMw.toLocaleString()} MW</td>
                  <td className="font-mono">{unit.minFloorMw.toLocaleString()} MW</td>
                  <td className="font-mono">
                    <strong>{unit.dispatchedMw.toLocaleString()} MW</strong>
                  </td>
                  <td
                    className="font-mono"
                    style={{ color: unit.curtailedMw > 0 ? 'var(--ochre)' : 'var(--ink-muted)' }}
                  >
                    {unit.curtailedMw > 0 ? `${unit.curtailedMw.toLocaleString()} MW` : '0 MW'}
                  </td>
                  <td>
                    {unit.isMustRunPinned ? (
                      <span className="badge badge--danger">Must-Run Pinned</span>
                    ) : unit.curtailedMw > 0 ? (
                      <span className="badge badge--warn">Curtailed</span>
                    ) : unit.dispatchedMw > 0 ? (
                      <span className="badge badge--ok">Clearing</span>
                    ) : (
                      <span className="badge badge--info">Standby</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Tooltip */}
      {hoveredUnit && (
        <div
          className="atlas-tooltip"
          style={{
            left: Math.min(window.innerWidth - 310, hoveredUnit.clientX + 14),
            top: Math.max(12, hoveredUnit.clientY - 24),
          }}
        >
          <div className="atlas-tooltip-title">{hoveredUnit.unit.name}</div>
          <div>
            Fuel: <strong>{FUEL_LABELS[hoveredUnit.unit.fuel]}</strong> ({hoveredUnit.unit.region})
          </div>
          <div className="font-mono">
            Avail: {hoveredUnit.unit.availableMw} MW · Disp: {hoveredUnit.unit.dispatchedMw} MW
          </div>
          <div className="font-mono">
            Floor: {hoveredUnit.unit.minFloorMw} MW · Curt: {hoveredUnit.unit.curtailedMw} MW
          </div>
          <div className="font-mono">
            MC: ${hoveredUnit.unit.marginalCostUsdPerMwh}/MWh · H-Inertia:{' '}
            {hoveredUnit.unit.inertiaContributionGws.toFixed(1)} GW·s
          </div>
        </div>
      )}
    </div>
  );
};
