import React from 'react';
import type { GlobalSimState, ZoomLevel } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

export interface ApplianceSocketLayerProps {
  activeZoom: ZoomLevel;
  currentScale: number;
  simState: GlobalSimState;
  onToggleCooktop: () => void;
  onSelectComponent: (hint: string) => void;
}

export const ApplianceSocketLayer: React.FC<ApplianceSocketLayerProps> = ({
  activeZoom,
  currentScale,
  simState,
  onToggleCooktop,
  onSelectComponent,
}) => {
  // World (600, 580) * 0.0195 -> local -540..540 maps cleanly at Z5 (scale 46.0)
  if (currentScale < 30.0) return null;

  const showLabels = activeZoom === 5;
  const active = simState.inductionCooktopOn && simState.inductionPowerKw > 0.05;
  const powerRatio = active ? Math.min(1, simState.inductionPowerKw / 3.0) : 0;
  const balconyOn = simState.pluginSolarPct > 0;
  const v2gOn = simState.v2gPenetrationPct > 0;

  return (
    <g transform="translate(600, 580) scale(0.0195)">
      {/* Wall & Workbench Backdrop */}
      <rect
        x={-520}
        y={-310}
        width={1040}
        height={620}
        rx={16}
        fill="#F3EFE6"
        stroke="#4C5760"
        strokeWidth={3}
      />

      {/* Header */}
      {showLabels && (
        <text
          x={-490}
          y={-272}
          fill="#1F272D"
          fontSize={18}
          fontFamily="var(--font-serif)"
          fontWeight={700}
        >
          Appliance & Socket Cutaway — 200 V Induction Cooktop, Balcony Microinverter & 7 kW V2G
        </text>
      )}

      {/* MAIN SCENE: 3.0 kW Induction Cooktop Internal Cutaway */}
      <rect
        x={-495}
        y={-245}
        width={685}
        height={525}
        rx={12}
        fill="#232C32"
        stroke={active ? '#C0553A' : '#4C5760'}
        strokeWidth={3}
      />

      {/* Interactive 200 V Outlet + Animated Plug */}
      <g
        transform="translate(-468, 45)"
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          e.stopPropagation();
          onToggleCooktop();
        }}
      >
        <rect x={0} y={0} width={74} height={96} rx={8} fill="#F8F6F1" stroke="#94A3B8" strokeWidth={2.5} />
        <circle cx={37} cy={30} r={6} fill="#1F272D" />
        <circle cx={23} cy={55} r={5} fill="#1F272D" />
        <circle cx={51} cy={55} r={5} fill="#1F272D" />
        {/* Plug body slides in when active */}
        <rect
          x={active ? 64 : 18}
          y={18}
          width={42}
          height={60}
          rx={6}
          fill={active ? '#0D9488' : '#64748B'}
          stroke="#FFFFFF"
          strokeWidth={2}
        />
        {showLabels && (
          <>
            <text x={37} y={114} textAnchor="middle" fill="#F4F1EA" fontSize={11.5} fontFamily="var(--font-mono)" fontWeight={700}>
              200V AC Outlet
            </text>
            <text x={37} y={130} textAnchor="middle" fill={active ? '#5EEAD4' : '#FCA5A5'} fontSize={10.5} fontFamily="var(--font-mono)" fontWeight={700}>
              {active ? 'PLUGGED IN (Click)' : 'UNPLUGGED (Click)'}
            </text>
          </>
        )}
      </g>

      {/* Power Electronics Chain inside Cooktop */}
      {/* 1. Bridge Rectifier */}
      <g
        transform="translate(-340, 48)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('induction_cooktop')}
      >
        <rect x={0} y={0} width={108} height={86} rx={8} fill="#1E293B" stroke={VOLTAGE_COLORS['200V']} strokeWidth={2.2} />
        <polygon points="38,24 54,14 54,34" fill="#818CF8" />
        <polygon points="56,24 72,14 72,34" fill="#818CF8" />
        {showLabels && (
          <>
            <text x={54} y={56} textAnchor="middle" fill="#F8FAFC" fontSize={11.5} fontFamily="var(--font-sans)" fontWeight={700}>
              Bridge Rectifier
            </text>
            <text x={54} y={73} textAnchor="middle" fill="#93C5FD" fontSize={10} fontFamily="var(--font-mono)">
              200V AC → 283V DC
            </text>
          </>
        )}
      </g>

      {/* 2. DC Link Capacitor */}
      <g
        transform="translate(-210, 48)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('induction_cooktop')}
      >
        <rect x={0} y={0} width={105} height={86} rx={8} fill="#1E293B" stroke="#7C3AED" strokeWidth={2.2} />
        <line x1={44} y1={14} x2={44} y2={38} stroke="#C4B5FD" strokeWidth={4} />
        <line x1={60} y1={14} x2={60} y2={38} stroke="#C4B5FD" strokeWidth={4} />
        {showLabels && (
          <>
            <text x={52} y={56} textAnchor="middle" fill="#F8FAFC" fontSize={11.5} fontFamily="var(--font-sans)" fontWeight={700}>
              DC Link Cap
            </text>
            <text x={52} y={73} textAnchor="middle" fill="#DDD6FE" fontSize={10} fontFamily="var(--font-mono)">
              Film Smoothing
            </text>
          </>
        )}
      </g>

      {/* 3. 25 kHz IGBT Inverter */}
      <g
        transform="translate(-82, 48)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('induction_cooktop')}
      >
        <rect x={0} y={0} width={128} height={86} rx={8} fill="#1E293B" stroke={active ? '#F59E0B' : '#64748B'} strokeWidth={2.4} />
        {showLabels && (
          <>
            <text x={64} y={32} textAnchor="middle" fill="#FCD34D" fontSize={12.5} fontFamily="var(--font-mono)" fontWeight={700}>
              25 kHz IGBT
            </text>
            <text x={64} y={54} textAnchor="middle" fill="#F8FAFC" fontSize={11.5} fontFamily="var(--font-sans)" fontWeight={700}>
              Resonant Inverter
            </text>
            <text x={64} y={73} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily="var(--font-mono)">
              {active ? `${simState.inductionPowerKw.toFixed(1)} kW Active` : 'Standby 0 W'}
            </text>
          </>
        )}
      </g>

      {/* Conductor traces between stages */}
      <path
        d="M -394 92 L -340 92 M -232 92 L -210 92 M -105 92 L -82 92 M -18 48 L -18 -38"
        fill="none"
        stroke={active ? '#FBBF24' : '#64748B'}
        strokeWidth={4}
      />
      {active && (
        <path
          d="M -394 92 L -340 92 M -232 92 L -210 92 M -105 92 L -82 92 M -18 48 L -18 -38"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2}
          className="flow-particle--fast"
        />
      )}

      {/* 4. Litz Copper Work Coil + Ceramic Glass + Ferromagnetic Pan + Eddy Currents */}
      <g
        transform="translate(-145, -210)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('induction_cooktop')}
      >
        {/* Ferromagnetic Pan */}
        <path
          d="M 40 28 L 56 96 L 244 96 L 260 28 Z"
          fill={active ? `rgba(239, 68, 68, ${0.25 + powerRatio * 0.55})` : '#475569'}
          stroke="#CBD5E1"
          strokeWidth={2.5}
        />
        {/* Eddy current swirling loops inside pan base */}
        {active && (
          <g stroke="#FBBF24" strokeWidth={2.4} fill="none" className="flow-particle--fast">
            <ellipse cx={150} cy={82} rx={68} ry={8} />
            <ellipse cx={150} cy={70} rx={52} ry={6} />
          </g>
        )}
        {/* Ceramic Glass Plate */}
        <rect x={15} y={102} width={270} height={14} rx={4} fill="#0F172A" stroke="#64748B" />
        {/* Litz Wire Copper Work Coil */}
        <g stroke="#D97706" strokeWidth={5} strokeLinecap="round">
          <line x1={38} y1={132} x2={262} y2={132} />
          <line x1={52} y1={142} x2={248} y2={142} />
        </g>
        {/* Magnetic Flux Lines */}
        {active && (
          <g stroke="#38BDF8" strokeWidth={2} strokeDasharray="4 4" fill="none" className="flow-particle--fast">
            <path d="M 85 135 C 65 95, 85 55, 115 80" />
            <path d="M 150 135 C 130 95, 170 55, 150 80" />
            <path d="M 215 135 C 235 95, 215 55, 185 80" />
          </g>
        )}

        {showLabels && (
          <>
            <text x={150} y={18} textAnchor="middle" fill="#F8FAFC" fontSize={13.5} fontFamily="var(--font-sans)" fontWeight={700}>
              Ferromagnetic Pan (Eddy Currents I²R Heat)
            </text>
            <text x={150} y={168} textAnchor="middle" fill="#FCD34D" fontSize={12} fontFamily="var(--font-mono)" fontWeight={700}>
              Litz Work Coil (25 kHz B-Field) · {active ? `${simState.inductionPowerKw.toFixed(1)} kW` : 'OFF'}
            </text>
          </>
        )}
      </g>

      {/* RIGHT COLUMN: 800W Balcony Solar Microinverter & 7 kW Bidirectional V2G Wallbox */}
      {/* Balcony Solar Microinverter */}
      <g
        transform="translate(215, -245)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('balcony_solar_overload')}
      >
        <rect
          x={0}
          y={0}
          width={280}
          height={245}
          rx={12}
          fill="#EAE6DC"
          stroke={balconyOn ? VOLTAGE_COLORS.reverseFlow : '#94A3B8'}
          strokeWidth={2.8}
        />
        <rect x={22} y={56} width={236} height={46} rx={6} fill="#1E3A5F" stroke="#60A5FA" />
        <rect x={68} y={128} width={144} height={58} rx={7} fill="#232C32" stroke="#D97706" strokeWidth={2} />
        {balconyOn && (
          <line
            x1={140}
            y1={186}
            x2={140}
            y2={232}
            stroke={VOLTAGE_COLORS.reverseFlow}
            strokeWidth={4}
            className="flow-particle--fast"
          />
        )}
        {showLabels && (
          <>
            <text x={140} y={32} textAnchor="middle" fill="#1F272D" fontSize={14} fontFamily="var(--font-serif)" fontWeight={700}>
              800 W Balcony Solar Plug-In
            </text>
            <text x={140} y={84} textAnchor="middle" fill="#E0F2FE" fontSize={11.5} fontFamily="var(--font-mono)">
              2×400 W PV Panels (DC)
            </text>
            <text x={140} y={154} textAnchor="middle" fill="#FCD34D" fontSize={11.5} fontFamily="var(--font-mono)" fontWeight={700}>
              MPPT Microinverter
            </text>
            <text x={140} y={172} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily="var(--font-mono)">
              {balconyOn ? `PV share ${simState.pluginSolarPct}%` : 'Disabled (0%)'}
            </text>
          </>
        )}
      </g>

      {/* 7 kW Bidirectional V2G Wallbox */}
      <g
        transform="translate(215, 22)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('balcony_solar_v2g_wallbox')}
      >
        <rect
          x={0}
          y={0}
          width={280}
          height={258}
          rx={12}
          fill="#EAE6DC"
          stroke={v2gOn ? VOLTAGE_COLORS.reverseFlow : '#94A3B8'}
          strokeWidth={2.8}
        />
        <rect x={36} y={56} width={208} height={92} rx={8} fill="#232C32" stroke={v2gOn ? '#00C853' : '#64748B'} strokeWidth={2.4} />
        <rect x={68} y={172} width={144} height={54} rx={8} fill="#334155" stroke="#94A3B8" strokeWidth={2} />
        {v2gOn && (
          <line
            x1={140}
            y1={172}
            x2={140}
            y2={148}
            stroke={VOLTAGE_COLORS.reverseFlow}
            strokeWidth={5}
            className="flow-particle--fast"
          />
        )}
        {showLabels && (
          <>
            <text x={140} y={32} textAnchor="middle" fill="#1F272D" fontSize={14} fontFamily="var(--font-serif)" fontWeight={700}>
              7 kW Bidirectional V2G Wallbox
            </text>
            <text x={140} y={90} textAnchor="middle" fill={v2gOn ? '#4ADE80' : '#94A3B8'} fontSize={13} fontFamily="var(--font-mono)" fontWeight={700}>
              {v2gOn ? `V2G READY (${simState.v2gPenetrationPct}%)` : 'V2G OFF (0%)'}
            </text>
            <text x={140} y={114} textAnchor="middle" fill="#CBD5E1" fontSize={10.5} fontFamily="var(--font-mono)">
              Volt-VAR: {simState.smartInverterVoltVar ? 'IEEE 1547 ON' : 'OFF'}
            </text>
            <text x={140} y={204} textAnchor="middle" fill="#F8FAFC" fontSize={12} fontFamily="var(--font-mono)" fontWeight={700}>
              EV 62 kWh LFP Pack
            </text>
          </>
        )}
      </g>
    </g>
  );
};
