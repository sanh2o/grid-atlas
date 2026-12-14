import { describe, expect, it } from 'vitest';
import {
  BUILDING_ARCHETYPES,
  EAST_JAPAN_BUSES,
  EAST_JAPAN_GENERATORS,
  EAST_JAPAN_LINES,
  SCENARIOS,
  VOLTAGE_COLORS,
  ZOOM_LEVEL_META,
} from '../src/data/gridTopology';
import {
  simulateHour,
  simulateWeek,
  simulateYearMonthly,
} from '../src/sim/annualDispatchEngine';
import {
  COMMS_CHANNELS,
  GRID_EVENTS,
  evaluateCommsRace,
} from '../src/sim/commsLatencyEngine';
import {
  computeBalconyBreakerBlindness,
  simulateDistributionFeeder,
} from '../src/sim/distributionV2gEngine';
import {
  BLACK_START_STEPS,
  FREQUENCY_PRESETS,
  simulateFrequencyEvent,
} from '../src/sim/frequencyBlackoutEngine';
import type { GlobalSimState } from '../src/types/grid';

const BASE_STATE: GlobalSimState = {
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
};

describe('gridTopology invariants', () => {
  it('defines 10 buses within 1200x760 coordinates, 11 generators (~62 GW), and 12 corridors', () => {
    expect(EAST_JAPAN_BUSES).toHaveLength(10);
    for (const bus of EAST_JAPAN_BUSES) {
      expect(bus.x).toBeGreaterThan(0);
      expect(bus.x).toBeLessThan(1200);
      expect(bus.y).toBeGreaterThan(0);
      expect(bus.y).toBeLessThan(760);
    }

    expect(EAST_JAPAN_GENERATORS).toHaveLength(11);
    const totalCapMw = EAST_JAPAN_GENERATORS.reduce((s, g) => s + g.capacityMw, 0);
    expect(totalCapMw).toBe(62000);

    expect(EAST_JAPAN_LINES).toHaveLength(12);
    expect(EAST_JAPAN_LINES.some((l) => l.id === 'line_kitahon_hvdc' && l.isSubmarine)).toBe(true);
    expect(EAST_JAPAN_LINES.some((l) => l.id === 'line_shinano_hvdc_tokyo' && l.isHvdc)).toBe(true);
    expect(EAST_JAPAN_LINES.some((l) => l.isCorridorBottleneck && l.capacityMw === 5200)).toBe(true);

    expect(ZOOM_LEVEL_META).toHaveLength(6);
    expect(Object.keys(SCENARIOS)).toHaveLength(6);
    expect(BUILDING_ARCHETYPES).toHaveLength(5);
    expect(VOLTAGE_COLORS['500kV']).toBe('#C2185B');
    expect(VOLTAGE_COLORS.reverseFlow).toBe('#00C853');
  });
});

