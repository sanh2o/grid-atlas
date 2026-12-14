import React from 'react';
import type { DispatchHourResult, GlobalSimState, V2gSimResult } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

export interface ExtrudedElevationLayerProps {
  simState: GlobalSimState;
  dispatchHour: DispatchHourResult;
  feederSim: V2gSimResult;
  onSelectComponent: (hint: string) => void;
}

export const ExtrudedElevationLayer: React.FC<ExtrudedElevationLayerProps> = ({
  simState,
  dispatchHour,
  feederSim,
  onSelectComponent,
}) => {
  const reverse = feederSim.reversePowerFlow;

  const strata: Array<{
    elev: string;
    title: string;
    y: number;
    accent: string;
    pins: Array<{ x: number; label: string; sub: string; hint: string }>;
  }> = [
    {
      elev: '+65 m',
      title: '500 kV Transmission Spine & OPGW',
      y: 95,
      accent: VOLTAGE_COLORS['500kV'],
      pins: [
        { x: 375, label: '500 kV Lattice Pylon', sub: '4× Bundled ACSR/ACCC', hint: 'lattice_tower_500kv' },
        { x: 640, label: 'OPGW Shield Wire', sub: '24-Fiber Lightning Guard', hint: 'shield_wire_opgw' },
        {
          x: 900,
          label: 'Thermal Sag Monitor',
          sub: `${dispatchHour.ambientTempC.toFixed(0)}°C · ${dispatchHour.corridorCongested ? 'CONGESTED' : 'NOMINAL'}`,
          hint: 'accc_vs_acsr_sag',
        },
      ],
    },
    {
      elev: '+18 m',
      title: '275 / 66 kV Bulk & Dist Substations',
      y: 225,
      accent: VOLTAGE_COLORS['275kV'],
      pins: [
        { x: 375, label: 'SF₆ GIS Switchgear', sub: '275 kV Metal-Clad', hint: 'sf6_gis' },
        { x: 640, label: '275/66 kV OLTC', sub: 'On-Load Tap ±10%', hint: 'oltc_transformer' },
        { x: 900, label: 'Sync Condenser + Cap', sub: `${dispatchHour.systemInertiaGws.toFixed(0)} GWs Inertia`, hint: 'synchronous_inertia' },
      ],
    },
    {
      elev: '+12 m',
      title: '6.6 kV Street Utility Poles & Cans',
      y: 355,
      accent: VOLTAGE_COLORS['6.6kV'],
      pins: [
        { x: 375, label: 'Auto-Recloser & Fuse', sub: '6.6 kV Bidirectional', hint: 'auto_recloser' },
        {
          x: 640,
          label: '50 kVA Pole Can',
          sub: `${feederSim.poleTransformerLoadPct.toFixed(0)}% · ${feederSim.transformerHotSpotC.toFixed(0)}°C`,
          hint: 'pole_transformer_50kva',
        },
        { x: 900, label: 'Polymer Insulator', sub: 'Salt-Fog Sheds', hint: 'polymer_insulator' },
      ],
    },
    {
      elev: '+1 m',
      title: 'Home Panel, Induction & V2G Garage',
      y: 485,
      accent: VOLTAGE_COLORS['200V'],
      pins: [
        { x: 375, label: 'Smart Meter & RCCB', sub: 'Bidirectional + 30mA', hint: 'smart_bidirectional_meter' },
        {
          x: 640,
          label: 'DIN-Rail MCBs',
          sub: `Balcony PV ${simState.pluginSolarPct}%`,
          hint: 'balcony_solar_overload',
        },
        {
          x: 900,
          label: '3 kW Induction & V2G',
          sub: simState.inductionCooktopOn ? `${simState.inductionPowerKw.toFixed(1)} kW Active` : 'Plugged Out',
          hint: 'induction_cooktop',
        },
      ],
    },
    {
      elev: '-2 m / -15 m',
      title: 'Buried XLPE Tunnels & Copper Earth Rods',
      y: 615,
      accent: '#B45309',
      pins: [
        { x: 375, label: '275 kV XLPE Tunnel', sub: 'Deep Urban Cross-Linked PE', hint: 'xlpe_tunnel_275kv' },
        { x: 640, label: 'Peterson Ground Coil', sub: 'Arc Suppression Neutral', hint: 'peterson_coil' },
        { x: 900, label: 'Driven Earth Rod', sub: '-2 m Soil < 10 Ω', hint: 'copper_wiring_earth_rod' },
      ],
    },
  ];

  return (
    <g>
      {/* Blueprint Dark Editorial Backdrop */}
      <rect x={0} y={0} width={1200} height={760} fill="#1E2830" />

      {/* Title Banner */}
      <text
        x={600}
        y={42}
        textAnchor="middle"
        fill="#F4F1EA"
        fontSize={20}
        fontFamily="var(--font-serif)"
        fontWeight={700}
      >
        2.5D Extruded Elevation Cutaway — Sky (+65 m) to Subsurface (-15 m)
      </text>
      <text
        x={600}
        y={62}
        textAnchor="middle"
        fill="#94A3B8"
        fontSize={11.5}
        fontFamily="var(--font-mono)"
      >
        Click any stratum pin to open engineering specs & With/Without physics simulation
      </text>

      {/* Glowing Step-Down Transformer Vertical Shafts */}
      {[375, 640, 900].map((sx, idx) => (
        <g key={sx}>
          <line
            x1={sx}
            y1={115}
            x2={sx}
            y2={635}
            stroke={reverse && idx === 2 ? VOLTAGE_COLORS.reverseFlow : '#38BDF8'}
            strokeWidth={6}
            opacity={0.22}
          />
          <line
            x1={sx}
            y1={115}
            x2={sx}
            y2={635}
            stroke={reverse && idx === 2 ? VOLTAGE_COLORS.reverseFlow : '#7DD3FC'}
            strokeWidth={2.5}
            className={reverse && idx === 2 ? 'flow-particle-reverse' : 'flow-particle'}
          />
        </g>
      ))}

      {/* Isometric Slab Strata */}
      {strata.map((st) => (
        <g key={st.elev}>
          {/* 2.5D Isometric Slab */}
          <polygon
            points={`235,${st.y + 18} 275,${st.y - 16} 1055,${st.y - 16} 1015,${st.y + 18}`}
            fill="rgba(242, 239, 232, 0.08)"
            stroke={st.accent}
            strokeWidth={1.6}
          />
          <polygon
            points={`235,${st.y + 18} 1015,${st.y + 18} 1015,${st.y + 28} 235,${st.y + 28}`}
            fill={st.accent}
            opacity={0.35}
          />

          {/* Elevation & Stratum Title */}
          <rect
            x={210}
            y={st.y - 44}
            width={235}
            height={24}
            rx={4}
            fill="rgba(15, 23, 42, 0.85)"
            stroke={st.accent}
            strokeWidth={1}
          />
          <text
            x={220}
            y={st.y - 28}
            fill="#FFFFFF"
            fontSize={11}
            fontFamily="var(--font-mono)"
            fontWeight={700}
          >
            {st.elev} · {st.title}
          </text>

          {/* Clickable Component Pins */}
          {st.pins.map((pin) => (
            <g
              key={pin.label}
              transform={`translate(${pin.x}, ${st.y - 2})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectComponent(pin.hint)}
            >
              <circle r={8} fill={st.accent} stroke="#FFFFFF" strokeWidth={2} />
              <rect
                x={-88}
                y={-42}
                width={176}
                height={34}
                rx={6}
                fill="#F2EFE8"
                stroke={st.accent}
                strokeWidth={1.8}
              />
              <text
                x={0}
                y={-27}
                textAnchor="middle"
                fill="#1F272D"
                fontSize={11}
                fontFamily="var(--font-sans)"
                fontWeight={700}
              >
                {pin.label}
              </text>
              <text
                x={0}
                y={-14}
                textAnchor="middle"
                fill="#4C5760"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
              >
                {pin.sub}
              </text>
            </g>
          ))}
        </g>
      ))}
    </g>
  );
};
