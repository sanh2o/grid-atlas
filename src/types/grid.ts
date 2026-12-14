export type VoltageTier =
  | '500kV'
  | 'HVDC'
  | '275kV'
  | '154kV'
  | '66kV'
  | '6.6kV'
  | '200V'
  | '100V';

export type ZoomLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type ScenarioId =
  | 'normal'
  | 'summer_heatwave'
  | 'winter_dunkelflaute'
  | 'spring_duck_curve'
  | 'autumn_typhoon'
  | 'earthquake_trip';

export type TabId =
  | 'explorer'
  | 'market'
  | 'frequency'
  | 'v2g_comms'
  | 'component_lab'
  | 'book_index';

export type AnimationId =
  | 'mcb_trip'
  | 'dropout_fuse'
  | 'rccb_gfci'
  | 'shunt_capacitor'
  | 'shunt_reactor'
  | 'surge_arrester'
  | 'oltc_transformer'
  | 'hvdc_converter'
  | 'insulator_flashover'
  | 'synchronous_inertia'
  | 'auto_recloser'
  | 'anti_islanding'
  | 'harmonic_filter'
  | 'peterson_coil'
  | 'induction_cooktop'
  | 'balcony_solar_overload'
  | 'smart_bidirectional_meter'
  | 'accc_vs_acsr_sag';

export interface GlobalSimState {
  westImportMw?: number;
  dayOfYear: number;
  hourOfDay: number;
  scenarioId: ScenarioId;
  physicalConstraints: boolean;
  v2gPenetrationPct: number;
  pluginSolarPct: number;
  smartInverterVoltVar: boolean;
  inductionCooktopOn: boolean;
  inductionPowerKw: number;
  extrudedMode: boolean;
}

export interface GridComponentSpec {
  id: string;
  section: string;
  chapter: number;
  name: string;
  shortName: string;
  category:
    | 'generation'
    | 'transmission'
    | 'hvdc'
    | 'substation'
    | 'transformer'
    | 'distribution'
    | 'protection'
    | 'passive_rlc'
    | 'wire_insulator'
    | 'residential_load'
    | 'der_v2g';
  voltageTier: VoltageTier;
  zoomLevel: ZoomLevel;
  mapFocus: { x: number; y: number; zoom: ZoomLevel };
  summary: string;
  howItWorks: string;
  physicsFormula: string;
  materials: string;
  typicalRatings: string;
  globalEquivalents: { jp: string; us: string; eu: string };
  withoutItConsequence: string;
  v2gImpact: 'none' | 'low' | 'moderate' | 'high' | 'critical';
  v2gNotes: string;
  relatedIds: string[];
  animationId?: AnimationId;
}

export type FuelType =
  | 'nuclear'
  | 'coal'
  | 'lng_ccgt'
  | 'ocgt_peaker'
  | 'pumped_hydro'
  | 'wind'
  | 'solar'
  | 'bess';

export interface GeneratorUnit {
  id: string;
  name: string;
  busId: string;
  fuel: FuelType;
  region: 'north' | 'tokyo' | 'west_intertie';
  capacityMw: number;
  minStablePct: number; // 0..1 (nuclear 1.0 when must-run, coal 0.40)
  marginalCostUsdPerMwh: number; // $/MWh
  startupCostUsd: number;
  rampRateMwPerHr: number;
  inertiaConstantH: number; // seconds on unit MVA base
  isSynchronous: boolean;
  mustRunConstraint: boolean;
  notes: string;
}

export interface GridBus {
  id: string;
  name: string;
  shortName: string;
  region: 'north' | 'tokyo' | 'intertie';
  voltageTier: VoltageTier;
  x: number; // 1200x760 world coords
  y: number;
  baseDemandShare: number; // fraction of system demand
  installedSolarShare: number;
  installedWindShare: number;
  description: string;
}