describe('annualDispatchEngine', () => {
  it('triggers negative LMP (-$25 to -$45/MWh), curtailment, and uplift on sunny spring duck curve with physical constraints', () => {
    const res = simulateHour({
      ...BASE_STATE,
      dayOfYear: 125,
      hourOfDay: 12,
      scenarioId: 'spring_duck_curve',
      physicalConstraints: true,
    });

    expect(res.curtailmentMw).toBeGreaterThan(2000);
    expect(res.corridorCongested).toBe(true);
    expect(res.tokyoLmpUsdPerMwh).toBeLessThanOrEqual(-25);
    expect(res.tokyoLmpUsdPerMwh).toBeGreaterThanOrEqual(-45);
    expect(res.tohokuLmpUsdPerMwh).toBeLessThanOrEqual(-25);
    expect(res.tohokuLmpUsdPerMwh).toBeGreaterThanOrEqual(-45);
    expect(res.upliftCostUsdPerHr).toBeGreaterThan(0);

    const nuc = res.units.find((u) => u.unitId === 'gen_niigata_nuclear');
    expect(nuc?.dispatchedMw).toBe(4200);
    expect(nuc?.isMustRunPinned).toBe(true);
  });

  it('clears idealized spot market without negative LMP or uplift when physicalConstraints is false', () => {
    const res = simulateHour({
      ...BASE_STATE,
      dayOfYear: 125,
      hourOfDay: 12,
      scenarioId: 'spring_duck_curve',
      physicalConstraints: false,
    });

    expect(res.tokyoLmpUsdPerMwh).toBeGreaterThanOrEqual(0);
    expect(res.tohokuLmpUsdPerMwh).toBeGreaterThanOrEqual(0);
    expect(res.upliftCostUsdPerHr).toBe(0);
    expect(res.curtailmentMw).toBeLessThan(500);
  });

  it('models high summer heatwave demand (>50 GW) and winter dunkelflaute peak pricing', () => {
    const summer = simulateHour({
      ...BASE_STATE,
      dayOfYear: 222,
      hourOfDay: 15,
      scenarioId: 'summer_heatwave',
      physicalConstraints: true,
    });
    expect(summer.ambientTempC).toBeGreaterThan(33);
    expect(summer.totalDemandMw).toBeGreaterThan(50000);
    expect(summer.tokyoLmpUsdPerMwh).toBeGreaterThan(70);

    const winter = simulateHour({
      ...BASE_STATE,
      dayOfYear: 18,
      hourOfDay: 18,
      scenarioId: 'winter_dunkelflaute',
      physicalConstraints: true,
    });
    expect(winter.solarIrradianceFactor).toBe(0);
    expect(winter.windFactor).toBeLessThan(0.15);
    expect(winter.tokyoLmpUsdPerMwh).toBeGreaterThan(70);
  });

  it('drops Niigata nuclear and depresses frequency during earthquake_trip scenario', () => {
    const quake = simulateHour({
      ...BASE_STATE,
      dayOfYear: 72,
      hourOfDay: 19,
      scenarioId: 'earthquake_trip',
      physicalConstraints: true,
    });
    const nuc = quake.units.find((u) => u.unitId === 'gen_niigata_nuclear');
    expect(nuc?.availableMw).toBe(0);
    expect(nuc?.dispatchedMw).toBe(0);
    expect(quake.estimatedFrequencyHz).toBeLessThan(49.8);
  });

  it('simulateWeek returns 168 hourly points and simulateYearMonthly returns 12 monthly summaries', () => {
    const week = simulateWeek(120, {
      scenarioId: 'spring_duck_curve',
      physicalConstraints: true,
      v2gPenetrationPct: 25,
      pluginSolarPct: 20,
      smartInverterVoltVar: true,
      inductionCooktopOn: true,
      inductionPowerKw: 2.0,
      extrudedMode: false,
    });
    expect(week).toHaveLength(168);
    expect(week[0].solarIrradianceFactor).toBe(0); // midnight
    expect(week[12].solarIrradianceFactor).toBeGreaterThan(0.5); // midday

    const year = simulateYearMonthly({
      scenarioId: 'normal',
      physicalConstraints: true,
      v2gPenetrationPct: 25,
      pluginSolarPct: 20,
      smartInverterVoltVar: true,
      inductionCooktopOn: false,
      inductionPowerKw: 2.0,
      extrudedMode: false,
    });
    expect(year).toHaveLength(12);
    expect(year[4].monthName).toBe('May');
    expect(year[7].avgDemandMw).toBeGreaterThan(year[4].avgDemandMw);
  });

  it('reflects V2G evening support and induction cooktop residential load deltas', () => {
    const baseEvening = simulateHour({
      ...BASE_STATE,
      dayOfYear: 140,
      hourOfDay: 19,
      scenarioId: 'normal',
      v2gPenetrationPct: 0,
      inductionCooktopOn: false,
    });
    const v2gEvening = simulateHour({
      ...BASE_STATE,
      dayOfYear: 140,
      hourOfDay: 19,
      scenarioId: 'normal',
      v2gPenetrationPct: 80,
      inductionCooktopOn: false,
    });
    const cookingEvening = simulateHour({
      ...BASE_STATE,
      dayOfYear: 140,
      hourOfDay: 19,
      scenarioId: 'normal',
      v2gPenetrationPct: 0,
      inductionCooktopOn: true,
      inductionPowerKw: 3.0,
    });

    expect(v2gEvening.v2gSupportMw).toBeGreaterThan(1500);
    expect(v2gEvening.totalDemandMw).toBeLessThan(baseEvening.totalDemandMw);
    expect(cookingEvening.totalDemandMw).toBeGreaterThan(baseEvening.totalDemandMw);
  });
});

