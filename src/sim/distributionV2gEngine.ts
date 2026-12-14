import type {
  BalconyBlindnessResult,
  FeederNodeState,
  HardwareUpgradeItem,
  V2gSimConfig,
  V2gSimResult,
} from '../types/grid';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

const NODE_TEMPLATES: Array<{
  label: string;
  archetype: FeederNodeState['archetype'];
  baseLoadKw: number;
  rooftopSolarCapKw: number;
  balconyCapKw: number;
  v2gCapKw: number;
}> = [
  { label: 'H1 Smart V2G', archetype: 'smart_v2g', baseLoadKw: 1.8, rooftopSolarCapKw: 6.0, balconyCapKw: 0, v2gCapKw: 7.0 },
  { label: 'H2 1980s Balcony', archetype: 'older_balcony', baseLoadKw: 2.1, rooftopSolarCapKw: 0, balconyCapKw: 0.8, v2gCapKw: 0 },
  { label: 'H3 Smart V2G', archetype: 'smart_v2g', baseLoadKw: 1.7, rooftopSolarCapKw: 6.5, balconyCapKw: 0, v2gCapKw: 7.0 },
  { label: 'H4 1980s Balcony', archetype: 'older_balcony', baseLoadKw: 1.9, rooftopSolarCapKw: 0, balconyCapKw: 0.8, v2gCapKw: 0 },
  { label: 'H5 Smart V2G', archetype: 'smart_v2g', baseLoadKw: 2.0, rooftopSolarCapKw: 7.0, balconyCapKw: 0, v2gCapKw: 7.0 },
  { label: 'H6 12-Unit Apt', archetype: 'apartment', baseLoadKw: 8.5, rooftopSolarCapKw: 9.6, balconyCapKw: 3.2, v2gCapKw: 14.0 },
  { label: 'H7 1980s Balcony', archetype: 'older_balcony', baseLoadKw: 1.8, rooftopSolarCapKw: 0, balconyCapKw: 0.8, v2gCapKw: 0 },
  { label: 'H8 Smart V2G', archetype: 'smart_v2g', baseLoadKw: 1.9, rooftopSolarCapKw: 7.5, balconyCapKw: 0, v2gCapKw: 7.0 },
  { label: 'H9 Comm EV Plaza', archetype: 'commercial_ev', baseLoadKw: 6.5, rooftopSolarCapKw: 14.0, balconyCapKw: 0, v2gCapKw: 21.0 },
  { label: 'H10 Smart V2G', archetype: 'smart_v2g', baseLoadKw: 2.0, rooftopSolarCapKw: 8.0, balconyCapKw: 0, v2gCapKw: 7.0 },
  { label: 'H11 1980s Balcony', archetype: 'older_balcony', baseLoadKw: 1.9, rooftopSolarCapKw: 0, balconyCapKw: 0.8, v2gCapKw: 0 },
  { label: 'H12 Tail V2G/Shop', archetype: 'industrial', baseLoadKw: 4.5, rooftopSolarCapKw: 12.0, balconyCapKw: 0.8, v2gCapKw: 10.5 },
];

