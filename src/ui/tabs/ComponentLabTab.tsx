import { ReferencePhoto } from '../ReferencePhoto';
import React, { useMemo, useState } from 'react';
import { MapPin, ArrowRight, Layers, Cpu, Wrench, Globe, AlertOctagon, Car } from 'lucide-react';
import type { AnimationId } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';
import { COMPONENT_BY_ID } from '../../data/componentCatalog';
import {
  ANIMATION_LIST,
  ANIMATION_METADATA,
  ComponentMicroAnim,
  type AnimationCategory,
} from '../animations/ComponentMicroAnim';

export interface ComponentLabTabProps {
  selectedAnimationId: AnimationId;
  onSelectAnimation: (id: AnimationId) => void;
  onJumpToMap: (componentId: string) => void;
}

const CATEGORY_FILTERS: Array<{ id: 'all' | AnimationCategory; label: string }> = [
  { id: 'all', label: 'All 18 Labs' },
  { id: 'protection', label: 'Protection & Relays' },
  { id: 'reactive_power', label: 'Reactive & Voltage' },
  { id: 'hvdc_inertia', label: 'HVDC & Inertia' },
  { id: 'wires_insulators', label: 'Wires & Insulators' },
  { id: 'home_v2g', label: 'Home & V2G' },
];