describe('frequencyBlackoutEngine', () => {
  it('exports 4 presets and 6 black-start restoration steps', () => {
    expect(FREQUENCY_PRESETS).toHaveLength(4);
    expect(BLACK_START_STEPS).toHaveLength(6);
    expect(BLACK_START_STEPS[0].step).toBe(1);
    expect(BLACK_START_STEPS[5].step).toBe(6);
  });

  it('triggers blackout on Sunny Low-Inertia Collapse without FFR', () => {
    const collapsePreset = FREQUENCY_PRESETS.find(
      (p) => p.name === 'Sunny Low-Inertia Collapse'
    );
    expect(collapsePreset).toBeDefined();
    const res = simulateFrequencyEvent(collapsePreset!);

    expect(res.blackoutTriggered).toBe(true);
    expect(res.blackoutTimeSec).not.toBeNull();
    expect(res.nadirHz).toBeLessThanOrEqual(47.5);
    expect(res.maxRocofHzPerSec).toBeLessThan(-2.0);
    expect(res.statusLevel).toBe('blackout');
  });

  it('arrests frequency above 49.0 Hz with V2G + BESS FFR in Saved Nadir preset', () => {
    const savedPreset = FREQUENCY_PRESETS.find(
      (p) => p.name === 'V2G + BESS Saved Nadir'
    );
    expect(savedPreset).toBeDefined();
    const res = simulateFrequencyEvent(savedPreset!);

    expect(res.blackoutTriggered).toBe(false);
    expect(res.nadirHz).toBeGreaterThan(49.0);
    expect(res.totalUflsShedMw).toBe(0);
    expect(res.finalFreqHz).toBeGreaterThan(49.4);
  });

  it('stays stable in Conventional Evening and triggers UFLS defense in M7.1 Quake preset', () => {
    const conv = simulateFrequencyEvent(FREQUENCY_PRESETS[0]);
    expect(conv.blackoutTriggered).toBe(false);
    expect(conv.nadirHz).toBeGreaterThan(49.3);
    expect(conv.totalUflsShedMw).toBe(0);

    const quake = simulateFrequencyEvent(FREQUENCY_PRESETS[3]);
    expect(quake.blackoutTriggered).toBe(false);
    expect(quake.uflsStagesTriggered.length).toBeGreaterThan(0);
    expect(quake.totalUflsShedMw).toBeGreaterThan(0);
    expect(quake.statusLevel).toBe('ufls_saved');
  });

  it('reduces magnitude of initial ROCOF when synchronous condenser inertia increases', () => {
    const lowSync = simulateFrequencyEvent({
      disturbanceMw: 2500,
      totalSystemLoadMw: 30000,
      renewableSharePct: 80,
      bessFfrMw: 1000,
      v2gFfrMw: 1000,
      syncCondenserGws: 0,
      uflsEnabled: true,
    });
    const highSync = simulateFrequencyEvent({
      disturbanceMw: 2500,
      totalSystemLoadMw: 30000,
      renewableSharePct: 80,
      bessFfrMw: 1000,
      v2gFfrMw: 1000,
      syncCondenserGws: 45,
      uflsEnabled: true,
    });

    expect(Math.abs(highSync.maxRocofHzPerSec)).toBeLessThan(
      Math.abs(lowSync.maxRocofHzPerSec)
    );
    expect(highSync.nadirHz).toBeGreaterThan(lowSync.nadirHz);
  });

  it('produces deeper nadir for larger disturbance MW and validates black-start sequence', () => {
    const smallTrip = simulateFrequencyEvent({
      disturbanceMw: 1200,
      totalSystemLoadMw: 35000,
      renewableSharePct: 50,
      bessFfrMw: 600,
      v2gFfrMw: 400,
      syncCondenserGws: 5,
      uflsEnabled: true,
    });
    const largeTrip = simulateFrequencyEvent({
      disturbanceMw: 3200,
      totalSystemLoadMw: 35000,
      renewableSharePct: 50,
      bessFfrMw: 600,
      v2gFfrMw: 400,
      syncCondenserGws: 5,
      uflsEnabled: true,
    });

    expect(largeTrip.nadirHz).toBeLessThan(smallTrip.nadirHz);
    expect(Math.abs(largeTrip.maxRocofHzPerSec)).toBeGreaterThan(
      Math.abs(smallTrip.maxRocofHzPerSec)
    );
    expect(BLACK_START_STEPS.every((s) => s.description.length > 20 && s.hazardWarning.length > 15)).toBe(true);
  });
});

