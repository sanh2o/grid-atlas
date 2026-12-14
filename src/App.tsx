import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Zap, Activity,
  BookOpen,
  Cpu,
  FlaskConical,
  Map as MapIcon,
  TrendingUp,
} from 'lucide-react';
import { simulateHour } from './sim/annualDispatchEngine';
import { simulateDistributionFeeder } from './sim/distributionV2gEngine';
import type { AnimationId, GlobalSimState, TabId } from './types/grid';
import { BookIndexTab } from './ui/tabs/BookIndexTab';
import { ComponentLabTab } from './ui/tabs/ComponentLabTab';
import { FrequencyBlackoutTab } from './ui/tabs/FrequencyBlackoutTab';
import { GridExplorerTab } from './ui/tabs/GridExplorerTab';
import { MarketCurtailmentTab } from './ui/tabs/MarketCurtailmentTab';
import { V2gCommsTab } from './ui/tabs/V2gCommsTab';

const VALID_TABS: TabId[] = [
  'explorer',
  'market',
  'frequency',
  'v2g_comms',
  'component_lab',
  'book_index',
];

function getInitialTabFromUrl(): TabId {
  if (typeof window === 'undefined') return 'explorer';
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param && VALID_TABS.includes(param as TabId)) {
    return param as TabId;
  }
  return 'explorer';
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
  { id: 'explorer', label: 'Grid explorer', icon: <MapIcon size={14} /> },
  { id: 'market', label: 'Electricity market', icon: <TrendingUp size={14} /> },
  { id: 'frequency', label: 'Frequency & blackout', icon: <Activity size={14} /> },
  { id: 'v2g_comms', label: 'EVs, solar & 6G', icon: <Cpu size={14} /> },
  { id: 'component_lab', label: 'Component lab', icon: <FlaskConical size={14} /> },
  { id: 'book_index', label: 'Photo index', icon: <BookOpen size={14} /> },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTabFromUrl);
  const [focusedComponentId, setFocusedComponentId] = useState<string | null>(null);
  const [selectedAnimationId, setSelectedAnimationId] = useState<AnimationId>('mcb_trip');

  const [simState, setSimState] = useState<GlobalSimState>({
    dayOfYear: 125,
    hourOfDay: 12,
    scenarioId: 'spring_duck_curve',
    physicalConstraints: true,
    v2gPenetrationPct: 25,
    pluginSolarPct: 20,
    smartInverterVoltVar: true,
    inductionCooktopOn: true,
    inductionPowerKw: 2.0,
    extrudedMode: false,
  });

  // Sync ?tab= query parameter on tab navigation & popstate
  const navigateTab = useCallback((nextTab: TabId) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', nextTab);
      window.history.replaceState(null, '', url.toString());
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(getInitialTabFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const dispatchHour = useMemo(() => simulateHour(simState), [simState]);

  const feederSim = useMemo(
    () =>
      simulateDistributionFeeder({
        v2gPenetrationPct: simState.v2gPenetrationPct,
        pluginSolarPct: simState.pluginSolarPct,
        rooftopSolarPct: 60,
        hourOfDay: simState.hourOfDay,
        phaseUnbalancePct: 12,
        smartInverterVoltVar: simState.smartInverterVoltVar,
        inductionCooktopOn: simState.inductionCooktopOn,
        inductionPowerKw: simState.inductionPowerKw,
      }),
    [
      simState.v2gPenetrationPct,
      simState.pluginSolarPct,
      simState.hourOfDay,
      simState.smartInverterVoltVar,
      simState.inductionCooktopOn,
      simState.inductionPowerKw,
    ]
  );

  const jumpToMapComponent = useCallback(
    (componentId: string) => {
      setFocusedComponentId(componentId);
      navigateTab('explorer');
    },
    [navigateTab]
  );

  const openAnimationLab = useCallback(
    (animId: AnimationId) => {
      setSelectedAnimationId(animId);
      navigateTab('component_lab');
    },
    [navigateTab]
  );

  const clearFocusedComponent = useCallback(() => {
    setFocusedComponentId(null);
  }, []);

  const freqStatusClass =
    dispatchHour.estimatedFrequencyHz < 49.5 || dispatchHour.estimatedFrequencyHz > 50.4
      ? 'telemetry-pill--danger'
      : dispatchHour.estimatedFrequencyHz < 49.8 || dispatchHour.estimatedFrequencyHz > 50.2
      ? 'telemetry-pill--warn'
      : 'telemetry-pill--ok';

  const lmpText =
    dispatchHour.tokyoLmpUsdPerMwh < 0
      ? `-$${Math.abs(dispatchHour.tokyoLmpUsdPerMwh).toFixed(1)}`
      : `$${dispatchHour.tokyoLmpUsdPerMwh.toFixed(1)}`;

  return (
    <div className="app-shell">
      <header className="masthead">
        <div className="masthead-top">
          <div className="masthead-brand">
            <span className="masthead-title"><Zap size={22} fill="currentColor"/> Grid Atlas</span>
            <span className="masthead-subtitle">
              Japan  /  Grid simulator
            </span>
          </div>

          <div className="masthead-telemetry" aria-label="Simulated East Japan grid telemetry">
            <div className={`telemetry-pill ${freqStatusClass}`}>
              <span className="telemetry-pill-label">East grid</span>
              <span className="telemetry-pill-val">
                {dispatchHour.estimatedFrequencyHz.toFixed(2)} Hz
              </span>
            </div>
            <div className="telemetry-pill">
              <span className="telemetry-pill-label">Demand</span>
              <span className="telemetry-pill-val">
                {(dispatchHour.totalDemandMw / 1000).toFixed(1)} GW
              </span>
            </div>
            <div className="telemetry-pill telemetry-pill--ok">
              <span className="telemetry-pill-label">Renewables</span>
              <span className="telemetry-pill-val">
                {dispatchHour.renewableSharePct.toFixed(1)}%
              </span>
            </div>
            <div
              className={`telemetry-pill ${
                dispatchHour.curtailmentMw > 0 ? 'telemetry-pill--warn' : 'telemetry-pill--ok'
              }`}
            >
              <span className="telemetry-pill-label">Curtailment</span>
              <span className="telemetry-pill-val">
                {dispatchHour.curtailmentMw.toLocaleString('en-US')} MW
              </span>
            </div>
            <div
              className={`telemetry-pill ${
                dispatchHour.tokyoLmpUsdPerMwh < 0 ? 'telemetry-pill--negative' : ''
              }`}
            >
              <span className="telemetry-pill-label">Tokyo LMP</span>
              <span className="telemetry-pill-val">{lmpText}/MWh</span>
            </div>
          </div>
        </div>

        <nav className="masthead-nav" aria-label="Primary observatory views">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-tab ${activeTab === item.id ? 'is-active' : ''}`}
              onClick={() => navigateTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </header>

      <main
        className={`main-workspace ${
          activeTab === 'explorer' ? 'main-workspace--explorer' : ''
        }`}
      >
        {activeTab === 'explorer' && (
          <GridExplorerTab
            simState={simState}
            setSimState={setSimState}
            dispatchHour={dispatchHour}
            feederSim={feederSim}
            focusedComponentId={focusedComponentId}
            onClearFocusedComponent={clearFocusedComponent}
            onOpenAnimationLab={openAnimationLab}
            onNavigateTab={navigateTab}
          />
        )}
        {activeTab === 'market' && (
          <MarketCurtailmentTab
            simState={simState}
            setSimState={setSimState}
            dispatchHour={dispatchHour}
          />
        )}
        {activeTab === 'frequency' && <FrequencyBlackoutTab />}
        {activeTab === 'v2g_comms' && (
          <V2gCommsTab
            simState={simState}
            setSimState={setSimState}
            feederSim={feederSim}
          />
        )}
        {activeTab === 'component_lab' && (
          <ComponentLabTab
            selectedAnimationId={selectedAnimationId}
            onSelectAnimation={setSelectedAnimationId}
            onJumpToMap={jumpToMapComponent}
          />
        )}
        {activeTab === 'book_index' && (
          <BookIndexTab
            onJumpToMap={jumpToMapComponent}
            onJumpToAnimation={openAnimationLab}
          />
        )}
      </main>
    </div>
  );
};

export default App;
