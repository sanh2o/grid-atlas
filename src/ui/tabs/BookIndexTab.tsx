import { ReferencePhoto } from '../ReferencePhoto';
import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Search,
  MapPin,
  Play,
  ChevronDown,
  ChevronRight,
  Globe,
  AlertOctagon,
  Car,
  Link2,
  X,
} from 'lucide-react';
import type { AnimationId, GridComponentSpec, VoltageTier } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';
import {
  CHAPTER_TITLES,
  COMPONENT_BY_ID,
  COMPONENT_CATALOG,
} from '../../data/componentCatalog';

export interface BookIndexTabProps {
  onJumpToMap: (componentId: string) => void;
  onJumpToAnimation: (animationId: AnimationId) => void;
}

type IndexViewMode = 'photos' | 'chapters' | 'az';
type V2gFilter = 'all' | GridComponentSpec['v2gImpact'];

const VOLTAGE_TIERS: Array<'all' | VoltageTier> = [
  'all',
  '500kV',
  'HVDC',
  '275kV',
  '66kV',
  '6.6kV',
  '200V',
  '100V',
];

const V2G_FILTERS: Array<{ id: V2gFilter; label: string }> = [
  { id: 'all', label: 'All V2G Impact' },
  { id: 'critical', label: 'Critical' },
  { id: 'high', label: 'High' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'low', label: 'Low' },
  { id: 'none', label: 'None' },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const V2G_BADGE_STYLE: Record<
  GridComponentSpec['v2gImpact'],
  { bg: string; border: string; text: string }
> = {
  critical: { bg: '#FBE5E5', border: '#C0553A', text: '#991B1B' },
  high: { bg: '#F7EEDB', border: '#B58129', text: '#7C530D' },
  moderate: { bg: '#EAF2F2', border: '#1A6B6D', text: '#114A4C' },
  low: { bg: '#EBE7DE', border: '#B8B2A4', text: '#4C5760' },
  none: { bg: '#F2EFE8', border: '#D3CEC2', text: '#6C767E' },
};

function sortKeyLetter(comp: GridComponentSpec): string {
  const ch = comp.name.replace(/^[^A-Za-z0-9]+/, '').charAt(0).toUpperCase();
  if (ch >= 'A' && ch <= 'Z') return ch;
  // Numbers like 275/66kV or 3 kW or 50 kVA -> index under first alphabetic word or '#'
  const alphaMatch = comp.name.match(/[A-Za-z]/);
  return alphaMatch ? alphaMatch[0].toUpperCase() : '#';
}

export const BookIndexTab: React.FC<BookIndexTabProps> = ({
  onJumpToMap,
  onJumpToAnimation,
}) => {
  const [viewMode, setViewMode] = useState<IndexViewMode>('photos');
  const [searchQuery, setSearchQuery] = useState('');
  const [voltageFilter, setVoltageFilter] = useState<'all' | VoltageTier>('all');
  const [v2gFilter, setV2gFilter] = useState<V2gFilter>('all');
  const [activeChapterJump, setActiveChapterJump] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({

  });

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const letterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const filteredComponents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COMPONENT_CATALOG.filter((c) => {
      if (voltageFilter !== 'all' && c.voltageTier !== voltageFilter) return false;
      if (v2gFilter !== 'all' && c.v2gImpact !== v2gFilter) return false;
      if (activeChapterJump !== null && viewMode !== 'az' && c.chapter !== activeChapterJump) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        c.name,
        c.shortName,
        c.section,
        c.materials,
        c.physicsFormula,
        c.summary,
        c.typicalRatings,
        c.v2gNotes,
        c.globalEquivalents.jp,
        c.globalEquivalents.us,
        c.globalEquivalents.eu,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, voltageFilter, v2gFilter, activeChapterJump, viewMode]);

  const chaptersGrouped = useMemo(() => {
    const map = new Map<number, GridComponentSpec[]>();
    for (let ch = 1; ch <= 8; ch++) map.set(ch, []);
    for (const c of filteredComponents) {
      map.get(c.chapter)?.push(c);
    }
    return Array.from(map.entries()).filter(([, items]) => items.length > 0);
  }, [filteredComponents]);

  const azGrouped = useMemo(() => {
    const sorted = [...filteredComponents].sort((a, b) => a.name.localeCompare(b.name));
    const groups = new Map<string, GridComponentSpec[]>();
    for (const c of sorted) {
      const letter = sortKeyLetter(c);
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter)!.push(c);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredComponents]);

  const availableLetters = useMemo(() => new Set(azGrouped.map(([l]) => l)), [azGrouped]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSeeAlso = (targetId: string) => {
    // Ensure filters don't hide the target component
    setSearchQuery('');
    setVoltageFilter('all');
    setV2gFilter('all');
    setActiveChapterJump(null);
    setExpandedIds((prev) => ({ ...prev, [targetId]: true }));
    requestAnimationFrame(() => {
      setTimeout(() => {
        cardRefs.current[targetId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
    });
  };

  const jumpToLetter = (letter: string) => {
    letterRefs.current[letter]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderCard = (c: GridComponentSpec) => {
    const isExpanded = !!expandedIds[c.id];
    const v2gBadge = V2G_BADGE_STYLE[c.v2gImpact];
    return (
      <div className={isExpanded?'entry expanded':'entry'}
        key={c.id}
        ref={(el) => {
          cardRefs.current[c.id] = el;
        }}
        style={{
          backgroundColor: 'var(--bg-card, #F2EFE8)',
          border: `1px solid ${isExpanded ? 'var(--teal, #1A6B6D)' : 'var(--border-strong, #B8B2A4)'}`,
          borderRadius: '10px',
          overflow: 'hidden',
          transition: 'border-color 120ms ease',
        }}
      >
        {/* Card Header Row */}
        <button
          type="button"
          onClick={() => {
            toggleExpand(c.id);
            if(viewMode==='photos') requestAnimationFrame(()=>cardRefs.current[c.id]?.scrollIntoView({block:isExpanded?'nearest':'start'}));
          }}
          style={{
            width: '100%',
            textAlign: 'left',
            padding: '12px 15px',
            border: 'none',
            backgroundColor: isExpanded ? '#EAE6DC' : 'transparent',
            cursor: 'pointer',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 400px' }}>
            <ReferencePhoto id={c.id} small/>
            {isExpanded ? <ChevronDown size={16} color="#1A6B6D" /> : <ChevronRight size={16} color="#6C767E" />}
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '12px',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '5px',
                backgroundColor: 'var(--masthead, #2A343B)',
                color: '#FFFFFF',
              }}
            >
              {c.section}
            </span>
            <div>
              <div
                style={{
                  fontFamily: 'Newsreader, Georgia, serif',
                  fontSize: '16.5px',
                  fontWeight: 700,
                  color: 'var(--ink-primary, #1F272D)',
                }}
              >
                {c.name}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary, #4C5760)', marginTop: '2px' }}>
                {c.summary}
              </div>
            </div>
          </div>

          {/* Right Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: VOLTAGE_COLORS[c.voltageTier],
                color: '#FFFFFF',
              }}
            >
              {c.voltageTier}
            </span>
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-secondary, #EBE7DE)',
                border: '1px solid var(--border-strong, #B8B2A4)',
                color: 'var(--ink-primary, #1F272D)',
              }}
            >
              Z{c.zoomLevel}
            </span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: v2gBadge.bg,
                border: `1px solid ${v2gBadge.border}`,
                color: v2gBadge.text,
              }}
            >
              V2G: {c.v2gImpact}
            </span>
            {c.animationId && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: '#E1ECEB',
                  border: '1px solid var(--teal, #1A6B6D)',
                  color: 'var(--teal, #1A6B6D)',
                }}
              >
                Animated Lab
              </span>
            )}
          </div>
        </button>

        {/* Expanded Textbook Entry Body */}
        {isExpanded && (
          <div
            style={{
              padding: '14px 18px 16px',
              borderTop: '1px solid var(--border-hairline, #D3CEC2)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              backgroundColor: '#FAF8F3',
            }}
          >
            <ReferencePhoto id={c.id}/>
            {/* Action Buttons Row */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => onJumpToMap(c.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '7px',
                  border: 'none',
                  backgroundColor: 'var(--masthead, #2A343B)',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <MapPin size={13} />
                Jump to Map (Z{c.zoomLevel})
              </button>

              {c.animationId && (
                <button
                  type="button"
                  onClick={() => onJumpToAnimation(c.animationId!)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: '7px',
                    border: 'none',
                    backgroundColor: 'var(--teal, #1A6B6D)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Play size={13} />
                  Run With/Without Animation
                </button>
              )}
            </div>

            {/* How It Works & Formula */}
            <div style={{ fontSize: '13.5px', lineHeight: 1.55, color: 'var(--ink-primary, #1F272D)' }}>
              {c.howItWorks}
            </div>

            <div
              style={{
                backgroundColor: '#2A343B',
                color: '#F2EFE8',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '12px',
                padding: '8px 12px',
                borderRadius: '6px',
              }}
            >
              {c.physicsFormula}
            </div>

            {/* Specs Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '10px',
              }}
            >
              <div style={{ backgroundColor: 'var(--bg-secondary, #EBE7DE)', borderRadius: '7px', padding: '9px 11px' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--ink-muted, #6C767E)' }}>
                  MATERIALS &amp; CONSTRUCTION
                </div>
                <div style={{ fontSize: '12.5px', marginTop: '3px', lineHeight: 1.4 }}>{c.materials}</div>
              </div>

              <div style={{ backgroundColor: 'var(--bg-secondary, #EBE7DE)', borderRadius: '7px', padding: '9px 11px' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--ink-muted, #6C767E)' }}>
                  TYPICAL ENGINEERING RATINGS
                </div>
                <div style={{ fontSize: '12px', fontFamily: 'JetBrains Mono, monospace', marginTop: '3px', lineHeight: 1.4 }}>
                  {c.typicalRatings}
                </div>
              </div>

              <div style={{ backgroundColor: '#FBE5E5', border: '1px solid #E5A99B', borderRadius: '7px', padding: '9px 11px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', fontWeight: 700, color: '#991B1B' }}>
                  <AlertOctagon size={12} />
                  WITHOUT IT CONSEQUENCE
                </div>
                <div style={{ fontSize: '12.5px', marginTop: '3px', lineHeight: 1.4, color: '#7F1D1D' }}>
                  {c.withoutItConsequence}
                </div>
              </div>

              <div style={{ backgroundColor: '#E3EFE6', border: '1px solid #9DC3A7', borderRadius: '7px', padding: '9px 11px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', fontWeight: 700, color: '#264D31' }}>
                  <Car size={12} />
                  V2G &amp; DER IMPACT ({c.v2gImpact.toUpperCase()})
                </div>
                <div style={{ fontSize: '12.5px', marginTop: '3px', lineHeight: 1.4, color: '#1E3F27' }}>
                  {c.v2gNotes}
                </div>
              </div>
            </div>

            {/* Global Comparison (JP / US / EU) */}
            <div
              style={{
                backgroundColor: 'var(--bg-card, #F2EFE8)',
                border: '1px solid var(--border-hairline, #D3CEC2)',
                borderRadius: '7px',
                padding: '9px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)', marginBottom: '5px' }}>
                <Globe size={12} />
                JP / US / EU STANDARDS EQUIVALENTS
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '8px', fontSize: '12px' }}>
                <div><strong>JP:</strong> {c.globalEquivalents.jp}</div>
                <div><strong>US:</strong> {c.globalEquivalents.us}</div>
                <div><strong>EU:</strong> {c.globalEquivalents.eu}</div>
              </div>
            </div>

            {/* See Also Chips */}
            {c.relatedIds.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '7px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, color: 'var(--ink-secondary, #4C5760)' }}>
                  <Link2 size={12} />
                  See Also:
                </span>
                {c.relatedIds.map((rid) => {
                  const target = COMPONENT_BY_ID[rid];
                  if (!target) return null;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => handleSeeAlso(rid)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        border: '1px solid var(--border-strong, #B8B2A4)',
                        backgroundColor: 'var(--bg-secondary, #EBE7DE)',
                        color: 'var(--ink-primary, #1F272D)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {target.section} {target.shortName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        padding: '16px 20px 32px',
        width: '100%', maxWidth: '1380px',
        margin: '0 auto',
        color: 'var(--ink-primary, #1F272D)',
      }}
    >
      {/* Top Reference Header & Mode Switch */}
      <div
        style={{
          backgroundColor: 'var(--bg-card, #F2EFE8)',
          border: '1px solid var(--border-strong, #B8B2A4)',
          borderRadius: '10px',
          padding: '15px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BookOpen size={22} color="#1A6B6D" />
            <div>
              <div style={{ fontFamily: 'Newsreader, Georgia, serif', fontSize: '22px', fontWeight: 700 }}>
                Component photo index
              </div>
              <div style={{ fontSize: '13px', color: 'var(--ink-secondary, #4C5760)' }}>
                {filteredComponents.length} of {COMPONENT_CATALOG.length} components · Reference photos may show different ratings or related equipment.
              </div>
            </div>
          </div>

          {/* Chapter TOC vs A-Z Alphabetical Switch */}
          <div
            role="group"
            aria-label="Index view mode"
            style={{
              display: 'inline-flex',
              backgroundColor: 'var(--bg-secondary, #EBE7DE)',
              border: '1px solid var(--border-strong, #B8B2A4)',
              borderRadius: '8px',
              padding: '3px',
              gap: '3px',
            }}
          >
            <button className="gallery-choice" aria-pressed={viewMode==='photos'} onClick={()=>setViewMode('photos')}>Photos</button>
            <button
              type="button"
              onClick={() => setViewMode('chapters')}
              style={{
                padding: '6px 13px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12.5px',
                fontWeight: 700,
                backgroundColor: viewMode === 'chapters' ? 'var(--masthead, #2A343B)' : 'transparent',
                color: viewMode === 'chapters' ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
              }}
            >
              Chapters
            </button>
            <button
              type="button"
              onClick={() => setViewMode('az')}
              style={{
                padding: '6px 13px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12.5px',
                fontWeight: 700,
                backgroundColor: viewMode === 'az' ? 'var(--masthead, #2A343B)' : 'transparent',
                color: viewMode === 'az' ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
              }}
            >
              A–Z Index
            </button>
          </div>
        </div>

        {/* Search Bar + Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '460px' }}>
            <Search
              size={15}
              color="#6C767E"
              style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, material (XLPE, SiC, porcelain), formula, §..."
              aria-label="Search grid components"
              style={{
                width: '100%',
                padding: '8px 32px 8px 34px',
                borderRadius: '8px',
                border: '1px solid var(--border-strong, #B8B2A4)',
                backgroundColor: '#FAF8F3',
                fontSize: '13px',
                color: 'var(--ink-primary, #1F272D)',
                boxSizing: 'border-box',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  padding: '2px',
                  color: '#6C767E',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const allExpanded = filteredComponents.every((c) => expandedIds[c.id]);
              if (allExpanded) {
                setExpandedIds({});
              } else {
                const next: Record<string, boolean> = {};
                filteredComponents.forEach((c) => {
                  next[c.id] = true;
                });
                setExpandedIds(next);
              }
            }}
            style={{
              padding: '7px 11px',
              borderRadius: '7px',
              border: '1px solid var(--border-strong, #B8B2A4)',
              backgroundColor: 'var(--bg-secondary, #EBE7DE)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              color: 'var(--ink-primary, #1F272D)',
            }}
          >
            {filteredComponents.length > 0 && filteredComponents.every((c) => expandedIds[c.id])
              ? 'Collapse All'
              : 'Expand Matching'}
          </button>
        </div>

        {/* VoltageTier Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ink-muted, #6C767E)', marginRight: '4px' }}>
            VOLTAGE:
          </span>
          {VOLTAGE_TIERS.map((vt) => {
            const active = voltageFilter === vt;
            const dotColor = vt === 'all' ? '#2A343B' : VOLTAGE_COLORS[vt];
            return (
              <button
                key={vt}
                type="button"
                onClick={() => setVoltageFilter(vt)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? dotColor : 'var(--border-strong, #B8B2A4)'}`,
                  backgroundColor: active ? dotColor : '#FAF8F3',
                  color: active ? '#FFFFFF' : 'var(--ink-primary, #1F272D)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {vt !== 'all' && (
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: active ? '#FFFFFF' : dotColor,
                    }}
                  />
                )}
                {vt === 'all' ? 'All Tiers' : vt}
              </button>
            );
          })}
        </div>

        {/* V2G Impact Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--ink-muted, #6C767E)', marginRight: '4px' }}>
            V2G IMPACT:
          </span>
          {V2G_FILTERS.map((vf) => {
            const active = v2gFilter === vf.id;
            return (
              <button
                key={vf.id}
                type="button"
                onClick={() => setV2gFilter(vf.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? 'var(--teal, #1A6B6D)' : 'var(--border-strong, #B8B2A4)'}`,
                  backgroundColor: active ? 'var(--teal, #1A6B6D)' : '#FAF8F3',
                  color: active ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {vf.label}
              </button>
            );
          })}
        </div>

        {/* Mode-specific Jump Bar */}
        {viewMode !== 'az' ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '4px', borderTop: '1px solid var(--border-hairline, #D3CEC2)' }}>
            <button
              type="button"
              onClick={() => setActiveChapterJump(null)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: `1px solid ${activeChapterJump === null ? 'var(--masthead, #2A343B)' : 'var(--border-strong, #B8B2A4)'}`,
                backgroundColor: activeChapterJump === null ? 'var(--masthead, #2A343B)' : 'var(--bg-secondary, #EBE7DE)',
                color: activeChapterJump === null ? '#FFFFFF' : 'var(--ink-primary, #1F272D)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              All 8 Chapters
            </button>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((ch) => {
              const active = activeChapterJump === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setActiveChapterJump(active ? null : ch)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: `1px solid ${active ? 'var(--teal, #1A6B6D)' : 'var(--border-strong, #B8B2A4)'}`,
                    backgroundColor: active ? 'var(--teal, #1A6B6D)' : '#FAF8F3',
                    color: active ? '#FFFFFF' : 'var(--ink-primary, #1F272D)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Ch {ch}
                </button>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '4px',
              paddingTop: '6px',
              borderTop: '1px solid var(--border-hairline, #D3CEC2)',
            }}
          >
            {ALPHABET.map((letter) => {
              const hasItems = availableLetters.has(letter);
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!hasItems}
                  onClick={() => jumpToLetter(letter)}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '5px',
                    border: '1px solid var(--border-strong, #B8B2A4)',
                    backgroundColor: hasItems ? '#FAF8F3' : 'var(--bg-secondary, #EBE7DE)',
                    color: hasItems ? 'var(--ink-primary, #1F272D)' : '#A39D90',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: hasItems ? 'pointer' : 'default',
                  }}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredComponents.length === 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-card, #F2EFE8)',
            border: '1px solid var(--border-strong, #B8B2A4)',
            borderRadius: '10px',
            padding: '28px',
            textAlign: 'center',
            color: 'var(--ink-secondary, #4C5760)',
          }}
        >
          No components matched your current filters. Clear search or reset Voltage/V2G pills to see all 56 components.
        </div>
      )}

      {/* Chapter TOC View */}
      {viewMode !== 'az' &&
        chaptersGrouped.map(([chNum, items]) => {
          const chMeta = CHAPTER_TITLES[chNum];
          return (
            <section key={chNum} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  padding: '6px 4px',
                  borderBottom: '2px solid var(--border-strong, #B8B2A4)',
                }}
              >
                <div>
                  <h2
                    style={{
                      fontFamily: 'Newsreader, Georgia, serif',
                      fontSize: '20px',
                      fontWeight: 700,
                      margin: 0,
                    }}
                  >
                    {chMeta?.title ?? `Chapter ${chNum}`}
                  </h2>
                  <div style={{ fontSize: '12.5px', color: 'var(--ink-secondary, #4C5760)' }}>
                    {chMeta?.subtitle}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11.5px',
                    color: 'var(--teal, #1A6B6D)',
                    fontWeight: 700,
                  }}
                >
                  {chMeta?.zoomSummary} · {items.length} entries
                </span>
              </div>
              <div className={viewMode==='photos'?'gallery':'reference-list'}>
                {items.map(renderCard)}
              </div>
            </section>
          );
        })}

      {/* A-Z Alphabetical Index View */}
      {viewMode === 'az' &&
        azGrouped.map(([letter, items]) => (
          <section
            key={letter}
            ref={(el) => {
              letterRefs.current[letter] = el as HTMLDivElement | null;
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '4px 4px',
                borderBottom: '2px solid var(--border-strong, #B8B2A4)',
              }}
            >
              <span
                style={{
                  fontFamily: 'Newsreader, Georgia, serif',
                  fontSize: '24px',
                  fontWeight: 700,
                  color: 'var(--teal, #1A6B6D)',
                }}
              >
                {letter}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--ink-muted, #6C767E)' }}>
                {items.length} {items.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {items.map(renderCard)}
            </div>
          </section>
        ))}
    </div>
  );
};

export default BookIndexTab;
