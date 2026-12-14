import React from 'react';
import type {
  BalconyBlindnessResult,
  GlobalSimState,
  V2gSimResult,
  ZoomLevel,
} from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

export interface HomePanelLayerProps {
  activeZoom: ZoomLevel;
  currentScale: number;
  simState: GlobalSimState;
  feederSim: V2gSimResult;
  balconyBlindness: BalconyBlindnessResult;
  onSelectComponent: (hint: string) => void;
}

export const HomePanelLayer: React.FC<HomePanelLayerProps> = ({
  activeZoom,
  currentScale,
  simState,
  feederSim,
  balconyBlindness,
  onSelectComponent,
}) => {
  // World (600, 580) * 0.034 -> local -540..540 maps cleanly at Z4 (scale 26.0)
  if (currentScale < 14.5 || currentScale >= 42.0) return null;

  const showLabels = activeZoom === 4;
  const inductionAmps = simState.inductionCooktopOn
    ? (simState.inductionPowerKw * 1000) / 200
    : 0;
  const v2gActive = simState.v2gPenetrationPct > 0;
  const v2gExporting = feederSim.reversePowerFlow && v2gActive;
  const smartNode = feederSim.nodes[0];
  const netKw = smartNode?.netExportKw ?? 0;

  return (
    <g
      transform="translate(600, 580) scale(0.034)"
      opacity={currentScale > 34 ? Math.max(0.15, 1 - (currentScale - 34) * 0.14) : 1}
    >
      {/* Architectural Home Cutaway Shell */}
      <rect
        x={-520}
        y={-305}
        width={1040}
        height={555}
        rx={14}
        fill="#F5F2EA"
        stroke="#4C5760"
        strokeWidth={3}
      />
      {/* Roofline */}
      <polygon
        points="-535,-305 0,-365 535,-305"
        fill="#D6CFC0"
        stroke="#6C767E"
        strokeWidth={2.5}
      />

      {/* Underground Soil Cross-Section for Earth Rod */}
      <rect
        x={-520}
        y={250}
        width={1040}
        height={90}
        rx={6}
        fill="#8C7A65"
        opacity={0.85}
      />

      {/* Service Drop Entry (Top Left) */}
      <g
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('abc_bundled_cable')}
      >
        <path
          d="M -530 -255 L -445 -185 L -445 -100"
          fill="none"
          stroke={VOLTAGE_COLORS['200V']}
          strokeWidth={5}
        />
        <path
          d="M -530 -255 L -445 -185 L -445 -100"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2.2}
          className={netKw > 0 ? 'flow-particle-reverse' : 'flow-particle'}
        />
        {showLabels && (
          <text
            x={-485}
            y={-266}
            fill="#1F272D"
            fontSize={12.5}
            fontFamily="var(--font-mono)"
            fontWeight={700}
          >
            1φ3W 100/200 V Service Drop
          </text>
        )}
      </g>

      {/* Outdoor Bidirectional Smart Meter */}
      <g
        transform="translate(-495, -100)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('smart_bidirectional_meter')}
      >
        <rect
          x={0}
          y={0}
          width={118}
          height={128}
          rx={10}
          fill="#232C32"
          stroke={netKw > 0 ? VOLTAGE_COLORS.reverseFlow : '#4FD1C5'}
          strokeWidth={3}
        />
        <rect x={14} y={16} width={90} height={46} rx={5} fill="#0F172A" stroke="#334155" />
        {showLabels && (
          <>
            <text x={59} y={35} textAnchor="middle" fill={netKw > 0 ? '#4ADE80' : '#5EEAD4'} fontSize={12} fontFamily="var(--font-mono)" fontWeight={700}>
              {netKw > 0 ? `EXP +${netKw.toFixed(1)}kW` : `IMP ${Math.abs(netKw).toFixed(1)}kW`}
            </text>
            <text x={59} y={53} textAnchor="middle" fill="#94A3B8" fontSize={10} fontFamily="var(--font-mono)">
              200V · 50.0 Hz
            </text>
            <text x={59} y={86} textAnchor="middle" fill="#F4F1EA" fontSize={12} fontFamily="var(--font-sans)" fontWeight={700}>
              Smart Meter
            </text>
            <text x={59} y={104} textAnchor="middle" fill="#94A3B8" fontSize={10} fontFamily="var(--font-mono)">
              Bidirectional
            </text>
          </>
        )}
      </g>

      {/* Main Distribution Panel Enclosure */}
      <rect
        x={-340}
        y={-240}
        width={435}
        height={445}
        rx={12}
        fill="#E9E5DB"
        stroke="#2A343B"
        strokeWidth={3}
      />
      {showLabels && (
        <text
          x={-322}
          y={-212}
          fill="#1F272D"
          fontSize={15}
          fontFamily="var(--font-serif)"
          fontWeight={700}
        >
          Home Distribution Board (Bundenban · 100/200 V)
        </text>
      )}

      {/* Copper Wiring Busbars: L1, L2, N, PE */}
      <line x1={-377} y1={-36} x2={-320} y2={-36} stroke="#DC2626" strokeWidth={4} />
      <line x1={-377} y1={-22} x2={-320} y2={-22} stroke="#1F272D" strokeWidth={4} />
      <line x1={-377} y1={-8} x2={-320} y2={-8} stroke="#2563EB" strokeWidth={4} />

      {/* Main Breaker + RCCB + AFCI Top Row */}
      {[
        { x: -320, title: 'Main Breaker', sub: '60 A Limiter', color: '#1F272D', hint: 'main_service_breaker' },
        { x: -185, title: 'RCCB / GFCI', sub: '30 mA Trip', color: '#0288D1', hint: 'rccb_gfci' },
        { x: -50, title: 'AFCI Breaker', sub: 'Arc-Fault Guard', color: '#D97706', hint: 'afci_breaker' },
      ].map((dev) => (
        <g
          key={dev.title}
          transform={`translate(${dev.x}, -188)`}
          style={{ cursor: 'pointer' }}
          onClick={() => onSelectComponent(dev.hint)}
        >
          <rect
            x={0}
            y={0}
            width={120}
            height={78}
            rx={7}
            fill="#F8F6F1"
            stroke={dev.color}
            strokeWidth={2.4}
          />
          <rect x={42} y={10} width={36} height={14} rx={3} fill={dev.color} />
          {showLabels && (
            <>
              <text x={60} y={44} textAnchor="middle" fill="#1F272D" fontSize={12.5} fontFamily="var(--font-sans)" fontWeight={700}>
                {dev.title}
              </text>
              <text x={60} y={62} textAnchor="middle" fill="#4C5760" fontSize={10.5} fontFamily="var(--font-mono)">
                {dev.sub}
              </text>
            </>
          )}
        </g>
      ))}

      {/* DIN-Rail Bank of Type B/C/D MCBs */}
      <rect x={-322} y={-78} width={398} height={18} rx={3} fill="#94A3B8" />
      {[
        {
          x: -318,
          title: 'Lighting',
          sub: '15 A · B',
          amps: '3.2 A',
          color: VOLTAGE_COLORS['100V'],
          alert: false,
          hint: 'mcb_trip',
        },
        {
          x: -220,
          title: 'Cooktop',
          sub: '20 A · C',
          amps: `${inductionAmps.toFixed(1)} A`,
          color: simState.inductionCooktopOn ? '#C0553A' : VOLTAGE_COLORS['200V'],
          alert: false,
          hint: 'induction_cooktop',
        },
        {
          x: -122,
          title: 'Balcony PV',
          sub: `Wire ${balconyBlindness.wireCurrentAmps.toFixed(1)}A`,
          amps: `MCB ${balconyBlindness.gridImportAmps.toFixed(1)}A`,
          color: balconyBlindness.blindnessDanger ? VOLTAGE_COLORS.fault : '#D97706',
          alert: balconyBlindness.blindnessDanger,
          hint: 'balcony_solar_overload',
        },
        {
          x: -24,
          title: 'EV charger',
          sub: v2gExporting ? '40 A export' : '40 A · B',
          amps: v2gActive ? '32.0 A' : '0.0 A',
          color: v2gExporting ? VOLTAGE_COLORS.reverseFlow : '#0D9488',
          alert: false,
          hint: 'balcony_solar_v2g_wallbox',
        },
      ].map((mcb) => (
        <g
          key={mcb.title}
          transform={`translate(${mcb.x}, -56)`}
          style={{ cursor: 'pointer' }}
          onClick={() => onSelectComponent(mcb.hint)}
        >
          {mcb.alert && (
            <rect
              x={-4}
              y={-4}
              width={96}
              height={122}
              rx={9}
              fill="none"
              stroke={VOLTAGE_COLORS.fault}
              strokeWidth={3.5}
              className="fault-pulse"
            />
          )}
          <rect
            x={0}
            y={0}
            width={88}
            height={114}
            rx={6}
            fill={mcb.alert ? '#FEF2F2' : '#F8F6F1'}
            stroke={mcb.color}
            strokeWidth={2.4}
          />
          <rect x={28} y={10} width={32} height={14} rx={3} fill={mcb.color} />
          {showLabels && (
            <>
              <text x={44} y={44} textAnchor="middle" fill="#1F272D" fontSize={11} fontFamily="var(--font-sans)" fontWeight={700}>
                {mcb.title}
              </text>
              <text x={44} y={62} textAnchor="middle" fill="#4C5760" fontSize={9.5} fontFamily="var(--font-mono)">
                {mcb.sub}
              </text>
              <text x={44} y={92} textAnchor="middle" fill={mcb.color} fontSize={12} fontFamily="var(--font-mono)" fontWeight={700}>
                {mcb.amps}
              </text>
            </>
          )}
        </g>
      ))}

      {/* Balcony Breaker Blindness Callout Formula inside Panel */}
      {showLabels && (
        <g
          transform="translate(-318, 76)"
          style={{ cursor: 'pointer' }}
          onClick={() => onSelectComponent('balcony_solar_overload')}
        >
          <rect
            x={0}
            y={0}
            width={384}
            height={54}
            rx={7}
            fill={balconyBlindness.blindnessDanger ? 'rgba(185, 28, 28, 0.94)' : 'rgba(31, 39, 45, 0.9)'}
            stroke={balconyBlindness.blindnessDanger ? '#FCA5A5' : 'rgba(255,255,255,0.18)'}
          />
          <text x={14} y={22} fill="#FFFFFF" fontSize={12} fontFamily="var(--font-mono)" fontWeight={700}>
            I_wire = I_mcb ({balconyBlindness.gridImportAmps.toFixed(1)}A) + I_solar ({balconyBlindness.solarInjectedAmps.toFixed(1)}A) = {balconyBlindness.wireCurrentAmps.toFixed(1)}A
          </text>
          <text x={14} y={41} fill={balconyBlindness.blindnessDanger ? '#FEF08A' : '#A7F3D0'} fontSize={10.8} fontFamily="var(--font-sans)">
            {balconyBlindness.blindnessDanger
              ? 'Branch exceeds 20 A while the breaker sees less.'
              : 'Modelled wire current is within the 20 A limit.'}
          </text>
        </g>
      )}

      {/* Color-Coded L1 / L2 / N / PE Bus & Driven Earth Rod */}
      <g
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('copper_wiring_earth_rod')}
      >
        <line x1={-315} y1={160} x2={75} y2={160} stroke="#DC2626" strokeWidth={5} />
        <line x1={-315} y1={170} x2={75} y2={170} stroke="#1F272D" strokeWidth={5} />
        <line x1={-315} y1={180} x2={75} y2={180} stroke="#2563EB" strokeWidth={5} />
        <line x1={-315} y1={190} x2={75} y2={190} stroke="#16A34A" strokeWidth={5} />

        {/* Driven Copper Earth Rod into -2m Soil */}
        <line x1={-260} y1={190} x2={-260} y2={315} stroke="#B45309" strokeWidth={7} strokeLinecap="round" />
        {showLabels && (
          <>
            <text x={-308} y={152} fill="#1F272D" fontSize={10.5} fontFamily="var(--font-mono)" fontWeight={700}>
              L1 (Red) · L2 (Blk) · N (Blue) · PE (Grn)
            </text>
            <text x={-245} y={295} fill="#FEF3C7" fontSize={11.5} fontFamily="var(--font-mono)" fontWeight={700}>
              Copper Earth Rod (-2 m · &lt;10 Ω)
            </text>
          </>
        )}
      </g>

      {/* Right Side: Kitchen & Appliance Alcove (Centered around (0,0) -> Zoom Z5 target!) */}
      <g
        transform="translate(135, -240)"
        style={{ cursor: 'pointer' }}
        onClick={() => onSelectComponent('induction_cooktop')}
      >
        <rect
          x={0}
          y={0}
          width={355}
          height={445}
          rx={12}
          fill="#EFECE4"
          stroke={VOLTAGE_COLORS['200V']}
          strokeWidth={2.5}
        />
        {/* Feed wires from panel to Kitchen/Socket zone */}
        <path
          d="M -40 240 L 115 240"
          fill="none"
          stroke={simState.inductionCooktopOn ? '#C0553A' : VOLTAGE_COLORS['200V']}
          strokeWidth={5}
        />
        {simState.inductionCooktopOn && (
          <path
            d="M -40 240 L 115 240"
            fill="none"
            stroke="#FEF08A"
            strokeWidth={2.2}
            className="flow-particle--fast"
          />
        )}
        {showLabels && (
          <>
            <text x={177} y={32} textAnchor="middle" fill="#1F272D" fontSize={15} fontFamily="var(--font-serif)" fontWeight={700}>
              Kitchen and garage
            </text>
            <text x={177} y={54} textAnchor="middle" fill="#4C5760" fontSize={11.5} fontFamily="var(--font-mono)">
              3 kW cooktop · 800 W PV · 7 kW EV charger
            </text>
            <image href="./photos/induction_cooktop_inverter.jpg" x={36} y={70} width={282} height={104} preserveAspectRatio="xMidYMid slice"/>
            <image href="./photos/balcony_solar_v2g_wallbox.jpg" x={36} y={305} width={282} height={118} preserveAspectRatio="xMidYMid slice" style={{cursor:'pointer'}} onClick={e=>{e.stopPropagation();onSelectComponent('balcony_solar_v2g_wallbox')}}/>
            <rect x={36} y={180} width={282} height={115} rx={10} fill="#232C32" stroke="#4FD1C5" strokeWidth={2} />
            <text x={177} y={226} textAnchor="middle" fill="#5EEAD4" fontSize={14} fontFamily="var(--font-mono)" fontWeight={700}>
              {simState.inductionCooktopOn
                ? `INDUCTION ACTIVE: ${simState.inductionPowerKw.toFixed(1)} kW`
                : 'INDUCTION UNPLUGGED (0.0 kW)'}
            </text>
            <text x={177} y={252} textAnchor="middle" fill="#CBD5E1" fontSize={11.5} fontFamily="var(--font-sans)">
              Select Socket to see the inverter and coils
            </text>
          </>
        )}
      </g>
    </g>
  );
};