export function simulateDistributionFeeder(config: V2gSimConfig): V2gSimResult {
  const v2gFrac = clamp(config.v2gPenetrationPct / 100, 0, 1);
  const pluginFrac = clamp(config.pluginSolarPct / 100, 0, 1);
  const rooftopFrac = clamp(config.rooftopSolarPct / 100, 0, 1);
  const hour = clamp(config.hourOfDay, 0, 23);

  // Solar curve 0..1 across the day
  const solarCurve =
    hour >= 6 && hour <= 18
      ? Math.pow(Math.sin((Math.PI * (hour - 6)) / 12), 1.25)
      : 0;

  // Diurnal demand factor
  const eveningPeak = hour >= 17 && hour <= 22 ? 1.55 : hour >= 0 && hour <= 5 ? 0.55 : 0.95;

  // V2G mode by hour:
  // 10..15h: solar export or V2G export test if high V2G;
  // 17..20h: V2G discharges to support evening peak (reverse flow if high V2G!)
  // 21..24h & 0..5h: EVs charge heavily from feeder -> undervoltage!
  let v2gDispatchFactor = 0;
  if (hour >= 17 && hour <= 20) {
    v2gDispatchFactor = 0.85; // discharging to grid
  } else if (hour >= 21 || hour <= 5) {
    v2gDispatchFactor = -0.95; // charging from grid
  } else if (hour >= 11 && hour <= 15) {
    v2gDispatchFactor = 0.25; // daytime surplus coordination
  }

  const rawNodes = NODE_TEMPLATES.map((tpl, idx) => {
    const houseIndex = idx + 1;
    const distanceM = houseIndex * 25; // 25m .. 300m radial feeder

    const cooktopKw =
      config.inductionCooktopOn && houseIndex % 3 === 2
        ? clamp(config.inductionPowerKw ?? 2.0, 0, 3.5)
        : 0;

    const loadKw = tpl.baseLoadKw * eveningPeak + cooktopKw;
    const solarExportKw =
      (tpl.rooftopSolarCapKw * rooftopFrac + tpl.balconyCapKw * pluginFrac) *
      solarCurve;

    const v2gPowerKw = tpl.v2gCapKw * v2gFrac * v2gDispatchFactor;
    // Net export positive = pushing power back toward pole transformer
    const netExportKw = solarExportKw + v2gPowerKw - loadKw;

    return {
      houseIndex,
      label: tpl.label,
      archetype: tpl.archetype,
      distanceM,
      loadKw,
      solarExportKw,
      v2gPowerKw,
      netExportKw,
    };
  });

  // Radial DistFlow voltage drop/rise from 200 V pole transformer secondary
  // Segment length = 25m (0.025 km). Loop R = 0.72 ohm/km, X = 0.14 ohm/km at 200 V.
  const vNom = 200.0;
  const rSeg = 0.025 * 0.72; // 0.018 ohm per 25m span
  const xSeg = 0.025 * 0.14; // 0.0035 ohm per 25m span

  // First pass without Volt-VAR to know local voltage excursion
  const uncompensatedVoltages: number[] = [];
  let vCum = vNom;
  for (let i = 0; i < rawNodes.length; i++) {
    // Downstream net export (kW) flowing through segment i -> i+1
    let downstreamExportKw = 0;
    for (let j = i; j < rawNodes.length; j++) {
      downstreamExportKw += rawNodes[j].netExportKw;
    }
    const pWatts = downstreamExportKw * 1000;
    const dV = (rSeg * pWatts) / vNom;
    vCum += dV;
    uncompensatedVoltages.push(vCum);
  }

  // Second pass applying IEEE 1547 Volt-VAR + Volt-Watt smart inverter control if enabled
  const nodes: FeederNodeState[] = [];
  let vCur = vNom;
  let totalQVar = 0;
  let totalExportKwAdjusted = 0;

  for (let i = 0; i < rawNodes.length; i++) {
    let downstreamExportKw = 0;
    let downstreamReactiveKvar = 0;

    for (let j = i; j < rawNodes.length; j++) {
      const node = rawNodes[j];
      let adjExportKw = node.netExportKw;
      let qKvar = 0;

      if (config.smartInverterVoltVar) {
        const vPu = uncompensatedVoltages[j] / vNom;
        const inverterKva =
          Math.max(node.solarExportKw, Math.abs(node.v2gPowerKw)) + 3.0;
        if (vPu > 1.015) {
          // Absorb reactive power (inductive Q < 0) to pull voltage down
          const droop = clamp((vPu - 1.015) / 0.045, 0, 1);
          qKvar = -0.6 * inverterKva * droop;
          // Volt-Watt soft curtailment above +4.5%
          if (vPu > 1.045 && adjExportKw > 0) {
            const vwCut = clamp((vPu - 1.045) / 0.04, 0, 0.45);
            adjExportKw *= 1 - vwCut;
          }
        } else if (vPu < 0.985) {
          // Inject reactive power (capacitive Q > 0) to boost low tail voltage
          const droop = clamp((0.985 - vPu) / 0.045, 0, 1);
          qKvar = 0.55 * inverterKva * droop;
        }
      }

      downstreamExportKw += adjExportKw;
      downstreamReactiveKvar += qKvar;
      if (i === 0) {
        totalExportKwAdjusted += adjExportKw;
        totalQVar += qKvar;
      }
    }

    const pWatts = downstreamExportKw * 1000;
    const qVars = downstreamReactiveKvar * 1000;
    // Note: absorbing Q (negative qVars) reduces voltage rise; multiplying X * Q
    const dV = (rSeg * pWatts + xSeg * qVars * 3.2) / vNom;
    vCur += dV;

    // Slight additional stabilization from smart OLTC coordination if enabled
    if (config.smartInverterVoltVar) {
      vCur = vNom + (vCur - vNom) * 0.52;
    }

    const devPct = ((vCur - vNom) / vNom) * 100;
    const status: FeederNodeState['status'] =
      devPct > 6.0 ? 'overvoltage' : devPct < -6.0 ? 'undervoltage' : 'normal';

    nodes.push({
      ...rawNodes[i],
      voltageV: Math.round(vCur * 10) / 10,
      voltageDeviationPct: Math.round(devPct * 100) / 100,
      status,
    });
  }

  const maxVoltageDeviationPct = Math.max(
    ...nodes.map((n) => n.voltageDeviationPct)
  );
  const minVoltageDeviationPct = Math.min(
    ...nodes.map((n) => n.voltageDeviationPct)
  );
  const overvoltageCount = nodes.filter((n) => n.status === 'overvoltage').length;
  const undervoltageCount = nodes.filter((n) => n.status === 'undervoltage').length;
  const reversePowerFlow = totalExportKwAdjusted > 1.0;

  // 50 kVA pole-mounted transformer loading & IEEE C57.91 Arrhenius aging
  const poleTransformerRatingKva = 50;
  const poleTransformerLoadKva = Math.sqrt(
    totalExportKwAdjusted * totalExportKwAdjusted + totalQVar * totalQVar
  );
  const poleTransformerLoadPct =
    (poleTransformerLoadKva / poleTransformerRatingKva) * 100;

  const K = poleTransformerLoadKva / poleTransformerRatingKva;
  const ambientC = 28;
  const topOilRise = 45 * Math.pow((K * K * 5 + 1) / 6, 0.8);
  const hotSpotRise = 24 * Math.pow(K, 1.6);
  const transformerHotSpotC = ambientC + topOilRise + hotSpotRise;

  // IEEE C57.91 Arrhenius aging acceleration factor (reference 110 C -> V_aa = 1.0)
  const transformerAgingFactor = Math.exp(
    15000 / 383 - 15000 / (transformerHotSpotC + 273)
  );
  const transformerExpectedLifeYears = clamp(
    25 / Math.max(0.25, transformerAgingFactor),
    0.5,
    40
  );

  // Neutral current from 3-phase / split-phase unbalance
  const unbalanceFrac = clamp(config.phaseUnbalancePct / 100, 0, 0.6);
  const feederTotalAmps = (poleTransformerLoadKva * 1000) / (200 * 1.732);
  const neutralCurrentAmps = feederTotalAmps * unbalanceFrac * 1.45;

  // 8-Item Hardware Upgrade CapEx BOM (10,000 homes = ~833 pole feeders @ 12 homes/pole)
  const needsPoleXfmrUpgrade = poleTransformerLoadPct > 95;
  const needsVoltageUpgrade =
    overvoltageCount > 0 || undervoltageCount > 0 || !config.smartInverterVoltVar;
  const needsLVReconductoring = Math.abs(maxVoltageDeviationPct) > 6 || Math.abs(minVoltageDeviationPct) > 6;

  const upgradeSpecs: Array<Omit<HardwareUpgradeItem, 'fleetCostFor10kHomesUsd' | 'perHomeCostUsd'>> = [
    {
      id: 'upg_smart_meter',
      componentName: 'Bidirectional Smart Meter (Net + Interval)',
      sectionRef: '§8.1',
      status: v2gFrac > 0.05 || pluginFrac > 0.05 ? 'works_as_is' : 'works_as_is',
      reason: 'Modern Japanese AMI meters already register reverse import/export registers.',
      unitCostUsd: 180,
      homesPerUnit: 1,
    },
    {
      id: 'upg_pole_xfmr',
      componentName: '50 → 100 kVA Smart Pole OLTC Transformer',
      sectionRef: '§5.2',
      status: needsPoleXfmrUpgrade ? 'must_replace' : needsVoltageUpgrade ? 'needs_upgrade' : 'works_as_is',
      reason: needsPoleXfmrUpgrade
        ? `Peak loading (${Math.round(poleTransformerLoadPct)}%) drives hot-spot to ${Math.round(transformerHotSpotC)} °C.`
        : 'Existing 50 kVA oil transformer handles moderate loading with Volt-VAR.',
      unitCostUsd: needsPoleXfmrUpgrade ? 6800 : 1200,
      homesPerUnit: 12,
    },
    {
      id: 'upg_recloser',
      componentName: 'Directional 6.6 kV Auto-Recloser & Protection',
      sectionRef: '§5.4',
      status: reversePowerFlow ? 'needs_upgrade' : 'works_as_is',
      reason: 'Bidirectional fault current requires directional overcurrent (67/67N) settings.',
      unitCostUsd: 14500,
      homesPerUnit: 180,
    },
    {
      id: 'upg_lv_wire',
      componentName: 'LV Secondary 100 mm² ABC Reconductoring',
      sectionRef: '§7.3',
      status: needsLVReconductoring ? 'must_replace' : 'works_as_is',
      reason: needsLVReconductoring
        ? 'High feeder R/X drops/raises end-of-line voltage outside ±6% statutory band.'
        : 'Existing 38 mm²/60 mm² drop conductors stay within ±6% with Volt-VAR.',
      unitCostUsd: needsLVReconductoring ? 4200 : 450,
      homesPerUnit: 12,
    },
    {
      id: 'upg_v2g_wallbox',
      componentName: '7 kW Bidirectional V2G Wallbox + Anti-Islanding',
      sectionRef: '§8.8',
      status: v2gFrac > 0 ? 'must_replace' : 'works_as_is',
      reason: 'Requires CHAdeMO / ISO 15118-20 bidirectional inverter & JET anti-islanding relay.',
      unitCostUsd: Math.round(2400 * Math.max(0.15, v2gFrac)),
      homesPerUnit: 1,
    },
    {
      id: 'upg_panel_rccb',
      componentName: 'Home Main Panel + Type-B DC-Sensitive RCCB',
      sectionRef: '§8.3',
      status: v2gFrac > 0.25 || pluginFrac > 0.25 ? 'needs_upgrade' : 'works_as_is',
      reason: 'Prevents DC fault blinding on Type-AC RCCBs and enforces dedicated 20A/40A solar/V2G breakers.',
      unitCostUsd: v2gFrac > 0.25 || pluginFrac > 0.25 ? 520 : 110,
      homesPerUnit: 1,
    },
    {
      id: 'upg_derms_gw',
      componentName: 'Edge DERMS Gateway & Autonomous Volt-VAR Profile',
      sectionRef: '§5.7',
      status: config.smartInverterVoltVar ? 'needs_upgrade' : 'must_replace',
      reason: 'Loads local autonomous IEEE 1547 Volt-VAR curves (no cloud dependency during grid faults).',
      unitCostUsd: 140,
      homesPerUnit: 1,
    },
    {
      id: 'upg_substation_cap',
      componentName: '66/6.6 kV Substation Harmonic Filter & Tap Controller',
      sectionRef: '§6.8',
      status: v2gFrac + rooftopFrac > 0.9 ? 'needs_upgrade' : 'works_as_is',
      reason: 'Absorbs inverter switching harmonics and coordinates reverse-power OLTC tap logic.',
      unitCostUsd: 48000,
      homesPerUnit: 1200,
    },
  ];

  const upgradeItems: HardwareUpgradeItem[] = upgradeSpecs.map((item) => {
    const numUnits = 10000 / item.homesPerUnit;
    const fleetCost = Math.round(numUnits * item.unitCostUsd);
    return {
      ...item,
      fleetCostFor10kHomesUsd: fleetCost,
      perHomeCostUsd: Math.round(fleetCost / 10000),
    };
  });

  const totalUpgradeCapex10kUsd = upgradeItems.reduce(
    (s, it) => s + it.fleetCostFor10kHomesUsd,
    0
  );
  const perHomeUpgradeCapexUsd = Math.round(totalUpgradeCapex10kUsd / 10000);

  // Avoided gas peaker + grid BESS savings across 10,000 homes:
  // ~4.5 kW firm evening peak capacity per V2G home @ $1,150/kW avoided peaker CapEx
  const firmKwPer10k = 10000 * v2gFrac * 4.2;
  const avoidedPeakerSavings10kUsd = Math.round(firmKwPer10k * 1150);
  const netEconomics10kUsd = avoidedPeakerSavings10kUsd - totalUpgradeCapex10kUsd;

  return {
    config,
    nodes,
    maxVoltageDeviationPct: Math.round(maxVoltageDeviationPct * 100) / 100,
    minVoltageDeviationPct: Math.round(minVoltageDeviationPct * 100) / 100,
    overvoltageCount,
    undervoltageCount,
    totalNetExportKw: Math.round(totalExportKwAdjusted * 10) / 10,
    reversePowerFlow,
    poleTransformerRatingKva,
    poleTransformerLoadKva: Math.round(poleTransformerLoadKva * 10) / 10,
    poleTransformerLoadPct: Math.round(poleTransformerLoadPct * 10) / 10,
    transformerHotSpotC: Math.round(transformerHotSpotC * 10) / 10,
    transformerAgingFactor: Math.round(transformerAgingFactor * 100) / 100,
    transformerExpectedLifeYears:
      Math.round(transformerExpectedLifeYears * 10) / 10,
    neutralCurrentAmps: Math.round(neutralCurrentAmps * 10) / 10,
    upgradeItems,
    totalUpgradeCapex10kUsd,
    perHomeUpgradeCapexUsd,
    avoidedPeakerSavings10kUsd,
    netEconomics10kUsd,
  };
}

