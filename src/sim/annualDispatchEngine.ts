import {
  EAST_JAPAN_BUSES,
  EAST_JAPAN_GENERATORS,
  EAST_JAPAN_LINES,
  SCENARIOS,
} from '../data/gridTopology';
import type {
  DispatchHourResult,
  DispatchUnitResult,
  GlobalSimState,
  MonthlyDispatchSummary,
} from '../types/grid';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_MID_DAYS = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function computeAmbientTempC(dayOfYear: number, hourOfDay: number, tempOffsetC: number): number {
  const seasonal = 16.0 - 11.2 * Math.cos((2 * Math.PI * (dayOfYear - 20)) / 365);
  const diurnal = 4.2 * Math.sin((Math.PI * (hourOfDay - 5)) / 14);
  return seasonal + diurnal + tempOffsetC;
}

function computeSolarFactor(
  dayOfYear: number,
  hourOfDay: number,
  solarMultiplier: number,
  isDuckCurve: boolean
): number {
  // Day length varies from ~9.8h in Dec to ~14.5h in June
  const seasonalDeclination = Math.sin((2 * Math.PI * (dayOfYear - 80)) / 365);
  const dayLength = 12.1 + 2.3 * seasonalDeclination;
  const sunrise = 12.2 - dayLength / 2;
  const sunset = 12.2 + dayLength / 2;

  if (hourOfDay <= sunrise || hourOfDay >= sunset) return 0;

  const diurnalArc = Math.pow(
    Math.sin((Math.PI * (hourOfDay - sunrise)) / dayLength),
    1.3
  );
  const seasonPeak = 0.72 + 0.16 * seasonalDeclination;
  const weatherWave = isDuckCurve
    ? 0.96
    : 0.86 + 0.14 * Math.sin(dayOfYear * 0.73 + 0.4);

  return clamp(diurnalArc * seasonPeak * weatherWave * solarMultiplier, 0, 0.96);
}

function computeWindFactor(dayOfYear: number, hourOfDay: number, windMultiplier: number): number {
  const seasonal = 0.34 + 0.1 * Math.cos((2 * Math.PI * (dayOfYear - 15)) / 365);
  const synoptic = 0.82 + 0.28 * Math.sin(dayOfYear * 0.41 + 1.2);
  const diurnal = 1.0 + 0.12 * Math.cos((Math.PI * (hourOfDay - 2)) / 12);
  return clamp(seasonal * synoptic * diurnal * windMultiplier, 0.04, 0.92);
}

function computeBaseDemandMw(
  dayOfYear: number,
  hourOfDay: number,
  ambientTempC: number,
  demandMultiplier: number
): number {
  // Normalized diurnal curve for East Japan 50 Hz (0..23h)
  const diurnalWeights = [
    0.70, 0.66, 0.63, 0.62, 0.64, 0.69, 0.77, 0.86, 0.94, 0.98, 0.99, 0.98,
    0.95, 0.97, 0.99, 1.00, 1.01, 1.04, 1.07, 1.05, 1.00, 0.93, 0.84, 0.76,
  ];
  const hIdx = Math.floor(clamp(hourOfDay, 0, 23));
  const hFrac = clamp(hourOfDay, 0, 23) - hIdx;
  const w0 = diurnalWeights[hIdx];
  const w1 = diurnalWeights[(hIdx + 1) % 24];
  const diurnal = w0 + (w1 - w0) * hFrac;

  // Temperature sensitivity: cooling above 22C, heating below 13C
  const coolingMw = Math.max(0, ambientTempC - 22) * 1050;
  const heatingMw = Math.max(0, 13 - ambientTempC) * 720;

  // Mild weekend-like reduction in spring day 115..140
  const springHolidayDip =
    dayOfYear >= 118 && dayOfYear <= 130 ? 0.89 : 1.0;

  const baseMw = 36800 * diurnal * springHolidayDip + coolingMw + heatingMw;
  return clamp(baseMw * demandMultiplier, 19500, 61000);
}

