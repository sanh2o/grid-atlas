import React, { useEffect, useState } from 'react';
import { Pause, Play, Calendar, Clock } from 'lucide-react';
import type { DispatchHourResult, GlobalSimState, ScenarioId } from '../../types/grid';
import { SCENARIOS } from '../../data/gridTopology';

export interface TimeScrubberDockProps {
  simState: GlobalSimState;
  setSimState: React.Dispatch<React.SetStateAction<GlobalSimState>>;
  dispatchHour: DispatchHourResult;
}

type ScrubMode = 'day' | 'week' | 'year';

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDayOfYear(dayOfYear: number): string {
  let rem = Math.max(1, Math.min(365, Math.round(dayOfYear)));
  for (let m = 0; m < MONTH_DAYS.length; m++) {
    if (rem <= MONTH_DAYS[m]) {
      return `${MONTH_NAMES[m]} ${rem}`;
    }
    rem -= MONTH_DAYS[m];
  }
  return `Dec 31`;
}

export const TimeScrubberDock: React.FC<TimeScrubberDockProps> = ({
  simState,
  setSimState,

}) => {
  const [scrubMode, setScrubMode] = useState<ScrubMode>('day');
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSimState((prev) => {
        if (scrubMode === 'year') {
          const nextDay = prev.dayOfYear >= 365 ? 1 : prev.dayOfYear + 1;
          return { ...prev, dayOfYear: nextDay };
        }
        const nextHour = (prev.hourOfDay + 1) % 24;
        const wrapDay =
          nextHour === 0 ? (prev.dayOfYear >= 365 ? 1 : prev.dayOfYear + 1) : prev.dayOfYear;
        return { ...prev, hourOfDay: nextHour, dayOfYear: wrapDay };
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, scrubMode, setSimState]);

  const handleScenarioChange = (scenarioId: ScenarioId) => {
    const meta = SCENARIOS[scenarioId];
    setSimState((prev) => ({
      ...prev,
      scenarioId,
      dayOfYear: meta.defaultDayOfYear,
      hourOfDay: meta.defaultHourOfDay,
    }));
  };

  // Week-relative hour (0..167) anchored at Monday of current 7-day block
  const weekStartDay = Math.max(1, Math.min(359, Math.floor((simState.dayOfYear - 1) / 7) * 7 + 1));
  const weekHour = Math.max(
    0,
    Math.min(167, (simState.dayOfYear - weekStartDay) * 24 + simState.hourOfDay),
  );

  return (
    <div className="clock-bar">
      {/* Left: Play/Pause + Mode + Scrubber */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 460px', minWidth: 0 }}>
        <button
          type="button"
          className={`btn ${isPlaying ? 'btn--primary' : ''}`}
          onClick={() => setIsPlaying((p) => !p)}
          title={isPlaying ? 'Pause simulation clock' : 'Play hourly/seasonal progression'}
          style={{ padding: '5px 10px', minWidth: '76px', justifyContent: 'center' }}
        >
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <div className="segmented-control" role="group" aria-label="Time scrubber scale">
          {(['day', 'week', 'year'] as ScrubMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`segmented-btn ${scrubMode === m ? 'is-active' : ''}`}
              onClick={() => setScrubMode(m)}
              style={{ padding: '4px 9px', fontSize: '11px', textTransform: 'capitalize' }}
            >
              {m}
            </button>
          ))}
        </div>

        {scrubMode === 'day' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '200px' }}>
            <Clock size={14} color="var(--teal)" />
            <input
              type="range"
              aria-label="Hour of day"
              className="editorial-slider"
              min={0}
              max={23}
              step={1}
              value={simState.hourOfDay}
              onChange={(e) =>
                setSimState((prev) => ({ ...prev, hourOfDay: Number(e.target.value) }))
              }
            />
            <span
              className="font-mono"
              style={{ fontSize: '12px', fontWeight: 700, minWidth: '106px', color: 'var(--ink-primary)' }}
            >
              {formatDayOfYear(simState.dayOfYear)} · {String(simState.hourOfDay).padStart(2, '0')}:00
            </span>
          </div>
        )}

        {scrubMode === 'week' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '210px' }}>
            <Calendar size={14} color="var(--teal)" />
            <input
              type="range"
              aria-label="Hour of week"
              className="editorial-slider"
              min={0}
              max={167}
              step={1}
              value={weekHour}
              onChange={(e) => {
                const val = Number(e.target.value);
                const d = Math.min(365, weekStartDay + Math.floor(val / 24));
                const h = val % 24;
                setSimState((prev) => ({ ...prev, dayOfYear: d, hourOfDay: h }));
              }}
            />
            <span
              className="font-mono"
              style={{ fontSize: '12px', fontWeight: 700, minWidth: '126px', color: 'var(--ink-primary)' }}
            >
              D+{Math.floor(weekHour / 24)} ({formatDayOfYear(simState.dayOfYear)}){' '}
              {String(simState.hourOfDay).padStart(2, '0')}:00
            </span>
          </div>
        )}

        {scrubMode === 'year' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '210px' }}>
            <Calendar size={14} color="var(--teal)" />
            <input
              type="range"
              aria-label="Day of year"
              className="editorial-slider"
              min={1}
              max={365}
              step={1}
              value={simState.dayOfYear}
              onChange={(e) =>
                setSimState((prev) => ({ ...prev, dayOfYear: Number(e.target.value) }))
              }
            />
            <span
              className="font-mono"
              style={{ fontSize: '12px', fontWeight: 700, minWidth: '112px', color: 'var(--ink-primary)' }}
            >
              Day {simState.dayOfYear} · {formatDayOfYear(simState.dayOfYear)}
            </span>
          </div>
        )}
      </div>

      {/* Center: Scenario Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span
          className="font-mono"
          style={{
            fontSize: '10.5px',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: 'var(--ink-muted)',
          }}
        >
          Scenario
        </span>
        <select
          aria-label="Grid scenario selector"
          value={simState.scenarioId}
          onChange={(e) => handleScenarioChange(e.target.value as ScenarioId)}
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '12px',
            fontWeight: 600,
            padding: '4px 8px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-elevated)',
            color: 'var(--ink-primary)',
            cursor: 'pointer',
          }}
        >
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
            <option key={id} value={id}>
              {SCENARIOS[id].label}
            </option>
          ))}
        </select>
      </div>

    </div>
  );
};