export function computeBalconyBreakerBlindness(
  loadWatts: number,
  balconySolarWatts: number,
  mcbRatingA = 20,
  wireAmpacityA = 20,
  nominalVoltageV = 100
): BalconyBlindnessResult {
  const safeLoadW = Math.max(0, loadWatts);
  const safeSolarW = Math.max(0, balconySolarWatts);
  const safeV = Math.max(50, nominalVoltageV);

  const solarInjectedAmps = safeSolarW / safeV;
  const loadAmps = safeLoadW / safeV;
  // Current seen by the panel MCB: grid import = load - solar (negative means exporting back to panel)
  const gridImportAmps = loadAmps - solarInjectedAmps;
  const mcbCurrentMagnitude = Math.abs(gridImportAmps);

  // Downstream wall wire between junction/balcony outlet and heavy appliance carries BOTH MCB import + solar injection:
  // I_wire = I_mcb + I_solar = loadAmps (or solarInjectedAmps if exporting > load)
  const wireCurrentAmps = Math.max(loadAmps, solarInjectedAmps);

  const mcbTrips = mcbCurrentMagnitude > mcbRatingA;
  const wireOverloaded = wireCurrentAmps > wireAmpacityA;
  const blindnessDanger = !mcbTrips && wireOverloaded;

  // I^2 * R thermal rise estimate on 2.0 mm VVF copper cable (rated 70 C at wireAmpacityA)
  const ratio = wireCurrentAmps / Math.max(1, wireAmpacityA);
  const estimatedWireTempC = 25 + 45 * ratio * ratio;

  let verdict = `SAFE: Wire carries ${wireCurrentAmps.toFixed(1)} A (≤ ${wireAmpacityA} A limit); MCB sees ${mcbCurrentMagnitude.toFixed(1)} A.`;
  if (blindnessDanger) {
    verdict = `BREAKER BLINDNESS HAZARD: Wire carries ${wireCurrentAmps.toFixed(1)} A (> ${wireAmpacityA} A rating, ~${Math.round(estimatedWireTempC)} °C), but MCB only sees ${mcbCurrentMagnitude.toFixed(1)} A (< ${mcbRatingA} A) and DOES NOT TRIP!`;
  } else if (mcbTrips && wireOverloaded) {
    verdict = `OVERLOAD TRIPPED: MCB sees ${mcbCurrentMagnitude.toFixed(1)} A (> ${mcbRatingA} A) and trips to protect the ${wireCurrentAmps.toFixed(1)} A wire.`;
  }

  return {
    loadWatts: safeLoadW,
    balconySolarWatts: safeSolarW,
    nominalVoltageV: safeV,
    mcbRatingA,
    wireAmpacityA,
    gridImportAmps: Math.round(gridImportAmps * 100) / 100,
    solarInjectedAmps: Math.round(solarInjectedAmps * 100) / 100,
    wireCurrentAmps: Math.round(wireCurrentAmps * 100) / 100,
    mcbTrips,
    wireOverloaded,
    blindnessDanger,
    estimatedWireTempC: Math.round(estimatedWireTempC * 10) / 10,
    verdict,
  };
}