export function simulateHour(state: GlobalSimState): DispatchHourResult {
  const scenario = SCENARIOS[state.scenarioId];
  const day = clamp(Math.round(state.dayOfYear), 1, 365);
  const hour = clamp(state.hourOfDay, 0, 23.99);

  const ambientTempC = computeAmbientTempC(day, hour, scenario.tempOffsetC);
  const solarFactor = computeSolarFactor(
    day,
    hour,
    scenario.solarMultiplier,
    state.scenarioId === 'spring_duck_curve'
  );
  const windFactor = computeWindFactor(day, hour, scenario.windMultiplier);

  // Base demand + interactive residential levers
  const baseDemandMw = computeBaseDemandMw(
    day,
    hour,
    ambientTempC,
    scenario.demandMultiplier
  );

  // Balcony solar reduces net distribution load (up to 1,400 MW fleet at 100%)
  const balconySolarMw = (clamp(state.pluginSolarPct, 0, 100) / 100) * 1400 * solarFactor;

  // V2G fleet: charges during sunny midday (10..15h) and overnight (1..5h), discharges evening peak (17..22h)
  const v2gPct = clamp(state.v2gPenetrationPct, 0, 100) / 100;
  let v2gChargeMw = 0;
  let v2gSupportMw = 0;
  if (hour >= 10 && hour <= 15) {
    v2gChargeMw = v2gPct * 1800 * Math.max(0.25, solarFactor);
  } else if (hour >= 17 && hour <= 22) {
    v2gSupportMw = v2gPct * 2200;
  } else if (hour >= 1 && hour <= 5) {
    v2gChargeMw = v2gPct * 900;
  }

  // Induction cooktop fleet impact: visible residential load shift
  const mealFactor =
    (hour >= 11 && hour <= 13) || (hour >= 17.5 && hour <= 20.5) ? 1.0 : 0.3;
  const inductionLoadMw = state.inductionCooktopOn
    ? clamp(state.inductionPowerKw, 0, 3.5) * 180 * mealFactor
    : 0;

  // Effective gross demand seen by transmission grid
  const totalDemandMw = Math.max(
    18000,
    baseDemandMw + v2gChargeMw + inductionLoadMw - v2gSupportMw - balconySolarMw * 0.4
  );

  // North vs Tokyo split
  const northDemandShare = EAST_JAPAN_BUSES.filter((b) => b.region === 'north').reduce(
    (s, b) => s + b.baseDemandShare,
    0
  ); // 0.27
  const northDemandMw = totalDemandMw * northDemandShare;
  const northCorridorLimitMw = Math.round(5200 * scenario.corridorDerateFactor);

  // Determine each unit's available capacity and physical minimum floor
  const isPeakEvening = hour >= 16.5 && hour <= 22;
  const unitsMeta = EAST_JAPAN_GENERATORS.map((u) => {
    let availableMw = u.capacityMw;

    if (u.fuel === 'solar') {
      availableMw = u.capacityMw * solarFactor;
    } else if (u.fuel === 'wind') {
      availableMw = u.capacityMw * windFactor;
    } else if (u.id === 'gen_niigata_nuclear') {
      if (scenario.trippedNuclearUnitIds.includes(u.id)) {
        availableMw = 0;
      }
    } else if (u.id === 'gen_fukushima_coal') {
      availableMw = Math.max(0, u.capacityMw - scenario.trippedThermalMw);
    } else if (u.fuel === 'pumped_hydro') {
      // Pumped hydro mainly discharges in evening/peak, charges in solar surplus
      availableMw = isPeakEvening || state.scenarioId === 'winter_dunkelflaute'
        ? u.capacityMw
        : u.capacityMw * 0.35;
    }

    let minFloorMw = 0;
    let isMustRunPinned = false;
    if (state.physicalConstraints) {
      if (u.fuel === 'nuclear') {
        minFloorMw = availableMw; // 100% Xenon-135 must-run floor
        isMustRunPinned = availableMw > 0;
      } else if (u.fuel === 'coal') {
        minFloorMw = availableMw * u.minStablePct; // 40% boiler min stable load
        isMustRunPinned = availableMw > 0;
      } else if (u.fuel === 'lng_ccgt') {
        // Bayfront CCGT units committed to survive the 17:00 duck-curve net-load ramp
        // hold a 25% hot-spinning minimum stable floor
        minFloorMw = availableMw * u.minStablePct;
        isMustRunPinned = true;
      }
    }

    return { unit: u, availableMw, minFloorMw, isMustRunPinned };
  });

  // Sort by merit order (marginal cost ascending)
  const meritSorted = [...unitsMeta].sort(
    (a, b) => a.unit.marginalCostUsdPerMwh - b.unit.marginalCostUsdPerMwh
  );

  const dispatchedMap = new Map<string, number>();
  const curtailedMap = new Map<string, number>();

  // Step 1: Assign mandatory physical floors
  let committedMw = 0;
  let northCommittedMw = 0;
  for (const item of meritSorted) {
    dispatchedMap.set(item.unit.id, item.minFloorMw);
    curtailedMap.set(item.unit.id, 0);
    committedMw += item.minFloorMw;
    if (item.unit.region === 'north') {
      northCommittedMw += item.minFloorMw;
    }
  }

  // Scheduled Chubu imports are delivered to the Tokyo side, outside the northern bottleneck.
  const tie = EAST_JAPAN_LINES.find(line => line.id === 'line_shinano_hvdc_tokyo')!;
  const westImportMw = clamp(state.westImportMw ?? 0, 0, Math.min(tie.capacityMw, Math.max(0, totalDemandMw - committedMw)));
  const domesticNeed = totalDemandMw - westImportMw;
  const northCapMw = northDemandMw + northCorridorLimitMw;
  let remainingSystemNeed = domesticNeed - committedMw;

  // Step 2: Economic merit-order dispatch above floors
  for (const item of meritSorted) {
    const u = item.unit;
    const current = dispatchedMap.get(u.id) ?? 0;
    let headroom = Math.max(0, item.availableMw - current);

    if (u.region === 'north' && state.physicalConstraints) {
      const northHeadroom = Math.max(0, northCapMw - northCommittedMw);
      headroom = Math.min(headroom, northHeadroom);
    }

    const addMw = Math.max(0, Math.min(headroom, remainingSystemNeed));
    dispatchedMap.set(u.id, current + addMw);
    remainingSystemNeed -= addMw;
    committedMw += addMw;
    if (u.region === 'north') {
      northCommittedMw += addMw;
    }
  }

  // Step 3: Track curtailment on variable renewables (wind & solar)
  // If physicalConstraints caused system-wide oversupply (committedMw > totalDemandMw)
  // or North corridor congestion, renewables are curtailed first.
  const systemOversupplyMw = Math.max(0, committedMw - domesticNeed);
  let remainingOversupply = systemOversupplyMw;

  // First ensure variable renewables in North that couldn't fit behind corridor are marked curtailed
  for (const item of meritSorted) {
    const u = item.unit;
    if (u.fuel === 'solar' || u.fuel === 'wind') {
      const disp = dispatchedMap.get(u.id) ?? 0;
      let finalDisp = disp;
      if (remainingOversupply > 0 && finalDisp > 0) {
        const trim = Math.min(finalDisp, remainingOversupply);
        finalDisp -= trim;
        remainingOversupply -= trim;
        dispatchedMap.set(u.id, finalDisp);
      }
      const curtailed = Math.max(0, item.availableMw - finalDisp);
      curtailedMap.set(u.id, curtailed);
    }
  }

  // Build unit results & aggregate metrics
  let totalDispatchedMw = 0;
  let totalRenewableAvailableMw = 0;
  let totalRenewableDispatchedMw = 0;
  let curtailmentMw = 0;
  let northGenMw = 0;
  let systemInertiaGws = 0;
  let highestOnlineMarginalCost = 0;
  let upliftCostUsdPerHr = 0;

  const units: DispatchUnitResult[] = unitsMeta.map((item) => {
    const u = item.unit;
    const dispatchedMw = dispatchedMap.get(u.id) ?? 0;
    const curtailedMw = curtailedMap.get(u.id) ?? 0;

    totalDispatchedMw += dispatchedMw;
    if (u.region === 'north') northGenMw += dispatchedMw;

    if (u.fuel === 'solar' || u.fuel === 'wind') {
      totalRenewableAvailableMw += item.availableMw;
      totalRenewableDispatchedMw += dispatchedMw;
      curtailmentMw += curtailedMw;
    }

    const inertiaGws = u.isSynchronous
      ? (Math.max(dispatchedMw, item.minFloorMw) * u.inertiaConstantH) / 1000
      : 0;
    systemInertiaGws += inertiaGws;

    if (dispatchedMw > item.minFloorMw + 1) {
      highestOnlineMarginalCost = Math.max(
        highestOnlineMarginalCost,
        u.marginalCostUsdPerMwh
      );
    }

    return {
      unitId: u.id,
      name: u.name,
      fuel: u.fuel,
      region: u.region,
      capacityMw: u.capacityMw,
      availableMw: item.availableMw,
      dispatchedMw,
      minFloorMw: item.minFloorMw,
      curtailedMw,
      marginalCostUsdPerMwh: u.marginalCostUsdPerMwh,
      isMustRunPinned: item.isMustRunPinned && dispatchedMw <= item.minFloorMw + 1,
      isSynchronous: u.isSynchronous,
      inertiaContributionGws: inertiaGws,
    };
  });

  // Add balcony solar into renewable totals
  totalRenewableAvailableMw += balconySolarMw;
  totalRenewableDispatchedMw += balconySolarMw * (curtailmentMw > 1000 ? 0.85 : 1.0);

  const northCorridorFlowMw = Math.max(0, northGenMw - northDemandMw);
  const corridorCongested =
    state.physicalConstraints &&
    northCorridorFlowMw >= northCorridorLimitMw * 0.96;

  // Pricing & uplift model
  const constraintNotes: string[] = [];
  let tokyoLmpUsdPerMwh = Math.max(11, highestOnlineMarginalCost);
  let tohokuLmpUsdPerMwh = tokyoLmpUsdPerMwh;

  if (state.physicalConstraints) {
    // North region LMP turns negative when North renewables are curtailed behind the 5,200 MW corridor
    const northCurtailmentMw = units
      .filter((u) => u.region === 'north')
      .reduce((s, u) => s + u.curtailedMw, 0);

    if (northCurtailmentMw > 150 || corridorCongested) {
      const severity = clamp(northCurtailmentMw / 4500, 0.25, 1.0);
      tohokuLmpUsdPerMwh = -(25 + 19 * severity); // -$25 to -$44 / MWh
      constraintNotes.push(
        `Tohoku→Tokyo 5,200 MW corridor saturated (${Math.round(northCorridorFlowMw)} MW); northern renewables curtailed.`
      );
    }

    // Tokyo LMP turns negative when system must-run floor + solar pushes net load into oversupply
    // or high curtailment on sunny spring days
    const kantoCurtailmentMw = units
      .filter((u) => u.region === 'tokyo')
      .reduce((s, u) => s + u.curtailedMw, 0);

    if (systemOversupplyMw > 250 || kantoCurtailmentMw > 150 || curtailmentMw > 2800) {
      const tokyoSeverity = clamp(
        (systemOversupplyMw + kantoCurtailmentMw * 0.8 + Math.max(0, curtailmentMw - 2200) * 0.45) /
          4500,
        0.15,
        1.0
      );
      tokyoLmpUsdPerMwh = -(25 + 13 * tokyoSeverity); // -$25 to -$38 / MWh
      constraintNotes.push(
        'Minimum operating levels and renewable curtailment push simulated Tokyo prices below zero.'
      );
    }

    // Uplift = out-of-merit cost paid to keep thermal/nuclear must-run online above negative/low LMP
    for (const u of units) {
      if (u.isMustRunPinned && u.marginalCostUsdPerMwh > tokyoLmpUsdPerMwh) {
        const spread = u.marginalCostUsdPerMwh - Math.max(-45, tokyoLmpUsdPerMwh);
        upliftCostUsdPerHr += u.dispatchedMw * spread * 0.45;
      }
    }
    if (curtailmentMw > 0) {
      upliftCostUsdPerHr += curtailmentMw * 14;
    }
  } else {
    // Idealized unconstrained pure spot market: no must-run floors, no negative LMP
    if (totalRenewableAvailableMw >= domesticNeed * 0.92) {
      tokyoLmpUsdPerMwh = 0;
      tohokuLmpUsdPerMwh = 0;
    } else {
      tohokuLmpUsdPerMwh = tokyoLmpUsdPerMwh;
    }
    upliftCostUsdPerHr = 0;
    constraintNotes.push(
      'Idealized unconstrained spot market: nuclear & coal floors disabled, corridor unconstrained.'
    );
  }

  // Scarcity adder during tight reserve hours
  const reserveMarginPct = ((62000 - domesticNeed) / Math.max(1, totalDemandMw)) * 100;
  if (reserveMarginPct < 10 && tokyoLmpUsdPerMwh > 0) {
    tokyoLmpUsdPerMwh += (10 - reserveMarginPct) * 18;
    tohokuLmpUsdPerMwh += (10 - reserveMarginPct) * 10;
    constraintNotes.push('Tight reserve margin (<10%) triggers scarcity pricing adder.');
  }

  // Line flows across the 12 corridors
  const lineFlows = EAST_JAPAN_LINES.map((line) => {
    let flowMw = line.capacityMw * 0.35;
    if (line.id === 'line_fukushima_ibaraki') {
      flowMw = Math.min(line.capacityMw, northCorridorFlowMw * 0.72);
    } else if (line.id === 'line_niigata_gunma') {
      flowMw = Math.min(line.capacityMw, northCorridorFlowMw * 0.28 + 1200);
    } else if (line.id === 'line_tohoku_spine') {
      flowMw = Math.min(line.capacityMw, northGenMw * 0.32);
    } else if (line.id === 'line_kitahon_hvdc') {
      flowMw = Math.min(line.capacityMw, 250 + windFactor * 600);
    } else if (line.id === 'line_shinano_hvdc_tokyo') {
      flowMw = westImportMw;
    } else if (
      line.id === 'line_ibaraki_tokyo' ||
      line.id === 'line_gunma_tokyo' ||
      line.id === 'line_chiba_tokyo'
    ) {
      flowMw = Math.min(line.capacityMw, totalDemandMw * 0.12);
    } else {
      flowMw = Math.min(line.capacityMw, totalDemandMw * 0.08);
    }

    const effectiveCap = line.id === tie.id ? tie.capacityMw : line.isCorridorBottleneck
      ? northCorridorLimitMw
      : line.capacityMw * scenario.corridorDerateFactor;
    const utilizationPct = clamp((flowMw / Math.max(1, effectiveCap)) * 100, 0, 100);
    const congested = utilizationPct >= 94;

    return {
      lineId: line.id,
      flowMw: Math.round(flowMw),
      capacityMw: Math.round(effectiveCap),
      utilizationPct: Math.round(utilizationPct * 10) / 10,
      congested,
    };
  });

  const netLoadMw = Math.max(0, totalDemandMw - totalRenewableDispatchedMw);
  const renewableSharePct = clamp(
    (totalRenewableDispatchedMw / Math.max(1, totalDemandMw)) * 100,
    0,
    100
  );

  // Small realistic quasi-steady grid frequency jitter around 50.00 Hz
  const frequencyOffset =
    state.scenarioId === 'earthquake_trip'
      ? -0.38
      : systemOversupplyMw > 200
        ? 0.09
        : reserveMarginPct < 8
          ? -0.08
          : 0.02 * Math.sin(hour * 0.9);
  const estimatedFrequencyHz = Math.round((50.0 + frequencyOffset) * 1000) / 1000;

  return {
    westImportMw,
    dayOfYear: day,
    hourOfDay: hour,
    scenarioId: state.scenarioId,
    physicalConstraints: state.physicalConstraints,
    ambientTempC: Math.round(ambientTempC * 10) / 10,
    solarIrradianceFactor: Math.round(solarFactor * 1000) / 1000,
    windFactor: Math.round(windFactor * 1000) / 1000,
    totalDemandMw: Math.round(totalDemandMw),
    netLoadMw: Math.round(netLoadMw),
    totalDispatchedMw: Math.round(totalDispatchedMw),
    totalRenewableAvailableMw: Math.round(totalRenewableAvailableMw),
    totalRenewableDispatchedMw: Math.round(totalRenewableDispatchedMw),
    curtailmentMw: Math.round(curtailmentMw),
    renewableSharePct: Math.round(renewableSharePct * 10) / 10,
    northCorridorFlowMw: Math.round(northCorridorFlowMw),
    northCorridorLimitMw,
    corridorCongested,
    tokyoLmpUsdPerMwh: Math.round(tokyoLmpUsdPerMwh * 100) / 100,
    tohokuLmpUsdPerMwh: Math.round(tohokuLmpUsdPerMwh * 100) / 100,
    upliftCostUsdPerHr: Math.round(upliftCostUsdPerHr),
    systemInertiaGws: Math.round(systemInertiaGws * 10) / 10,
    estimatedFrequencyHz,
    v2gSupportMw: Math.round(v2gSupportMw),
    balconySolarMw: Math.round(balconySolarMw),
    units,
    lineFlows,
    constraintNotes,
  };
}