export const ComponentLabTab: React.FC<ComponentLabTabProps> = ({
  selectedAnimationId,
  onSelectAnimation,
  onJumpToMap,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnimationCategory>('all');

  const filteredAnimations = useMemo(() => {
    if (categoryFilter === 'all') return ANIMATION_LIST;
    return ANIMATION_LIST.filter((a) => a.category === categoryFilter);
  }, [categoryFilter]);

  const activeMeta = ANIMATION_METADATA[selectedAnimationId] ?? ANIMATION_LIST[0];
  const linkedSpec = COMPONENT_BY_ID[activeMeta.componentId];

  const relatedAnimated = useMemo(() => {
    if (!linkedSpec) return [];
    return linkedSpec.relatedIds
      .map((rid) => COMPONENT_BY_ID[rid])
      .filter((c) => c && c.animationId);
  }, [linkedSpec]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        padding: '16px 20px 28px',
        width: '100%', maxWidth: '1400px',
        margin: '0 auto',
        color: 'var(--ink-primary, #1F272D)',
      }}
    >
      {/* Top Editorial Banner */}
      <div
        style={{
          backgroundColor: 'var(--bg-card, #F2EFE8)',
          border: '1px solid var(--border-strong, #B8B2A4)',
          borderRadius: '10px',
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'Newsreader, Georgia, serif',
              fontSize: '22px',
              fontWeight: 700,
              color: 'var(--ink-primary, #1F272D)',
            }}
          >
            Grid Component Physics Lab — With vs. Without Simulations
          </div>
          <div style={{ fontSize: '13px', color: 'var(--ink-secondary, #4C5760)', marginTop: '2px' }}>
            Toggle any of the 18 grid mechanisms between active protection/compensation and bypassed failure mode.
          </div>
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {CATEGORY_FILTERS.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? 'var(--teal, #1A6B6D)' : 'var(--border-strong, #B8B2A4)'}`,
                  backgroundColor: active ? 'var(--teal, #1A6B6D)' : 'var(--bg-secondary, #EBE7DE)',
                  color: active ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Lab Layout */}
      <div className="lab-layout"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(270px, 330px) minmax(0, 1fr)',
          gap: '16px',
          alignItems: 'start',
        }}
      >
        {/* Left: 18 Micro-Animation Selector Rail */}
        <div
          style={{
            backgroundColor: 'var(--bg-card, #F2EFE8)',
            border: '1px solid var(--border-strong, #B8B2A4)',
            borderRadius: '10px',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            maxHeight: '760px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--ink-muted, #6C767E)',
              padding: '4px 6px',
            }}
          >
            Select Physics Scene ({filteredAnimations.length})
          </div>

          {filteredAnimations.map((anim) => {
            const selected = anim.id === activeMeta.id;
            return (
              <button
                key={anim.id}
                type="button"
                onClick={() => onSelectAnimation(anim.id)}
                style={{
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: '8px',
                  border: `1px solid ${selected ? 'var(--teal, #1A6B6D)' : 'var(--border-hairline, #D3CEC2)'}`,
                  backgroundColor: selected ? '#E1ECEB' : '#FAF8F3',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  transition: 'all 100ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      color: 'var(--ink-muted, #6C767E)',
                    }}
                  >
                    {anim.sectionRef} · {anim.categoryLabel}
                  </span>
                  <span
                    style={{
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: VOLTAGE_COLORS[anim.voltageTier],
                      color: '#FFFFFF',
                    }}
                  >
                    {anim.voltageTier}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: selected ? '#114A4C' : 'var(--ink-primary, #1F272D)',
                  }}
                >
                  {anim.shortTitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Large Interactive Theater + Linked Catalog Spec Sheet */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <ComponentMicroAnim
            animationId={activeMeta.id}
            onSelectAnimation={onSelectAnimation}
          />

          {linkedSpec && (
            <div
              style={{
                backgroundColor: 'var(--bg-card, #F2EFE8)',
                border: '1px solid var(--border-strong, #B8B2A4)',
                borderRadius: '10px',
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              {/* Title + Inspect on Grid Map CTA */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  borderBottom: '1px solid var(--border-hairline, #D3CEC2)',
                  paddingBottom: '12px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      color: 'var(--ink-muted, #6C767E)',
                    }}
                  >
                    <span>CHAPTER {linkedSpec.chapter}</span>
                    <span>·</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{linkedSpec.section}</span>
                    <span>·</span>
                    <span>Zoom Z{linkedSpec.zoomLevel}</span>
                  </div>
                  <div
                    style={{
                      fontFamily: 'Newsreader, Georgia, serif',
                      fontSize: '19px',
                      fontWeight: 700,
                      marginTop: '2px',
                    }}
                  >
                    {linkedSpec.name}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToMap(linkedSpec.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--masthead, #2A343B)',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <MapPin size={14} />
                  Inspect on Grid Map (Z{linkedSpec.zoomLevel})
                  <ArrowRight size={14} />
                </button>
              </div>

              {/* How It Works */}
              <div style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--ink-primary, #1F272D)' }}>
                {linkedSpec.howItWorks}
              </div>

              {/* Engineering Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    backgroundColor: 'var(--bg-secondary, #EBE7DE)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)' }}>
                    <Layers size={13} />
                    MATERIALS &amp; DIELECTRIC
                  </div>
                  <div style={{ fontSize: '12.5px', marginTop: '4px', lineHeight: 1.4 }}>{linkedSpec.materials}</div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--bg-secondary, #EBE7DE)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)' }}>
                    <Wrench size={13} />
                    TYPICAL RATINGS
                  </div>
                  <div style={{ fontSize: '12.5px', fontFamily: 'JetBrains Mono, monospace', marginTop: '4px', lineHeight: 1.4 }}>
                    {linkedSpec.typicalRatings}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#FBE5E5',
                    border: '1px solid #E5A99B',
                    borderRadius: '8px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: '#991B1B' }}>
                    <AlertOctagon size={13} />
                    WITHOUT THIS COMPONENT
                  </div>
                  <div style={{ fontSize: '12.5px', marginTop: '4px', lineHeight: 1.4, color: '#7F1D1D' }}>
                    {linkedSpec.withoutItConsequence}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#E3EFE6',
                    border: '1px solid #9DC3A7',
                    borderRadius: '8px',
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: '#264D31' }}>
                    <Car size={13} />
                    V2G &amp; SOLAR IMPACT ({linkedSpec.v2gImpact.toUpperCase()})
                  </div>
                  <div style={{ fontSize: '12.5px', marginTop: '4px', lineHeight: 1.4, color: '#1E3F27' }}>
                    {linkedSpec.v2gNotes}
                  </div>
                </div>
              </div>

              <ReferencePhoto id={linkedSpec.id}/>
            {/* JP / US / EU Standards Comparison */}
              <div
                style={{
                  backgroundColor: '#FAF8F3',
                  border: '1px solid var(--border-hairline, #D3CEC2)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)', marginBottom: '6px' }}>
                  <Globe size={13} />
                  GLOBAL GRID STANDARDS COMPARISON
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px', fontSize: '12px' }}>
                  <div>
                    <strong>JP (50 Hz):</strong> {linkedSpec.globalEquivalents.jp}
                  </div>
                  <div>
                    <strong>US (60 Hz):</strong> {linkedSpec.globalEquivalents.us}
                  </div>
                  <div>
                    <strong>EU (50 Hz):</strong> {linkedSpec.globalEquivalents.eu}
                  </div>
                </div>
              </div>

              {/* Related Physics Animations */}
              {relatedAnimated.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)' }}>
                    <Cpu size={13} />
                    Related Physics Labs:
                  </span>
                  {relatedAnimated.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => rel.animationId && onSelectAnimation(rel.animationId)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        border: '1px solid var(--teal, #1A6B6D)',
                        backgroundColor: '#EAF2F2',
                        color: 'var(--teal, #1A6B6D)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {rel.section} {rel.shortName} →
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComponentLabTab;
