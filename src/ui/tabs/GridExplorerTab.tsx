import React, { useEffect, useMemo, useState } from 'react';
import { Layers, ChevronRight, Sliders, ChevronUp, ChevronDown, PlugZap, Flame } from 'lucide-react';
import type {
  AnimationId,
  DispatchHourResult,
  GlobalSimState,
  GridComponentSpec,
  TabId,
  V2gSimResult,
  ZoomLevel,
} from '../../types/grid';
import { COMPONENT_CATALOG } from '../../data/componentCatalog';
import { computeBalconyBreakerBlindness } from '../../sim/distributionV2gEngine';
import { Transmission } from '../map/Transmission';
import { PlantDetails } from '../map/PlantDetails';
import { ReferencePhoto } from '../ReferencePhoto';
import { fleet, fuels, fuelFor, gw, plants } from '../../data/plants';
import { ZOOM_LEVEL_META, VOLTAGE_COLORS } from '../../data/gridTopology';
import { ZoomCanvas } from '../map/ZoomCanvas';
import { MacroIslandLayer } from '../map/MacroIslandLayer';
import { CitySubstationLayer } from '../map/CitySubstationLayer';
import { StreetFeederLayer } from '../map/StreetFeederLayer';
import { HomePanelLayer } from '../map/HomePanelLayer';
import { ApplianceSocketLayer } from '../map/ApplianceSocketLayer';
import { ExtrudedElevationLayer } from '../map/ExtrudedElevationLayer';
import { ComponentInspectorDrawer } from '../map/ComponentInspectorDrawer';
import { TimeScrubberDock } from '../map/TimeScrubberDock';

export interface GridExplorerTabProps {
  simState: GlobalSimState;
  setSimState: React.Dispatch<React.SetStateAction<GlobalSimState>>;
  dispatchHour: DispatchHourResult;
  feederSim: V2gSimResult;
  focusedComponentId: string | null;
  onClearFocusedComponent: () => void;
  onOpenAnimationLab: (animId: AnimationId) => void;
  onNavigateTab: (tab: TabId) => void;
}

function resolveComponentFromHint(hint: string): GridComponentSpec | null {
  if (!COMPONENT_CATALOG.length) return null;
  const q = hint.trim().toLowerCase();

  const exactId = COMPONENT_CATALOG.find((c) => c.id.toLowerCase() === q);
  if (exactId) return exactId;

  const byAnim = COMPONENT_CATALOG.find((c) => c.animationId?.toLowerCase() === q);
  if (byAnim) return byAnim;

  return null;
}