describe('distributionV2gEngine', () => {
  it('models 12 radial houses with reverse-flow overvoltage (>+6%) mitigated by Volt-VAR', () => {
    const unmitigated = simulateDistributionFeeder({
      v2gPenetrationPct: 90,
      pluginSolarPct: 80,
      rooftopSolarPct: 90,
      hourOfDay: 12,
      phaseUnbalancePct: 15,
      smartInverterVoltVar: false,
    });
    expect(unmitigated.nodes).toHaveLength(12);
    expect(unmitigated.reversePowerFlow).toBe(true);
    expect(unmitigated.maxVoltageDeviationPct).toBeGreaterThan(6.0);
    expect(unmitigated.overvoltageCount).toBeGreaterThan(0);

    const mitigated = simulateDistributionFeeder({
      v2gPenetrationPct: 90,
      pluginSolarPct: 80,
      rooftopSolarPct: 90,
      hourOfDay: 12,
      phaseUnbalancePct: 15,
      smartInverterVoltVar: true,
    });
    expect(mitigated.maxVoltageDeviationPct).toBeLessThan(
      unmitigated.maxVoltageDeviationPct
    );
    expect(mitigated.overvoltageCount).toBeLessThan(unmitigated.overvoltageCount);
  });

  it('shows EV night charging undervoltage (<-6%) and transformer thermal aging under overload', () => {
    const nightCharging = simulateDistributionFeeder({
      v2gPenetrationPct: 100,
      pluginSolarPct: 0,
      rooftopSolarPct: 0,
      hourOfDay: 22,
      phaseUnbalancePct: 25,
      smartInverterVoltVar: false,
    });
    expect(nightCharging.minVoltageDeviationPct).toBeLessThan(-6.0);
    expect(nightCharging.undervoltageCount).toBeGreaterThan(0);
    expect(nightCharging.poleTransformerLoadPct).toBeGreaterThan(100);
    expect(nightCharging.transformerHotSpotC).toBeGreaterThan(110);
    expect(nightCharging.transformerAgingFactor).toBeGreaterThan(1.0);
    expect(nightCharging.transformerExpectedLifeYears).toBeLessThan(20);
  });

  it('scales neutral current with phase unbalance and computes 8-item CapEx BOM consistently', () => {
    const bal = simulateDistributionFeeder({
      v2gPenetrationPct: 50,
      pluginSolarPct: 30,
      rooftopSolarPct: 50,
      hourOfDay: 18,
      phaseUnbalancePct: 5,
      smartInverterVoltVar: true,
    });
    const unbal = simulateDistributionFeeder({
      v2gPenetrationPct: 50,
      pluginSolarPct: 30,
      rooftopSolarPct: 50,
      hourOfDay: 18,
      phaseUnbalancePct: 35,
      smartInverterVoltVar: true,
    });

    expect(unbal.neutralCurrentAmps).toBeGreaterThan(bal.neutralCurrentAmps * 4);
    expect(bal.upgradeItems).toHaveLength(8);
    const sumCapex = bal.upgradeItems.reduce(
      (s, item) => s + item.fleetCostFor10kHomesUsd,
      0
    );
    expect(bal.totalUpgradeCapex10kUsd).toBe(sumCapex);
    expect(bal.avoidedPeakerSavings10kUsd).toBeGreaterThan(0);
  });

  it('proves balcony plug-in solar breaker blindness: I_wire = I_mcb + I_solar exceeds 20A without tripping MCB', () => {
    const danger = computeBalconyBreakerBlindness(2400, 800, 20, 20, 100);
    expect(danger.gridImportAmps).toBe(16);
    expect(danger.solarInjectedAmps).toBe(8);
    expect(danger.wireCurrentAmps).toBe(24);
    expect(danger.mcbTrips).toBe(false);
    expect(danger.wireOverloaded).toBe(true);
    expect(danger.blindnessDanger).toBe(true);
    expect(danger.estimatedWireTempC).toBeGreaterThan(80);

    const safe = computeBalconyBreakerBlindness(1500, 800, 20, 20, 100);
    expect(safe.wireCurrentAmps).toBe(15);
    expect(safe.mcbTrips).toBe(false);
    expect(safe.wireOverloaded).toBe(false);
    expect(safe.blindnessDanger).toBe(false);
  });
});

