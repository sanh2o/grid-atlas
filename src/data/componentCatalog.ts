import type { GridComponentSpec } from '../types/grid';

export interface ChapterTitleMeta {
  chapter: number;
  title: string;
  subtitle: string;
  zoomSummary: string;
}

export const CHAPTER_TITLES: Record<number, ChapterTitleMeta> = {
  1: {
    chapter: 1,
    title: 'Chapter 1 · Generation & Bulk Storage',
    subtitle: 'Nuclear, Thermal, Hydro, Wind, Solar PV & Grid-Scale LFP BESS',
    zoomSummary: 'Z0 Regional Sources (500 kV / 275 kV / HVDC)',
  },
  2: {
    chapter: 2,
    title: 'Chapter 2 · High-Voltage Transmission',
    subtitle: 'GSU Transformers, 500 kV Towers, OPGW, Bundled Lines, XLPE & Series Caps',
    zoomSummary: 'Z1 Transmission Corridors (500 kV / 275 kV)',
  },
  3: {
    chapter: 3,
    title: 'Chapter 3 · HVDC & Frequency Interties',
    subtitle: 'MMC/Thyristor Valve Halls, Smoothing Reactors, Submarine Cables & 50/60 Hz FCs',
    zoomSummary: 'Z0–Z1 Interties (±250 kV HVDC)',
  },
  4: {
    chapter: 4,
    title: 'Chapter 4 · Substations & Switchgear',
    subtitle: 'OLTC Autotransformers, SF6 GIS, VCBs, Shunt Compensation, Sync Condensers & PMUs',
    zoomSummary: 'Z2 Metro Bulk & Distribution Substations (275/66/6.6 kV)',
  },
  5: {
    chapter: 5,
    title: 'Chapter 5 · City Distribution Feeders',
    subtitle: 'Concrete Poles, Pole & Pad Transformers, Auto-Reclosers, Sectionalizers & Regulators',
    zoomSummary: 'Z3 Urban Street Feeders (6.6 kV → 100/200 V)',
  },
  6: {
    chapter: 6,
    title: 'Chapter 6 · Protection, Relays & Passives',
    subtitle: 'Expulsion/HRC Fuses, MOV Arresters, Peterson Coils, Distance & Anti-Islanding Relays',
    zoomSummary: 'Z2–Z4 Fault Clearing & Power Quality',
  },
  7: {
    chapter: 7,
    title: 'Chapter 7 · Conductors, Cables & Insulators',
    subtitle: 'ACSR, ACCC Carbon-Core, Aerial Bundled Cable, Porcelain/Silicone Insulators & Bushings',
    zoomSummary: 'Z1–Z3 Overhead & Bushing Hardware',
  },
  8: {
    chapter: 8,
    title: 'Chapter 8 · Home Panel, Appliances & V2G',
    subtitle: 'Smart Meters, Main/RCCB/AFCI/MCB Breakers, Earthing, 3 kW Induction & V2G Wallbox',
    zoomSummary: 'Z4–Z5 Service Entry & Wall Socket (100/200 V)',
  },
};