const stages = [
  ['Regional grid','Follow the high-voltage routes from the north to Tokyo.'],
  ['Transmission','Transformers raise the voltage so a smaller current can carry the same power over long distances.'],
  ['Substation','Switchgear isolates circuits. Transformers lower the voltage in stages for the local feeder.'],
  ['Street feeder','A 6.6 kV feeder branches to each street. Pole transformers step it down for homes.'],
  ['Home panel','The meter measures energy in both directions. Breakers protect individual circuits.'],
  ['Socket','The cooktop converts mains power into a changing magnetic field that heats the pan.'],
];
export const GridExplorerTab: React.FC<GridExplorerTabProps> = ({
  simState,
  setSimState,
  dispatchHour,
  feederSim,
  focusedComponentId,
  onClearFocusedComponent,
  onOpenAnimationLab,
  onNavigateTab,
}) => {
  const [activeZoom, setActiveZoom] = useState<ZoomLevel>(0);
  const currentScale = ZOOM_LEVEL_META[activeZoom].defaultScale;
  const [selectedComponent, setSelectedComponent] = useState<GridComponentSpec | null>(null);
  const [reset, setReset] = useState(0);
  const [hovered,setHovered] = useState<string>();
  const [showTie,setShowTie] = useState(false);
  const fuel = fuelFor(selectedComponent?.id);
  const elevation = simState.extrudedMode;
  const regional = activeZoom===0 && !elevation;
  const rail = React.useRef<HTMLDivElement>(null);
  useEffect(()=>{if(rail.current) rail.current.scrollTop=0},[activeZoom,selectedComponent,elevation]);
  useEffect(()=>{
    const close = (e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))setSelectedComponent(null)};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[]);
  const [hudExpanded, setHudExpanded] = useState<boolean>(false);

  useEffect(()=>{
    if(selectedComponent && window.matchMedia('(max-width:820px)').matches) rail.current?.scrollIntoView({block:'start'});
  },[selectedComponent]);
  const balconyBlindness = useMemo(() => {
    const solarW = 800 * (simState.pluginSolarPct / 100);
    const loadW = simState.inductionCooktopOn
      ? Math.max(1800, simState.inductionPowerKw * 1000)
      : 1400;
    return computeBalconyBreakerBlindness(loadW, solarW, 20, 20, 100);
  }, [simState.pluginSolarPct, simState.inductionCooktopOn, simState.inductionPowerKw]);

  const triggerZoomToComponent = (comp: GridComponentSpec) => {
    setSimState((prev) => (prev.extrudedMode ? { ...prev, extrudedMode: false } : prev));
    setActiveZoom(comp.mapFocus.zoom);
    setReset(v=>v+1);
  };
  useEffect(() => {
    if (!focusedComponentId) return;
    const comp = resolveComponentFromHint(focusedComponentId);
    if (comp) {
      setHovered(undefined);
      setSelectedComponent(comp);
      triggerZoomToComponent(comp);
    }
    onClearFocusedComponent();
  }, [focusedComponentId, onClearFocusedComponent]);

  const handleSelectComponentHint = (hint: string) => {
    const comp = resolveComponentFromHint(hint);
    if (comp) {
      setHovered(undefined);
      setSelectedComponent(comp);
    }
  };

  const handleSelectComponentById = (id: string) => {
    const comp = resolveComponentFromHint(id);
    if (comp) {
      setHovered(undefined);
      setSelectedComponent(comp);
      triggerZoomToComponent(comp);
    }
  };

  const limit = dispatchHour.northCorridorLimitMw;
  const imports = dispatchHour.westImportMw;
  const gap = dispatchHour.totalDemandMw - imports - dispatchHour.totalDispatchedMw;
  useEffect(()=>{
    if(showTie) rail.current?.querySelector('.transfer')?.scrollIntoView({block:'nearest'});
  },[showTie]);
  const tieControls = <div className="transfer">
    <label className="between">West → east imports <b>{imports} MW</b></label>
    <input className="editorial-slider" type="range" min={0} max={2100} step={100} value={imports} aria-label="West to east import MW"
      onChange={e=>setSimState(prev=>({...prev,westImportMw:Number(e.target.value)}))}/>
    <small>Chubu supplies the eastern model through four frequency converters. Their combined limit is <a href="https://www.jepic.or.jp/en/data/pdf/epijJepic2024.pdf#page=49" target="_blank" rel="noreferrer">2,100 MW</a>. Western dispatch is outside the model.</small>
  </div>;
  return <div className="explorer">
    <nav className="journey" aria-label="Follow the power">
      {stages.map(([name],i)=><button key={name} data-zoom-tier={'Z'+i} aria-pressed={!elevation&&i===activeZoom}
        onClick={()=>{
          setSelectedComponent(null); setActiveZoom(i as ZoomLevel);setReset(v=>v+1);setHovered(undefined);
          setSimState(prev=>({...prev,extrudedMode:false}));
        }}><span>0{i+1}</span>{name}{i<5&&<ChevronRight size={14}/>}</button>)}
      <button aria-pressed={elevation} onClick={()=>{setSelectedComponent(null);setSimState(prev=>({...prev,extrudedMode:!prev.extrudedMode}))}}>
        <Layers size={16}/>Elevation</button>
    </nav>
    <div className="workbench">
      <ZoomCanvas level={activeZoom} extruded={elevation} reset={reset}>
          {simState.extrudedMode ? (
            <ExtrudedElevationLayer
              simState={simState}
              dispatchHour={dispatchHour}
              feederSim={feederSim}
              onSelectComponent={handleSelectComponentHint}
            />
          ) : (
            <>
              {activeZoom===0 && <MacroIslandLayer hour={dispatchHour} select={handleSelectComponentHint} highlight={selectedComponent?.id??hovered}/>}
              {activeZoom===1 && <Transmission select={handleSelectComponentHint}/>}
              {activeZoom===2 && <CitySubstationLayer feederSim={feederSim} onSelectComponent={handleSelectComponentHint}/>}
              <StreetFeederLayer
                activeZoom={activeZoom}
                currentScale={currentScale}
                feederSim={feederSim}
                simState={simState}
                onSelectComponent={handleSelectComponentHint}
              />
              <HomePanelLayer
                activeZoom={activeZoom}
                currentScale={currentScale}
                simState={simState}
                feederSim={feederSim}
                balconyBlindness={balconyBlindness}
                onSelectComponent={handleSelectComponentHint}
              />
              <ApplianceSocketLayer
                activeZoom={activeZoom}
                currentScale={currentScale}
                simState={simState}
                onToggleCooktop={() =>
                  setSimState((prev) => ({
                    ...prev,
                    inductionCooktopOn: !prev.inductionCooktopOn,
                  }))
                }
                onSelectComponent={handleSelectComponentHint}
              />
            </>
          )}
        </ZoomCanvas>

      <div ref={rail} className="side">
        {!selectedComponent && <>
          {regional ? <>
            <span className="eyebrow">East Japan　/　Simulated</span>
            <div className="between"><h2>Generation mix</h2><strong>{gw(dispatchHour.totalDispatchedMw)} GW</strong></div>
            {Math.abs(gap)>1 && <div className="balance">{gw(Math.abs(gap))} GW {gap>0?'of demand unmet':'of excess output'} after imports</div>}
            <div className="mix-strip">
              {fuels.map(f=><i key={f} style={{background:'var(--'+f+')', flex:fleet(dispatchHour,f).output}}/>)}
            </div>
            <div className="between sub"><span>Plant type</span><span>Output / capacity · GW</span></div>
            <div className="plant-list">
            {fuels.map(f=>{
              const {id,name,role} = plants[f];
              const {capacity,output}=fleet(dispatchHour,f);
              return <button key={id} data-fuel={f} onClick={()=>handleSelectComponentHint(id)}
                onMouseEnter={()=>setHovered(id)} onMouseLeave={()=>setHovered(undefined)}>
                <ReferencePhoto id={id} small/><span><b>{name}</b><small>{role}</small></span>
                <span className="power">{gw(output)} <small>/ {gw(capacity)}</small>
                  <i><i style={{width:100*output/capacity+'%',background:'var(--'+f+')'}}/></i>
                </span>
              </button>
            })}
            </div>
            <div className="corridor">
              <div className="between"><b>Tohoku → Tokyo</b><span>{gw(dispatchHour.northCorridorFlowMw)} / {gw(limit)} GW</span></div>
              <small>{!simState.physicalConstraints?'Market limits disabled':dispatchHour.corridorCongested?'Near the transfer limit. More northern power may go unused.':'The corridor has room for more power.'}</small>
            </div>
            <button className="expander" aria-expanded={showTie} onClick={()=>setShowTie(v=>!v)}>60 → 50 Hz imports · {imports} MW {showTie?<ChevronUp/>:<ChevronDown/>}</button>
            {showTie&&tieControls}
          </> : <>
            <span className="eyebrow">Field guide　/　{elevation?'Cross section':'0'+(activeZoom+1)}</span>
            <h2>{elevation?'Grid elevation':stages[activeZoom][0]}</h2>
            <p>{elevation?'Explore equipment above and below street level.':stages[activeZoom][1]}</p>
            <div className="volts">{(elevation?['500kV','275kV','66kV','6.6kV','200V'] as const:ZOOM_LEVEL_META[activeZoom].voltageTiers).map(t=>
              <span key={t}><i style={{background:VOLTAGE_COLORS[t]}}/>{t}</span>)}</div>
          </>}
          <div className="settings">
            <button
              type="button"
              onClick={() => setHudExpanded((v) => !v)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--ink-primary)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '12.5px' }}>
                <Sliders size={14} color="var(--teal)" />
                Household controls
              </span>
              {hudExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {hudExpanded && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <div className="control-group">
                  <div className="control-label-row">
                    <span>V2G Penetration</span>
                    <span className="control-val">{simState.v2gPenetrationPct}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="V2G Penetration"
                    className="editorial-slider"
                    min={0}
                    max={100}
                    step={5}
                    value={simState.v2gPenetrationPct}
                    onChange={(e) =>
                      setSimState((prev) => ({
                        ...prev,
                        v2gPenetrationPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="control-group">
                  <div className="control-label-row">
                    <span>Balcony Plug-In Solar</span>
                    <span className="control-val">{simState.pluginSolarPct}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Balcony Solar"
                    className="editorial-slider"
                    min={0}
                    max={100}
                    step={5}
                    value={simState.pluginSolarPct}
                    onChange={(e) =>
                      setSimState((prev) => ({
                        ...prev,
                        pluginSolarPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>Smart Inverter Volt-VAR</span>
                  <button
                    type="button"
                    className={`btn ${simState.smartInverterVoltVar ? 'btn--primary' : ''}`}
                    onClick={() =>
                      setSimState((prev) => ({
                        ...prev,
                        smartInverterVoltVar: !prev.smartInverterVoltVar,
                      }))
                    }
                    style={{ padding: '3px 9px', fontSize: '11px' }}
                  >
                    {simState.smartInverterVoltVar ? 'IEEE 1547 ON' : 'OFF'}
                  </button>
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border-hairline)',
                    paddingTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '7px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 600 }}>
                      <Flame size={13} color="var(--terracotta)" />
                      3 kW Induction Cooktop
                    </span>
                    <button
                      type="button"
                      className={`btn ${simState.inductionCooktopOn ? 'btn--primary' : ''}`}
                      onClick={() =>
                        setSimState((prev) => ({
                          ...prev,
                          inductionCooktopOn: !prev.inductionCooktopOn,
                        }))
                      }
                      style={{ padding: '3px 9px', fontSize: '11px' }}
                    >
                      <PlugZap size={11} />
                      {simState.inductionCooktopOn ? 'Plugged In' : 'Unplugged'}
                    </button>
                  </div>

                  <div className="control-group">
                    <div className="control-label-row">
                      <span>Cooktop Power</span>
                      <span className="control-val">
                        {simState.inductionCooktopOn ? simState.inductionPowerKw.toFixed(1) : '0.0'} kW
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Induction Cooktop Power kW"
                      className="editorial-slider"
                      min={0}
                      max={3.0}
                      step={0.2}
                      disabled={!simState.inductionCooktopOn}
                      value={simState.inductionPowerKw}
                      onChange={(e) =>
                        setSimState((prev) => ({
                          ...prev,
                          inductionPowerKw: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                </div>

                {/* Live Feeder Telemetry Strip */}
                <div
                  style={{
                    borderTop: '1px solid var(--border-hairline)',
                    paddingTop: '7px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '5px',
                  }}
                >
                  <span
                    className={`badge ${
                      feederSim.overvoltageCount > 0 || feederSim.undervoltageCount > 0
                        ? 'badge--danger'
                        : 'badge--ok'
                    }`}
                  >
                    Feeder {feederSim.maxVoltageDeviationPct >= 0 ? '+' : ''}
                    {feederSim.maxVoltageDeviationPct.toFixed(1)}%
                  </span>
                  <span
                    className={`badge ${
                      feederSim.poleTransformerLoadPct > 100 ? 'badge--warn' : 'badge--info'
                    }`}
                  >
                    50 kVA Can {feederSim.poleTransformerLoadPct.toFixed(0)}%
                  </span>
                  {balconyBlindness.blindnessDanger && (
                    <span className="badge badge--danger">
                      Breaker Blindness {balconyBlindness.wireCurrentAmps.toFixed(0)}A!
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          {!regional && <div className="plant-list">{COMPONENT_CATALOG.filter(c=>elevation||c.zoomLevel===activeZoom).map(c=>
            <button key={c.id} onClick={()=>handleSelectComponentHint(c.id)}><ReferencePhoto id={c.id} small/>
              <span><b>{c.shortName}</b><small>{c.section} · {c.voltageTier}</small></span><ChevronRight size={15}/></button>)}</div>}
        </>}
        <ComponentInspectorDrawer
          feature={fuel ? <PlantDetails fuel={fuel} state={simState} hour={dispatchHour}/> : selectedComponent?.id==='frequency_converter_50_60'?tieControls:null}
          component={selectedComponent}
          onClose={() => setSelectedComponent(null)}
          onSelectComponentById={handleSelectComponentById}
          onZoomToComponent={triggerZoomToComponent}
          onOpenAnimationLab={onOpenAnimationLab}
          onOpenBookIndex={() => onNavigateTab('book_index')}
        />
      </div>

      </div>
      {/* Bottom Time Scrubber & Telemetry Dock */}
      <TimeScrubberDock
        simState={simState}
        setSimState={setSimState}
        dispatchHour={dispatchHour}
      />
    </div>;
};