describe('commsLatencyEngine', () => {
  it('defines 7 comms channels and 5 grid events spanning 1 ms to 15 min', () => {
    expect(COMMS_CHANNELS).toHaveLength(7);
    expect(GRID_EVENTS).toHaveLength(5);
    expect(GRID_EVENTS[0].requiredWindowMs).toBe(1.0);
    expect(GRID_EVENTS[4].requiredWindowMs).toBe(900000.0);
  });

  it('shows Local Relay passes 1 ms traveling wave while 6G/5G/Public Internet lose to physics or blackout', () => {
    const nominal = evaluateCommsRace(150, 0, 1.0);
    const travelingWave = nominal.find((r) => r.event.id === 'traveling_wave')!;
    const localTW = travelingWave.scores.find((s) => s.channelId === 'local_relay')!;
    const sixGTW = travelingWave.scores.find((s) => s.channelId === 'six_g_urllc')!;
    const inetTW = travelingWave.scores.find((s) => s.channelId === 'public_internet')!;

    expect(localTW.passesWindow).toBe(true);
    expect(sixGTW.passesWindow).toBe(false);
    expect(inetTW.passesWindow).toBe(false);

    // During a 6-hour blackout, cell towers (4h backup) and ISP ONTs (2h backup) die
    const blackout6h = evaluateCommsRace(50, 6, 1.0);
    const ffr6h = blackout6h.find((r) => r.event.id === 'ffr_response')!;
    const localFfr = ffr6h.scores.find((s) => s.channelId === 'local_relay')!;
    const opgwFfr = ffr6h.scores.find((s) => s.channelId === 'opgw_fiber')!;
    const sixGFfr = ffr6h.scores.find((s) => s.channelId === 'six_g_urllc')!;
    const starlinkFfr = ffr6h.scores.find((s) => s.channelId === 'starlink_leo')!;

    expect(localFfr.survivedBlackout).toBe(true);
    expect(opgwFfr.survivedBlackout).toBe(true);
    expect(localFfr.passesWindow).toBe(true);
    expect(opgwFfr.passesWindow).toBe(true);
    expect(sixGFfr.survivedBlackout).toBe(false);
    expect(sixGFfr.passesWindow).toBe(false);
    expect(starlinkFfr.survivedBlackout).toBe(false);
  });

  it('scales propagation and p99 latency monotonically with distance and jitter stress', () => {
    const shortClean = evaluateCommsRace(20, 0, 1.0)[1]; // 15ms fault clearing
    const longStressed = evaluateCommsRace(450, 0, 2.5)[1];

    const opgwShort = shortClean.scores.find((s) => s.channelId === 'opgw_fiber')!;
    const opgwLong = longStressed.scores.find((s) => s.channelId === 'opgw_fiber')!;
    const fiveGShort = shortClean.scores.find((s) => s.channelId === 'five_g_sa')!;
    const fiveGLong = longStressed.scores.find((s) => s.channelId === 'five_g_sa')!;

    expect(opgwLong.oneWayLatencyMs).toBeGreaterThan(opgwShort.oneWayLatencyMs);
    expect(fiveGLong.p99LatencyMs).toBeGreaterThan(fiveGShort.p99LatencyMs);
  });
});

import { COMPONENT_CATALOG } from '../src/data/componentCatalog';
import { fuels, plants, fleet } from '../src/data/plants';
import references from '../src/data/references.json';

describe('Grid Atlas field guide',()=>{
  it('covers every entry with a distinct credited Commons photograph',()=>{
    expect(Object.keys(references).sort()).toEqual(COMPONENT_CATALOG.map(c=>c.id).sort());
    expect(new Set(Object.values(references).map(p=>p.source)).size).toEqual(56);
    for(const p of Object.values(references)){
      expect(p.source).toMatch(/^https:\/\/commons.wikimedia.org\/wiki\/File:/);
      expect(p.author && p.license).toBeTruthy();
    }
  });
  it('accounts for every generating unit once across the eight technology profiles',()=>{
    const hour = simulateHour(BASE_STATE);
    expect(fuels.flatMap(f=>fleet(hour,f).units).length).toBe(hour.units.length);
    expect(fuels.reduce((n,f)=>n+fleet(hour,f).output,0)).toBeCloseTo(hour.totalDispatchedMw,0);
    for(const f of fuels)expect(Object.keys(references)).toContain(plants[f].id);
  });
  it('limits western imports and displaces eastern supply without changing load',()=>{
    const without = simulateHour(BASE_STATE);
    const withTie = simulateHour({...BASE_STATE,westImportMw:3100});
    expect(withTie.westImportMw).toBe(2100);
    expect(withTie.lineFlows.find(l=>l.lineId==='line_shinano_hvdc_tokyo')?.flowMw).toBe(2100);
    expect(without.totalDispatchedMw-withTie.totalDispatchedMw).toBe(2100);
    expect(withTie.totalDemandMw).toBe(without.totalDemandMw);
    expect(simulateHour({...BASE_STATE,westImportMw:-1}).westImportMw).toBe(0);
  });
  it('separates nighttime wind, solar, thermal floors and the reactor trip',()=>{
    const night = simulateHour({...BASE_STATE,hourOfDay:1});
    expect(fleet(night,'wind').available).toBeGreaterThan(0);
    expect(fleet(night,'solar').available).toBe(0);
    expect(fleet(night,'coal').floor).toBe(4000);
    expect(fleet(night,'lng_ccgt').floor).toBe(4500);
    expect(fleet(simulateHour({...BASE_STATE,scenarioId:'earthquake_trip'}),'nuclear').output).toBe(0);
  });
});