export interface TransmissionLine {
  id: string;
  name: string;
  fromBusId: string;
  toBusId: string;
  voltageTier: VoltageTier;
  capacityMw: number;
  lengthKm: number;
  reactancePu: number;
  isHvdc?: boolean;
  isSubmarine?: boolean;
  isCorridorBottleneck?: boolean;
  waypoints?: Array<{ x: number; y: number }>;
  notes: string;
}

export interface DispatchUnitResult {
  unitId: string;
  name: string;
  fuel: FuelType;
  region: 'north' | 'tokyo' | 'west_intertie';
  capacityMw: number;
  availableMw: number;
  dispatchedMw: number;
  minFloorMw: number;
  curtailedMw: number;
  marginalCostUsdPerMwh: number;
  isMustRunPinned: boolean;
  isSynchronous: boolean;
  inertiaContributionGws: number;
}

export interface DispatchHourResult {
  westImportMw: number;
  dayOfYear: number;
  hourOfDay: number;
  scenarioId: ScenarioId;
  physicalConstraints: boolean;
  ambientTempC: number;
  solarIrradianceFactor: number;
  windFactor: number;
  totalDemandMw: number;
  netLoadMw: number;
  totalDispatchedMw: number;
  totalRenewableAvailableMw: number;
  totalRenewableDispatchedMw: number;
  curtailmentMw: number;
  renewableSharePct: number;
  northCorridorFlowMw: number;
  northCorridorLimitMw: number;
  corridorCongested: boolean;
  tokyoLmpUsdPerMwh: number;
  tohokuLmpUsdPerMwh: number;
  upliftCostUsdPerHr: number;
  systemInertiaGws: number;
  estimatedFrequencyHz: number;
  v2gSupportMw: number;
  balconySolarMw: number;
  units: DispatchUnitResult[];
  lineFlows: Array<{
    lineId: string;
    flowMw: number;
    capacityMw: number;
    utilizationPct: number;
    congested: boolean;
  }>;
  constraintNotes: string[];
}

export interface MonthlyDispatchSummary {
  monthIndex: number; // 0..11
  monthName: string;
  avgDemandMw: number;
  peakDemandMw: number;
  avgSolarMw: number;
  avgWindMw: number;
  totalCurtailmentMwh: number;
  negativePriceHours: number;
  avgTokyoLmpUsdPerMwh: number;
  avgUpliftUsdPerHr: number;
}

export interface FrequencySimConfig {
  id?: string;
  name?: string;
  disturbanceMw: number; // positive = sudden generation trip (MW lost)
  totalSystemLoadMw: number;
  renewableSharePct: number; // 0..100 (non-synchronous IBR)
  bessFfrMw: number;
  v2gFfrMw: number;
  syncCondenserGws: number;
  uflsEnabled: boolean;
  governorDroopPct?: number; // default 5%
  durationSec?: number; // default 30s
}

export interface FrequencyTracePoint {
  tSec: number;
  freqHz: number;
  rocofHzPerSec: number;
  mechPowerMw: number;
  elecLoadMw: number;
  bessPowerMw: number;
  v2gPowerMw: number;
  uflsShedMw: number;
  powerImbalanceMw: number;
}

export interface FrequencySimResult {
  config: FrequencySimConfig;
  trace: FrequencyTracePoint[];
  initialInertiaHSec: number;
  totalInertiaGws: number;
  nadirHz: number;
  nadirTimeSec: number;
  maxRocofHzPerSec: number;
  finalFreqHz: number;
  totalUflsShedMw: number;
  uflsStagesTriggered: number[];
  blackoutTriggered: boolean;
  blackoutTimeSec: number | null;
  verdict: string;
  statusLevel: 'stable' | 'stressed' | 'ufls_saved' | 'blackout';
}

export interface BlackStartStep {
  step: number;
  title: string;
  subsystem: string;
  targetFreqHz: number;
  targetVoltageKv: number;
  phaseAngleDeg: number;
  description: string;
  hazardWarning: string;
  physicsDetail: string;
}

