import { ReferencePhoto } from '../ReferencePhoto';
import React from 'react';
import {
  X,
  BookOpen,
  PlayCircle,
  Crosshair,
  AlertTriangle,
  Zap,
  Globe,
  Layers,
} from 'lucide-react';
import type { AnimationId, GridComponentSpec } from '../../types/grid';
import { COMPONENT_CATALOG } from '../../data/componentCatalog';
import { VOLTAGE_COLORS } from '../../data/gridTopology';
import { ComponentMicroAnim } from '../animations/ComponentMicroAnim';

export interface ComponentInspectorDrawerProps {
  feature: React.ReactNode;
  component: GridComponentSpec | null;
  onClose: () => void;
  onSelectComponentById: (id: string) => void;
  onZoomToComponent: (comp: GridComponentSpec) => void;
  onOpenAnimationLab: (animId: AnimationId) => void;
  onOpenBookIndex: () => void;
}

const V2G_BADGE_CLASS: Record<GridComponentSpec['v2gImpact'], string> = {
  none: 'badge--info',
  low: 'badge--ok',
  moderate: 'badge--warn',
  high: 'badge--danger',
  critical: 'badge--danger',
};

export const ComponentInspectorDrawer: React.FC<ComponentInspectorDrawerProps> = ({
  feature, component,
  onClose,
  onSelectComponentById,
  onZoomToComponent,
  onOpenAnimationLab,
  onOpenBookIndex,
}) => {
  if (!component) return null;

  const tierColor = VOLTAGE_COLORS[component.voltageTier];
  const relatedSpecs = component.relatedIds
    .map((rid) => COMPONENT_CATALOG.find((c) => c.id === rid))
    .filter((c): c is GridComponentSpec => Boolean(c));

  return (
    <aside key={component.id} className="inspector"
      aria-label="Component Inspector Drawer"
      style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        bottom: '12px',
        width: '410px',
        maxWidth: 'calc(100vw - 24px)',
        zIndex: 35,
        background: 'rgba(242, 239, 232, 0.97)',
        border: '1px solid var(--border-strong)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-float)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 14px',
          background: 'var(--masthead)',
          color: '#F4F1EA',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '10px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <span
              className="font-mono"
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: '4px',
                background: 'rgba(255,255,255,0.14)',
                color: '#5EEAD4',
              }}
            >
              {component.section} · Ch.{component.chapter}
            </span>
            <span
              className="font-mono"
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: '999px',
                background: tierColor,
                color: '#FFFFFF',
              }}
            >
              {component.voltageTier}
            </span>
            <span
              className="font-mono"
              style={{
                fontSize: '10.5px',
                padding: '1px 6px',
                borderRadius: '4px',
                background: 'rgba(255,255,255,0.1)',
                color: '#CBD5E1',
              }}
            >
              Z{component.zoomLevel}
            </span>
          </div>
          <h3
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '17px',
              fontWeight: 600,
              color: '#FFFFFF',
              lineHeight: 1.25,
              margin: 0,
            }}
          >
            {component.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close component inspector"
          style={{
            appearance: 'none',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.08)',
            color: '#F4F1EA',
            borderRadius: '6px',
            padding: '5px',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <X size={15} />
        </button>
      </div>

      {/* Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '8px 14px',
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-hairline)',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="btn"
          onClick={() => onZoomToComponent(component)}
          style={{ fontSize: '11.5px', padding: '4px 9px' }}
        >
          <Crosshair size={12} />
          Focus Z{component.zoomLevel}
        </button>
        <button
          type="button"
          className="btn"
          onClick={onOpenBookIndex}
          style={{ fontSize: '11.5px', padding: '4px 9px' }}
        >
          <BookOpen size={12} />
          Photo index
        </button>
        {component.animationId && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onOpenAnimationLab(component.animationId!)}
            style={{ fontSize: '11.5px', padding: '4px 9px' }}
          >
            <PlayCircle size={12} />
            Full Lab
          </button>
        )}
      </div>

      {/* Scrollable Technical Body */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <ReferencePhoto id={component.id}/>
        {feature}
            {/* Embedded Live With/Without Micro-Animation */}
        {component.animationId && (
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-md)',
              padding: '8px',
            }}
          >
            <div
              className="font-mono"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--teal)',
                marginBottom: '6px',
              }}
            >
              Interactive Physics Lab (With vs. Without)
            </div>
            <ComponentMicroAnim
              animationId={component.animationId}
              compact
            />
          </div>
        )}

        {/* Summary & How It Works */}
        <div>
          <p style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600, color: 'var(--ink-primary)' }}>
            {component.summary}
          </p>
          <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
            {component.howItWorks}
          </p>
        </div>

        {/* Physics Formula */}
        <div className="formula-box">
          <div
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#94A3B8',
              marginBottom: '3px',
            }}
          >
            Governing Physics
          </div>
          {component.physicsFormula}
        </div>

        {/* Without-It Consequence */}
        <div className="callout-banner callout-banner--danger" style={{ padding: '9px 11px', fontSize: '12px' }}>
          <AlertTriangle size={15} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong style={{ display: 'block', color: '#991B1B', marginBottom: '2px' }}>
              Without This Component
            </strong>
            <span style={{ color: 'var(--ink-primary)' }}>{component.withoutItConsequence}</span>
          </div>
        </div>

        {/* Materials & Ratings */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr',
            gap: '8px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-md)',
            padding: '10px',
            fontSize: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--ink-primary)', marginBottom: '2px' }}>
              <Layers size={13} color="var(--teal)" />
              Materials, Insulators & Conductors
            </div>
            <div style={{ color: 'var(--ink-secondary)' }}>{component.materials}</div>
          </div>
          <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: '7px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--ink-primary)', marginBottom: '2px' }}>
              <Zap size={13} color="var(--ochre)" />
              Typical Ratings
            </div>
            <div className="font-mono" style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
              {component.typicalRatings}
            </div>
          </div>
        </div>

        {/* V2G & Balcony Solar Impact */}
        <div
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-md)',
            padding: '10px',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>V2G & DER Impact</span>
            <span className={`badge ${V2G_BADGE_CLASS[component.v2gImpact]}`}>
              {component.v2gImpact.toUpperCase()}
            </span>
          </div>
          <div style={{ color: 'var(--ink-secondary)' }}>{component.v2gNotes}</div>
        </div>

        {/* Global Standards Comparison (JP / US / EU) */}
        <div
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-hairline)',
            borderRadius: 'var(--radius-md)',
            padding: '10px',
            fontSize: '11.5px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: 'var(--ink-primary)', marginBottom: '6px' }}>
            <Globe size={13} color="var(--indigo)" />
            Global Equivalents (JP · US · EU)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', color: 'var(--ink-secondary)' }}>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>JP:</strong> {component.globalEquivalents.jp}
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>US:</strong> {component.globalEquivalents.us}
            </div>
            <div>
              <strong style={{ color: 'var(--ink-primary)' }}>EU:</strong> {component.globalEquivalents.eu}
            </div>
          </div>
        </div>

        {/* Related Components */}
        {relatedSpecs.length > 0 && (
          <div>
            <div
              className="font-mono"
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--ink-muted)',
                marginBottom: '6px',
              }}
            >
              Related Components
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {relatedSpecs.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  className="btn"
                  onClick={() => onSelectComponentById(rel.id)}
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                >
                  {rel.section} {rel.shortName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