export function simulateWeek(
  startDay: number,
  state: Omit<GlobalSimState, 'dayOfYear' | 'hourOfDay'>
): DispatchHourResult[] {
  const results: DispatchHourResult[] = [];
  for (let d = 0; d < 7; d++) {
    const dayOfYear = ((Math.round(startDay) - 1 + d) % 365) + 1;
    for (let h = 0; h < 24; h++) {
      results.push(
        simulateHour({
          ...state,
          dayOfYear,
          hourOfDay: h,
        })
      );
    }
  }
  return results;
}

export function simulateYearMonthly(
  state: Omit<GlobalSimState, 'dayOfYear' | 'hourOfDay'>
): MonthlyDispatchSummary[] {
  return MONTH_NAMES.map((monthName, monthIndex) => {
    const repDay = MONTH_MID_DAYS[monthIndex];
    const hours = simulateWeek(repDay - 3, state);
    const n = hours.length;

    let sumDemand = 0;
    let peakDemand = 0;
    let sumSolar = 0;
    let sumWind = 0;
    let sumCurtailment = 0;
    let negHours = 0;
    let sumTokyoLmp = 0;
    let sumUplift = 0;

    for (const hr of hours) {
      sumDemand += hr.totalDemandMw;
      peakDemand = Math.max(peakDemand, hr.totalDemandMw);
      const solarMw = hr.units
        .filter((u) => u.fuel === 'solar')
        .reduce((s, u) => s + u.dispatchedMw, 0);
      const windMw = hr.units
        .filter((u) => u.fuel === 'wind')
        .reduce((s, u) => s + u.dispatchedMw, 0);
      sumSolar += solarMw;
      sumWind += windMw;
      sumCurtailment += hr.curtailmentMw;
      if (hr.tokyoLmpUsdPerMwh < 0) negHours++;
      sumTokyoLmp += hr.tokyoLmpUsdPerMwh;
      sumUplift += hr.upliftCostUsdPerHr;
    }

    // Scale 168-hour sample week up to ~30.4 days (730h) for monthly curtailment & negative hours
    const monthScale = 730 / n;

    return {
      monthIndex,
      monthName,
      avgDemandMw: Math.round(sumDemand / n),
      peakDemandMw: Math.round(peakDemand),
      avgSolarMw: Math.round(sumSolar / n),
      avgWindMw: Math.round(sumWind / n),
      totalCurtailmentMwh: Math.round(sumCurtailment * monthScale),
      negativePriceHours: Math.round(negHours * monthScale),
      avgTokyoLmpUsdPerMwh: Math.round((sumTokyoLmp / n) * 100) / 100,
      avgUpliftUsdPerHr: Math.round(sumUplift / n),
    };
  });
}