export interface FeederNodeState {
  houseIndex: number; // 1..12
  label: string;
  archetype: 'smart_v2g' | 'older_balcony' | 'apartment' | 'commercial_ev' | 'industrial';
  distanceM: number;
  loadKw: number;
  solarExportKw: number;
  v2gPowerKw: number; // positive = discharging/exporting to grid, negative = charging
  netExportKw: number;
  voltageV: number; // nominal 200V (or 100V equiv); statutory +-6% -> 188V..212V
  voltageDeviationPct: number;
  status: 'normal' | 'overvoltage' | 'undervoltage';
}

export interface HardwareUpgradeItem {
  id: string;
  componentName: string;
  sectionRef: string;
  status: 'works_as_is' | 'needs_upgrade' | 'must_replace';
  reason: string;
  unitCostUsd: number;
  homesPerUnit: number;
  fleetCostFor10kHomesUsd: number;
  perHomeCostUsd: number;
}

export interface V2gSimConfig {
  v2gPenetrationPct: number; // 0..100
  pluginSolarPct: number; // 0..100
  rooftopSolarPct: number; // 0..100
  hourOfDay: number; // 0..23
  phaseUnbalancePct: number; // 0..40
  smartInverterVoltVar: boolean;
  inductionCooktopOn?: boolean;
  inductionPowerKw?: number;
}

export interface V2gSimResult {
  config: V2gSimConfig;
  nodes: FeederNodeState[];
  maxVoltageDeviationPct: number;
  minVoltageDeviationPct: number;
  overvoltageCount: number;
  undervoltageCount: number;
  totalNetExportKw: number;
  reversePowerFlow: boolean;
  poleTransformerRatingKva: number;
  poleTransformerLoadKva: number;
  poleTransformerLoadPct: number;
  transformerHotSpotC: number;
  transformerAgingFactor: number; // IEEE C57.91 V_aa
  transformerExpectedLifeYears: number;
  neutralCurrentAmps: number;
  upgradeItems: HardwareUpgradeItem[];
  totalUpgradeCapex10kUsd: number;
  perHomeUpgradeCapexUsd: number;
  avoidedPeakerSavings10kUsd: number;
  netEconomics10kUsd: number;
}

export interface BalconyBlindnessResult {
  loadWatts: number;
  balconySolarWatts: number;
  nominalVoltageV: number;
  mcbRatingA: number;
  wireAmpacityA: number;
  gridImportAmps: number;
  solarInjectedAmps: number;
  wireCurrentAmps: number;
  mcbTrips: boolean;
  wireOverloaded: boolean;
  blindnessDanger: boolean;
  estimatedWireTempC: number;
  verdict: string;
}

export interface CommsChannelSpec {
  id:
    | 'local_relay'
    | 'opgw_fiber'
    | 'six_g_urllc'
    | 'five_g_sa'
    | 'public_internet'
    | 'starlink_leo'
    | 'lorawan_plc';
  name: string;
  shortName: string;
  category: 'grid_native' | 'telecom' | 'public_cloud';
  propagationSpeedFactorC: number;
  baseProcessingMs: number;
  jitterP99Ms: number;
  batteryBackupHours: number;
  reliesOnExternalGrid: boolean;
  notes: string;
}

export interface CommsRaceEvent {
  id: string;
  name: string;
  requiredWindowMs: number;
  description: string;
  physicsExplanation: string;
}

export interface CommsRaceChannelScore {
  channelId: CommsChannelSpec['id'];
  channelName: string;
  oneWayLatencyMs: number;
  p99LatencyMs: number;
  survivedBlackout: boolean;
  passesWindow: boolean;
  marginMs: number;
  failureReason: string | null;
}

export interface CommsRaceResult {
  event: CommsRaceEvent;
  distanceKm: number;
  blackoutHours: number;
  jitterStress: number;
  scores: CommsRaceChannelScore[];
}
