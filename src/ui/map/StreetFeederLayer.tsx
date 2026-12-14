import React from 'react';
import type { GlobalSimState, V2gSimResult, ZoomLevel } from '../../types/grid';
import { BUILDING_ARCHETYPES, VOLTAGE_COLORS } from '../../data/gridTopology';

export interface StreetFeederLayerProps {
  activeZoom: ZoomLevel;
  currentScale: number;
  feederSim: V2gSimResult;
  simState: GlobalSimState;
  onSelectComponent: (hint: string) => void;
}

export const StreetFeederLayer: React.FC<StreetFeederLayerProps> = ({
  activeZoom,
  currentScale,
  feederSim,
  onSelectComponent,
}) => {
  // World (600, 580) * 0.075 -> local -560..560 maps cleanly at Z3 (scale 12.0)
  if (currentScale < 6.5 || currentScale >= 22.0) return null;

  const showLabels = activeZoom === 3;
  const reverse = feederSim.reversePowerFlow;

  // Pick representative nodes from feederSim.nodes for the 5 archetypes
  const findNode = (arch: 'smart_v2g' | 'older_balcony' | 'apartment' | 'commercial_ev' | 'industrial') =>
    feederSim.nodes.find((n) => n.archetype === arch) ?? feederSim.nodes[0];

  const smartNode = findNode('smart_v2g');
  const balconyNode = findNode('older_balcony');
  const aptNode = findNode('apartment');
  const commNode = findNode('commercial_ev');
  const indNode = findNode('industrial');

  const buildings: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    node: typeof smartNode;
    arch: (typeof BUILDING_ARCHETYPES)[number];
    hint: string;
    isZoomTarget?: boolean;
  }> = [
    {
      x: -445,
      y: 53,
      w: 165,
      h: 165,
      node: balconyNode,
      arch: BUILDING_ARCHETYPES[1],
      hint: 'balcony_solar_overload',
    },
    {
      // Centered near (0,0) = world (600, 580) so zooming to Z4 dives straight into Home Panel!
      x: -115,
      y: -120,
      w: 230,
      h: 240,
      node: smartNode,
      arch: BUILDING_ARCHETYPES[0],
      hint: 'smart_bidirectional_meter',
      isZoomTarget: true,
    },
    {
      x: -274,
      y: 53,
      w: 145,
      h: 175,
      node: aptNode,
      arch: BUILDING_ARCHETYPES[2],
      hint: 'rccb_gfci',
    },
    {
      x: 165,
      y: -155,
      w: 175,
      h: 150,
      node: commNode,
      arch: BUILDING_ARCHETYPES[3],
      hint: 'pad_transformer_300kva',
    },
    {
      x: 300,
      y: 53,
      w: 235,
      h: 165,
      node: indNode,
      arch: BUILDING_ARCHETYPES[4],
      hint: 'pf_correction_capacitor',
    },
  ];

  return (
    <g
      transform="translate(600, 580) scale(0.075)"
      opacity={currentScale > 17.5 ? Math.max(0.15, 1 - (currentScale - 17.5) * 0.25) : 1}
    >
      {/* Street Ground */}
      <rect
        x={-540}
        y={-320}
        width={1080}
        height={640}
        rx={16}
        fill="var(--bg-secondary)"
        stroke="#9FA69C"
        strokeWidth={2.5}
      />

      {/* Asphalt Avenue */}
      <rect x={-540} y={-20} width={1080} height={54} fill="#525B63" opacity={0.85} />
      <line
        x1={-520}
        y1={7}
        x2={520}
        y2={7}
        stroke="#E7E3D8"
        strokeWidth={2.5}
        strokeDasharray="18 14"
      />

      {/* Overhead 6.6 kV ACSR Feeder Line */}
      <line
        x1={-500}
        y1={-215}
        x2={480}
        y2={-215}
        stroke={reverse ? VOLTAGE_COLORS.reverseFlow : VOLTAGE_COLORS['6.6kV']}
        strokeWidth={6}
      />
      <line
        x1={-500}
        y1={-215}
        x2={480}
        y2={-215}
        stroke={reverse ? '#BBF7D0' : '#FFFFFF'}
        strokeWidth={2.5}
        className={reverse ? 'flow-particle-reverse' : 'flow-particle--fast'}
      />

      {/* LV ABC Aerial Bundled Cable along poles */}
      <line
        x1={-460}
        y1={-172}
        x2={340}
        y2={-172}
        stroke={VOLTAGE_COLORS['200V']}
        strokeWidth={4}
      />

      {/* Pole Hardware: Poles, Insulators, Recloser, Dropout Fuse, 50 kVA Can, Cap Can */}
      {[
        { x: -420, label: 'Recloser', sub: '6.6 kV', hint: 'auto_recloser', color: '#0D9488' },
        { x: -240, label: 'Dropout fuse', sub: 'Fuse cutout', hint: 'dropout_fuse', color: '#EA580C' },
        {
          x: -35,
          label: '50 kVA transformer',
          sub: `${feederSim.poleTransformerLoadPct.toFixed(0)}% · ${feederSim.transformerHotSpotC.toFixed(0)}°C`,
          hint: 'pole_transformer_50kva',
          color: feederSim.poleTransformerLoadPct > 100 ? VOLTAGE_COLORS.fault : '#D97706',
        },
        { x: 155, label: 'Pole capacitor', sub: 'Switched VAR Bank', hint: 'pole_capacitor_can', color: VOLTAGE_COLORS.reactive },
      ].map((pole) => (
        <g
          key={pole.label}
          transform={`translate(${pole.x}, -215)`}
          style={{ cursor: 'pointer' }}
          onClick={() => onSelectComponent(pole.hint)}
        >
          {/* Concrete Utility Pole */}
          <rect x={-7} y={-16} width={14} height={215} rx={3} fill="#9CA3AF" stroke="#4B5563" strokeWidth={1.6} />
          {/* Crossarm */}
          <rect x={-26} y={-6} width={52} height={7} rx={2} fill="#6B7280" />
          {/* Porcelain/Polymer Insulators */}
          <circle cx={-18} cy={-9} r={4} fill="#F8FAFC" stroke="#475569" strokeWidth={1.4} />
          <circle cx={18} cy={-9} r={4} fill="#F8FAFC" stroke="#475569" strokeWidth={1.4} />

          {/* Equipment Box / Can */}
          <rect
            x={-20}
            y={22}
            width={40}
            height={34}
            rx={6}
            fill="#F8F6F1"
            stroke={pole.color}
            strokeWidth={2.4}
          />
          {showLabels && (
            <g transform="translate(0, -34)">
              <rect
                x={-84}
                y={-22}
                width={168}
                height={34}
                rx={5}
                fill="rgba(31, 39, 45, 0.9)"
                stroke={pole.color}
                strokeWidth={1.2}
              />
              <text x={0} y={-7} textAnchor="middle" fill="#FFFFFF" fontSize={13} fontFamily="var(--font-sans)" fontWeight={700}>
                {pole.label}
              </text>
              <text x={0} y={6} textAnchor="middle" fill="#CBD5E1" fontSize={11} fontFamily="var(--font-mono)">
                {pole.sub}
              </text>
            </g>
          )}
        </g>
      ))}

      {/* Service Drops & Buildings */}
      {buildings.map((b) => {
        const exporting = (b.node?.netExportKw ?? 0) > 0.1;
        const devPct = b.node?.voltageDeviationPct ?? 0;
        const status = b.node?.status ?? 'normal';
        const badgeColor =
          status === 'overvoltage'
            ? VOLTAGE_COLORS.fault
            : status === 'undervoltage'
              ? VOLTAGE_COLORS.curtailment
              : exporting
                ? VOLTAGE_COLORS.reverseFlow
                : '#1A6B6D';

        const cx = b.x + b.w / 2;
        const dropTopY = b.arch.id === 'industrial' ? -215 : -172;

        return (
          <g key={b.arch.id}>
            {/* Service Drop Line */}
            <path
              d={`M ${cx} ${dropTopY} L ${cx} ${b.y}`}
              fill="none"
              stroke={exporting ? VOLTAGE_COLORS.reverseFlow : VOLTAGE_COLORS['200V']}
              strokeWidth={3.5}
            />
            <path
              d={`M ${cx} ${dropTopY} L ${cx} ${b.y}`}
              fill="none"
              stroke={exporting ? '#BBF7D0' : '#FFFFFF'}
              strokeWidth={2}
              className={exporting ? 'flow-particle-reverse' : 'flow-particle'}
            />

            {/* Building Card */}
            <g
              transform={`translate(${b.x}, ${b.y})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectComponent(b.hint)}
            >
              {status !== 'normal' && (
                <rect
                  x={-5}
                  y={-5}
                  width={b.w + 10}
                  height={b.h + 10}
                  rx={12}
                  fill="none"
                  stroke={badgeColor}
                  strokeWidth={3.5}
                  className="fault-pulse"
                />
              )}
              <rect
                x={0}
                y={0}
                width={b.w}
                height={b.h}
                rx={9}
                fill={b.isZoomTarget ? '#F9F7F1' : '#F2EFE8'}
                stroke={b.isZoomTarget ? VOLTAGE_COLORS['6.6kV'] : '#6C767E'}
                strokeWidth={b.isZoomTarget ? 3 : 2}
              />
              {/* Solar panels on roof */}
              {b.arch.solarCapacityKw > 0 && (
                <rect
                  x={14}
                  y={12}
                  width={b.w - 28}
                  height={22}
                  rx={3}
                  fill="var(--shelf)"
                  stroke="#60A5FA"
                  strokeWidth={1.2}
                />
              )}

              {showLabels && (
                <>
                  <text
                    x={b.w / 2}
                    y={56}
                    textAnchor="middle"
                    fill="#1F272D"
                    fontSize={13.5}
                    fontFamily="var(--font-serif)"
                    fontWeight={700}
                  >
                    {b.arch.shortLabel}
                  </text>
                  <text
                    x={b.w / 2}
                    y={74}
                    textAnchor="middle"
                    fill="#4C5760"
                    fontSize={10.5}
                    fontFamily="var(--font-mono)"
                  >
                    {b.arch.serviceTier}
                  </text>

                  {/* Voltage Deviation Badge */}
                  <rect
                    x={18}
                    y={86}
                    width={b.w - 36}
                    height={26}
                    rx={13}
                    fill={badgeColor}
                  />
                  <text
                    x={b.w / 2}
                    y={103}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={12}
                    fontFamily="var(--font-mono)"
                    fontWeight={700}
                  >
                    {devPct >= 0 ? '+' : ''}
                    {devPct.toFixed(1)}% ({Math.round(b.node?.voltageV ?? 200)}V)
                  </text>

                  {/* Net Export / Import */}
                  <text
                    x={b.w / 2}
                    y={130}
                    textAnchor="middle"
                    fill={exporting ? '#15803D' : '#1F272D'}
                    fontSize={13}
                    fontFamily="var(--font-mono)"
                    fontWeight={700}
                  >
                    {exporting
                      ? `▲ EXPORT +${(b.node?.netExportKw ?? 0).toFixed(1)} kW`
                      : `▼ LOAD ${Math.abs(b.node?.netExportKw ?? 0).toFixed(1)} kW`}
                  </text>

                  {b.isZoomTarget && (
                    <text
                      x={b.w / 2}
                      y={b.h - 14}
                      textAnchor="middle"
                      fill="#0D9488"
                      fontSize={11}
                      fontFamily="var(--font-mono)"
                      fontWeight={700}
                    >
                      Next · Home panel
                    </text>
                  )}
                </>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
};