export const COMPONENT_CATALOG: GridComponentSpec[] = [
  // =========================================================================
  // CHAPTER 1: GENERATION (8 components: §1.1 – §1.8)
  // =========================================================================
  {
    id: 'nuclear_pwr_bwr',
    section: '§1.1',
    chapter: 1,
    name: 'Nuclear Light-Water Reactor (ABWR / PWR)',
    shortName: 'Nuclear ABWR',
    category: 'generation',
    voltageTier: '500kV',
    zoomLevel: 0,
    mapFocus: { x: 460, y: 420, zoom: 0 },
    summary:
      'A steam turbine converts reactor heat into electricity. The simulation assumes steady baseload operation.',
    howItWorks:
      'Uranium-235 fission heats pressurized or boiling water to drive a massive 1,500 rpm 4-pole synchronous steam turbine-generator. Dropping power rapidly causes short-lived Iodine-135 to decay into Xenon-135—a fierce neutron poison—potentially forcing an hours-long outage ("Xenon pit"), so load changes require planning. Some plants follow daily demand.',
    physicsFormula: 'dXe/dt = γ_Xe Σ_f φ + λ_I I - λ_Xe Xe - σ_Xe φ Xe  (H ≈ 6.2 s)',
    materials: 'Zircaloy-4 fuel cladding, UO2 pellets, forged Mn-Mo-Ni pressure vessel, Cu-bar generator stator',
    typicalRatings: '1,100–1,380 MW per unit, 24–27 kV stator, H = 5.5–6.5 s inertia, 120 MW/hr max ramp',
    globalEquivalents: {
      jp: 'TEPCO Kashiwazaki-Kariwa ABWR (1,356 MW, 50 Hz 1,500 rpm)',
      us: 'Westinghouse AP1000 / GE BWR (1,150 MW, 60 Hz 1,800 rpm)',
      eu: 'Framatome EPR / Konvoi PWR (1,300–1,650 MW, 50 Hz 1,500 rpm)',
    },
    withoutItConsequence:
      'Removing 4.2 GW of low-cost zero-carbon synchronous generation forces higher LNG imports and removes ~26 GW·s of rotational inertia.',
    v2gImpact: 'high',
    v2gNotes:
      'Midday solar + must-run nuclear causes negative spring prices; aggregated V2G charging absorbs excess baseload instead of curtailing solar.',
    relatedIds: ['gsu_transformer', 'synchronous_condenser', 'coal_supercritical', 'pumped_hydro'],
  },
  {
    id: 'coal_supercritical',
    section: '§1.2',
    chapter: 1,
    name: 'Ultra-Supercritical Coal Boiler & Steam Turbine',
    shortName: 'USC Coal',
    category: 'generation',
    voltageTier: '500kV',
    zoomLevel: 0,
    mapFocus: { x: 680, y: 450, zoom: 0 },
    summary:
      'High-pressure pulverized coal thermal unit constrained by a ~40% minimum stable load floor and 10-hour cold restart times.',
    howItWorks:
      'Pulverized coal burns at >600 °C and 25 MPa supercritical steam pressure above water’s critical point, spinning a 3,000 rpm synchronous turbine. Below 40% load, flame stability collapses and selective catalytic NOx reactors drop below catalyst operating temperature, preventing shutoff during a 4-hour midday solar trough.',
    physicsFormula: 'η_Rankine ≈ 1 - T_cond / T_steam_avg ≈ 43%  (P_min = 0.40 · P_rated)',
    materials: 'Inconel 740H / P92 creep-resistant alloy boiler tubes, refractory furnace lining, CrMoV rotor',
    typicalRatings: '600–1,000 MW per unit, 25 MPa / 600 °C, 40% min stable load, 1.5–2.5%/min ramp',
    globalEquivalents: {
      jp: 'JERA Hitachinaka / Soma USC (1,000 MW, 50 Hz 3,000 rpm)',
      us: 'AEP Turk Ultra-Supercritical (600 MW, 60 Hz 3,600 rpm)',
      eu: 'RWE BoA Neurath Lignite/Hard Coal (1,100 MW, 50 Hz)',
    },
    withoutItConsequence:
      'Winter Dunkelflaute evening peaks lose firm dispatchable capacity unless replaced by LNG/storage; conversely, keeping it pinned in spring deepens negative LMP.',
    v2gImpact: 'moderate',
    v2gNotes:
      'V2G peak-shaving flattens the steep 17:00–20:00 net-load ramp that normally stresses coal boiler headers.',
    relatedIds: ['nuclear_pwr_bwr', 'lng_ccgt', 'gsu_transformer', 'lattice_tower_500kv'],
  },
  {
    id: 'lng_ccgt',
    section: '§1.3',
    chapter: 1,
    name: 'LNG Combined-Cycle Gas Turbine (CCGT)',
    shortName: 'LNG CCGT',
    category: 'generation',
    voltageTier: '275kV',
    zoomLevel: 0,
    mapFocus: { x: 600, y: 580, zoom: 0 },
    summary:
      'Bayfront 60%-efficiency Brayton + Rankine combined-cycle workhorse setting Tokyo marginal wholesale prices most hours.',
    howItWorks:
      'Cryogenic LNG regasifies to fire an H-class gas turbine (Brayton cycle), whose 620 °C exhaust boils steam in a heat-recovery steam generator (HRSG) to drive a second steam turbine (Rankine cycle). High ramp rates (5–8%/min) let Tokyo Bay units follow the evening solar sunset ramp.',
    physicsFormula: 'η_CCGT = η_Brayton + (1 - η_Brayton) · η_Rankine ≈ 0.40 + 0.60·0.34 ≈ 60.4%',
    materials: 'Single-crystal Ni superalloy turbine blades with YSZ thermal barrier coating, HRSG finned steel tubes',
    typicalRatings: '400–1,500 MW multi-shaft block, 25% min load, 1–3 h warm start, H = 4.3 s',
    globalEquivalents: {
      jp: 'JERA Futtsu / Kawasaki LNG CCGT (1,500 MW trains, 50 Hz)',
      us: 'GE 7HA.03 / Siemens SGT6-9000HL (60 Hz combined cycle)',
      eu: 'Siemens SGT5-9000HL Irsching / Bouchain (50 Hz 63% LHV)',
    },
    withoutItConsequence:
      'Tokyo Metro loses its primary in-basin voltage support and evening load-following fleet, exposing the 500 kV northern corridor to overload.',
    v2gImpact: 'high',
    v2gNotes:
      'Distributed V2G discharge during 18:00–21:00 directly displaces marginal LNG MWh and softens steep CCGT ramping.',
    relatedIds: ['ocgt_peaker', 'xlpe_tunnel_275kv', 'sf6_gis', 'grid_lfp_bess'],
  },
  {
    id: 'ocgt_peaker',
    section: '§1.4',
    chapter: 1,
    name: 'Aero-Derivative Open-Cycle Gas Peaker (OCGT)',
    shortName: 'OCGT Peaker',
    category: 'generation',
    voltageTier: '275kV',
    zoomLevel: 0,
    mapFocus: { x: 360, y: 560, zoom: 0 },
    summary:
      'Fast-start jet-derivative gas turbine reaching full output in under 10 minutes during heatwaves, Dunkelflaute, and forced outages.',
    howItWorks:
      'Modified aviation turbofan cores burn natural gas or distillate without an HRSG steam bottoming cycle. Lower thermal efficiency (~38%) is traded for near-zero thermal inertia, allowing black-start and emergency 10-minute reserve peaking when LMP spikes above $140/MWh.',
    physicsFormula: 'η_Brayton = 1 - r_p^((1-γ)/γ) ≈ 38%  (t_start ≤ 10 min, ramp 25%/min)',
    materials: 'Ti-6Al-4V compressor stages, Ni-Cr-Co combustor liner, air-cooled 2-pole alternator',
    typicalRatings: '50–300 MW, 10 min cold-to-full, $140–$220/MWh marginal fuel cost, H = 3.1 s',
    globalEquivalents: {
      jp: 'TEPCO Shinagawa / Yokohama aero-derivative emergency GT',
      us: 'GE LM6000 / Pratt & Whitney FT8 SwiftPac peaker',
      eu: 'Rolls-Royce Trent 60 / Siemens SGT-800 fast reserve',
    },
    withoutItConsequence:
      'Sudden evening cloud cover or multi-GW plant trips trigger rolling blackouts when slower coal/CCGT units cannot synchronize in time.',
    v2gImpact: 'critical',
    v2gNotes:
      'Avoided OCGT peaker CapEx ($850–$1,100/kW) is the primary economic revenue stream paying for residential V2G feeder upgrades.',
    relatedIds: ['lng_ccgt', 'grid_lfp_bess', 'balcony_solar_v2g_wallbox', 'frequency_converter_50_60'],
  },
  {
    id: 'pumped_hydro',
    section: '§1.5',
    chapter: 1,
    name: 'Reversible Pumped-Storage Hydro Cavern',
    shortName: 'Pumped Hydro',
    category: 'generation',
    voltageTier: '500kV',
    zoomLevel: 0,
    mapFocus: { x: 520, y: 500, zoom: 0 },
    summary:
      'High-head Gunma mountain reversible Francis pump-turbine absorbing midday duck-curve solar and returning synchronous evening power.',
    howItWorks:
      'During negative/low midday prices, a synchronous motor-generator pumps water 500+ m uphill to an upper reservoir. During evening peak or frequency drops, water plunges through steel-lined penstocks to spin the same runner in reverse, providing 75–80% round-trip efficiency and true mechanical inertia.',
    physicsFormula: 'P_mech = ρ · g · Q · H_net · η_t  (H_net ≈ 500–650 m, η_RT ≈ 78%)',
    materials: 'Martensitic stainless-steel Francis runner (13Cr-4Ni), HT80 high-tensile penstock steel, concrete cavern',
    typicalRatings: '300–470 MW per unit (2.8 GW station), 90 s mode-flip, adjustable-speed DFIM option',
    globalEquivalents: {
      jp: 'TEPCO Kannagawa / Kazunogawa / Tamahara (500–653 m head, 50 Hz)',
      us: 'Bath County / Helms Pumped Storage (60 Hz)',
      eu: 'Linth-Limmern / Dinorwig / Nant de Drance (variable-speed 50 Hz)',
    },
    withoutItConsequence:
      'Midday spring solar curtailment in northern Kanto increases by gigawatts while evening net-load ramps require expensive thermal spinning reserve.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Complements V2G: pumped hydro covers 6–10 hour multi-GW shifts while V2G handles 150 ms FFR and local feeder peak shaving.',
    relatedIds: ['nuclear_pwr_bwr', 'solar_pv_inverter', 'synchronous_condenser', 'lattice_tower_500kv'],
  },
  {
    id: 'offshore_wind',
    section: '§1.6',
    chapter: 1,
    name: 'Offshore Wind Turbine & Type-4 Converter',
    shortName: 'Offshore Wind',
    category: 'generation',
    voltageTier: '500kV',
    zoomLevel: 0,
    mapFocus: { x: 690, y: 310, zoom: 0 },
    summary:
      '15 MW permanent-magnet offshore wind generator decoupled from grid frequency via full back-to-back power electronics.',
    howItWorks:
      'Aerodynamic GFRP/carbon blades capture cubic wind power up to the Betz limit (59.3%). A permanent-magnet synchronous generator feeds a full-rated AC-DC-AC IGBT converter (Type-4), decoupling rotor speed from 50 Hz—delivering clean reactive control but zero natural synchronous inertia unless grid-forming.',
    physicsFormula: 'P_wind = ½ · ρ_air · A · v³ · C_p(λ, β)   (C_p,max ≤ 16/27 ≈ 0.593)',
    materials: 'Carbon-epoxy blade spars, NdFeB rare-earth magnets, XLPE 66 kV dynamic array cable, monopile steel',
    typicalRatings: '12–15 MW/turbine, 66 kV array → 275/500 kV export, cut-in 3 m/s, cut-out 25 m/s',
    globalEquivalents: {
      jp: 'Akita / Noshiro / Choshi Offshore Wind (50 Hz typhoon-rated Class T)',
      us: 'Vineyard Wind / Coastal Virginia (GE Haliade-X / Siemens SG 14)',
      eu: 'Dogger Bank / Hornsea North Sea HVDC-connected clusters',
    },
    withoutItConsequence:
      'Winter evenings and overcast days lose clean northern generation, leaving East Japan heavily exposed to imported LNG price spikes.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Typhoon wind surges arriving via Tohoku→Tokyo can exceed line ratings; V2G charging absorbs wind curtailment during mild nights.',
    relatedIds: ['hvdc_submarine_cable', 'lattice_tower_500kv', 'synchronous_condenser', 'grid_lfp_bess'],
  },
  {
    id: 'solar_pv_inverter',
    section: '§1.7',
    chapter: 1,
    name: 'Utility Solar PV Array & Grid-Following Inverter',
    shortName: 'Utility Solar PV',
    category: 'generation',
    voltageTier: '500kV',
    zoomLevel: 0,
    mapFocus: { x: 680, y: 450, zoom: 0 },
    summary:
      'Silicon photovoltaic farm converting DC sunlight to 50 Hz AC via PLL-synchronized IGBT/SiC inverters with zero mechanical inertia.',
    howItWorks:
      'Monocrystalline PERC/TOPCon silicon p-n junctions generate 1,500 V DC under irradiance. Central 3-level NPC inverters use a phase-locked loop (PLL) to follow grid voltage angle and synthesize 50 Hz AC. When midday cloud-free irradiance peaks in Fukushima, output collides with the 5,200 MW corridor cap.',
    physicsFormula: 'I_PV = I_ph - I_0(e^(q(V+IR_s)/nkT) - 1)   (V_DC = 1,500 V)',
    materials: 'Monocrystalline Si wafers, EVA encapsulant, tempered AR glass, Al frames, SiC/IGBT inverter bridge',
    typicalRatings: '1,500 V DC string, 1.5–4.4 MW central inverter, >98.6% CEC efficiency, H = 0 s',
    globalEquivalents: {
      jp: 'Fukushima / Kanto Mega-Solar (JET grid-code FRT & smart Volt-VAR)',
      us: 'ERCOT / CAISO utility PV (IEEE 2800 inverter ride-through)',
      eu: 'Iberian / German utility PV (EN 50549 / VDE-AR-N 4120)',
    },
    withoutItConsequence:
      'Midday fossil fuel burn rises dramatically, eliminating daytime zero-marginal-cost clean energy across Kanto and Tohoku.',
    v2gImpact: 'critical',
    v2gNotes:
      'Coordinated EV daytime charging soaks up spring solar curtailment, while smart Volt-VAR reactive support stops feeder overvoltage.',
    relatedIds: ['grid_lfp_bess', 'anti_islanding_relay', 'harmonic_lc_trap_filter', 'balcony_solar_v2g_wallbox'],
  },
  {
    id: 'grid_lfp_bess',
    section: '§1.8',
    chapter: 1,
    name: 'Grid-Scale LFP Battery Energy Storage (BESS)',
    shortName: 'Grid LFP BESS',
    category: 'generation',
    voltageTier: '275kV',
    zoomLevel: 0,
    mapFocus: { x: 660, y: 610, zoom: 0 },
    summary:
      'Containerized lithium-iron-phosphate inverter-based storage delivering 150 ms Fast Frequency Response (FFR) and duck-curve arbitrage.',
    howItWorks:
      'Thousands of 280 Ah LiFePO4 cells stacked to 1,500 V DC feed bidirectional grid-forming or fast-frequency inverters. Upon sensing a generator trip via ROCOF/frequency deviation, BESS injects full rated MW in 100–150 ms—20× faster than thermal governor valves—arresting frequency nadirs before UFLS relays trigger.',
    physicsFormula: 'P_FFR(t) = -K_ffr · Δf(t) - K_rocof · (df/dt)   (τ_resp ≈ 0.15 s)',
    materials: 'LiFePO4 cathode, graphite anode, liquid-cooled Al cold plates, SiC bidirectional PCS, fire aerosol',
    typicalRatings: '50–400 MW / 2–4 h MWh, 1,500 V DC, 150 ms response, 88% AC-AC round-trip',
    globalEquivalents: {
      jp: 'Chiba / Hokkaido / Tohoku Grid-Scale BESS (150 ms FFR + duck curve)',
      us: 'Moss Landing / ERCOT BESS fleet (Fast Frequency Response)',
      eu: 'Hornsdale / UK Pillswood / German Netzbooster BESS',
    },
    withoutItConsequence:
      'High-renewable midday grids (>70% inverter share) suffer violent ROCOF >1.5 Hz/s during a 2 GW unit trip, collapsing below 47.5 Hz.',
    v2gImpact: 'high',
    v2gNotes:
      'Aggregated V2G fleets act as distributed virtual BESS at zero utility battery CapEx, stacking beside substation BESS.',
    relatedIds: ['ocgt_peaker', 'synchronous_condenser', 'balcony_solar_v2g_wallbox', 'solar_pv_inverter'],
  },

  // =========================================================================
  // CHAPTER 2: TRANSMISSION (6 components: §2.1 – §2.6)
  // =========================================================================
  {
    id: 'gsu_transformer',
    section: '§2.1',
    chapter: 2,
    name: 'Generator Step-Up (GSU) Power Transformer',
    shortName: 'GSU Transformer',
    category: 'transformer',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 480, y: 430, zoom: 1 },
    summary:
      'Massive oil-immersed delta-wye unit stepping 24 kV generator output up to 500 kV transmission voltage to slash I²R line losses.',
    howItWorks:
      'High-current 24 kV delta windings couple magnetically through grain-oriented silicon steel laminations into 500 kV star windings (Yd11). Stepping voltage up 20× reduces line current 20× and Joule heating losses by 400× across hundreds of kilometers to Tokyo.',
    physicsFormula: 'V_2 / V_1 = N_2 / N_1   ⇒   P_loss = (P / V_2)² · R_line  (∝ 1/V²)',
    materials: '0.23 mm grain-oriented electrical steel (GOES), Kraft paper, mineral/ester oil, CTC copper windings',
    typicalRatings: '500–1,500 MVA 3φ bank, 24 kV / 525 kV, Z ≈ 14–18%, ODAF forced oil-air cooling',
    globalEquivalents: {
      jp: 'Hitachi / Mitsubishi / Toshiba 500 kV 1,100 MVA GSU (50 Hz)',
      us: 'ABB / Virginia Transformer 500 kV 3φ or 1φ banks (60 Hz)',
      eu: 'Siemens Energy / Hitachi 400 kV unit step-up transformer',
    },
    withoutItConsequence:
      'Transmitting 1 GW at 24 kV across 200 km would require ~24,000 A per phase and lose >100% of power in conductor heat.',
    v2gImpact: 'low',
    v2gNotes:
      'Always runs unidirectional step-up at bulk stations; unaffected directly by residential V2G.',
    relatedIds: ['nuclear_pwr_bwr', 'transformer_bushing', 'oltc_autotransformer', 'mov_surge_arrester'],
  },
  {
    id: 'lattice_tower_500kv',
    section: '§2.2',
    chapter: 2,
    name: '500 kV Double-Circuit Steel Lattice Tower',
    shortName: '500 kV Tower',
    category: 'transmission',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 660, y: 400, zoom: 1 },
    summary:
      '65-meter galvanized steel pylon suspending two 3-phase 500 kV circuits high above mountains and valleys with lightning clearance.',
    howItWorks:
      'Bolted angle-steel truss legs transfer wind, ice, and conductor tension loads to concrete caissons. Double-circuit vertical phase arrangement maintains >4.5 m air strike clearance to grounded steel and carries 3–6 GW per corridor from Fukushima and Niigata into Kanto.',
    physicsFormula: 'E_max_air ≈ 30 kV/cm (peak)  ⇒  d_clearance > V_BIL / E_50% + sag + swing',
    materials: 'Hot-dip galvanized SS400/SM490 structural angle steel, reinforced concrete pile foundation',
    typicalRatings: '60–85 m height, 350–500 m span, 1,550 kV BIL, 2 × 2,400–3,400 MW double-circuit',
    globalEquivalents: {
      jp: 'TEPCO 500 kV / 1,000 kV-ready steel tubular/angle double-circuit pylon',
      us: '500 kV H-frame / delta lattice single-circuit transmission tower',
      eu: '400 kV Danube/Alps double-circuit steel lattice tower',
    },
    withoutItConsequence:
      'Bulk wind, solar, hydro, and nuclear power from Tohoku and Niigata cannot reach Tokyo’s 40 GW load center.',
    v2gImpact: 'low',
    v2gNotes:
      'High-V2G Tokyo self-supply reduces peak flows on northern 500 kV towers, deferring costly new mountain right-of-way.',
    relatedIds: ['shield_wire_opgw', 'bundled_spacer_damper', 'acsr_conductor', 'porcelain_insulator'],
  },
  {
    id: 'shield_wire_opgw',
    section: '§2.3',
    chapter: 2,
    name: 'Ground Shield Wire & OPGW Fiber Link',
    shortName: 'Shield & OPGW',
    category: 'transmission',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 675, y: 360, zoom: 1 },
    summary:
      'Dual-purpose grounded peak wire intercepting lightning strikes while housing dark optical fibers for <2 ms differential relay telemetry.',
    howItWorks:
      'Strung at the tower peak within a 30° shielding angle over phase conductors, the steel-clad aluminum strands divert 100 kA lightning strokes down tower footings. Inside its stainless-steel central tube, 48–96 single-mode optical fibers carry sub-millisecond IEEE C37.94 current-differential protection and PMU synchrophasors.',
    physicsFormula: 't_prop = L / (c / n_glass) ≈ L / 200,000 km/s = 0.5 ms per 100 km',
    materials: 'Laser-welded 316L stainless fiber tube, aluminum-clad steel (ACS) strands, G.652D optical fiber',
    typicalRatings: '100 kA²s lightning fault rating, <0.22 dB/km optical attenuation, 10–100 Gbps dark fiber',
    globalEquivalents: {
      jp: 'TEPCO OPGW (Optical Ground Wire) across 500 kV trunk lines',
      us: 'Alcoa Fujikura / AFL OPGW IEEE 1138 utility backbone',
      eu: 'Prysmian / NKT OPGW EN 50182 protection telemetry network',
    },
    withoutItConsequence:
      'Direct lightning strikes hit phase wires causing multi-circuit outages, and substations lose deterministic <5 ms differential protection.',
    v2gImpact: 'moderate',
    v2gNotes:
      'OPGW outlives public 5G/Internet during blackouts because utilities power terminal optical repeaters from 48 V DC substation batteries.',
    relatedIds: ['lattice_tower_500kv', 'distance_differential_relay', 'mov_surge_arrester', 'ct_pt_pmu'],
  },
  {
    id: 'bundled_spacer_damper',
    section: '§2.4',
    chapter: 2,
    name: '4-Subconductor Bundle & Spacer-Damper',
    shortName: '4x Bundle Spacer',
    category: 'transmission',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 620, y: 480, zoom: 1 },
    summary:
      'Four parallel subconductors held in a 40 cm square by elastomer-jointed spacer-dampers to suppress corona discharge and aeolian vibration.',
    howItWorks:
      'At 500 kV, a single conductor’s surface electric field exceeds air’s 21 kV_rms/cm ionization threshold, causing audible hissing corona loss. Splitting each phase into four subconductors increases the geometric mean radius (GMR), cutting surface gradient below 16 kV/cm and dropping line inductance by ~30%, while weighted spacer-dampers prevent subspan galloping.',
    physicsFormula: 'E_surf = V_ph / (n · r · ln(D_eq / R_GMR))  <  21.1 kV_rms/cm',
    materials: 'Cast AlSi7Mg aluminum clamp frame, EPDM conductive elastomer damping bushings, stainless bolts',
    typicalRatings: '4 × 810 mm² TACSR bundle, 400 mm subconductor spacing, 3,500–4,200 A/phase ampacity',
    globalEquivalents: {
      jp: '4-bundle & 8-bundle spacers on 500 kV / 1,000 kV TEPCO trunks',
      us: 'Quad-bundle Preformed Line Products (PLP) Cushion-Grip spacer-dampers',
      eu: '4-bundle 400 kV Dulmison / Sicame spacer-damper assemblies',
    },
    withoutItConsequence:
      'Single 500 kV conductors suffer severe corona power loss, radio interference, higher inductive voltage drop, and wind-induced fatigue breaks.',
    v2gImpact: 'none',
    v2gNotes:
      'Bulk transmission mechanical/electrostatic hardware; enables high-power corridors feeding urban load centers.',
    relatedIds: ['lattice_tower_500kv', 'acsr_conductor', 'accc_conductor', 'series_capacitor_bank'],
  },
  {
    id: 'xlpe_tunnel_275kv',
    section: '§2.5',
    chapter: 2,
    name: '275 kV Underground XLPE Tunnel Cable',
    shortName: '275 kV XLPE',
    category: 'transmission',
    voltageTier: '275kV',
    zoomLevel: 1,
    mapFocus: { x: 595, y: 575, zoom: 1 },
    summary:
      'Cross-linked polyethylene solid-dielectric cable buried in Tokyo concrete utility tunnels carrying bulk power beneath dense streets.',
    howItWorks:
      'A segmented Milliken copper conductor minimizes skin/proximity effect, wrapped in triple-extruded semiconducting screens and ultra-clean peroxide-cross-linked polyethylene (XLPE) insulation capable of 90 °C continuous operation. High cable capacitance (~0.22 µF/km) generates enormous reactive charging power requiring shunt reactors.',
    physicsFormula: 'Q_c = ω · C · V² = 2π(50) · (0.22 µF/km) · (275 kV)² ≈ 5.2 MVAR/km',
    materials: '2,500 mm² Milliken segmented Cu, peroxide-cured XLPE, corrugated Al/Cu water-barrier sheath, HDPE jacket',
    typicalRatings: '275 kV AC, 1,200–1,600 A/circuit, 90 °C continuous / 250 °C short-circuit, 1,050 kV BIL',
    globalEquivalents: {
      jp: 'TEPCO Tokyo 275 kV & 500 kV Shin-Toyosu XLPE shield tunnels',
      us: 'ConEd NYC 345 kV underground HPFF / extruded XLPE feeders',
      eu: 'London Power Tunnels / Paris 225–400 kV XLPE circuits',
    },
    withoutItConsequence:
      'Dense Tokyo districts cannot host overhead 275/500 kV corridors, severing the metropolitan ring from bayfront LNG and outer substations.',
    v2gImpact: 'low',
    v2gNotes:
      'High underground cable charging current worsens nighttime light-load Ferranti overvoltage when paired with low EV charging.',
    relatedIds: ['shunt_reactor_ferranti', 'sf6_gis', 'oltc_autotransformer', 'lng_ccgt'],
  },
  {
    id: 'series_capacitor_bank',
    section: '§2.6',
    chapter: 2,
    name: '500 kV Series Compensation Capacitor Bank',
    shortName: 'Series Capacitor',
    category: 'transmission',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 685, y: 390, zoom: 1 },
    summary:
      'Insulated-platform capacitor inserted in series with long 500 kV lines to cancel inductive reactance and raise stability transfer limits.',
    howItWorks:
      'Long overhead lines have high series inductive reactance X_L that limits steady-state power transfer (P = V₁V₂/X · sin δ). Inserting capacitive reactance X_C in series cuts net reactance to X_eff = X_L(1 - k), boosting corridor power transfer by 30–60% without building new towers, protected by parallel MOVs and spark gaps during faults.',
    physicsFormula: 'P_max = (V₁ · V₂) / (X_L - X_C) · sin(δ)   (k = X_C / X_L ≈ 0.30–0.50)',
    materials: 'Polypropylene-film Al-foil capacitor cans, insulated 500 kV steel platform, MOV bypass & triggered gap',
    typicalRatings: '500 kV platform, 2,000–3,500 A continuous, 30–50% line compensation, 300–600 MVAR',
    globalEquivalents: {
      jp: '500 kV long-distance trunk series compensation & TCSC installations',
      us: 'BPA / Western US 500 kV Pacific Intertie series capacitor banks',
      eu: 'Svenska Kraftnät 400 kV North–South Sweden series banks',
    },
    withoutItConsequence:
      'Phase angle δ across the 230 km Tohoku–Tokyo spine hits transient stability limits well below thermal conductor capacity, forcing earlier curtailment.',
    v2gImpact: 'low',
    v2gNotes:
      'Raises north-to-south clean wind/solar transfer headroom before Tokyo congestion sets in.',
    relatedIds: ['lattice_tower_500kv', 'shunt_capacitor_bank', 'mov_surge_arrester', 'distance_differential_relay'],
  },

  // =========================================================================
  // CHAPTER 3: HVDC & INTERTIES (5 components: §3.1 – §3.5)
  // =========================================================================
  {
    id: 'hvdc_valve_hall',
    section: '§3.1',
    chapter: 3,
    name: 'HVDC MMC / Thyristor Converter Valve Hall',
    shortName: 'HVDC Valve Hall',
    category: 'hvdc',
    voltageTier: 'HVDC',
    zoomLevel: 1,
    mapFocus: { x: 445, y: 545, zoom: 1 },
    summary:
      'Suspended towers of thousands of series IGBT submodules or thyristors converting 50 Hz AC to ±250 kV DC and back to 60 Hz.',
    howItWorks:
      'In a Modular Multilevel Converter (MMC), hundreds of half-bridge IGBT submodules per phase arm switch sequentially to build a near-sinusoidal staircase waveform with negligible harmonics, allowing independent active (P) and reactive (Q) power control across asynchronous grids or long cables.',
    physicsFormula: 'V_dc = (3√2 / π) · V_LL · cos(α)   (LCC)  |  P_dc = V_dc · I_dc  (MMC)',
    materials: 'Si-IGBT / SiC press-pack modules, deionized water cooling manifolds, Faraday-shielded aluminum hall',
    typicalRatings: '±250 kV to ±525 kV DC, 300–2,000 MW per bipole, 0.7% loss/station, <5 ms power reversal',
    globalEquivalents: {
      jp: 'Kitahon ±250 kV HVDC & Shin-Shinano / Higashi-Shimizu 50/60 Hz MMC/LCC',
      us: 'Pacific DC Intertie (±500 kV) & Champlain Hudson Express',
      eu: 'North Sea Link / BritNed / Ultranet ±525 kV MMC HVDC',
    },
    withoutItConsequence:
      'Hokkaido and West Japan 60 Hz grids become completely isolated from East Japan 50 Hz—no emergency cross-border frequency support.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Fast MMC power reversal (~10 ms) pairs with V2G FFR to arrest frequency drops following major earthquakes.',
    relatedIds: ['hvdc_smoothing_reactor', 'hvdc_submarine_cable', 'frequency_converter_50_60', 'ac_harmonic_filter_yard'],
    animationId: 'hvdc_converter',
  },
  {
    id: 'hvdc_smoothing_reactor',
    section: '§3.2',
    chapter: 3,
    name: 'HVDC Air-Core / Oil-Immersed Smoothing Reactor',
    shortName: 'Smoothing Reactor',
    category: 'hvdc',
    voltageTier: 'HVDC',
    zoomLevel: 1,
    mapFocus: { x: 455, y: 550, zoom: 1 },
    summary:
      'Massive series DC inductor suppressing current ripple, blocking steep fault di/dt spikes, and preventing discontinuous DC current.',
    howItWorks:
      'Placed in series on the DC pole bus outside the valve hall, the 100–300 mH reactor presents near-zero impedance to steady DC (I_dc) while opposing high-frequency converter ripple (dI/dt = V/L) and slowing short-circuit current rise long enough for DC/AC breakers or thyristor gate blocking to act.',
    physicsFormula: 'V_L = L_dc · (dI_dc / dt)   ⇒   ΔI_ripple = V_ripple / (2π · 12f · L_dc)',
    materials: 'Epoxy-fiberglass encapsulated stranded Al dry-type air-core windings, porcelain support posts',
    typicalRatings: '100–350 mH inductance, ±250–500 kV DC, 1,800–3,600 A continuous, 30 kA peak fault withstand',
    globalEquivalents: {
      jp: 'Kitahon & Kii Channel HVDC dry-type air-core pole reactors',
      us: 'Celilo / Sylmar ±500 kV HVDC oil/dry smoothing reactors',
      eu: 'Trench / Hitachi Energy ±525 kV air-core HVDC reactors',
    },
    withoutItConsequence:
      'DC pole faults cause instantaneous di/dt exceeding IGBT/thyristor destruction thresholds in microseconds, plus severe telephone/cable interference.',
    v2gImpact: 'none',
    v2gNotes:
      'Pure HVDC converter station hardware; stabilizes the interties that backstop East Japan frequency.',
    relatedIds: ['hvdc_valve_hall', 'hvdc_submarine_cable', 'ac_harmonic_filter_yard', 'mov_surge_arrester'],
  },
  {
    id: 'hvdc_submarine_cable',
    section: '§3.3',
    chapter: 3,
    name: '±250 kV Tsugaru Strait Submarine HVDC Cable',
    shortName: 'Submarine HVDC',
    category: 'hvdc',
    voltageTier: 'HVDC',
    zoomLevel: 0,
    mapFocus: { x: 740, y: 210, zoom: 0 },
    summary:
      'Armored subsea DC power cable crossing 44 km beneath Tsugaru Strait, bypassing the AC capacitive charging distance wall.',
    howItWorks:
      'AC submarine cables over ~60 km consume 100% of their thermal ampacity just charging cable capacitance every 50 Hz cycle. By transmitting steady ±250 kV DC (ω = 0), charging current vanishes (I_c = ωCV = 0), allowing 900 MW to traverse the deep Tsugaru Strait between Hokkaido and Honshu.',
    physicsFormula: 'I_charging_AC = 2πf · C · V  →  0 under DC (f = 0)   ⇒   P_DC = 2 · V_pole · I_dc',
    materials: 'Mass-impregnated Kraft paper or DC-XLPE, lead alloy sheath, galvanized steel double-wire armor',
    typicalRatings: '±250 kV DC, 600–900 MW bipolar, 44 km subsea + 123 km overhead/land, 250 m seabed depth',
    globalEquivalents: {
      jp: 'Kitahon Intertie (±250 kV MI & DC-XLPE submarine cable, 900 MW)',
      us: 'Cross Sound Cable / Neptune RTS (±500 kV / ±345 kV DC)',
      eu: 'NorNed / North Sea Link (±450–525 kV, 580–720 km subsea)',
    },
    withoutItConsequence:
      'Hokkaido becomes a completely isolated island unable to export wind surpluses to Tohoku/Tokyo or receive emergency support.',
    v2gImpact: 'low',
    v2gNotes:
      'Enables Hokkaido wind to charge East Japan V2G fleets when northern corridors are clear.',
    relatedIds: ['hvdc_valve_hall', 'hvdc_smoothing_reactor', 'offshore_wind', 'xlpe_tunnel_275kv'],
  },
  {
    id: 'frequency_converter_50_60',
    section: '§3.4',
    chapter: 3,
    name: 'Shin-Shinano 50↔60 Hz Back-to-Back Frequency Converter',
    shortName: '50/60 Hz FC',
    category: 'hvdc',
    voltageTier: 'HVDC',
    zoomLevel: 0,
    mapFocus: { x: 360, y: 560, zoom: 0 },
    summary:
      'Japan’s historic 50 Hz (AEG 1895 Tokyo) vs 60 Hz (GE 1896 Osaka) grid boundary bridged by back-to-back AC-DC-AC stations.',
    howItWorks:
      'Because Japan’s Meiji-era eastern grid adopted 50 Hz German generators and western Japan adopted 60 Hz American generators, the two halves can never synchronize directly. Back-to-back stations (Shin-Shinano, Sakuma, Higashi-Shimizu) rectify 50 Hz AC to DC and immediately invert to 60 Hz AC (or vice versa) inside the same yard.',
    physicsFormula: 'P_50→60 = V_dc · I_dc   with zero phase lock:  f_East = 50.00 Hz,  f_West = 60.00 Hz',
    materials: '275/500 kV converter transformers, thyristor/MMC valve halls, water-glycol cooling towers',
    typicalRatings: '600 MW (Shin-Shinano) within 2.1 GW total East–West FC capacity (expanding to 3.0 GW)',
    globalEquivalents: {
      jp: 'TEPCO Shin-Shinano / J-POWER Sakuma / Chubu Higashi-Shimizu FC',
      us: 'Tres Amigas / ERCOT–SPP DC ties (asynchronous 60 Hz interconnects)',
      eu: 'Vyborg / Etzenricht / Dürnrohr historic East-West B2B HVDC',
    },
    withoutItConsequence:
      'Zero emergency power can cross between Tokyo (50 Hz) and Nagoya/Osaka (60 Hz) during earthquakes or heatwaves.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Limited 2.1 GW East–West tie explains why East Japan’s 50 Hz island desperately needs local V2G + BESS reserves.',
    relatedIds: ['hvdc_valve_hall', 'hvdc_smoothing_reactor', 'ac_harmonic_filter_yard', 'ocgt_peaker'],
  },
  {
    id: 'ac_harmonic_filter_yard',
    section: '§3.5',
    chapter: 3,
    name: 'HVDC AC Harmonic Filter & Reactive Yard',
    shortName: 'AC Filter Yard',
    category: 'hvdc',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 440, y: 555, zoom: 1 },
    summary:
      'Tuned 11th/13th/23rd/25th RLC branches clearing converter switching harmonics while supplying 50–60% reactive power for LCC valves.',
    howItWorks:
      '12-pulse thyristor converters inject characteristic harmonic currents (h = 12k ± 1: 11th, 13th, 23rd, 25th) and consume ~0.55 MVAR per MW transferred. Tuned series-resonant LC + high-pass damped filter banks trap harmonics to <1% THD while generating capacitive MVARs at 50 Hz.',
    physicsFormula: 'f_tune = 1 / (2π · √(L · C)) = h · 50 Hz   (h = 11, 13, 23, 25)',
    materials: 'All-film polypropylene HV capacitors, oil-free air-core inductors, non-inductive ceramic damping resistors',
    typicalRatings: '275/500 kV AC bus, 4×80 MVAR switchable banks, THD_V < 1.5%, TIF < 35',
    globalEquivalents: {
      jp: 'Shin-Shinano & Sakuma 275 kV / 500 kV 12-pulse AC filter yards',
      us: 'Sylmar / Square Butte / Sandy Pond HVDC AC harmonic filter banks',
      eu: 'Fenno-Skan / Konti-Skan 400 kV LCC filter yards',
    },
    withoutItConsequence:
      'Converter harmonic currents overheat nearby generators, distort AC sine waves, and induce acoustic noise in telephone/rail circuits.',
    v2gImpact: 'low',
    v2gNotes:
      'Legacy LCC stations require these yards; modern MMC converters and smart V2G inverters drastically cut harmonic filter footprints.',
    relatedIds: ['hvdc_valve_hall', 'harmonic_lc_trap_filter', 'shunt_capacitor_bank', 'frequency_converter_50_60'],
  },

  // =========================================================================
  // CHAPTER 4: SUBSTATIONS & SWITCHGEAR (8 components: §4.1 – §4.8)
  // =========================================================================
  {
    id: 'oltc_autotransformer',
    section: '§4.1',
    chapter: 4,
    name: '275/66 kV Autotransformer with On-Load Tap Changer',
    shortName: 'OLTC Transformer',
    category: 'transformer',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 585, y: 572, zoom: 2 },
    summary:
      'Motorized tap changer adjusting winding ratios ±10% under full load without interrupting current, stabilizing urban 66 kV voltage.',
    howItWorks:
      'A common series+shunt autotransformer shares copper between 275 kV and 66 kV to cut size and losses. Inside an oil-filled vacuum diverter compartment, transition resistors bridge adjacent taps for ~50 ms while motorized selector arms step ±16 taps (0.625–1.25% per tap) to cancel transmission sag or solar swell.',
    physicsFormula: 'V_2 = V_1 · (N_common / (N_series(tap) + N_common))   (±16 taps × 0.8%)',
    materials: 'Vacuum interrupter diverter bottles, Cu-W arcing contacts, CrNi transition resistors, mineral oil',
    typicalRatings: '300–450 MVA 275/66 kV, ±12.5% tap range (21 steps), 500,000+ mechanical tap operations',
    globalEquivalents: {
      jp: 'Hitachi / Mitsubishi / Reinhausen vacuum OLTC 275/66 kV urban banks',
      us: 'MR Vacutap / ABB UZ 230/69 kV LTC autotransformers',
      eu: 'MR OILTAP / VACUTAP 220/110 kV & 110/20 kV primary transformers',
    },
    withoutItConsequence:
      'Daily load swings and midday solar exports push metro 66 kV and street 100/200 V voltages outside legal ±6% bounds.',
    v2gImpact: 'high',
    v2gNotes:
      'Bidirectional V2G + solar flows reverse power through OLTCs, wearing tap changers 3× faster unless Volt-VAR dampens voltage swings.',
    relatedIds: ['sf6_gis', 'smart_voltage_regulator', 'gsu_transformer', 'shunt_capacitor_bank'],
    animationId: 'oltc_transformer',
  },
  {
    id: 'sf6_gis',
    section: '§4.2',
    chapter: 4,
    name: 'SF₆ Gas-Insulated Switchgear (GIS)',
    shortName: 'SF₆ GIS',
    category: 'substation',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 575, y: 568, zoom: 2 },
    summary:
      'Compact sealed pressurized metal-enclosed substation shrinking a city-block 275 kV air yard down to fit inside a Tokyo building basement.',
    howItWorks:
      'Pressurized sulfur hexafluoride (SF₆) gas at 0.45–0.65 MPa has ~2.5× the dielectric strength of air and captures free electrons rapidly to quench 50 kA fault arcs in 2 cycles (40 ms). All busbars, breakers, disconnectors, and CTs sit inside grounded aluminum pipes, shrinking substation footprint by 85–90%.',
    physicsFormula: 'E_breakdown(SF₆) ≈ 89 kV/(cm·bar)   vs   Air ≈ 30 kV/(cm·bar)  (GWP = 23,500)',
    materials: 'Cast AlMg3 pressure enclosures, silver-plated Cu conductors, epoxy cone spacers, SF₆ or g3/CO₂ gas',
    typicalRatings: '66–550 kV, 4,000 A busbar, 50–63 kA short-circuit breaking in 40 ms (2 cycles)',
    globalEquivalents: {
      jp: 'Toshiba / Mitsubishi / Hitachi underground Tokyo 275/500 kV GIS',
      us: 'ConEd / PG&E urban 138–345 kV GIS vaults',
      eu: 'Siemens Blue GIS (clean air/fluoronitrile SF₆-free) 145–420 kV',
    },
    withoutItConsequence:
      'Air-insulated 275/500 kV substations cannot fit inside expensive Tokyo real estate, forcing bulk step-down miles outside the city.',
    v2gImpact: 'none',
    v2gNotes:
      'Enables dense urban substations; transitioning to vacuum+clean-air GIS removes high-GWP SF₆ leaks.',
    relatedIds: ['vacuum_circuit_breaker', 'xlpe_tunnel_275kv', 'oltc_autotransformer', 'busbar_disconnector'],
  },
  {
    id: 'vacuum_circuit_breaker',
    section: '§4.3',
    chapter: 4,
    name: '6.6 kV / 66 kV Vacuum Circuit Breaker (VCB)',
    shortName: 'Vacuum Breaker',
    category: 'substation',
    voltageTier: '66kV',
    zoomLevel: 2,
    mapFocus: { x: 615, y: 582, zoom: 2 },
    summary:
      'Fast-acting spring-driven interrupter parting copper-chromium contacts inside a 10⁻⁵ Pa vacuum bottle to extinguish 31.5 kA arcs.',
    howItWorks:
      'When a relay trips, stored spring energy snaps moving contacts apart 10–15 mm inside a brazed ceramic vacuum bottle. Metal-vapor plasma burns briefly for <10 ms until the very next 50 Hz current zero-crossing, where metal vapor condenses onto shields in microseconds and vacuum dielectric recovers instantly.',
    physicsFormula: 'dV_recovery / dt < dV_dielectric_vac / dt   (P < 10⁻⁵ Pa, t_clear ≤ 50 ms)',
    materials: 'Alumina ceramic envelope, CuCr50/50 arc-resistant contacts, stainless bellows, spiral axial-field petals',
    typicalRatings: '6.6–72.5 kV, 630–3,150 A rated, 25–40 kA breaking, 30,000 mechanical ops, zero SF₆',
    globalEquivalents: {
      jp: 'Mitsubishi / Toshiba / Meiden 6.6–84 kV VCB (dominant in Japan)',
      us: 'Eaton / GE 15–38 kV vacuum switchgear (IEEE C37)',
      eu: 'Siemens 3AH / ABB VD4 12–72.5 kV medium-voltage VCB',
    },
    withoutItConsequence:
      'Substation bus faults burn continuously for seconds, melting transformers and propagating blackouts across entire urban districts.',
    v2gImpact: 'moderate',
    v2gNotes:
      'VCB directional relays must distinguish genuine feeder faults from bidirectional V2G/solar current.',
    relatedIds: ['sf6_gis', 'distance_differential_relay', 'directional_auto_recloser', 'busbar_disconnector'],
  },
  {
    id: 'busbar_disconnector',
    section: '§4.4',
    chapter: 4,
    name: 'Substation Double Busbar & Pantograph Disconnector',
    shortName: 'Busbar & Isolator',
    category: 'substation',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 580, y: 575, zoom: 2 },
    summary:
      'Low-impedance main collecting rails and visible-break air disconnectors allowing one breaker bay to be isolated safely for maintenance.',
    howItWorks:
      'Double-busbar arrangements let operators transfer feeders from Main Bus A to Reserve Bus B without dropping power. Once a VCB opens the load current, motorized pantograph or center-break disconnectors swing open to create a visible, lockable air gap satisfying utility Lockout-Tagout safety rules (never operated under load).',
    physicsFormula: 'F_shortcircuit = (μ₀ / 2π) · (I_peak² · L) / d   (electrodynamic bracing)',
    materials: '6063-T6 tubular aluminum busbar, silver-plated copper jaw fingers, motorized porcelain drive column',
    typicalRatings: '66–500 kV, 3,150–4,000 A busbar, 63 kA momentary peak withstand (160 kA_peak)',
    globalEquivalents: {
      jp: 'TEPCO double-bus 1.5-breaker & 275 kV aluminum pipe busbars',
      us: 'Breaker-and-a-half / ring-bus tubular Al disconnect switches',
      eu: '400 kV / 110 kV Hapam / Coelme pantograph & knee disconnectors',
    },
    withoutItConsequence:
      'Servicing a single breaker or transformer forces shutting down the entire substation and blacking out tens of thousands of homes.',
    v2gImpact: 'low',
    v2gNotes:
      'Busbar coupler switching changes feeder short-circuit impedance, requiring adaptive relay settings.',
    relatedIds: ['sf6_gis', 'vacuum_circuit_breaker', 'oltc_autotransformer', 'ct_pt_pmu'],
  },
  {
    id: 'shunt_reactor_ferranti',
    section: '§4.5',
    chapter: 4,
    name: 'Shunt Reactor (Ferranti Overvoltage Suppressor)',
    shortName: 'Shunt Reactor',
    category: 'passive_rlc',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 592, y: 565, zoom: 2 },
    summary:
      'Gapped-core inductive reactor absorbing excess capacitive MVARs from long 500 kV lines and Tokyo 275 kV XLPE cables at night.',
    howItWorks:
      'During light load (02:00–05:00), long overhead lines and buried XLPE cables act as giant capacitors, causing receiving-end voltage to rise above sending voltage (the Ferranti Effect). Switching in a gapped-steel shunt reactor draws lagging inductive current Q_L = V²/ωL to cancel cable charging Q_C.',
    physicsFormula: 'ΔV_Ferranti ≈ -½ · ω² · L · C · l² · V_send   ⇒   Q_L = V² / (ω · L_shunt)',
    materials: 'Gapped radial-laminated silicon steel packets, epoxy-glass spacer blocks, mineral-oil tank',
    typicalRatings: '66–500 kV, 40–180 MVAR lagging inductive absorption, variable-shunt VSR tap option',
    globalEquivalents: {
      jp: 'Tokyo 275 kV XLPE tunnel terminal 60–150 MVAR shunt reactors',
      us: '500 kV / 345 kV EHV line-connected shunt reactors',
      eu: '400 kV cable-compensation variable shunt reactors (VSR)',
    },
    withoutItConsequence:
      'Nighttime Tokyo 275 kV XLPE cables surge >1.12 pu, damaging surge arresters and transformer insulation.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Overnight EV smart charging absorbs real power and pulls voltage down naturally, reducing shunt reactor switching duty.',
    relatedIds: ['xlpe_tunnel_275kv', 'shunt_capacitor_bank', 'oltc_autotransformer', 'mov_surge_arrester'],
    animationId: 'shunt_reactor',
  },
  {
    id: 'shunt_capacitor_bank',
    section: '§4.6',
    chapter: 4,
    name: 'Substation Switched Shunt Capacitor Bank',
    shortName: 'Shunt Cap Bank',
    category: 'passive_rlc',
    voltageTier: '66kV',
    zoomLevel: 2,
    mapFocus: { x: 618, y: 575, zoom: 2 },
    summary:
      'Switchable racks of high-voltage polypropylene capacitors injecting leading reactive VARs to hold up substation voltage at peak load.',
    howItWorks:
      'Air conditioners and industrial induction motors draw lagging reactive power (Q > 0), sagging feeder voltages and inflating I²R line losses. Switching in star/double-star capacitor banks supplies leading reactive current locally at the substation (Q_C = ωCV²), correcting power factor toward 0.98 and lifting bus voltage.',
    physicsFormula: 'Q_cap = 3 · ω · C · V_ph²   ⇒   ΔV% ≈ (Q_cap · X_sys) / V²',
    materials: 'Biaxially oriented polypropylene (BOPP) film, metallized Al foil, benzyltoluene dielectric fluid, expulsion fuses',
    typicalRatings: '6.6–66 kV, 5–60 MVAR per bank, 6% detuning series reactor (anti-harmonic), double-wye unbalance CT',
    globalEquivalents: {
      jp: 'Nissin Electric / Nichicon 66 kV & 6.6 kV SC banks with 6% series reactor',
      us: 'Cooper / GE 13.8–69 kV open-rack capacitor banks',
      eu: 'ABB / Nokian Capacitors 20–110 kV detuned reactive banks',
    },
    withoutItConsequence:
      'Hot August 15:00 AC peaks drag Tokyo 66 kV substation buses into voltage collapse while feeder lines overheat from wasted reactive amps.',
    v2gImpact: 'high',
    v2gNotes:
      'Smart Volt-VAR V2G inverters inject/absorb reactive power dynamically within 200 ms, displacing slow mechanical capacitor steps.',
    relatedIds: ['shunt_reactor_ferranti', 'pole_capacitor_can', 'pf_correction_capacitor', 'harmonic_lc_trap_filter'],
    animationId: 'shunt_capacitor',
  },
  {
    id: 'synchronous_condenser',
    section: '§4.7',
    chapter: 4,
    name: 'Synchronous Condenser (Grid Flywheel)',
    shortName: 'Sync Condenser',
    category: 'substation',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 572, y: 584, zoom: 2 },
    summary:
      'Free-spinning synchronous machine with heavy steel flywheel providing real rotational inertia (H) and short-circuit fault MVA without burning fuel.',
    howItWorks:
      'Motorized onto the grid with no prime mover, a 150-ton solid-steel rotor spins at 1,500 or 3,000 rpm locked to 50 Hz. If a power plant trips, kinetic energy ½Jω² flows instantaneously out of the slowing shaft to limit ROCOF, while field excitation dynamically injects ±200 MVAR and sustains short-circuit current for protection relays.',
    physicsFormula: '2H · (df / f₀) / dt = (P_m - P_e) / S_base   (E_kin = H · S_base ≈ 1.5–2.5 GWs)',
    materials: 'Forged NiCrMoV alloy steel flywheel & rotor shaft, hydrogen/air cooled copper stator, brushless exciter',
    typicalRatings: '100–300 MVAR, H = 6–10 s with flywheel (1.5–3.0 GWs), 1,000+ MVA fault level contribution',
    globalEquivalents: {
      jp: 'Converted retired thermal alternators & new TEPCO/Tohoku flywheel condensers',
      us: 'ERCOT West Texas & California synchronous condensers for IBR stability',
      eu: 'Energinet Denmark / National Grid UK inertia-stabilizer condensers',
    },
    withoutItConsequence:
      'At >75% solar/wind penetration, any 2 GW trip triggers >1.5 Hz/s ROCOF, defeating governor response and causing system-wide blackout.',
    v2gImpact: 'critical',
    v2gNotes:
      'Buys the critical 0–500 ms window for V2G and BESS Fast Frequency Response inverters to measure frequency and inject full support.',
    relatedIds: ['grid_lfp_bess', 'nuclear_pwr_bwr', 'offshore_wind', 'solar_pv_inverter'],
    animationId: 'synchronous_inertia',
  },
  {
    id: 'ct_pt_pmu',
    section: '§4.8',
    chapter: 4,
    name: 'Current/Potential Transformers & Synchrophasor PMU',
    shortName: 'CT/PT & PMU',
    category: 'substation',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 605, y: 568, zoom: 2 },
    summary:
      'Precision instrument sensors scaling 500 kV / 4,000 A down to 110 V / 5 A for GPS-timestamped 50-fps grid phase-angle telemetry.',
    howItWorks:
      'Toroidal Current Transformers (CT) and Capacitive Voltage Transformers (CVT/PT) isolate relays from lethal high voltages while reproducing exact fault waveforms without magnetic saturation. Phasor Measurement Units (PMUs) lock onto 1 PPS GPS clocks to stream voltage magnitude and phase angle (δ) 50 times per second.',
    physicsFormula: 'I_sec = I_pri · (N_1 / N_2) → 5 A or 1 A  |  Δδ accuracy ≤ 0.01° (1 µs GPS)',
    materials: 'Permalloy / nanocrystalline toroidal CT cores, oil-impregnated paper HV divider, GNSS disciplined oscillator',
    typicalRatings: '0.1–0.2S metering, 5P20/TPS protection class, 50/60 Hz IEEE C37.118 frames/sec',
    globalEquivalents: {
      jp: '50 Hz TEPCO/OCCTO synchrophasor wide-area monitoring (110 V / 5 A JIS)',
      us: 'NASPI IEEE C37.118 PMU fleet (120 V / 5 A ANSI)',
      eu: 'IEC 61850-9-2 sampled-value optical CTs & ENTSO-E WAMS PMUs',
    },
    withoutItConsequence:
      'Relays are blind to faults, Smart Meters cannot bill, and grid operators cannot spot 0.3 Hz inter-area oscillations before lines trip.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Distribution micro-PMUs reveal feeder phase-angle drift caused by clustered V2G exports.',
    relatedIds: ['distance_differential_relay', 'shield_wire_opgw', 'vacuum_circuit_breaker', 'bidirectional_smart_meter'],
  },

  // =========================================================================
  // CHAPTER 5: CITY DISTRIBUTION (7 components: §5.1 – §5.7)
  // =========================================================================
  {
    id: 'concrete_pole_crossarm',
    section: '§5.1',
    chapter: 5,
    name: 'Prestressed Spun Concrete Pole & Galvanized Crossarm',
    shortName: 'Concrete Pole',
    category: 'distribution',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 588, y: 578, zoom: 3 },
    summary:
      'Iconic Japanese 12–14 m tapered spun-concrete street utility pole carrying 6.6 kV overhead primary, telecom fiber, and 100/200 V drops.',
    howItWorks:
      'Centrifugally spun prestressed concrete resists rot, termites, and typhoon gusts while supporting a top steel crossarm for 6.6 kV 3-phase wires, mid-height bracket for a 50 kVA pole transformer, low-voltage 100/200 V secondary racks, and municipal FTTH fiber below safe clearance.',
    physicsFormula: 'M_bend = F_wind · h_eff + T_wire · sin(θ/2) · h_arm  ≤  M_crack (12–15 kN·m)',
    materials: 'High-strength centrifugal PC concrete, pre-tensioned steel tendons, hot-dip galvanized steel crossarm',
    typicalRatings: '12–16 m length, 2.0–2.4 m burial, 6.8–14.7 kN top load rating, 40–60 yr service life',
    globalEquivalents: {
      jp: 'JIS A 5373 Type-A/B spun PC utility pole (ubiquitous across Tokyo neighborhoods)',
      us: 'Creosote/CCA treated Southern Yellow Pine or spun-concrete 40–45 ft wood pole',
      eu: 'Underground 10/20 kV XLPE trenches (rural areas use concrete/wood poles)',
    },
    withoutItConsequence:
      'Overhead neighborhood feeders collapse during typhoons unless replaced by vastly more expensive underground concrete utility ducts.',
    v2gImpact: 'low',
    v2gNotes:
      'Mechanical weight limits on older poles restrict hanging heavier 100+ kVA transformers required for dense EV charging streets.',
    relatedIds: ['pole_transformer_50kva', 'dropout_expulsion_fuse', 'abc_bundled_cable', 'porcelain_insulator'],
  },
  {
    id: 'pole_transformer_50kva',
    section: '§5.2',
    chapter: 5,
    name: '50 kVA Pole-Mounted Oil Transformer (6.6 kV → 100/200 V)',
    shortName: '50 kVA Pole Can',
    category: 'transformer',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 595, y: 579, zoom: 3 },
    summary:
      'Cylindrical pole-hung transformer stepping 6.6 kV street power down to 1φ3W 100/200 V for 8–12 Japanese homes; thermally vulnerable to V2G.',
    howItWorks:
      'A single-phase (or V-V 3-phase) wound amorphous/silicon-steel core converts 6,600 V primary to center-tapped 200 V secondary (two 100 V legs + neutral). Designed for 3–4 kW diversity per house, simultaneous 7 kW EV charging or reverse V2G pushes winding hot-spot temperatures past 110 °C, accelerating IEEE C57.91 paper aging exponentially.',
    physicsFormula: 'V_AA = exp(15000/383 - 15000/(T_HS + 273))   (aging doubles every +6–8 °C)',
    materials: 'Amorphous metal / CRGO steel core, enamel copper coil, thermally upgraded Kraft paper, mineral/silicone oil',
    typicalRatings: '30–75 kVA (50 kVA standard), 6,600 / 210–105 V, %Z ≈ 2.8%, 65 °C rise rating',
    globalEquivalents: {
      jp: '6.6 kV → 105/210 V amorphous low-loss pole transformer (top-runner JIS)',
      us: '12.47 kV → 120/240 V split-phase pole pig (25–75 kVA)',
      eu: '20 kV → 400/230 V 3-phase pad/pole transformers (250–630 kVA)',
    },
    withoutItConsequence:
      'Neighborhood homes cannot step 6.6 kV distribution down to safe 100/200 V appliance voltages.',
    v2gImpact: 'critical',
    v2gNotes:
      'Primary bottleneck of EV/V2G adoption: 50 kVA cans hit 140% load & 130+ °C hot-spot if 6+ neighbors charge/discharge 7 kW simultaneously.',
    relatedIds: ['concrete_pole_crossarm', 'dropout_expulsion_fuse', 'pad_transformer_300kva', 'bidirectional_smart_meter'],
  },
  {
    id: 'pad_transformer_300kva',
    section: '§5.3',
    chapter: 5,
    name: '300 kVA Pad-Mounted Cubicle / Apartment Transformer',
    shortName: '300 kVA Pad Tx',
    category: 'transformer',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 612, y: 583, zoom: 3 },
    summary:
      'Tamper-proof ground-level 3-phase transformer serving apartment complexes, commercial EV plazas, and underground urban loops.',
    howItWorks:
      'Housed in a grounded steel cabinet with dead-front separable elbow connectors, a 3-phase 6.6 kV delta primary feeds a 200 V/400 V wye secondary. Higher thermal mass and forced ventilation options let it handle multi-charger EV banks and commercial induction loads far better than pole cans.',
    physicsFormula: 'S_3φ = √3 · V_LL · I_L   (300 kVA @ 200 V ⇒ I_rated = 866 A)',
    materials: 'FR3 natural-ester biodegradable oil, CRGO 5-legged core, EPDM dead-front elbows, galvanized steel cabinet',
    typicalRatings: '300–1,000 kVA 3φ, 6.6 kV / 210 V or 415 V, %Z ≈ 4.5%, ONAN/KNAN ester-cooled',
    globalEquivalents: {
      jp: 'Ground-mounted compact 6.6 kV cubicle / pillar transformer (300–500 kVA)',
      us: 'IEEE C57.12.34 green pad-mounted loop-feed 3φ transformer',
      eu: 'IEC 62271-202 compact secondary substation (CSS) 400–800 kVA',
    },
    withoutItConsequence:
      'Multi-unit apartment blocks and commercial EV plazas would require ugly, overloaded clusters of overhead pole cans.',
    v2gImpact: 'high',
    v2gNotes:
      'Upgrading street blocks from 50 kVA pole cans to 300 kVA pad/ground units is the cleanest CapEx fix for mass V2G.',
    relatedIds: ['pole_transformer_50kva', 'pf_correction_capacitor', 'hrc_cartridge_fuse', 'harmonic_lc_trap_filter'],
  },
  {
    id: 'directional_auto_recloser',
    section: '§5.4',
    chapter: 5,
    name: '6.6 kV Bidirectional Pole-Mounted Auto-Recloser',
    shortName: 'Auto-Recloser',
    category: 'protection',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 583, y: 576, zoom: 3 },
    summary:
      'Microprocessor-controlled vacuum switch that clears transient tree-branch faults in 45 ms and auto-recloses, cutting outages by 80%.',
    howItWorks:
      'Roughly 80% of overhead feeder faults are temporary (wind-blown branches, bird arcs). When overcurrent hits, the recloser trips open in ~45 ms so the arc extinguishes and the branch falls clear, waits a 0.5 s dead-time, and recloses automatically. Bidirectional directional-element logic prevents nuisance trips when V2G/solar feeds reverse power.',
    physicsFormula: 'Reclose Cycle:  Trip(45ms) → Dead(0.5s) → Reclose → [if persistent] Lockout',
    materials: 'Epoxy-hydrophobic cycloaliphatic resin pole units, vacuum interrupter, magnetic actuator, LiFePO4 RTU backup',
    typicalRatings: '6.6–38 kV, 630–800 A, 12.5–16 kA interrupting, 3-shot programmable curve + directional PT',
    globalEquivalents: {
      jp: 'Toshiba / Togami 6.6 kV directional automatic section switch (PAS/OCR)',
      us: 'S&C IntelliRupter / Cooper Nova / ABB OVR 15–27 kV recloser',
      eu: 'Schneider PM6 / Tavrida OSM 12–24 kV magnetic-actuator recloser',
    },
    withoutItConsequence:
      'Every falling twig blows a permanent fuse or trips the entire substation feeder, causing hours-long neighborhood blackouts.',
    v2gImpact: 'critical',
    v2gNotes:
      'Legacy unidirectional reclosers confuse V2G reverse flow for faults or fail to coordinate; bidirectional PTs on both sides are required.',
    relatedIds: ['sectionalizer', 'dropout_expulsion_fuse', 'anti_islanding_relay', 'vacuum_circuit_breaker'],
    animationId: 'auto_recloser',
  },
  {
    id: 'sectionalizer',
    section: '§5.5',
    chapter: 5,
    name: 'Automatic Feeder Sectionalizer (FLISR)',
    shortName: 'Sectionalizer',
    category: 'distribution',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 605, y: 576, zoom: 3 },
    summary:
      'Fault-counting motorized load-break switch that opens during the dead-time of an upstream recloser to isolate only the damaged street block.',
    howItWorks:
      'A sectionalizer cannot interrupt full fault current on its own. Instead, it counts upstream fault-current pulses followed by dead-time voltage loss. After 2 or 3 counts, while the upstream recloser is open and the line is de-energized, the sectionalizer pops open so the recloser restores healthy upstream customers immediately.',
    physicsFormula: 'Open Trigger = (Fault_Pulses ≥ N_set) ∧ (V_bus = 0 V dead-time)',
    materials: 'SF₆-free vacuum or air load-break contacts, current sensor toroidal ring, stainless weatherproof control box',
    typicalRatings: '6.6–24 kV, 400–630 A load-break, 12.5 kA momentary close-and-latch, SCADA DNP3/IEC 60870-5-104',
    globalEquivalents: {
      jp: 'Japanese 6.6 kV timed-sequence fault-isolating switch (FLISR)',
      us: 'G&W / S&C / Cooper electronic fault-counting sectionalizer',
      eu: 'ABB / Schneider motorized RMU load-break switch with FPI',
    },
    withoutItConsequence:
      'A single downed wire at the far end of a feeder blacks out all 2,000 upstream homes until crews manually patrol miles of poles.',
    v2gImpact: 'high',
    v2gNotes:
      'Must block automatic restoration or use synchro-check if distributed V2G/solar keeps a downstream section energized.',
    relatedIds: ['directional_auto_recloser', 'anti_islanding_relay', 'dropout_expulsion_fuse', 'concrete_pole_crossarm'],
  },
  {
    id: 'pole_capacitor_can',
    section: '§5.6',
    chapter: 5,
    name: 'Pole-Mounted Switched Shunt Capacitor Rack',
    shortName: 'Pole Cap Can',
    category: 'passive_rlc',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 616, y: 578, zoom: 3 },
    summary:
      '300 kVAR pole-hung capacitor bank using vacuum switches to boost late-evening 6.6 kV feeder voltage without running a substation tap.',
    howItWorks:
      'Mounted mid-feeder on a concrete pole, three single-phase capacitor cans connect through oil-free vacuum switches controlled by a local PT/timer/VAR controller. Injecting 300–600 kVAR counters inductive voltage drop along long overhead lines during EV charging peaks.',
    physicsFormula: 'V_drop ≈ (P·R + Q·X) / V_n   ⇒   Q_net = Q_load - Q_cap  cuts ΔV',
    materials: 'BOPP metallized-film welded stainless cans, porcelain bushings, single-phase vacuum capacitor switches',
    typicalRatings: '6.6 kV, 150–600 kVAR 3φ bank, transient-free zero-cross switching, 150 kV BIL',
    globalEquivalents: {
      jp: '6.6 kV pole-mounted 100–300 kVAR automatic VAR compensator',
      us: '12.47 kV Cooper/ABB pole-top switched capacitor rack (300–1,200 kVAR)',
      eu: 'Rare on underground EU grids; replaced by smart inverter Q(V) / substation banks',
    },
    withoutItConsequence:
      'Tail-end houses on 4 km feeders suffer low-voltage brownouts (<95 V / <188 V) during evening heatwaves and EV charging.',
    v2gImpact: 'high',
    v2gNotes:
      'Timer-switched pole caps MUST be converted to voltage/VAR sensing—fixed midday cap injection worsens solar overvoltage!',
    relatedIds: ['shunt_capacitor_bank', 'smart_voltage_regulator', 'pole_transformer_50kva', 'pf_correction_capacitor'],
  },
  {
    id: 'smart_voltage_regulator',
    section: '§5.7',
    chapter: 5,
    name: 'Bidirectional Smart Step-Voltage Regulator (SVR)',
    shortName: 'Smart SVR',
    category: 'distribution',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 592, y: 574, zoom: 3 },
    summary:
      'Pole/pad autotransformer with 32 micro-steps (±10%) and bidirectional cogeneration mode keeping long feeders within ±6% voltage.',
    howItWorks:
      'Installed midway along a feeder, an SVR uses a 10% series buck/boost winding and motorized tap selector to regulate downstream voltage in crisp 0.625% steps. Modern bidirectional controllers detect reverse V2G/solar flow and swap the sensing reference side so they stop boosting an already high solar feeder.',
    physicsFormula: 'V_out = V_in · (1 ± 0.00625 · tap)   (tap ∈ [-16, +16], ±10% range)',
    materials: 'Mineral-oil autotransformer tank, reversing switch, bridging reactor, microprocessor bidirectional control',
    typicalRatings: '6.6–24 kV, 100–400 A throughput, 32 steps (0.625%/step), bidirectional cogeneration mode',
    globalEquivalents: {
      jp: '6.6 kV SVR (Step Voltage Regulator) on suburban/rural Japanese feeders',
      us: 'Cooper VR-32 / Siemens JFR 32-step pole/station voltage regulator',
      eu: 'MR ECOTAP VPD on-load regulated distribution transformer (RDT)',
    },
    withoutItConsequence:
      'Legacy unidirectional regulators "run away" to max boost tap during reverse solar flow, pushing customer outlets over 112 V / 225 V.',
    v2gImpact: 'critical',
    v2gNotes:
      'Essential companion to high V2G/solar penetration when feeders exceed 2 km length.',
    relatedIds: ['oltc_autotransformer', 'pole_capacitor_can', 'pole_transformer_50kva', 'bidirectional_smart_meter'],
  },

  // =========================================================================
  // CHAPTER 6: PROTECTION, RELAYS & PASSIVES (8 components: §6.1 – §6.8)
  // =========================================================================
  {
    id: 'dropout_expulsion_fuse',
    section: '§6.1',
    chapter: 6,
    name: '6.6 kV Pole Dropout Expulsion Fuse Cutout',
    shortName: 'Dropout Fuse',
    category: 'protection',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 597, y: 581, zoom: 3 },
    summary:
      'Sacrificial silver-tin fuse link inside a hinged fiberglass tube that blasts the arc out and physically drops open for line crews to spot.',
    howItWorks:
      'Primary current for each 50 kVA pole transformer passes through a tensioned fuse link inside a boric-acid/bone-fiber lined tube. On an overload or transformer short, the element melts; arc heat vaporizes tube liner gas, expelling plasma out the bottom at >300 m/s to extinguish the arc and releasing a toggle latch so the barrel drops visibly upside-down.',
    physicsFormula: '∫ i²(t) dt  ≥  I²t_total_clearing   (arc quenched by de-ionizing gas blast)',
    materials: 'Porcelain/polymer C-frame cutout, fiberglass-epoxy barrel, bone-fiber liner, silver-plated bronze hinge',
    typicalRatings: '6.6–27 kV, 5–100 A link (3–15 A for 50 kVA can), 10–16 kA interrupting rating',
    globalEquivalents: {
      jp: '6.6 kV primary cutout switch (PC) with drop-open indicator',
      us: 'S&C / Chance Type-C porcelain/polymer dropout fuse cutout',
      eu: '20 kV pole-mounted expulsion cutout (rural overhead spurs)',
    },
    withoutItConsequence:
      'A shorted 50 kVA pole transformer boils oil until its tank explodes, raining burning mineral oil onto streets and tripping the entire 6.6 kV trunk.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Sustained 130% V2G reverse load can fatigue tin fuse links over months, causing nuisance midday/evening fuse drops.',
    relatedIds: ['pole_transformer_50kva', 'hrc_cartridge_fuse', 'directional_auto_recloser', 'concrete_pole_crossarm'],
    animationId: 'dropout_fuse',
  },
  {
    id: 'hrc_cartridge_fuse',
    section: '§6.2',
    chapter: 6,
    name: 'High-Rupturing-Capacity (HRC) Current-Limiting Fuse',
    shortName: 'HRC Fuse',
    category: 'protection',
    voltageTier: '200V',
    zoomLevel: 4,
    mapFocus: { x: 596, y: 582, zoom: 4 },
    summary:
      'Silica-sand-filled ceramic cartridge fuse capable of quenching catastrophic 100 kA short-circuits in under 4 ms before peak fault current arrives.',
    howItWorks:
      'Notched pure-silver elements run inside a high-strength steatite ceramic cylinder packed tightly with pure quartz silica sand. Under a massive short, the notched necks vaporize simultaneously; intense arc heat fuses surrounding silica sand into high-resistance fulgurite glass, forcing fault current to zero within the first quarter-cycle (<4 ms).',
    physicsFormula: 'I_peak_let_through ≪ I_prospective_peak   (t_clear < 4 ms current-limiting)',
    materials: 'Steatite ceramic body, pure Ag notched ribbons, 99.5% pure graded quartz sand, tin-plated Cu blades',
    typicalRatings: '200–690 V LV (and 6.6–24 kV MV), 16–800 A, 80–120 kA breaking capacity',
    globalEquivalents: {
      jp: 'JIS C 8352 high-rupturing current-limiting cartridge fuse',
      us: 'UL Class J / Class RK1 / Class T current-limiting fuses (200 kA AIC)',
      eu: 'IEC 60269 NH00–NH3 knife-blade HRC fuse links (120 kA)',
    },
    withoutItConsequence:
      'Dead-short faults near a 300 kVA pad transformer exceed miniature breaker breaking limits (6–10 kA), blasting switchgear doors off.',
    v2gImpact: 'low',
    v2gNotes:
      'Provides critical backup protection upstream of V2G EVSE power electronics and apartment distribution risers.',
    relatedIds: ['dropout_expulsion_fuse', 'main_service_breaker', 'pad_transformer_300kva', 'type_bcd_mcbs'],
  },
  {
    id: 'mov_surge_arrester',
    section: '§6.3',
    chapter: 6,
    name: 'Metal-Oxide Varistor (MOV) Surge Arrester',
    shortName: 'MOV Arrester',
    category: 'protection',
    voltageTier: '66kV',
    zoomLevel: 2,
    mapFocus: { x: 598, y: 572, zoom: 2 },
    summary:
      'Gapless zinc-oxide ceramic stack that behaves as a near-perfect insulator at 50 Hz yet clamps lightning & switching surges to ground in nanoseconds.',
    howItWorks:
      'Sintered ZnO ceramic discs packed with Bi₂O₃/CoO grain-boundary dopants form millions of microscopic back-to-back Schottky barriers. At nominal AC voltage, leakage current is <1 mA; when a lightning transient pushes voltage past knee threshold, resistance plunges by 10⁸×, shunting 10–40 kA harmlessly to earth and resealing instantly.',
    physicsFormula: 'I = k · V^α   (ZnO non-linearity exponent α ≈ 25–45)',
    materials: 'Sintered ZnO-Bi₂O₃ ceramic varistor discs, fiberglass-epoxy wrap, silicone rubber shed housing',
    typicalRatings: '6.6–500 kV MCOV, 10–20 kA nominal 8/20 µs discharge, 100 kA high-current withstand',
    globalEquivalents: {
      jp: 'Toshiba / Meiden / Otowa gapless ZnO surge arresters (JIS C 4608)',
      us: 'Hubbell / Cooper station & distribution-class MOV arresters (IEEE C62.11)',
      eu: 'Siemens 3EL / ABB PEXLIM silicone-housed ZnO arresters (IEC 60099-4)',
    },
    withoutItConsequence:
      'Lightning strikes or breaker switching transients double at transformer terminals, puncturing oil-paper insulation and destroying multimillion-dollar units.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Secondary Type 1/2 SPD varistors at the home panel protect sensitive 200 V V2G SiC/IGBT wallboxes from neighborhood lightning surges.',
    relatedIds: ['shield_wire_opgw', 'gsu_transformer', 'oltc_autotransformer', 'porcelain_insulator'],
    animationId: 'surge_arrester',
  },
  {
    id: 'peterson_coil',
    section: '§6.4',
    chapter: 6,
    name: 'Peterson Arc-Suppression Resonant Grounding Coil',
    shortName: 'Peterson Coil',
    category: 'protection',
    voltageTier: '66kV',
    zoomLevel: 2,
    mapFocus: { x: 622, y: 588, zoom: 2 },
    summary:
      'Tunable neutral-to-ground inductor cancelling capacitive single-phase earth-fault currents so 66 kV/6.6 kV lines self-extinguish arcs without tripping.',
    howItWorks:
      'In a resonant-grounded substation transformer neutral, a variable-plunger reactor is tuned so its inductive reactance equals the total zero-sequence phase-to-ground capacitance of the feeder network (ωL = 1/(3ωC₀)). When one phase touches a wet tree branch, inductive current cancels capacitive current at the fault point—leaving <4 A that self-extinguishes while customers stay powered.',
    physicsFormula: 'I_fault = I_L + I_C = V_ph / (jωL) + j3ωC₀·V_ph ≈ 0  when  L = 1 / (3ω²C₀)',
    materials: 'Oil-immersed variable-core moving-plunger reactor, silicon steel yoke, automatic resonance controller',
    typicalRatings: '6.6–110 kV system, 5–200 A inductive tuning range, <20 ms arc extinction',
    globalEquivalents: {
      jp: 'Un-grounded / high-resistance / arc-suppression neutral systems (JIS)',
      us: 'Rare (US mostly uses solid multi-grounded 4-wire wye); emerging in California wildfire zones',
      eu: 'Standard across German, Austrian & Nordic 10–110 kV networks (Erdschlusslöschspule)',
    },
    withoutItConsequence:
      'Single-phase-to-ground faults sustain 50–150 A restriking arcs that ignite wildfires and escalate into destructive 3-phase short circuits.',
    v2gImpact: 'low',
    v2gNotes:
      'V2G inverters must stay ride-through compliant with healthy-phase √3 voltage rise during compensated SLG faults.',
    relatedIds: ['shunt_reactor_ferranti', 'distance_differential_relay', 'directional_auto_recloser', 'oltc_autotransformer'],
    animationId: 'peterson_coil',
  },
  {
    id: 'distance_differential_relay',
    section: '§6.5',
    chapter: 6,
    name: 'Numerical Distance (21) & Differential (87L) Relay',
    shortName: '87L/21 Relay',
    category: 'protection',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 608, y: 585, zoom: 2 },
    summary:
      'Sub-cycle microprocessor relay computing line impedance Z = V/I and comparing fiber-optic line-end currents (87L) to isolate faults in 15 ms.',
    howItWorks:
      'An 87L current-differential relay sends sampled current phasors over OPGW fiber to the far substation; if I_in + I_out ≠ 0 (an internal short), it trips both breakers in <15 ms. As backup, a 21 distance relay divides local V/I to verify whether impedance Z lies inside Zone 1 (80% of line length) without needing telecom.',
    physicsFormula: 'I_diff = |I_local + I_remote| > I_pickup   |   Z_fault = V_ph / I_ph < Z_Zone1',
    materials: 'DSP/FPGA protection chassis, 16-bit isolated ADCs, IEEE C37.94 optical transceiver, trip coil MOSFETs',
    typicalRatings: '<12–18 ms operating time (87L), 110 V / 5 A CT/PT inputs, IEC 61850 GOOSE + OPGW',
    globalEquivalents: {
      jp: 'Toshiba GRZ/GRL / Mitsubishi / Hitachi 500 kV dual-main PCM differential relays',
      us: 'SEL-411L / GE L90 / ABB REL670 line differential + distance relays',
      eu: 'Siemens SIPROTEC 5 7SD8 / ABB REL670 IEC 61850 bay controllers',
    },
    withoutItConsequence:
      'Slow overcurrent backup relays take >0.5 s to trip, destroying lines and causing cascading voltage collapse across Tokyo.',
    v2gImpact: 'low',
    v2gNotes:
      'Proof that public Internet/5G cannot replace OPGW+local relays: Zone-1 distance trips in 15 ms with zero external telecom.',
    relatedIds: ['ct_pt_pmu', 'shield_wire_opgw', 'vacuum_circuit_breaker', 'anti_islanding_relay'],
  },
  {
    id: 'anti_islanding_relay',
    section: '§6.6',
    chapter: 6,
    name: 'Anti-Islanding Protection Relay (OVR/UFR + Active Shift)',
    shortName: 'Anti-Islanding',
    category: 'protection',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 602, y: 584, zoom: 3 },
    summary:
      'Mandatory grid-code safeguard forcing solar and V2G inverters to cease energizing within 0.2–0.5 s if the utility substation disconnects.',
    howItWorks:
      'If a substation breaker opens while neighborhood solar + V2G generation accidentally matches local load, a dangerous energized "island" persists. Anti-islanding firmware monitors passive frequency/ROCOF/vector-shift windows AND injects subtle reactive/frequency perturbations (Slip-Mode Frequency Shift) that destabilize an island within 200 ms.',
    physicsFormula: 'Δf_island = f₀ · (1 - √(P_gen / P_load))  +  K_SMS · sin(θ_grid)  →  trips UFR/OFR',
    materials: 'DSP inverter firmware + mechanical redundant transfer relay (JET / IEEE 1547 / VDE-AR-N 4105)',
    typicalRatings: '<200 ms active trip (JET Japan), <2.0 s IEEE 1547, dual-redundant contactor disconnect',
    globalEquivalents: {
      jp: 'JET FRT + active frequency-shift anti-islanding (required on all PCS)',
      us: 'IEEE 1547-2018 / UL 1741 SA Category III anti-islanding',
      eu: 'EN 50549 / VDE-AR-N 4105 ROCOF + active islanding detection',
    },
    withoutItConsequence:
      'Linemen repairing a "dead" 6.6 kV pole transformer get electrocuted by 100/200 V home solar/V2G back-feeding 6.6 kV in reverse!',
    v2gImpact: 'critical',
    v2gNotes:
      'To safely power a house during a blackout (V2H), a physical automatic transfer switch (ATS) must isolate the street first.',
    relatedIds: ['directional_auto_recloser', 'balcony_solar_v2g_wallbox', 'solar_pv_inverter', 'sectionalizer'],
    animationId: 'anti_islanding',
  },
  {
    id: 'pf_correction_capacitor',
    section: '§6.7',
    chapter: 6,
    name: 'Industrial Power Factor (PF) Correction Bank',
    shortName: 'PF Cap Bank',
    category: 'passive_rlc',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 619, y: 586, zoom: 3 },
    summary:
      'Detuned multi-stage LV/MV capacitor cabinet installed inside machine shops to lift motor power factor from 0.72 to >0.96 and avoid utility penalties.',
    howItWorks:
      'CNC induction motors consume lagging reactive magnetizing current (PF ≈ 0.70–0.80). A microprocessor controller measures cos φ and closes stepped contactor stages with 7% detuning reactors to supply reactive current locally, cutting feeder current by 25% and eliminating TEPCO low-PF tariff surcharges.',
    physicsFormula: 'Q_comp = P · (tan φ₁ - tan φ₂)   ⇒   cos φ: 0.72 → 0.97',
    materials: 'Self-healing metallized polypropylene cylindrical cans, 7% Cu/Fe detuning chokes, thyristor/contactor stages',
    typicalRatings: '200 V / 400 V / 6.6 kV, 50–600 kVAR in 6–12 automatic steps, 7% (189 Hz) detuned',
    globalEquivalents: {
      jp: 'Machine-shop 200 V / 6.6 kV automatic PF condenser cubicle (JIS C 4901)',
      us: '480 V / 4.16 kV factory automatic harmonic-detuned PFC bank',
      eu: '400 V IEC 61921 multi-step thyristor-switched PFC cabinet',
    },
    withoutItConsequence:
      'Industrial bays draw 35% higher current for the same shaft torque, overloading street transformers and racking up 15% utility PF penalties.',
    v2gImpact: 'low',
    v2gNotes:
      'Must be detuned to avoid resonating with harmonics from neighboring V2G chargers and variable-frequency drives.',
    relatedIds: ['shunt_capacitor_bank', 'harmonic_lc_trap_filter', 'pad_transformer_300kva', 'pole_capacitor_can'],
  },
  {
    id: 'harmonic_lc_trap_filter',
    section: '§6.8',
    chapter: 6,
    name: 'Tuned Harmonic LC Trap Filter (5th / 7th Order)',
    shortName: 'Harmonic Filter',
    category: 'passive_rlc',
    voltageTier: '66kV',
    zoomLevel: 2,
    mapFocus: { x: 586, y: 586, zoom: 2 },
    summary:
      'Series-resonant inductor-capacitor shunt branch tuned to 250 Hz and 350 Hz to sink non-linear rectifier harmonics before they distort grid voltage.',
    howItWorks:
      'Six-pulse rectifiers, older VFDs, and poorly filtered chargers draw spiky currents rich in 5th (250 Hz) and 7th (350 Hz) harmonics. A series LC branch tuned just below each harmonic frequency exhibits near-zero impedance at that harmonic, shunting harmonic currents safely into the filter so substation voltage remains a clean 50 Hz sine wave.',
    physicsFormula: 'Z_trap(ω) = j(ωL - 1/(ωC)) + R ≈ R_min  at  f_h = 1/(2π√(LC)) = 250 / 350 Hz',
    materials: 'Low-loss air-core inductors, high-voltage BOPP capacitor cans, stainless resistor grids',
    typicalRatings: '6.6–66 kV, tuned at 4.7th (235 Hz) & 6.7th (335 Hz), reduces voltage THD from >10% to <2.5%',
    globalEquivalents: {
      jp: 'Substation & factory 6.6/66 kV harmonic suppression filter (METI guideline)',
      us: 'IEEE 519 industrial/substation 5th & 7th tuned shunt harmonic trap',
      eu: 'EN 50160 / IEC 61000-3-6 harmonic filter bank',
    },
    withoutItConsequence:
      'High harmonic currents overheat transformer eddy losses, burn capacitor banks via parallel resonance, and falsely trip protective relays.',
    v2gImpact: 'high',
    v2gNotes:
      'While modern SiC V2G chargers achieve <3% THD, dense clusters of cheap inverters require harmonic monitoring.',
    relatedIds: ['ac_harmonic_filter_yard', 'pf_correction_capacitor', 'shunt_capacitor_bank', 'induction_cooktop_inverter'],
    animationId: 'harmonic_filter',
  },

  // =========================================================================
  // CHAPTER 7: WIRES & INSULATORS (6 components: §7.1 – §7.6)
  // =========================================================================
  {
    id: 'acsr_conductor',
    section: '§7.1',
    chapter: 7,
    name: 'ACSR (Aluminum Conductor Steel-Reinforced)',
    shortName: 'ACSR Wire',
    category: 'wire_insulator',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 640, y: 420, zoom: 1 },
    summary:
      'Classic bare overhead transmission wire pairing conductive outer aluminum strands around a high-tensile galvanized steel core.',
    howItWorks:
      'Pure aluminum has 61% IACS conductivity at one-third copper’s weight, while galvanized steel provides tensile strength across 400 m spans. However, steel’s thermal expansion coefficient (11.5 ppm/°C) causes significant sag once conductor temperature exceeds 90–100 °C during 38 °C heatwaves.',
    physicsFormula: 'ΔSag ≈ √(3·L² · α_CTE · ΔT / 8)   (T_max ≈ 90–100 °C continuous)',
    materials: '1350-H19 hard-drawn Al outer strands, zinc-coated high-carbon steel core wires',
    typicalRatings: '240–810 mm² Al area, 700–1,050 A single-conductor ampacity, 90 °C thermal limit',
    globalEquivalents: {
      jp: 'JIS C 3110 ACSR / TACSR (thermal-resistant Al-Zr alloy up to 150 °C)',
      us: 'ASTM B232 ACSR Drake / Cardinal / Bluebird',
      eu: 'EN 50182 AL1/ST1A standard ACSR',
    },
    withoutItConsequence:
      'Copper overhead trunks would weigh twice as much and cost 3× more, requiring dramatically heavier steel pylons.',
    v2gImpact: 'low',
    v2gNotes:
      'Summer heatwave sag derates ACSR corridor capacity right when AC demand spikes—unless reconductored with ACCC.',
    relatedIds: ['accc_conductor', 'bundled_spacer_damper', 'lattice_tower_500kv', 'abc_bundled_cable'],
  },
  {
    id: 'accc_conductor',
    section: '§7.2',
    chapter: 7,
    name: 'ACCC Carbon-Composite Core High-Temp Conductor',
    shortName: 'ACCC Carbon Core',
    category: 'wire_insulator',
    voltageTier: '500kV',
    zoomLevel: 1,
    mapFocus: { x: 675, y: 495, zoom: 1 },
    summary:
      'Drop-in reconductoring wire replacing steel with a carbon-fiber core + trapezoidal annealed Al, doubling corridor capacity with minimal thermal sag.',
    howItWorks:
      'Pultruded carbon/glass-fiber polymer core has 1/10th the thermal expansion of steel (1.6 ppm/°C), allowing 1350-O annealed trapezoidal aluminum strands (28% more aluminum in the same outer diameter) to operate safely at 180–200 °C without sagging into trees—doubling ampacity on existing towers.',
    physicsFormula: 'α_carbon ≈ 1.6×10⁻⁶ /°C  vs  α_steel ≈ 11.5×10⁻⁶ /°C  ⇒  2× ampacity, -65% sag',
    materials: 'T700 carbon-fiber epoxy/glass hybrid core, 1350-O trapezoidal annealed Al strands',
    typicalRatings: '180–200 °C continuous rating, ~1,800–2,100 A/subconductor, 2× ACSR capacity on same poles',
    globalEquivalents: {
      jp: 'TEPCO / Tohoku HTLS (ACCC & Gap-type GTACSR) corridor bottleneck upgrades',
      us: 'CTC Global ACCC (FERC Order 881 / 1920 grid-enhancing reconductoring)',
      eu: '50Hertz / TenneT / Elia HTLS 400 kV capacity-doubling upgrades',
    },
    withoutItConsequence:
      'Eliminating the 5,200 MW Tohoku→Tokyo bottleneck would require 10+ years of mountain permitting to build brand-new 500 kV tower corridors.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Reconductoring northern bottlenecks with ACCC prevents spring solar/wind curtailment before it reaches Tokyo.',
    relatedIds: ['acsr_conductor', 'bundled_spacer_damper', 'lattice_tower_500kv', 'solar_pv_inverter'],
    animationId: 'accc_vs_acsr_sag',
  },
  {
    id: 'abc_bundled_cable',
    section: '§7.3',
    chapter: 7,
    name: 'Aerial Bundled Cable (ABC / Triplex Cross-Linked)',
    shortName: 'ABC Bundled Wire',
    category: 'wire_insulator',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 590, y: 583, zoom: 3 },
    summary:
      'Twisted weatherproof XLPE-insulated 3-phase or 1φ3W street conductors eliminating tree-contact shorts and lowering inductive reactance.',
    howItWorks:
      'Instead of bare spaced wires that short whenever a bamboo branch or kite bridges two phases, ABC twists UV-stabilized black XLPE-insulated aluminum/copper conductors tightly around a bare or insulated neutral messenger. Tight phase spacing also cuts feeder inductance X_L by ~60%, reducing voltage drop.',
    physicsFormula: 'X_L = 2πf · (2×10⁻⁷) · ln(D_eq / r_GMR)  ↓ 60% as D_eq drops 1 m → 4 cm',
    materials: 'Carbon-black UV-resistant XLPE insulation, AAAC / Cu conductors, steel/AAAC messenger',
    typicalRatings: '6.6 kV covered (OC/PDC) or 100/200 V DV/SV triplex, 120–300 A, 90 °C rated',
    globalEquivalents: {
      jp: '6.6 kV OC/PDC insulated wire & 100/200 V DV drop cable (JIS C 3341)',
      us: 'Triplex / Quadruplex AAAC 120/240 V service drop + spacer-cable 15 kV',
      eu: 'AMKA / Torsadé 400 V & 20 kV aerial bundled cable (NFC 33-209)',
    },
    withoutItConsequence:
      'Typhoon tree contact causes sparks, frequent outages, and fire hazards in dense wooden Tokyo residential alleys.',
    v2gImpact: 'high',
    v2gNotes:
      'Upgrading thin 1980s DV service drops to thicker triplex Cu/Al reduces house-level V2G voltage rise by 40%.',
    relatedIds: ['concrete_pole_crossarm', 'copper_wiring_earth_rod', 'acsr_conductor', 'pole_transformer_50kva'],
  },
  {
    id: 'porcelain_insulator',
    section: '§7.4',
    chapter: 7,
    name: 'Glazed Porcelain Suspension Disc Insulator String',
    shortName: 'Porcelain Insulator',
    category: 'wire_insulator',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 585, y: 580, zoom: 3 },
    summary:
      'Interlocking vitrified porcelain discs providing mechanical tension and high-voltage creepage isolation—yet vulnerable to typhoon salt-film flashover.',
    howItWorks:
      'Ball-and-socket galvanized iron hardware links 10–30 glazed alumina-porcelain bells in series (11–18 kV/disc) so a single cracked disc never drops the conductor. Petalled underside ribs lengthen surface creepage path, though wet coastal typhoon salt spray forms a hydrophilic film that can trigger dry-band arcing and flashover.',
    physicsFormula: 'L_creepage ≥ ESDD_class · V_LL   (Typical: 25–31 mm/kV heavy coastal pollution)',
    materials: 'High-alumina vitrified wet-process porcelain, silica glaze, Portland cement grout, forged steel cap & pin',
    typicalRatings: '120–300 kN electromechanical failing load, 11–15 kV RMS/disc, 70+ yr UV-immune service life',
    globalEquivalents: {
      jp: 'NGK Insulators 250 mm / 320 mm fog-type porcelain suspension strings',
      us: 'ANSI 52-3 / 52-5 ball-and-socket porcelain & toughened glass discs',
      eu: 'IEC 60305 U120B / U160B glass & porcelain cap-and-pin strings',
    },
    withoutItConsequence:
      'Energized conductors ground directly onto steel towers and concrete poles, triggering immediate phase-to-ground faults.',
    v2gImpact: 'none',
    v2gNotes:
      'Pure mechanical/dielectric line insulation; coastal salt flashover derates northern corridors during autumn typhoons.',
    relatedIds: ['polymer_insulator', 'transformer_bushing', 'lattice_tower_500kv', 'mov_surge_arrester'],
    animationId: 'insulator_flashover',
  },
  {
    id: 'polymer_insulator',
    section: '§7.5',
    chapter: 7,
    name: 'Composite Silicone Polymer Insulator',
    shortName: 'Silicone Insulator',
    category: 'wire_insulator',
    voltageTier: '6.6kV',
    zoomLevel: 3,
    mapFocus: { x: 608, y: 579, zoom: 3 },
    summary:
      'Hydrophobic silicone-rubber sheds over an ECR fiberglass rod that bead up coastal typhoon salt water and resist vandalism.',
    howItWorks:
      'Unlike hydrophilic porcelain where salty rain sheets into a conductive film, low-molecular-weight silicone chains migrate to the surface, forcing water into isolated droplets (contact angle >100°). Weighing 80% less than porcelain, a single long composite rod carries 6.6 kV to 500 kV lines effortlessly.',
    physicsFormula: 'θ_contact(silicone) > 100° (beads)  vs  θ_contact(porcelain) < 30° (film)',
    materials: 'HTV/LSR silicone rubber sheds, ECR-glass epoxy pultruded core rod, forged aluminum/steel crimps',
    typicalRatings: '6.6–500 kV single-piece rod, 70–210 kN tensile, 1/5th weight of porcelain, high hydrophobicity',
    globalEquivalents: {
      jp: 'Coastal 6.6–500 kV hydrophobic silicone suspension & post insulators',
      us: 'MacLean / Hubbell / NGK-Locke polymer deadend insulators',
      eu: 'LAPP / Pfisterer / Sediver composite silicone long-rod insulators',
    },
    withoutItConsequence:
      'Coastal lines require frequent helicopter live-line freshwater washing to stop typhoon salt flashovers.',
    v2gImpact: 'none',
    v2gNotes:
      'Improves distribution pole reliability in typhoon-prone Japanese coastal wards.',
    relatedIds: ['porcelain_insulator', 'concrete_pole_crossarm', 'transformer_bushing', 'directional_auto_recloser'],
  },
  {
    id: 'transformer_bushing',
    section: '§7.6',
    chapter: 7,
    name: 'Transformer Condenser RIP / OIP High-Voltage Bushing',
    shortName: 'HV Bushing',
    category: 'wire_insulator',
    voltageTier: '275kV',
    zoomLevel: 2,
    mapFocus: { x: 588, y: 574, zoom: 2 },
    summary:
      'Capacitively graded high-voltage feedthrough safely bringing 275–500 kV conductors out through a grounded steel transformer tank lid.',
    howItWorks:
      'Passing a 500 kV copper rod through a grounded tank flange 20 cm away would instantly punch through insulation at the edge. Concentric aluminum foil grading layers inside Resin-Impregnated Paper (RIP) act as series capacitors that divide the electric field uniformly both radially and axially along the silicone shed profile.',
    physicsFormula: 'V_step = V_ph / N_foils  (series capacitive voltage grading: C₁=C₂=…=C_N)',
    materials: 'Resin-Impregnated Paper (RIP) or Synthetic (RIS) core, Al grading foils, Cu draw-lead, silicone sheds',
    typicalRatings: '66–550 kV, 1,250–4,000 A, tan δ < 0.35% (monitored online for moisture)',
    globalEquivalents: {
      jp: 'Hitachi / Mitsubishi 275–500 kV SF₆-free dry RIP condenser bushings',
      us: 'ABB / Trench / PCORE IEEE C57.19.01 230–500 kV condenser bushings',
      eu: 'HSP / Trench / Hitachi Energy IEC 60137 RIS dry bushings',
    },
    withoutItConsequence:
      'Bushing moisture ingress causes explosive porcelain shrapnel failures that ignite transformer oil fires—the #1 cause of substation fires.',
    v2gImpact: 'low',
    v2gNotes:
      'Online bushing capacitance/tan-δ telemetry flags thermal overload aging on heavily cycled solar/V2G substation transformers.',
    relatedIds: ['gsu_transformer', 'oltc_autotransformer', 'porcelain_insulator', 'polymer_insulator'],
  },

  // =========================================================================
  // CHAPTER 8: HOME PANEL, APPLIANCES & V2G (8 components: §8.1 – §8.8)
  // =========================================================================
  {
    id: 'bidirectional_smart_meter',
    section: '§8.1',
    chapter: 8,
    name: 'Bidirectional 4-Quadrant Smart Meter (1φ3W 100/200 V)',
    shortName: 'Smart Meter',
    category: 'residential_load',
    voltageTier: '200V',
    zoomLevel: 4,
    mapFocus: { x: 594, y: 579, zoom: 4 },
    summary:
      'Solid-state revenue meter measuring separate forward Import (+kWh), reverse Export (-kWh), reactive VARs, and 5-minute feeder voltage.',
    howItWorks:
      'Precision shunt resistors/CTs sample L1, L2, and Neutral currents at >4 kHz alongside resistor-divided 100/200 V waveforms. Multiplying instantaneous v(t)·i(t) separates real power sign (+Import vs -Export) and reactive power for time-of-use billing and utility DERMS visibility via Wi-SUN Route-B / cellular backhaul.',
    physicsFormula: 'P = (1/T) ∫ v(t)·i(t) dt   (+Import if P > 0,  -Export if P < 0)',
    materials: 'Manganin current shunts, 24-bit metrology ASIC, polycarbonate IP54 case, Wi-SUN 920 MHz RF module',
    typicalRatings: '100/200 V 1φ3W, 60–120 A max, Class 1.0 accuracy, 15/30-min interval logs + HEMS Route-B',
    globalEquivalents: {
      jp: 'TEPCO/OCCTO 1φ3W smart meter with Wi-SUN Route-B HEMS telemetry',
      us: 'Itron / Landis+Gyr ANSI C12.20 Form 2S bidirectional AMI meter',
      eu: 'IEC 62053 / DLMS-COSEM 3-phase smart meter with P1 HAN port',
    },
    withoutItConsequence:
      'Legacy spinning-disc meters either penalize solar/V2G exports as consumption or block prosumers from time-varying V2G tariffs.',
    v2gImpact: 'critical',
    v2gNotes:
      'Essential prerequisite for V2G arbitrage, balcony-solar net metering, and real-time overvoltage alarms.',
    relatedIds: ['main_service_breaker', 'balcony_solar_v2g_wallbox', 'ct_pt_pmu', 'pole_transformer_50kva'],
    animationId: 'smart_bidirectional_meter',
  },
  {
    id: 'main_service_breaker',
    section: '§8.2',
    chapter: 8,
    name: 'Main Service Ampere Limiter & MCCB (40–100 A)',
    shortName: 'Main Breaker',
    category: 'protection',
    voltageTier: '200V',
    zoomLevel: 4,
    mapFocus: { x: 598, y: 579, zoom: 4 },
    summary:
      'Service entrance master disconnect protecting the home drop cable and enforcing contracted ampere capacity (typically 30–60 A in Japan).',
    howItWorks:
      'Connected immediately downstream of the smart meter on the L1–N–L2 three-wire feed, a molded-case circuit breaker combines thermal overload protection with a 10 kA magnetic short-circuit trip. In Japan, residential tariffs traditionally cap this main limiter at 30–60 A—requiring smart load shedding for 7 kW V2G + induction cooking.',
    physicsFormula: 'P_max_contract = 200 V · I_main   (e.g., 50 A × 200 V = 10.0 kVA max)',
    materials: 'Glass-reinforced thermoset housing, AgW contact tips, de-ion steel arc chute plates, Cu terminals',
    typicalRatings: '100/200 V 1φ3W, 30 A / 50 A / 60 A / 100 A frame, 10 kA Icu breaking',
    globalEquivalents: {
      jp: 'JIS C 8201-2-1 Service Ampere Breaker / Contract Limiter (30–60 A)',
      us: 'NEC 100 A / 200 A main panelboard MCCB (240 V split-phase)',
      eu: '63 A main isolator + DNO 80–100 A service fuse / Linky 3–36 kVA',
    },
    withoutItConsequence:
      'Simultaneous AC, induction cooking, and EV charging melts the aerial service drop and starts wall-entry fires.',
    v2gImpact: 'high',
    v2gNotes:
      'Japanese 30–50 A contract limits force V2G wallboxes to use dynamic CT load-management—or panel service upgrades to 100 A.',
    relatedIds: ['bidirectional_smart_meter', 'rccb_gfci_breaker', 'type_bcd_mcbs', 'hrc_cartridge_fuse'],
  },
  {
    id: 'rccb_gfci_breaker',
    section: '§8.3',
    chapter: 8,
    name: 'RCCB / GFCI Residual-Current Earth-Leakage Breaker',
    shortName: 'RCCB / GFCI',
    category: 'protection',
    voltageTier: '200V',
    zoomLevel: 4,
    mapFocus: { x: 600, y: 580, zoom: 4 },
    summary:
      'Toroidal zero-sequence sensor tripping in <30 ms if >30 mA leaks through a person or wet appliance to ground, preventing electrocution.',
    howItWorks:
      'All live wires (L1, L2, N) pass through a single high-permeability toroidal core. Normally vector sum I_L1 + I_L2 + I_N = 0. If even 30 mA diverts through a human body to the floor/earth rod, net flux unbalance induces current in a secondary pickup coil, snapping the breaker open in 15–30 ms before cardiac arrest.',
    physicsFormula: '|I_L1 + I_L2 + I_N| = I_Δ ≥ 30 mA  ⇒  t_trip ≤ 30 ms  (Type B detects DC leak)',
    materials: 'Nanocrystalline/permalloy zero-sequence toroid, polarized permanent-magnet trip relay, test resistor',
    typicalRatings: '30 mA life-safety sensitivity (15–30 ms), 100 mA fire-protection; Type A (AC+pulsed) or Type B (EV DC)',
    globalEquivalents: {
      jp: 'JIS C 8201-2-2 ELB / ELCB (mandatory 30 mA main earth-leakage breaker)',
      us: 'UL 943 GFCI (5 mA receptacle/breaker in wet zones, 20 mA EVSE CCID)',
      eu: 'IEC 61008/61009 Type A / Type B RCCB / RCBO (30 mA)',
    },
    withoutItConsequence:
      'Touching a faulted washing machine chassis or wet V2G cable delivers lethal 100–200 mA shock without ever tripping a 20 A MCB.',
    v2gImpact: 'critical',
    v2gNotes:
      'V2G DC-DC faults can leak smooth DC current that saturates legacy Type-AC toroids; Type B or 6 mA DC-RDC-DD detection is mandatory.',
    relatedIds: ['main_service_breaker', 'afci_breaker', 'copper_wiring_earth_rod', 'balcony_solar_v2g_wallbox'],
    animationId: 'rccb_gfci',
  },
  {
    id: 'afci_breaker',
    section: '§8.4',
    chapter: 8,
    name: 'AFCI Arc-Fault Circuit Interrupter',
    shortName: 'AFCI Breaker',
    category: 'protection',
    voltageTier: '100V',
    zoomLevel: 4,
    mapFocus: { x: 602, y: 580, zoom: 4 },
    summary:
      'DSP waveform analyzer detecting high-frequency 100 kHz–10 MHz RF sputtering signatures from loose/damaged cords that stay below 20 A.',
    howItWorks:
      'A pinched lamp cord or corroded loose outlet terminal creates a glowing series arc at only 3–8 A—invisible to thermal/magnetic MCBs and un-leaked to earth so RCCBs miss it too. An AFCI continuously runs FFT/time-domain analysis for zero-crossing flat-shoulders and broadband RF arc noise, tripping before wood framing ignites.',
    physicsFormula: 'V_arc ≈ 20–40 V + broadband RF noise (f > 100 kHz)  at  I_fault < I_MCB',
    materials: 'High-speed current sensor, microcontroller DSP + arc signature classifier, thermal-magnetic trip actuator',
    typicalRatings: '100/120/230 V, 15–20 A branch rating, detects parallel (>75 A) & series (>5 A) arcs in <0.5 s',
    globalEquivalents: {
      jp: 'Seismic-trip + tracking-arc fire-prevention branch breakers (wooden homes)',
      us: 'NEC 210.12 Combination AFCI (UL 1699, mandatory in bedrooms/living rooms)',
      eu: 'IEC 62606 AFDD (Arc Fault Detection Device, required in high-fire-risk timber)',
    },
    withoutItConsequence:
      'Series arcs in aging 1980s wooden walls char insulation at 1,500 °C for hours without tripping standard 20 A MCBs, causing electrical fires.',
    v2gImpact: 'moderate',
    v2gNotes:
      'Older wooden homes adding plug-in balcony solar or high-duty EV cords benefit hugely from AFCI detection at loose wall receptacles.',
    relatedIds: ['rccb_gfci_breaker', 'type_bcd_mcbs', 'copper_wiring_earth_rod', 'balcony_solar_v2g_wallbox'],
  },
  {
    id: 'type_bcd_mcbs',
    section: '§8.5',
    chapter: 8,
    name: 'DIN-Rail Branch MCBs (Type B / Type C / Type D Curves)',
    shortName: 'Type B/C/D MCBs',
    category: 'protection',
    voltageTier: '100V',
    zoomLevel: 4,
    mapFocus: { x: 604, y: 581, zoom: 4 },
    summary:
      'Dual thermal-magnetic branch breakers guarding individual 15–40 A circuits with calibrated magnetic trip thresholds (3–5×, 5–10×, 10–20×).',
    howItWorks:
      'Two mechanisms share one trip bar: a slow bimetallic strip bends under sustained 1.13–1.45× overloads (protecting wire insulation), while an electromagnetic solenoid coil snaps contacts open in <10 ms on dead shorts. Curve Type B (3–5× I_n) suits heaters/lighting, Type C (5–10×) suits induction cooktops/EVSE, and Type D (10–20×) rides through motor/transformer inrush.',
    physicsFormula: 't_thermal ∝ 1 / (I² - I_n²)   |   I_mag_trip:  B=3–5×, C=5–10×, D=10–20× I_n',
    materials: 'Brass-Invar bimetallic strip, Cu solenoid coil, silver-graphite contacts, flame-retardant PA66 housing',
    typicalRatings: '100/200 V, 15 A / 20 A / 30 A / 40 A, 6–10 kA Icn, DIN-rail / plug-in busbar',
    globalEquivalents: {
      jp: 'Panasonic / Kawamura 2P1E (100 V) & 2P2E (200 V) branch MCBs',
      us: 'Square D / Eaton / Siemens 15–50 A thermal-magnetic branch breakers',
      eu: 'IEC 60898-1 Type B / C / D 16 A–40 A DIN-rail miniature circuit breakers',
    },
    withoutItConsequence:
      'A shorted toaster cord or overloaded branch wire heats copper past PVC melt limits (160 °C), igniting interior walls.',
    v2gImpact: 'critical',
    v2gNotes:
      'A 20 A branch MCB CANNOT see downstream balcony solar current (I_wire = I_mcb + I_solar), creating silent wire overload ("breaker blindness")!',
    relatedIds: ['main_service_breaker', 'rccb_gfci_breaker', 'balcony_solar_v2g_wallbox', 'copper_wiring_earth_rod'],
    animationId: 'mcb_trip',
  },
  {
    id: 'copper_wiring_earth_rod',
    section: '§8.6',
    chapter: 8,
    name: 'Color-Coded L1/L2/N/PE Copper Wiring & Earth Rod',
    shortName: 'Cu Wire & Earth',
    category: 'wire_insulator',
    voltageTier: '100V',
    zoomLevel: 4,
    mapFocus: { x: 606, y: 583, zoom: 4 },
    summary:
      'Flat VVF PVC-sheathed copper branch cables (2.0 mm / 5.5 mm²) paired with a driven copper-clad earth rod anchoring safety fault paths.',
    howItWorks:
      'Japanese homes use 2.0 mm solid copper VVF cable (20–23 A ampacity) for 100 V outlets and 2.6 mm / 5.5 mm² for 200 V induction/EVSE runs, color-coded L1 (Black), L2 (Red), Neutral (White), and Protective Earth (Green). A 1.5 m copper-clad steel rod driven into moist soil holds ground impedance below 100 Ω (Class D) so RCCBs trip reliably.',
    physicsFormula: 'ΔT_wire ∝ I² · R_Cu(L, A)   |   V_touch = I_fault · R_earth < 50 V safe limit',
    materials: 'ETP electrolytic tough-pitch copper (100% IACS), PVC/XLPE jacket, copper-bonded steel earth rod',
    typicalRatings: 'VVF 2.0 mm (20 A), 2.6 mm (26 A), 5.5 mm² (42 A); Class D earth ≤100 Ω (≤10 Ω with RCCB)',
    globalEquivalents: {
      jp: 'JIS VVF 600V flat cable (Blk L1 / Wht N / Red L2 / Grn E) + Class D/C earth rod',
      us: 'NM-B Romex 12/2 & 6/3 Cu (Blk/Red hot, Wht N, Bare/Grn Ground) + 8 ft rod',
      eu: 'NYM-J / Twin & Earth (Brn L, Blu N, Grn-Yel PE) TT/TN-C-S earthing',
    },
    withoutItConsequence:
      'Ungrounded metal chassis float at lethal 100 V during insulation wear; undersized copper melts when balcony solar + load exceed 20 A.',
    v2gImpact: 'critical',
    v2gNotes:
      '7 kW V2G needs dedicated 5.5–8 mm² Cu circuit; shared 2.0 mm VVF overheats immediately under balcony-solar breaker blindness.',
    relatedIds: ['type_bcd_mcbs', 'rccb_gfci_breaker', 'balcony_solar_v2g_wallbox', 'induction_cooktop_inverter'],
  },
  {
    id: 'induction_cooktop_inverter',
    section: '§8.7',
    chapter: 8,
    name: '3 kW Induction Cooktop (200 V Resonant LC Inverter)',
    shortName: '3 kW Induction',
    category: 'residential_load',
    voltageTier: '200V',
    zoomLevel: 5,
    mapFocus: { x: 598, y: 580, zoom: 5 },
    summary:
      '200 V split-phase resonant inverter converting 50 Hz AC into 25 kHz magnetic flux that heats ferromagnetic cookware directly via eddy currents.',
    howItWorks:
      '200 V 50 Hz AC rectifies via a diode bridge into 280 V DC, smoothed by a film link capacitor. Half-bridge IGBTs switch at 20–30 kHz across a flat spiral Litz-wire work coil and resonant capacitor. Alternating flux penetrates the pan’s ferromagnetic base (skin depth δ ≈ 0.1 mm), generating intense I²R eddy currents & hysteresis heat at ~88% efficiency.',
    physicsFormula: 'P_eddy ∝ (f_sw · B_max)² · d_skin / ρ   (f_sw = 25 kHz, 200 V × 15 A = 3.0 kW)',
    materials: 'Ferrite flux-concentrator bars, stranded Litz Cu coil, 650 V Trench IGBTs, Schott Ceran glass-ceramic plate',
    typicalRatings: '200 V 1φ 15 A (3.0 kW max, 20 A/30 A dedicated Type-C MCB), PFC > 0.96, 20–35 kHz variable freq',
    globalEquivalents: {
      jp: 'Panasonic / Hitachi 200 V 3.0 kW IH Cooking Heater (standard modern kitchen)',
      us: '240 V 30–50 A induction range / cooktop (NEC 210.19)',
      eu: '230 V / 400 V 2-phase 3.7–7.4 kW induction hob',
    },
    withoutItConsequence:
      'Replacing electric induction with gas loses 88% point-of-use efficiency and prevents full home electrification.',
    v2gImpact: 'high',
    v2gNotes:
      'Dinner cooking (18:00–19:30) creates sharp 3 kW spikes that coincide with EV arrivals; V2G vehicle-to-home buffering avoids main 50 A breaker trips.',
    relatedIds: ['type_bcd_mcbs', 'copper_wiring_earth_rod', 'harmonic_lc_trap_filter', 'balcony_solar_v2g_wallbox'],
    animationId: 'induction_cooktop',
  },
  {
    id: 'balcony_solar_v2g_wallbox',
    section: '§8.8',
    chapter: 8,
    name: 'Plug-In Balcony Solar Microinverter & 7 kW V2G Wallbox',
    shortName: 'Balcony PV & V2G',
    category: 'der_v2g',
    voltageTier: '200V',
    zoomLevel: 5,
    mapFocus: { x: 603, y: 581, zoom: 5 },
    summary:
      'Socket-level distributed energy resources: 800 W plug-in microinverter (prone to breaker blindness) and 7 kW bidirectional V2G charger.',
    howItWorks:
      'A balcony microinverter plugs into an existing 100 V branch socket and injects 8 A upstream—meaning downstream sockets can pull I_mcb + I_solar = 18 + 8 = 26 A without tripping a 20 A panel MCB! By contrast, a dedicated 200 V / 35 A bidirectional SiC V2G wallbox links directly to the main busbar, providing 7 kW of dispatchable peak shaving, 150 ms FFR, and smart Volt-VAR voltage control.',
    physicsFormula: 'I_wire = I_mcb + I_balcony_PV   (26 A > 20 A wire limit while I_mcb = 18 A never trips!)',
    materials: 'SiC MOSFET bidirectional DC-AC/DC-DC stages, CHAdeMO/NACS V2G cable, anti-islanding relay, CT clamp',
    typicalRatings: 'Balcony PV: 600–800 W (100 V); V2G Wallbox: 6.0–7.4 kW @ 200 V 35 A, 150 ms FFR, Q(V) Volt-VAR',
    globalEquivalents: {
      jp: 'Dedicated 200 V CHAdeMO V2H/V2G (Nichicon) + emerging 600–800 W plug-in PV',
      us: '240 V 48 A–80 A bidirectional EVSE (Ford/GM/Tesla V2H, IEEE 1547) + Utah plug-in PV',
      eu: '800 W Balkonkraftwerk (VDE 0100-551) + ISO 15118-20 11 kW 3φ V2G wallbox',
    },
    withoutItConsequence:
      'EVs become pure one-way evening peak loads that overheat 50 kVA pole cans instead of grid-stabilizing virtual power plants.',
    v2gImpact: 'critical',
    v2gNotes:
      'Centerpiece of Tab 4: smart Volt-VAR cuts feeder overvoltage, while dedicated circuits prevent balcony-solar wire fires.',
    relatedIds: ['bidirectional_smart_meter', 'type_bcd_mcbs', 'anti_islanding_relay', 'pole_transformer_50kva'],
    animationId: 'balcony_solar_overload',
  },
];

export const COMPONENT_BY_ID: Record<string, GridComponentSpec> = Object.fromEntries(
  COMPONENT_CATALOG.map((c) => [c.id, c])
);
