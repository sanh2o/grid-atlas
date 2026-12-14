import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle, Zap, Activity } from 'lucide-react';
import type { AnimationId, VoltageTier } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

export type AnimationCategory =
  | 'protection'
  | 'reactive_power'
  | 'hvdc_inertia'
  | 'wires_insulators'
  | 'home_v2g';

export interface AnimationMeta {
  id: AnimationId;
  title: string;
  shortTitle: string;
  category: AnimationCategory;
  categoryLabel: string;
  componentId: string;
  sectionRef: string;
  voltageTier: VoltageTier;
  withLabel: string;
  withoutLabel: string;
  withExplanation: string;
  withoutExplanation: string;
  formula: string;
  withTelemetry: { label: string; value: string; status: 'safe' | 'warn' | 'danger' }[];
  withoutTelemetry: { label: string; value: string; status: 'safe' | 'warn' | 'danger' }[];
}

export const ANIMATION_METADATA: Record<AnimationId, AnimationMeta> = {
  mcb_trip: {
    id: 'mcb_trip',
    title: 'Type B/C/D MCB Thermal-Magnetic Trip',
    shortTitle: 'MCB Trip',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'type_bcd_mcbs',
    sectionRef: '§8.5',
    voltageTier: '100V',
    withLabel: 'With Type-C 20 A MCB',
    withoutLabel: 'Without MCB (Direct Wire)',
    withExplanation:
      'Solenoid coil detects 65 A short-circuit and snaps the toggle arm open in 12 ms—isolating fault before copper heats.',
    withoutExplanation:
      'Fault current surges to 1,200 A unchecked; I²R Joule heating melts PVC insulation at 420 °C and ignites wall framing.',
    formula: 'I_mag_trip = 5–10 × I_n (Type C)  |  t_clear ≤ 12 ms',
    withTelemetry: [
      { label: 'Circuit Current', value: '0.0 A (Tripped)', status: 'safe' },
      { label: 'Cu Wire Temp', value: '38 °C', status: 'safe' },
      { label: 'Trip Time', value: '12 ms', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Fault Current', value: '1,240 A', status: 'danger' },
      { label: 'Cu Wire Temp', value: '420 °C 🔥', status: 'danger' },
      { label: 'Breaker Status', value: 'BYPASSED', status: 'danger' },
    ],
  },
  dropout_fuse: {
    id: 'dropout_fuse',
    title: '6.6 kV Dropout Expulsion Fuse Cutout',
    shortTitle: 'Dropout Fuse',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'dropout_expulsion_fuse',
    sectionRef: '§6.1',
    voltageTier: '6.6kV',
    withLabel: 'With Dropout Fuse Cutout',
    withoutLabel: 'Without Fuse (Solid Link)',
    withExplanation:
      'Silver-tin element melts on 4.2 kA fault; boric-acid gas blast quenches the arc and hinges the tube visibly upside-down.',
    withoutExplanation:
      'Sustained 4.2 kA fault boils mineral oil inside the 50 kVA pole transformer until the tank ruptures and drops the 6.6 kV trunk.',
    formula: '∫ i² dt ≥ I²t_melt  ⇒  v_gas > 300 m/s arc blast',
    withTelemetry: [
      { label: 'Clearing Time', value: '18 ms', status: 'safe' },
      { label: '50 kVA Tank Temp', value: '68 °C', status: 'safe' },
      { label: 'Visual Flag', value: 'DROPPED OPEN', status: 'warn' },
    ],
    withoutTelemetry: [
      { label: 'Fault Arc', value: '4.2 kA', status: 'danger' },
      { label: 'Oil Pressure', value: 'RUPTURE', status: 'danger' },
      { label: 'Feeder Impact', value: 'OUTAGE', status: 'danger' },
    ],
  },
  rccb_gfci: {
    id: 'rccb_gfci',
    title: 'RCCB / GFCI Toroidal Earth-Leakage Trip',
    shortTitle: 'RCCB / GFCI',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'rccb_gfci_breaker',
    sectionRef: '§8.3',
    voltageTier: '200V',
    withLabel: 'With 30 mA RCCB',
    withoutLabel: 'Without RCCB (MCB Only)',
    withExplanation:
      'Differential toroid senses I_L ≠ I_N at 30 mA leakage and snaps contacts open in 22 ms—well under the lethal cardiac threshold.',
    withoutExplanation:
      '180 mA leaks through a person to the earth rod; a 20 A MCB sees only 15.2 A total and NEVER trips—causing fatal shock.',
    formula: '|I_L1 + I_N| = I_Δ ≥ 30 mA  ⇒  t_trip ≤ 30 ms',
    withTelemetry: [
      { label: 'Leakage Flux', value: '30 mA → 0 mA', status: 'safe' },
      { label: 'Trip Speed', value: '22 ms', status: 'safe' },
      { label: 'Body Energy', value: 'Safe (<5 mJ)', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Body Current', value: '180 mA', status: 'danger' },
      { label: '20 A MCB Sees', value: '15.2 A (Blind)', status: 'danger' },
      { label: 'Hazard', value: 'LETHAL SHOCK', status: 'danger' },
    ],
  },
  shunt_capacitor: {
    id: 'shunt_capacitor',
    title: 'Substation Shunt Capacitor Peak VAR Boost',
    shortTitle: 'Shunt Cap VAR',
    category: 'reactive_power',
    categoryLabel: 'Reactive & Voltage',
    componentId: 'shunt_capacitor_bank',
    sectionRef: '§4.6',
    voltageTier: '66kV',
    withLabel: 'With Shunt Capacitor (+18 MVAR)',
    withoutLabel: 'Without Cap Bank (Lagging PF)',
    withExplanation:
      'Leading capacitor current cancels lagging motor VARs locally, pulling current back in phase with voltage and lifting bus to 0.99 pu.',
    withoutExplanation:
      'Heavy lagging induction current (PF 0.78) swells line amps by 28%, dragging 66 kV bus voltage down to 0.91 pu brownout.',
    formula: 'Q_cap = 3·ω·C·V_ph²  ⇒  PF: 0.78 → 0.98',
    withTelemetry: [
      { label: 'Bus Voltage', value: '0.99 pu (65.4 kV)', status: 'safe' },
      { label: 'Power Factor', value: '0.98 lag', status: 'safe' },
      { label: 'Line I²R Loss', value: 'Baseline (1.0×)', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Bus Voltage', value: '0.91 pu (Sag)', status: 'danger' },
      { label: 'Power Factor', value: '0.78 lag', status: 'warn' },
      { label: 'Line I²R Loss', value: '+64% Heat', status: 'danger' },
    ],
  },
  shunt_reactor: {
    id: 'shunt_reactor',
    title: 'Shunt Reactor Ferranti Overvoltage Suppression',
    shortTitle: 'Shunt Reactor',
    category: 'reactive_power',
    categoryLabel: 'Reactive & Voltage',
    componentId: 'shunt_reactor_ferranti',
    sectionRef: '§4.5',
    voltageTier: '275kV',
    withLabel: 'With Shunt Reactor (-90 MVAR)',
    withoutLabel: 'Without Reactor (Ferranti Rise)',
    withExplanation:
      'Gapped-core inductor absorbs nighttime XLPE cable charging VARs, holding Tokyo 275 kV receiving end flat at 1.01 pu.',
    withoutExplanation:
      'Light-load cable capacitance pushes receiving-end voltage up to 1.14 pu (313 kV), over-exciting transformers & arresters.',
    formula: 'ΔV_Ferranti ≈ -½ ω² L C l² V  |  Q_L = V²/(ωL)',
    withTelemetry: [
      { label: 'Receiving V', value: '1.01 pu (278 kV)', status: 'safe' },
      { label: 'Net Charging Q', value: '+4 MVAR', status: 'safe' },
      { label: 'Core Margin', value: 'Nominal', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Receiving V', value: '1.14 pu (313 kV)', status: 'danger' },
      { label: 'Cable Charging', value: '+94 MVAR', status: 'warn' },
      { label: 'Dielectric Stress', value: 'OVER-EXCITED', status: 'danger' },
    ],
  },
  surge_arrester: {
    id: 'surge_arrester',
    title: 'ZnO MOV Lightning Surge Clamping',
    shortTitle: 'MOV Arrester',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'mov_surge_arrester',
    sectionRef: '§6.3',
    voltageTier: '66kV',
    withLabel: 'With ZnO MOV Arrester',
    withoutLabel: 'Without Surge Arrester',
    withExplanation:
      'Non-linear ZnO grains drop resistance by 10⁸× during a 380 kV lightning wave, shunting 18 kA to earth and clamping bushing voltage.',
    withoutExplanation:
      'Traveling lightning wave doubles upon reflecting off the transformer terminal, punching through oil-paper insulation.',
    formula: 'I = k · V^α  (α ≈ 35)  |  V_reflected = 2 · V_surge',
    withTelemetry: [
      { label: 'Clamped Bus V', value: '158 kV (Safe < BIL)', status: 'safe' },
      { label: 'Earth Shunt I', value: '18.4 kA (8/20 µs)', status: 'warn' },
      { label: 'Transformer BIL', value: 'PROTECTED', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Reflected Peak', value: '620 kV (> BIL)', status: 'danger' },
      { label: 'Earth Shunt I', value: '0 A (Blocked)', status: 'danger' },
      { label: 'Bushing Status', value: 'FLASHOVER', status: 'danger' },
    ],
  },
  oltc_transformer: {
    id: 'oltc_transformer',
    title: '275/66 kV OLTC Autotransformer Tap Stepping',
    shortTitle: 'OLTC Tap Changer',
    category: 'reactive_power',
    categoryLabel: 'Reactive & Voltage',
    componentId: 'oltc_autotransformer',
    sectionRef: '§4.1',
    voltageTier: '275kV',
    withLabel: 'With Active OLTC (±16 Taps)',
    withoutLabel: 'Without OLTC (Fixed Tap)',
    withExplanation:
      'Vacuum diverter bridges adjacent taps via transition resistors without dropping load, holding 66 kV output rock-steady at 1.00 pu.',
    withoutExplanation:
      'Midday solar reverse-flow + primary swell pushes fixed-ratio street feeders past +7.8% statutory overvoltage.',
    formula: 'V₂ = V₁ · N_c / (N_s(tap) + N_c)  (0.625%/step)',
    withTelemetry: [
      { label: 'Tap Position', value: 'Tap #5 (-3.1%)', status: 'safe' },
      { label: '66 kV Bus', value: '1.00 pu (66.0 kV)', status: 'safe' },
      { label: 'Load Interrupt', value: '0 ms (Seamless)', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Tap Position', value: 'Locked #0', status: 'warn' },
      { label: '66 kV Bus', value: '1.08 pu (+7.8%)', status: 'danger' },
      { label: 'Inverter Trips', value: 'OVERVOLTAGE', status: 'danger' },
    ],
  },
  hvdc_converter: {
    id: 'hvdc_converter',
    title: 'Shin-Shinano 50 ↔ 60 Hz HVDC Converter Link',
    shortTitle: '50/60 Hz HVDC',
    category: 'hvdc_inertia',
    categoryLabel: 'HVDC & Inertia',
    componentId: 'hvdc_valve_hall',
    sectionRef: '§3.1',
    voltageTier: 'HVDC',
    withLabel: 'With Back-to-Back HVDC',
    withoutLabel: 'Direct AC Tie (50 vs 60 Hz)',
    withExplanation:
      '50 Hz East Japan rectifies to smooth ±250 kV DC, decoupling phase/frequency completely so MMC valves synthesize clean 60.00 Hz West power.',
    withoutExplanation:
      'Connecting 50 Hz and 60 Hz AC directly creates a 10 Hz rotating phase-slip beat—tripping breakers in <80 ms on violent power swings.',
    formula: 'P_dc = V_dc · I_dc   (f_East = 50 Hz ⊥ f_West = 60 Hz)',
    withTelemetry: [
      { label: 'DC Link Bus', value: '±250 kV DC', status: 'safe' },
      { label: 'East / West Freq', value: '50.0 / 60.0 Hz', status: 'safe' },
      { label: 'Transfer Power', value: '2,100 MW Smooth', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Beat Frequency', value: '10.0 Hz Slip', status: 'danger' },
      { label: 'Peak Torque', value: '8.5× Rated', status: 'danger' },
      { label: 'Tie Breaker', value: 'OUT-OF-STEP TRIP', status: 'danger' },
    ],
  },
  insulator_flashover: {
    id: 'insulator_flashover',
    title: 'Coastal Typhoon Salt-Spray Insulator Flashover',
    shortTitle: 'Insulator Flashover',
    category: 'wires_insulators',
    categoryLabel: 'Wires & Insulators',
    componentId: 'porcelain_insulator',
    sectionRef: '§7.4',
    voltageTier: '6.6kV',
    withLabel: 'Hydrophobic Silicone / Clean Creepage',
    withoutLabel: 'Polluted Salt-Film Flashover',
    withExplanation:
      'Long-creepage hydrophobic silicone sheds bead salty typhoon mist into discrete droplets, keeping leakage below 8 mA.',
    withoutExplanation:
      'Continuous wet salt film forms dry-band hot spots that ionize into a blinding 275/6.6 kV arc across the grounded steel crossarm.',
    formula: 'L_creep ≥ ESDD · V_LL  |  θ_silicone > 100° vs θ_wet_salt < 25°',
    withTelemetry: [
      { label: 'Leakage Current', value: '6.4 mA (Dry)', status: 'safe' },
      { label: 'Contact Angle', value: '108° (Beads)', status: 'safe' },
      { label: 'Tower Clearance', value: 'INTACT', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Leakage Current', value: '480 mA → Arc', status: 'danger' },
      { label: 'Surface Film', value: 'Continuous Salt', status: 'danger' },
      { label: 'Line Status', value: 'PHASE-TO-GROUND', status: 'danger' },
    ],
  },
  synchronous_inertia: {
    id: 'synchronous_inertia',
    title: 'Synchronous Condenser Flywheel vs 100% Inverter Trip',
    shortTitle: 'Sync Inertia',
    category: 'hvdc_inertia',
    categoryLabel: 'HVDC & Inertia',
    componentId: 'synchronous_condenser',
    sectionRef: '§4.7',
    voltageTier: '275kV',
    withLabel: 'With Synchronous Inertia (H = 5.5 s)',
    withoutLabel: 'Without Inertia (0% Sync Machine)',
    withExplanation:
      '150-ton steel rotor releases ½Jω² kinetic energy instantaneously on a 2 GW trip, slowing ROCOF to -0.28 Hz/s so FFR saves nadir at 49.4 Hz.',
    withoutExplanation:
      'Zero spinning mass lets a 2 GW loss plunge grid frequency at -2.4 Hz/s, breaching the 47.5 Hz turbine lockout threshold in 1.1 seconds!',
    formula: '2H · (df/f₀)/dt = (P_m - P_e)/S_base  (E_kin = ½Jω²)',
    withTelemetry: [
      { label: 'ROCOF', value: '-0.28 Hz/s', status: 'safe' },
      { label: 'Freq Nadir', value: '49.42 Hz', status: 'safe' },
      { label: 'Grid State', value: 'RIDE-THROUGH OK', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'ROCOF', value: '-2.40 Hz/s', status: 'danger' },
      { label: 'Freq Nadir', value: '47.30 Hz (<47.5)', status: 'danger' },
      { label: 'Grid State', value: 'BLACKOUT LOCKOUT', status: 'danger' },
    ],
  },
  auto_recloser: {
    id: 'auto_recloser',
    title: '6.6 kV Directional Auto-Recloser (Transient Branch Fault)',
    shortTitle: 'Auto-Recloser',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'directional_auto_recloser',
    sectionRef: '§5.4',
    voltageTier: '6.6kV',
    withLabel: 'With Auto-Recloser (45 ms + 0.5 s)',
    withoutLabel: 'Without Recloser (Permanent Fuse)',
    withExplanation:
      'Opens in 45 ms so the fallen tree branch clears, pauses 0.5 s dead-time, and recloses smoothly—saving 420 homes from an outage.',
    withoutExplanation:
      'A temporary 0.2-second twig arc blows a sacrificial fuse permanently, plunging 420 homes into a 2.5-hour blackout awaiting a truck.',
    formula: '80% Overhead Faults Transient: Trip(45ms) → Dead(500ms) → Restore',
    withTelemetry: [
      { label: 'Outage Blink', value: '0.54 sec', status: 'safe' },
      { label: 'Homes Dark', value: '0 (Restored)', status: 'safe' },
      { label: 'Reclose Shot', value: '1st Shot OK', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Outage Duration', value: '2.5 Hours', status: 'danger' },
      { label: 'Homes Dark', value: '420 Homes', status: 'danger' },
      { label: 'Dispatch', value: 'TRUCK ROLL REQ.', status: 'warn' },
    ],
  },
  anti_islanding: {
    id: 'anti_islanding',
    title: 'Anti-Islanding Inverter Relay (Crew Safety)',
    shortTitle: 'Anti-Islanding',
    category: 'protection',
    categoryLabel: 'Protection & Relays',
    componentId: 'anti_islanding_relay',
    sectionRef: '§6.6',
    voltageTier: '6.6kV',
    withLabel: 'With Active Anti-Islanding (<200 ms)',
    withoutLabel: 'Without Anti-Islanding (Rogue Island)',
    withExplanation:
      'Active frequency shift detects the disconnected substation in 180 ms and opens inverter relays, leaving the street line safely at 0 V.',
    withoutExplanation:
      'Balanced neighborhood solar + V2G back-feeds the 50 kVA pole transformer in reverse, energizing the 6.6 kV wire onto repair crews!',
    formula: 'Δf_island = f₀(1 - √(P_gen/P_load)) + K_SMS·sin θ  →  Trip < 200 ms',
    withTelemetry: [
      { label: 'Inverter Trip', value: '180 ms', status: 'safe' },
      { label: '6.6 kV Line V', value: '0 V (De-energized)', status: 'safe' },
      { label: 'Line Crew', value: 'SAFE TO WORK', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Back-Feed 6.6 kV', value: '6,480 V LIVE!', status: 'danger' },
      { label: 'Island Freq', value: '50.02 Hz (Masked)', status: 'danger' },
      { label: 'Line Crew', value: 'ELECTROCUTION', status: 'danger' },
    ],
  },
  harmonic_filter: {
    id: 'harmonic_filter',
    title: 'Tuned 5th / 7th Harmonic LC Trap Filter',
    shortTitle: 'Harmonic Filter',
    category: 'reactive_power',
    categoryLabel: 'Reactive & Voltage',
    componentId: 'harmonic_lc_trap_filter',
    sectionRef: '§6.8',
    voltageTier: '66kV',
    withLabel: 'With 250 / 350 Hz LC Trap',
    withoutLabel: 'Without Filter (14% THD)',
    withExplanation:
      'Series-resonant LC shunts sink 5th (250 Hz) & 7th (350 Hz) rectifier currents locally, restoring a clean 2.1% THD 50 Hz voltage sine.',
    withoutExplanation:
      'Distorted non-linear rectifier spikes flatten voltage peaks (14.2% THD), overheating substation transformers & tripping relay boards.',
    formula: 'Z_trap(f_h) = R_min  at  f_h = 1/(2π√(LC)) ∈ {250, 350 Hz}',
    withTelemetry: [
      { label: 'Voltage THD', value: '2.1% (<5% IEEE)', status: 'safe' },
      { label: '5th/7th Sunk', value: '91% Shunted', status: 'safe' },
      { label: 'Tx Eddy Loss', value: 'Nominal', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Voltage THD', value: '14.2% Distorted', status: 'danger' },
      { label: 'Neutral Ripple', value: '3.4× Rated', status: 'danger' },
      { label: 'Tx Core Temp', value: '+28 °C Hot', status: 'warn' },
    ],
  },
  peterson_coil: {
    id: 'peterson_coil',
    title: 'Peterson Coil Resonant Earth-Fault Arc Extinction',
    shortTitle: 'Peterson Coil',
    category: 'reactive_power',
    categoryLabel: 'Reactive & Voltage',
    componentId: 'peterson_coil',
    sectionRef: '§6.4',
    voltageTier: '66kV',
    withLabel: 'With Tuned Peterson Coil (L = 1/3ω²C₀)',
    withoutLabel: 'Without Coil (Capacitive Arc)',
    withExplanation:
      'Neutral reactor injects equal-and-opposite inductive current to cancel cable capacitance at the fault—quenching the ground arc with zero outage.',
    withoutExplanation:
      '68 A of capacitive charging current feeds a restriking intermittent arc, creating 3.5× healthy-phase surges and igniting dry brush.',
    formula: 'I_res = V/(jωL) + j3ωC₀V ≈ 0 A   when   ωL = 1/(3ωC₀)',
    withTelemetry: [
      { label: 'Residual Arc I', value: '3.2 A (Extinguished)', status: 'safe' },
      { label: 'Phase Surge', value: '1.73× (Contained)', status: 'safe' },
      { label: 'Feeder Status', value: 'CONTINUOUS POWER', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Fault Arc I', value: '68 A Restriking', status: 'danger' },
      { label: 'Transient Peak', value: '3.5× Overvoltage', status: 'danger' },
      { label: 'Fire / Fault', value: '2-PHASE ESCALATION', status: 'danger' },
    ],
  },
  induction_cooktop: {
    id: 'induction_cooktop',
    title: '3 kW Induction Cooktop (25 kHz LC Inverter & Eddy Currents)',
    shortTitle: '3 kW Induction',
    category: 'home_v2g',
    categoryLabel: 'Home & V2G',
    componentId: 'induction_cooktop_inverter',
    sectionRef: '§8.7',
    voltageTier: '200V',
    withLabel: 'With 25 kHz IGBT LC Inverter',
    withoutLabel: 'Direct 50 Hz AC on Coil (No Inverter)',
    withExplanation:
      '200 V AC rectifies to 280 V DC and switches at 25 kHz through a Litz coil; shallow skin depth δ induces fierce eddy heat directly inside the pan (88% eff).',
    withoutExplanation:
      '50 Hz AC cannot induce thin-skin eddy heating inside steel pans (<12% coupling)—coil acts as a dead short blowing the 20 A breaker!',
    formula: 'P_eddy ∝ (f_sw · B)² · δ / ρ   (f_sw = 25 kHz, 200 V × 15 A = 3.0 kW)',
    withTelemetry: [
      { label: 'Switching Freq', value: '25.0 kHz IGBT', status: 'safe' },
      { label: 'Pan Heat / Eff', value: '2.64 kW (88%)', status: 'safe' },
      { label: '200 V Draw', value: '15.0 A (3.0 kW)', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Grid Freq', value: '50 Hz (No Eddy)', status: 'danger' },
      { label: 'Pan Coupling', value: '<12% (Cold Pan)', status: 'warn' },
      { label: 'Coil Current', value: 'SHORT / MCB TRIP', status: 'danger' },
    ],
  },
  balcony_solar_overload: {
    id: 'balcony_solar_overload',
    title: 'Plug-In Balcony Solar "Breaker Blindness" (I_wire = I_mcb + I_solar)',
    shortTitle: 'Breaker Blindness',
    category: 'home_v2g',
    categoryLabel: 'Home & V2G',
    componentId: 'balcony_solar_v2g_wallbox',
    sectionRef: '§8.8',
    voltageTier: '100V',
    withLabel: 'Dedicated Circuit / 16 A Interlock',
    withoutLabel: 'Shared 20 A Socket (Blind Overload)',
    withExplanation:
      'Putting balcony PV on a dedicated panel MCB or capping branch sum holds total conductor current ≤16 A—well inside the 20 A VVF wire rating.',
    withoutExplanation:
      '8 A balcony solar + 18 A grid import sum to 26 A inside the wall wire! The 20 A panel MCB only sees 18 A, NEVER trips, and wire roasts at 118 °C.',
    formula: 'I_wire = I_mcb + I_solar = 18 A + 8 A = 26 A > 20 A  (I_mcb < 20 A!)',
    withTelemetry: [
      { label: 'MCB Current', value: '8.0 A', status: 'safe' },
      { label: 'Wall Wire I', value: '16.0 A (≤ 20 A)', status: 'safe' },
      { label: 'Cable Temp', value: '41 °C', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'MCB Sees', value: '18.0 A (NO TRIP!)', status: 'warn' },
      { label: 'Wall Wire I', value: '26.0 A (+30% Over)', status: 'danger' },
      { label: 'Cable Temp', value: '118 °C 🔥', status: 'danger' },
    ],
  },
  smart_bidirectional_meter: {
    id: 'smart_bidirectional_meter',
    title: 'Bidirectional Smart Meter vs Legacy Unidirectional Disc',
    shortTitle: 'Smart Meter',
    category: 'home_v2g',
    categoryLabel: 'Home & V2G',
    componentId: 'bidirectional_smart_meter',
    sectionRef: '§8.1',
    voltageTier: '200V',
    withLabel: 'With 4-Quadrant Bidirectional Smart Meter',
    withoutLabel: 'Legacy Unidirectional Ratchet Meter',
    withExplanation:
      'Shunt + DSP metrology separates forward Import (+kWh) and green V2G/solar Export (-kWh), logging 5-min voltage for utility DERMS.',
    withoutExplanation:
      'Mechanical ratchet wheel locks reverse credit—or worse, old cyclometers add exported V2G energy onto your electric bill as consumption!',
    formula: 'E_net = ∫₊ v·i dt (Import)  −  ∫₋ v·i dt (V2G/PV Export)',
    withTelemetry: [
      { label: 'Net Flow', value: '-4.2 kW (V2G Export)', status: 'safe' },
      { label: 'Export Credit', value: '+4.2 kWh Logged', status: 'safe' },
      { label: 'Route-B HEMS', value: '204.2 V LIVE', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Net Flow', value: '4.2 kW Reverse', status: 'warn' },
      { label: 'Billing Register', value: 'BLOCKED / MISBILLED', status: 'danger' },
      { label: 'Grid Visibility', value: 'BLIND', status: 'danger' },
    ],
  },
  accc_vs_acsr_sag: {
    id: 'accc_vs_acsr_sag',
    title: 'ACCC Carbon-Core vs Legacy ACSR Thermal Sag (38 °C Heatwave)',
    shortTitle: 'ACCC vs ACSR Sag',
    category: 'wires_insulators',
    categoryLabel: 'Wires & Insulators',
    componentId: 'accc_conductor',
    sectionRef: '§7.2',
    voltageTier: '500kV',
    withLabel: 'With ACCC Carbon-Core (1,800 A)',
    withoutLabel: 'Legacy ACSR Steel-Core (1,400 A)',
    withExplanation:
      'Low-expansion carbon-fiber core (1.6 ppm/°C) holds span sag tight at 1.9 m even at 175 °C, carrying double current safely over pines.',
    withoutExplanation:
      'Steel core expands 7× faster (11.5 ppm/°C), dropping the 115 °C sagging conductor 5.9 m straight into treetops and sparking a line trip.',
    formula: 'ΔSag ∝ √(α_CTE · ΔT)   (α_C = 1.6 ppm/°C  vs  α_Fe = 11.5 ppm/°C)',
    withTelemetry: [
      { label: 'Core Temp', value: '175 °C (Rated 200)', status: 'safe' },
      { label: 'Mid-Span Sag', value: '1.9 m (7.6 m Clear)', status: 'safe' },
      { label: 'Corridor Flow', value: '100% (2× Ampacity)', status: 'safe' },
    ],
    withoutTelemetry: [
      { label: 'Core Temp', value: '115 °C (Over Limit)', status: 'danger' },
      { label: 'Mid-Span Sag', value: '5.9 m (TREE HIT!)', status: 'danger' },
      { label: 'Corridor Flow', value: 'DERATED / TRIP', status: 'danger' },
    ],
  },
};

export const ANIMATION_LIST: AnimationMeta[] = Object.values(ANIMATION_METADATA);

export interface ComponentMicroAnimProps {
  animationId: AnimationId;
  compact?: boolean;
  onSelectAnimation?: (id: AnimationId) => void;
}

// ===========================================================================
// SHARED SVG PHYSICS PRIMITIVES
// ===========================================================================

interface FlowDotsProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  phase: number;
  count?: number;
  color: string;
  radius?: number;
  reverse?: boolean;
}

const FlowDots: React.FC<FlowDotsProps> = ({
  x1,
  y1,
  x2,
  y2,
  phase,
  count = 5,
  color,
  radius = 3.8,
  reverse = false,
}) => {
  const dots = [];
  for (let i = 0; i < count; i++) {
    let t = (i / count + (reverse ? 1 - phase : phase)) % 1;
    if (t < 0) t += 1;
    const cx = x1 + (x2 - x1) * t;
    const cy = y1 + (y2 - y1) * t;
    dots.push(
      <circle
        key={i}
        cx={cx}
        cy={cy}
        r={radius}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={1}
        opacity={0.95}
      />
    );
  }
  return <g>{dots}</g>;
};

const SinePolyline: React.FC<{
  x0: number;
  y0: number;
  width: number;
  amp: number;
  cycles: number;
  phaseRad: number;
  color: string;
  strokeWidth?: number;
  harmonic5?: number;
  harmonic7?: number;
}> = ({
  x0,
  y0,
  width,
  amp,
  cycles,
  phaseRad,
  color,
  strokeWidth = 2.4,
  harmonic5 = 0,
  harmonic7 = 0,
}) => {
  const pts: string[] = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = u * cycles * Math.PI * 2 - phaseRad;
    const y =
      y0 -
      amp *
        (Math.sin(theta) +
          harmonic5 * Math.sin(5 * theta) +
          harmonic7 * Math.sin(7 * theta));
    pts.push(`${(x0 + u * width).toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <polyline
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      points={pts.join(' ')}
    />
  );
};

const NeedleDial: React.FC<{
  cx: number;
  cy: number;
  r: number;
  ratio: number; // 0..1
  label: string;
  valueText: string;
  needleColor: string;
  dangerRight?: boolean;
}> = ({ cx, cy, r, ratio, label, valueText, needleColor, dangerRight = true }) => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const angleDeg = -140 + clamped * 100; // -140 to -40 deg from +x? Wait: let's do -160 to -20
  const rad = ((-160 + clamped * 140) * Math.PI) / 180;
  const nx = cx + (r - 6) * Math.cos(rad);
  const ny = cy + (r - 6) * Math.sin(rad);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#F8F6F0" stroke="#B8B2A4" strokeWidth={1.5} />
      <path
        d={`M ${cx - r + 5} ${cy + 4} A ${r - 5} ${r - 5} 0 0 1 ${cx + r - 5} ${cy + 4}`}
        fill="none"
        stroke="#D3CEC2"
        strokeWidth={4}
      />
      {dangerRight && (
        <path
          d={`M ${cx + (r - 5) * 0.45} ${cy - (r - 5) * 0.89} A ${r - 5} ${r - 5} 0 0 1 ${cx + r - 5} ${cy + 4}`}
          fill="none"
          stroke="#EF4444"
          strokeWidth={4}
          opacity={0.75}
        />
      )}
      <line
        x1={cx}
        y1={cy}
        x2={nx}
        y2={ny}
        stroke={needleColor}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={3.5} fill="#2A343B" />
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1F272D" fontFamily="JetBrains Mono, monospace">
        {valueText}
      </text>
      <text x={cx} y={cy + r + 13} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#4C5760">
        {label}
      </text>
      {/* Keep angleDeg unused warning away */}
      <title>{`${label}: ${valueText} (${Math.round(angleDeg)}°)`}</title>
    </g>
  );
};

const ArcBolt: React.FC<{ x: number; y: number; scale?: number; phase: number; color?: string }> = ({
  x,
  y,
  scale = 1,
  phase,
  color = '#F59E0B',
}) => {
  const flicker = 0.6 + 0.4 * Math.abs(Math.sin(phase * Math.PI * 6));
  const jitter = Math.sin(phase * Math.PI * 10) * 3;
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity={flicker}>
      <polyline
        points={`0,0 ${6 + jitter},10 ${-4 - jitter},18 ${8 + jitter},28 -2,40`}
        fill="none"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={`0,0 ${6 + jitter},10 ${-4 - jitter},18 ${8 + jitter},28 -2,40`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.3}
      />
    </g>
  );
};

// ===========================================================================
// MAIN SCENE RENDERER FOR ALL 18 ANIMATIONS
// ===========================================================================

const renderPhysicsScene = (
  id: AnimationId,
  withComponent: boolean,
  phase: number
): React.ReactNode => {
  const phaseRad = phase * Math.PI * 2;
  const pulse = 0.5 + 0.5 * Math.sin(phaseRad * 2);

  switch (id) {
    // 1. MCB TRIP
    case 'mcb_trip': {
      const tripped = withComponent && phase > 0.36;
      const faultBurst = phase > 0.25 && (!withComponent || phase <= 0.36);
      const wireColor = withComponent
        ? tripped
          ? '#4C5760'
          : '#4F46E5'
        : `rgb(${Math.round(180 + 75 * pulse)}, 40, 30)`;
      return (
        <g>
          {/* Bus & Source */}
          <rect x="26" y="75" width="76" height="100" rx="8" fill="#EBE7DE" stroke="#B8B2A4" strokeWidth={1.5} />
          <text x="64" y="118" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1F272D">200 V</text>
          <text x="64" y="135" textAnchor="middle" fontSize="10" fill="#4C5760">Panel Bus</text>

          {/* Feed conductor */}
          <line x1="102" y1="115" x2="215" y2="115" stroke={wireColor} strokeWidth={5} />
          <line x1="335" y1="115" x2="495" y2="115" stroke={wireColor} strokeWidth={withComponent ? 5 : 7} />

          {!tripped && (
            <FlowDots
              x1={105}
              y1={115}
              x2={490}
              y2={115}
              phase={phase * (withComponent ? 1 : 2.5)}
              count={withComponent ? 6 : 10}
              color={withComponent ? '#4F46E5' : '#EF4444'}
              radius={withComponent ? 3.5 : 4.5}
            />
          )}

          {/* MCB housing or solid bypass */}
          {withComponent ? (
            <g>
              <rect x="215" y="72" width="120" height="86" rx="8" fill="#F8F6F0" stroke="#2A343B" strokeWidth={2} />
              <text x="275" y="90" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A6B6D">
                TYPE-C 20 A MCB
              </text>
              {/* Solenoid coil */}
              <path
                d="M 228 115 q 5 -10 10 0 q 5 10 10 0 q 5 -10 10 0 q 5 10 10 0"
                fill="none"
                stroke="#B58129"
                strokeWidth={2.5}
              />
              {/* Hinged breaker arm */}
              <line
                x1="274"
                y1="115"
                x2={tripped ? 316 : 322}
                y2={tripped ? 88 : 115}
                stroke={tripped ? '#C0553A' : '#1F272D'}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <circle cx="274" cy="115" r="4" fill="#1F272D" />
              <circle cx="322" cy="115" r="4" fill="#1F272D" />
              <rect
                x="248"
                y="134"
                width="56"
                height="18"
                rx="4"
                fill={tripped ? '#C0553A' : '#4B7957'}
              />
              <text x="276" y="146" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
                {tripped ? 'TRIPPED' : 'CLOSED'}
              </text>
            </g>
          ) : (
            <g>
              <line x1="215" y1="115" x2="335" y2="115" stroke="#EF4444" strokeWidth={7} strokeDasharray="6 3" />
              <rect x="220" y="78" width="110" height="26" rx="4" fill="#FEE2E2" stroke="#EF4444" />
              <text x="275" y="95" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">
                NO BREAKER (DIRECT)
              </text>
              {/* Glowing smoke/heat waves */}
              {[0, 1, 2, 3].map((k) => (
                <path
                  key={k}
                  d={`M ${360 + k * 32} ${105 - 8 * pulse} q 8 -14 0 -28`}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={2}
                  opacity={0.4 + 0.5 * pulse}
                />
              ))}
            </g>
          )}

          {/* Fault Appliance at right */}
          <rect x="495" y="80" width="115" height="90" rx="8" fill="#EBE7DE" stroke={faultBurst ? '#EF4444' : '#B8B2A4'} strokeWidth={2} />
          <text x="552" y="108" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">
            Shorted Load
          </text>
          <text x="552" y="126" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill={tripped ? '#4B7957' : '#C0553A'}>
            {tripped ? 'I = 0.0 A' : withComponent ? 'I = 65 A→Trip' : 'I = 1,240 A'}
          </text>
          {faultBurst && <ArcBolt x={525} y={130} scale={0.75} phase={phase} />}
          <NeedleDial
            cx={552}
            cy={218}
            r={26}
            ratio={tripped ? 0.08 : withComponent ? 0.45 : 0.96}
            label="Cu Temp"
            valueText={tripped ? '38°C' : withComponent ? '52°C' : '420°C'}
            needleColor={tripped ? '#4B7957' : '#EF4444'}
          />
          <text x="275" y="218" textAnchor="middle" fontSize="11" fontWeight="600" fill="#4C5760">
            {withComponent
              ? tripped
                ? 'Magnetic trip snapped in 12 ms — PVC insulation untouched'
                : 'Short circuit spike hits 65 A — solenoid energizing...'
              : 'Unchecked 1,240 A fault superheats PVC jacket into fire!'}
          </text>
        </g>
      );
    }

    // 2. DROPOUT EXPULSION FUSE
    case 'dropout_fuse': {
      const dropped = withComponent && phase > 0.42;
      const dropAngle = dropped ? 115 : withComponent ? 0 : 0;
      return (
        <g>
          {/* Concrete pole & 6.6 kV crossarm */}
          <rect x="75" y="32" width="22" height="225" rx="3" fill="#B8B2A4" stroke="#6C767E" />
          <rect x="42" y="54" width="210" height="12" rx="2" fill="#6C767E" />
          <line x1="28" y1="42" x2="188" y2="42" stroke={VOLTAGE_COLORS['6.6kV']} strokeWidth={4} />
          <text x="34" y="32" fontSize="10.5" fontWeight="700" fill={VOLTAGE_COLORS['6.6kV']}>6.6 kV Trunk</text>

          {/* Fuse Cutout C-Frame */}
          <path d="M 188 42 L 220 42 L 220 112 L 195 112" fill="none" stroke="#445B7E" strokeWidth={4} />
          {withComponent ? (
            <g>
              {/* Hinged dropout tube */}
              <g transform={`translate(196, 110) rotate(${dropAngle})`}>
                <rect x="-5" y="-66" width="10" height="66" rx="3" fill="#F2EFE8" stroke="#C0553A" strokeWidth={2} />
                {!dropped && <line x1="0" y1="-62" x2="0" y2="-4" stroke="#B58129" strokeWidth={2} />}
              </g>
              {phase > 0.32 && phase < 0.48 && (
                <g>
                  <ArcBolt x={196} y={114} scale={0.75} phase={phase} color="#0288D1" />
                  <text x="242" y="86" fontSize="10" fontWeight="700" fill="#0288D1">Gas Blast Arc Quench!</text>
                </g>
              )}
              {dropped && (
                <text x="228" y="186" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#C0553A">
                  Barrel Dropped Open (18 ms)
                </text>
              )}
            </g>
          ) : (
            <g>
              <line x1="196" y1="42" x2="196" y2="112" stroke="#EF4444" strokeWidth={4} />
              <text x="210" y="84" fontSize="10" fontWeight="700" fill="#EF4444">SOLID BYPASS</text>
            </g>
          )}

          {/* Lead down to 50 kVA Transformer */}
          <line x1="196" y1="112" x2="196" y2="152" stroke={dropped ? '#6C767E' : VOLTAGE_COLORS['6.6kV']} strokeWidth={3} />
          <line x1="196" y1="152" x2="360" y2="152" stroke={dropped ? '#6C767E' : VOLTAGE_COLORS['6.6kV']} strokeWidth={3} />
          {!dropped && (
            <FlowDots
              x1={196}
              y1={152}
              x2={360}
              y2={152}
              phase={phase * (withComponent ? 1.2 : 2.5)}
              count={5}
              color={withComponent ? VOLTAGE_COLORS['6.6kV'] : '#EF4444'}
            />
          )}

          {/* 50 kVA Pole Can */}
          <rect x="360" y="110" width="94" height="108" rx="10" fill={withComponent ? '#EBE7DE' : '#FEE2E2'} stroke={withComponent ? '#4C5760' : '#EF4444'} strokeWidth={2.5} />
          <text x="407" y="148" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1F272D">50 kVA</text>
          <text x="407" y="164" textAnchor="middle" fontSize="9.5" fill="#4C5760">Pole Can</text>
          {!withComponent && (
            <g>
              <ArcBolt x={402} y={102} scale={1.1} phase={phase} color="#EF4444" />
              <circle cx="407" cy="112" r={18 + 10 * pulse} fill="#EF4444" opacity={0.28} />
              <text x="407" y="236" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#B91C1C">
                OIL BOILOVER &amp; TANK RUPTURE!
              </text>
            </g>
          )}
          {withComponent && (
            <text x="407" y="236" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#4B7957">
              {dropped ? 'Transformer Saved (68 °C)' : 'Fault Rising → Fuse Melting...'}
            </text>
          )}
          <NeedleDial
            cx={545}
            cy={165}
            r={30}
            ratio={dropped ? 0.25 : withComponent ? 0.45 : 0.95}
            label="Tank Pressure"
            valueText={dropped ? '1.1 bar' : withComponent ? '1.4 bar' : 'BURST'}
            needleColor={withComponent ? '#1A6B6D' : '#EF4444'}
          />
        </g>
      );
    }

    // 3. RCCB / GFCI
    case 'rccb_gfci': {
      const tripped = withComponent && phase > 0.35;
      return (
        <g>
          {/* L1 and Neutral lines passing through Toroid */}
          <line x1="30" y1="95" x2="430" y2="95" stroke={tripped ? '#6C767E' : '#1F272D'} strokeWidth={4} />
          <line x1="30" y1="150" x2="430" y2="150" stroke={tripped ? '#6C767E' : '#445B7E'} strokeWidth={4} />
          <text x="32" y="85" fontSize="10" fontWeight="700" fill="#1F272D">L1 (100 V)</text>
          <text x="32" y="170" fontSize="10" fontWeight="700" fill="#445B7E">Neutral (N)</text>

          {!tripped && (
            <>
              <FlowDots x1={35} y1={95} x2={425} y2={95} phase={phase} count={6} color="#4F46E5" />
              <FlowDots x1={425} y1={150} x2={35} y2={150} phase={phase} count={withComponent ? 5 : 4} color="#0288D1" />
            </>
          )}

          {/* Toroidal sensing core */}
          {withComponent ? (
            <g>
              <ellipse cx="210" cy="122" rx="22" ry="44" fill="none" stroke="#1A6B6D" strokeWidth={8} opacity={0.85} />
              <text x="210" y="66" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A6B6D">
                Toroid Core (I_L − I_N)
              </text>
              {/* Trip switch contact */}
              <line
                x1="265"
                y1="95"
                x2={tripped ? 298 : 308}
                y2={tripped ? 70 : 95}
                stroke={tripped ? '#C0553A' : '#4B7957'}
                strokeWidth={4.5}
              />
              <rect x="255" y="192" width="120" height="24" rx="5" fill={tripped ? '#C0553A' : '#4B7957'} />
              <text x="315" y="208" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">
                {tripped ? 'OPENED IN 22 ms' : 'SENSING 30 mA...'}
              </text>
            </g>
          ) : (
            <g>
              <rect x="155" y="82" width="115" height="28" rx="5" fill="#FEE2E2" stroke="#EF4444" />
              <text x="212" y="100" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">
                20 A MCB (BLIND)
              </text>
            </g>
          )}

          {/* Faulty Washer + Human Stick Figure + Earth Path */}
          <rect x="430" y="78" width="90" height="90" rx="8" fill="#EBE7DE" stroke="#B8B2A4" strokeWidth={2} />
          <text x="475" y="114" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">Appliance</text>
          <text x="475" y="130" textAnchor="middle" fontSize="9.5" fill="#C0553A">Chassis Fault</text>

          {/* Person silhouette */}
          <circle cx="565" cy="96" r="11" fill={tripped ? '#4B7957' : '#EF4444'} />
          <line x1="565" y1="107" x2="565" y2="152" stroke={tripped ? '#4B7957' : '#EF4444'} strokeWidth={4} />
          <line x1="520" y1="122" x2="565" y2="122" stroke={tripped ? '#4B7957' : '#EF4444'} strokeWidth={3} />
          <line x1="565" y1="152" x2="552" y2="190" stroke={tripped ? '#4B7957' : '#EF4444'} strokeWidth={3.5} />
          <line x1="565" y1="152" x2="578" y2="190" stroke={tripped ? '#4B7957' : '#EF4444'} strokeWidth={3.5} />
          {/* Earth ground symbol */}
          <line x1="540" y1="194" x2="590" y2="194" stroke="#4B7957" strokeWidth={2.5} />
          <line x1="548" y1="201" x2="582" y2="201" stroke="#4B7957" strokeWidth={2} />
          <line x1="556" y1="208" x2="574" y2="208" stroke="#4B7957" strokeWidth={1.5} />
          {!tripped && <FlowDots x1={520} y1={122} x2={565} y2={192} phase={phase * 2} count={4} color="#EF4444" radius={3.2} />}
          <text x="565" y="232" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={tripped ? '#4B7957' : '#B91C1C'}>
            {tripped ? 'SAFE (0 mA)' : withComponent ? '30 mA Trigger' : '180 mA SHOCK!'}
          </text>
        </g>
      );
    }

    // 4. SHUNT CAPACITOR
    case 'shunt_capacitor': {
      return (
        <g>
          {/* Substation Bus */}
          <line x1="40" y1="86" x2="430" y2="86" stroke={VOLTAGE_COLORS['66kV']} strokeWidth={5} />
          <text x="44" y="74" fontSize="10.5" fontWeight="700" fill={VOLTAGE_COLORS['66kV']}>66 kV Urban Bus</text>
          <FlowDots x1={45} y1={86} x2={425} y2={86} phase={phase} count={6} color={VOLTAGE_COLORS['66kV']} />

          {/* Shunt Cap Branch */}
          <line x1="210" y1="86" x2="210" y2="130" stroke={withComponent ? '#7C3AED' : '#B8B2A4'} strokeWidth={3} />
          {withComponent ? (
            <g>
              <line x1="184" y1="130" x2="236" y2="130" stroke="#7C3AED" strokeWidth={4} />
              <line x1="184" y1="142" x2="236" y2="142" stroke="#7C3AED" strokeWidth={4} />
              <line x1="210" y1="142" x2="210" y2="176" stroke="#7C3AED" strokeWidth={3} />
              <line x1="194" y1="176" x2="226" y2="176" stroke="#4C5760" strokeWidth={2} />
              <FlowDots x1={210} y1={130} x2={210} y2={86} phase={phase} count={3} color="#7C3AED" />
              <text x="210" y="198" textAnchor="middle" fontSize="10" fontWeight="700" fill="#7C3AED">
                +18 MVAR Leading
              </text>
            </g>
          ) : (
            <g>
              <line x1="210" y1="100" x2="230" y2="122" stroke="#6C767E" strokeWidth={3} />
              <text x="210" y="152" textAnchor="middle" fontSize="10" fontWeight="700" fill="#6C767E">
                CAP BANK OPEN
              </text>
            </g>
          )}

          {/* Phasor Oscilloscope V vs I */}
          <rect x="285" y="114" width="210" height="122" rx="8" fill="#F8F6F0" stroke="#B8B2A4" strokeWidth={1.5} />
          <text x="390" y="131" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">
            Voltage vs Current Phase Angle
          </text>
          <SinePolyline x0={300} y0={178} width={180} amp={24} cycles={2} phaseRad={phaseRad} color="#1A6B6D" strokeWidth={2.5} />
          <SinePolyline
            x0={300}
            y0={178}
            width={180}
            amp={withComponent ? 20 : 25}
            cycles={2}
            phaseRad={phaseRad - (withComponent ? 0.2 : 0.95)}
            color={withComponent ? '#7C3AED' : '#C0553A'}
            strokeWidth={2}
          />
          <text x="390" y="226" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#C0553A'}>
            {withComponent ? 'cos φ = 0.98 (In-Phase)' : 'cos φ = 0.78 (Lagging)'}
          </text>

          {/* Voltage Dial */}
          <NeedleDial
            cx={560}
            cy={150}
            r={34}
            ratio={withComponent ? 0.56 : 0.14}
            label="Bus Voltage"
            valueText={withComponent ? '0.99 pu' : '0.91 pu'}
            needleColor={withComponent ? '#4B7957' : '#EF4444'}
            dangerRight={false}
          />
        </g>
      );
    }

    // 5. SHUNT REACTOR (FERRANTI)
    case 'shunt_reactor': {
      return (
        <g>
          {/* 275 kV XLPE Cable */}
          <rect x="40" y="64" width="380" height="22" rx="11" fill="#EBE7DE" stroke={VOLTAGE_COLORS['275kV']} strokeWidth={3} />
          <text x="230" y="79" textAnchor="middle" fontSize="10" fontWeight="700" fill={VOLTAGE_COLORS['275kV']}>
            275 kV Underground XLPE Cable (Light Night Load)
          </text>
          <FlowDots x1={48} y1={75} x2={412} y2={75} phase={phase} count={6} color={VOLTAGE_COLORS['275kV']} />

          {/* Distributed Capacitive charging arrows */}
          {[95, 165, 235].map((cx) => (
            <g key={cx}>
              <line x1={cx} y1="88" x2={cx} y2="112" stroke="#7C3AED" strokeWidth={2} strokeDasharray="3 2" />
              <text x={cx} y="124" textAnchor="middle" fontSize="9" fill="#7C3AED">+C_cable</text>
            </g>
          ))}

          {/* Shunt Reactor Inductor */}
          <line x1="355" y1="86" x2="355" y2="132" stroke={withComponent ? '#1A6B6D' : '#B8B2A4'} strokeWidth={3} />
          {withComponent ? (
            <g>
              <path
                d="M 355 132 q 16 8 0 16 q 16 8 0 16 q 16 8 0 16 q 16 8 0 16"
                fill="none"
                stroke="#1A6B6D"
                strokeWidth={3.5}
              />
              <line x1="340" y1="196" x2="370" y2="196" stroke="#1A6B6D" strokeWidth={2.5} />
              <FlowDots x1={355} y1={88} x2={355} y2={194} phase={phase} count={3} color="#1A6B6D" />
              <text x="355" y="218" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A6B6D">
                Shunt Reactor (-90 MVAR)
              </text>
            </g>
          ) : (
            <text x="355" y="158" textAnchor="middle" fontSize="10" fontWeight="700" fill="#C0553A">
              REACTOR OFF → FERRANTI RISE!
            </text>
          )}

          {/* Voltage profile curve */}
          <rect x="44" y="142" width="230" height="96" rx="8" fill="#F8F6F0" stroke="#B8B2A4" />
          <line x1="60" y1="186" x2="258" y2="186" stroke="#D3CEC2" strokeDasharray="4 3" />
          <text x="64" y="160" fontSize="9.5" fontWeight="700" fill="#4C5760">Sending (1.00 pu) → Receiving</text>
          <path
            d={withComponent ? 'M 64 186 Q 160 183 250 182' : 'M 64 186 Q 165 170 250 150'}
            fill="none"
            stroke={withComponent ? '#4B7957' : '#EF4444'}
            strokeWidth={3.5}
          />
          <text x="250" y={withComponent ? 204 : 168} textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#EF4444'}>
            {withComponent ? '278 kV (1.01 pu)' : '313 kV (1.14 pu!)'}
          </text>

          <NeedleDial
            cx={545}
            cy={152}
            r={34}
            ratio={withComponent ? 0.52 : 0.94}
            label="Receiving End"
            valueText={withComponent ? '1.01 pu' : '1.14 pu'}
            needleColor={withComponent ? '#4B7957' : '#EF4444'}
          />
        </g>
      );
    }

    // 6. MOV SURGE ARRESTER
    case 'surge_arrester': {
      const surgeX = 60 + phase * 360;
      const clamped = withComponent && surgeX > 280;
      return (
        <g>
          {/* Line */}
          <line x1="40" y1="95" x2="470" y2="95" stroke={VOLTAGE_COLORS['66kV']} strokeWidth={5} />
          {/* Lightning Strike at left */}
          <ArcBolt x={72} y={24} scale={1.1} phase={phase} color="#F59E0B" />
          <text x="95" y="42" fontSize="10" fontWeight="700" fill="#B58129">Lightning Surge 380 kV</text>

          {/* Moving Surge Wave Packet */}
          <circle
            cx={Math.min(460, surgeX)}
            cy={95}
            r={clamped ? 6 : 12}
            fill={clamped ? '#4B7957' : '#F59E0B'}
            opacity={0.9}
          />

          {/* MOV Stack at x=280 */}
          {withComponent ? (
            <g>
              <line x1="280" y1="95" x2="280" y2="122" stroke="#1A6B6D" strokeWidth={3} />
              <rect x="264" y="122" width="32" height="58" rx="4" fill="#EBE7DE" stroke="#1A6B6D" strokeWidth={2.5} />
              {[134, 146, 158, 170].map((yy) => (
                <line key={yy} x1="268" y1={yy} x2="292" y2={yy} stroke="#445B7E" strokeWidth={2} />
              ))}
              <line x1="280" y1="180" x2="280" y2="212" stroke="#4B7957" strokeWidth={3} />
              <line x1="262" y1="212" x2="298" y2="212" stroke="#4B7957" strokeWidth={2.5} />
              <line x1="269" y1="218" x2="291" y2="218" stroke="#4B7957" strokeWidth={2} />
              {surgeX > 250 && (
                <FlowDots x1={280} y1={100} x2={280} y2={210} phase={phase * 3} count={5} color="#F59E0B" radius={3.5} />
              )}
              <text x="280" y="238" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A6B6D">
                ZnO MOV Shunts 18 kA to Earth
              </text>
            </g>
          ) : (
            <text x="280" y="145" textAnchor="middle" fontSize="10" fontWeight="700" fill="#EF4444">
              NO ARRESTER — FULL WAVE HITS BUSHING!
            </text>
          )}

          {/* Transformer at right */}
          <rect x="470" y="68" width="128" height="106" rx="8" fill={withComponent || surgeX < 440 ? '#EBE7DE' : '#FEE2E2'} stroke={withComponent ? '#4B7957' : '#EF4444'} strokeWidth={2} />
          <text x="534" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1F272D">Substation Tx</text>
          <text x="534" y="132" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? '158 kV Clamped' : '620 kV (>BIL!)'}
          </text>
          {!withComponent && surgeX > 410 && <ArcBolt x={485} y={76} scale={1.1} phase={phase} color="#EF4444" />}
        </g>
      );
    }

    // 7. OLTC TRANSFORMER
    case 'oltc_transformer': {
      const primarySwing = Math.sin(phaseRad);
      const tapStep = withComponent ? Math.round(-primarySwing * 3) : 0;
      const outPu = withComponent ? 1.0 + primarySwing * 0.004 : 1.04 + primarySwing * 0.05;
      return (
        <g>
          {/* Primary 275 kV oscillating input */}
          <rect x="28" y="60" width="146" height="118" rx="8" fill="#F8F6F0" stroke={VOLTAGE_COLORS['275kV']} strokeWidth={2} />
          <text x="101" y="80" textAnchor="middle" fontSize="10" fontWeight="700" fill={VOLTAGE_COLORS['275kV']}>
            275 kV Primary Swing
          </text>
          <SinePolyline x0={42} y0={125} width={118} amp={22 + 8 * primarySwing} cycles={2} phaseRad={phaseRad} color={VOLTAGE_COLORS['275kV']} />
          <text x="101" y="166" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#4C5760">
            {(1.0 + primarySwing * 0.07).toFixed(2)} pu
          </text>

          {/* OLTC Winding & Moving Tap Selector */}
          <rect x="208" y="48" width="194" height="145" rx="10" fill="#EBE7DE" stroke="#2A343B" strokeWidth={2} />
          <text x="305" y="68" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">
            {withComponent ? 'OLTC Motorized Tap Changer' : 'Fixed-Ratio Winding (No OLTC)'}
          </text>
          {/* Tap contacts */}
          {[-2, -1, 0, 1, 2].map((t, idx) => {
            const ty = 86 + idx * 18;
            const active = withComponent ? tapStep === t || (tapStep > 2 && t === 2) || (tapStep < -2 && t === -2) : t === 0;
            return (
              <g key={t}>
                <circle cx="268" cy={ty} r="4.5" fill={active ? '#1A6B6D' : '#B8B2A4'} />
                <text x="242" y={ty + 3} fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#4C5760">
                  {t >= 0 ? `+${t}` : t}
                </text>
              </g>
            );
          })}
          {/* Diverter arm */}
          <line
            x1="340"
            y1="122"
            x2="272"
            y2={122 + (withComponent ? Math.max(-2, Math.min(2, tapStep)) * 18 : 0)}
            stroke={withComponent ? '#1A6B6D' : '#6C767E'}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle cx="340" cy="122" r="5" fill="#2A343B" />
          <text x="305" y="182" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={withComponent ? '#1A6B6D' : '#C0553A'}>
            {withComponent ? `Active Tap #${tapStep >= 0 ? '+' + tapStep : tapStep}` : 'Locked at Nominal #0'}
          </text>

          {/* 66 kV Output */}
          <rect x="436" y="60" width="174" height="118" rx="8" fill="#F8F6F0" stroke={withComponent ? '#4B7957' : '#EF4444'} strokeWidth={2} />
          <text x="523" y="80" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">
            66 kV Regulated Bus
          </text>
          <SinePolyline x0={450} y0={125} width={144} amp={withComponent ? 22 : 22 + 12 * primarySwing} cycles={2} phaseRad={phaseRad} color={withComponent ? '#4B7957' : '#EF4444'} />
          <text x="523" y="166" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#EF4444'}>
            {outPu.toFixed(3)} pu {outPu > 1.06 ? ' (>+6%!)' : '(Flat)'}
          </text>
        </g>
      );
    }

    // 8. HVDC CONVERTER (50 <-> 60 Hz)
    case 'hvdc_converter': {
      return (
        <g>
          {/* East 50 Hz */}
          <rect x="24" y="55" width="150" height="130" rx="8" fill="#F8F6F0" stroke={VOLTAGE_COLORS['500kV']} strokeWidth={2} />
          <text x="99" y="75" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={VOLTAGE_COLORS['500kV']}>East Japan 50.0 Hz</text>
          <SinePolyline x0={36} y0={122} width={126} amp={24} cycles={2.5} phaseRad={phaseRad} color={VOLTAGE_COLORS['500kV']} />
          <text x="99" y="172" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#4C5760">2,100 MW In</text>

          {withComponent ? (
            <g>
              {/* Rectifier + DC Link + Inverter */}
              <rect x="196" y="74" width="66" height="92" rx="6" fill="#EBE7DE" stroke="#0288D1" strokeWidth={2} />
              <text x="229" y="116" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0288D1">AC→DC</text>
              <text x="229" y="132" textAnchor="middle" fontSize="9" fill="#4C5760">MMC</text>

              <line x1="262" y1="98" x2="378" y2="98" stroke="#0288D1" strokeWidth={4} />
              <line x1="262" y1="142" x2="378" y2="142" stroke="#0288D1" strokeWidth={4} />
              <FlowDots x1={264} y1={98} x2={376} y2={98} phase={phase} count={4} color="#0288D1" />
              <FlowDots x1={376} y1={142} x2={264} y2={142} phase={phase} count={4} color="#0288D1" />
              <text x="320" y="124" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0288D1">
                ±250 kV DC
              </text>

              <rect x="378" y="74" width="66" height="92" rx="6" fill="#EBE7DE" stroke="#0288D1" strokeWidth={2} />
              <text x="411" y="116" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0288D1">DC→AC</text>
              <text x="411" y="132" textAnchor="middle" fontSize="9" fill="#4C5760">MMC</text>
            </g>
          ) : (
            <g>
              <line x1="174" y1="120" x2="466" y2="120" stroke="#EF4444" strokeWidth={4} strokeDasharray="6 4" />
              <ArcBolt x={315} y={96} scale={1.1} phase={phase} color="#EF4444" />
              <rect x="235" y="152" width="170" height="24" rx="5" fill="#FEE2E2" stroke="#EF4444" />
              <text x="320" y="168" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">
                10 Hz BEAT → BREAKER TRIP!
              </text>
            </g>
          )}

          {/* West 60 Hz */}
          <rect x="466" y="55" width="150" height="130" rx="8" fill="#F8F6F0" stroke={withComponent ? '#1A6B6D' : '#EF4444'} strokeWidth={2} />
          <text x="541" y="75" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={withComponent ? '#1A6B6D' : '#B91C1C'}>West Japan 60.0 Hz</text>
          <SinePolyline
            x0={478}
            y0={122}
            width={126}
            amp={withComponent ? 24 : 26 * Math.sin(phaseRad * 3)}
            cycles={3.0}
            phaseRad={phaseRad * 1.2}
            color={withComponent ? '#1A6B6D' : '#EF4444'}
          />
          <text x="541" y="172" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#4C5760">
            {withComponent ? 'Phase-Independent OK' : 'Out-of-Step Oscillation'}
          </text>
        </g>
      );
    }

    // 9. INSULATOR FLASHOVER
    case 'insulator_flashover': {
      return (
        <g>
          {/* Steel Crossarm */}
          <rect x="140" y="34" width="360" height="18" rx="3" fill="#4C5760" />
          <text x="320" y="25" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4C5760">Grounded Steel Crossarm (0 V)</text>

          {/* Insulator Shed Stack */}
          <line x1="320" y1="52" x2="320" y2="178" stroke="#6C767E" strokeWidth={8} />
          {[0, 1, 2, 3, 4].map((k) => {
            const sy = 68 + k * 21;
            return (
              <ellipse
                key={k}
                cx="320"
                cy={sy}
                rx={34 - k * 2}
                ry="7"
                fill={withComponent ? '#E0F2FE' : '#D3CEC2'}
                stroke={withComponent ? '#0288D1' : '#7C3AED'}
                strokeWidth={2}
              />
            );
          })}

          {/* Typhoon Rain / Salt Drops */}
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const rx = 180 + k * 52 + ((phase * 60) % 20);
            const ry = 55 + ((k * 37 + phase * 140) % 130);
            return <line key={k} x1={rx} y1={ry} x2={rx - 6} y2={ry + 12} stroke="#0288D1" strokeWidth={1.6} opacity={0.55} />;
          })}

          {/* HV Conductor */}
          <line x1="80" y1="184" x2="560" y2="184" stroke={VOLTAGE_COLORS['275kV']} strokeWidth={6} />
          <text x="120" y="206" fontSize="10.5" fontWeight="700" fill={VOLTAGE_COLORS['275kV']}>275 kV Conductor</text>

          {!withComponent ? (
            <g>
              <ArcBolt x={305} y={54} scale={3.1} phase={phase} color="#EF4444" />
              <text x="455" y="116" fontSize="11" fontWeight="700" fill="#B91C1C">
                SALT-FILM FLASHOVER! (480 mA)
              </text>
            </g>
          ) : (
            <text x="470" y="116" fontSize="11" fontWeight="700" fill="#1A6B6D">
              Water Beads Cleanly (6.4 mA)
            </text>
          )}
        </g>
      );
    }

    // 10. SYNCHRONOUS INERTIA
    case 'synchronous_inertia': {
      const tripX = 0.25;
      const deg = (phase * 360 * (withComponent ? 2 : 0.6)) % 360;
      return (
        <g>
          {/* Flywheel / Rotor Visual */}
          <g transform="translate(115, 122)">
            <circle cx="0" cy="0" r="62" fill="#EBE7DE" stroke={withComponent ? '#1A6B6D' : '#B8B2A4'} strokeWidth={3} />
            {withComponent ? (
              <g transform={`rotate(${deg})`}>
                <circle cx="0" cy="0" r="50" fill="#D3CEC2" stroke="#2A343B" strokeWidth={2} />
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <line
                    key={a}
                    x1="0"
                    y1="0"
                    x2={46 * Math.cos((a * Math.PI) / 180)}
                    y2={46 * Math.sin((a * Math.PI) / 180)}
                    stroke="#1A6B6D"
                    strokeWidth={4}
                  />
                ))}
                <circle cx="0" cy="0" r="14" fill="#2A343B" />
              </g>
            ) : (
              <text x="0" y="5" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#C0553A">
                H = 0 s (IBR Only)
              </text>
            )}
          </g>
          <text x="115" y="206" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">
            {withComponent ? '150-Ton Rotor (H = 5.5 s)' : 'Zero Spinning Mass'}
          </text>

          {/* Frequency Trace Chart */}
          <rect x="215" y="42" width="390" height="170" rx="8" fill="#F8F6F0" stroke="#B8B2A4" strokeWidth={1.5} />
          <line x1="230" y1="80" x2="590" y2="80" stroke="#4B7957" strokeDasharray="4 3" />
          <text x="586" y="75" textAnchor="end" fontSize="9" fill="#4B7957">50.0 Hz</text>
          <line x1="230" y1="168" x2="590" y2="168" stroke="#EF4444" strokeDasharray="4 3" />
          <text x="586" y="163" textAnchor="end" fontSize="9" fontWeight="700" fill="#EF4444">47.5 Hz Blackout</text>

          {/* Trip marker */}
          <line x1={230 + tripX * 350} y1="54" x2={230 + tripX * 350} y2="196" stroke="#B58129" strokeDasharray="3 3" />
          <text x={232 + tripX * 350} y="62" fontSize="9" fontWeight="700" fill="#B58129">2 GW Trip</text>

          <path
            d={
              withComponent
                ? 'M 230 80 L 317 80 Q 375 112 430 116 Q 505 112 585 92'
                : 'M 230 80 L 317 80 Q 350 120 385 190 L 585 190'
            }
            fill="none"
            stroke={withComponent ? '#1A6B6D' : '#EF4444'}
            strokeWidth={3.5}
          />
          <text x="410" y="232" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'Nadir 49.42 Hz — FFR Arrests Drop' : 'ROCOF -2.4 Hz/s — Turbine Lockout in 1.1 s'}
          </text>
        </g>
      );
    }

    // 11. AUTO-RECLOSER
    case 'auto_recloser': {
      // 0..0.25 fault, 0.25..0.60 open dead-time, 0.60..1.0 restored!
      const isFault = phase >= 0.15 && phase < 0.30;
      const isOpen = withComponent && phase >= 0.30 && phase < 0.62;
      const isDarkWithout = !withComponent && phase >= 0.30;
      const energized = withComponent ? !isOpen : phase < 0.30;
      return (
        <g>
          <line x1="30" y1="100" x2="210" y2="100" stroke={VOLTAGE_COLORS['6.6kV']} strokeWidth={5} />
          <line
            x1="315"
            y1="100"
            x2="585"
            y2="100"
            stroke={energized ? VOLTAGE_COLORS['6.6kV'] : '#B8B2A4'}
            strokeWidth={5}
          />
          {energized && <FlowDots x1={35} y1={100} x2={575} y2={100} phase={phase} count={8} color={VOLTAGE_COLORS['6.6kV']} />}

          {/* Recloser vs Dumb Fuse */}
          {withComponent ? (
            <g>
              <rect x="210" y="70" width="105" height="60" rx="8" fill="#F8F6F0" stroke="#1A6B6D" strokeWidth={2.5} />
              <line
                x1="230"
                y1="100"
                x2={isOpen ? 286 : 295}
                y2={isOpen ? 78 : 100}
                stroke={isOpen ? '#B58129' : '#4B7957'}
                strokeWidth={4}
              />
              <text x="262" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A6B6D">
                {isFault ? 'FAULT! Opening 45ms' : isOpen ? 'DEAD-TIME 0.5s' : phase >= 0.62 ? 'RECLOSED OK!' : 'MONITORING'}
              </text>
            </g>
          ) : (
            <g>
              <rect x="210" y="75" width="105" height="50" rx="6" fill="#EBE7DE" stroke="#C0553A" strokeWidth={2} />
              <line
                x1="225"
                y1="100"
                x2={isDarkWithout ? 250 : 300}
                y2="100"
                stroke={isDarkWithout ? '#EF4444' : '#B58129'}
                strokeWidth={3}
              />
              <text x="262" y="148" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">
                {isDarkWithout ? 'FUSE BLOWN (2.5h Outage)' : 'Single-Shot Fuse'}
              </text>
            </g>
          )}

          {/* Tree branch touching line */}
          <path d="M 415 35 L 402 82" stroke="#4B7957" strokeWidth={5} strokeLinecap="round" />
          {isFault && <ArcBolt x={395} y={84} scale={0.85} phase={phase} />}

          {/* Neighborhood Houses */}
          {[465, 520, 575].map((hx) => (
            <g key={hx}>
              <rect x={hx - 18} y="155" width="36" height="32" fill={energized ? '#FDE68A' : '#4C5760'} stroke="#2A343B" strokeWidth={1.5} />
              <polygon points={`${hx - 22},155 ${hx},135 ${hx + 22},155`} fill="#C0553A" />
            </g>
          ))}
          <text x="520" y="210" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={energized ? '#4B7957' : '#B91C1C'}>
            {energized ? '420 Homes Lit' : isOpen ? '0.5 s Blink...' : '420 Homes Dark (2.5 hr)'}
          </text>
        </g>
      );
    }

    // 12. ANTI-ISLANDING RELAY
    case 'anti_islanding': {
      const tripped = withComponent && phase > 0.35;
      const liveIsland = !withComponent || phase <= 0.35;
      return (
        <g>
          {/* Open Substation Breaker */}
          <rect x="28" y="65" width="110" height="86" rx="8" fill="#EBE7DE" stroke="#B8B2A4" strokeWidth={2} />
          <text x="83" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">Substation</text>
          <text x="83" y="114" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#C0553A">OPEN (Maintenance)</text>
          <line x1="138" y1="108" x2="176" y2="82" stroke="#C0553A" strokeWidth={4} />

          {/* 6.6 kV Street Line + Repair Crew */}
          <line x1="185" y1="108" x2="430" y2="108" stroke={tripped ? '#6C767E' : '#EF4444'} strokeWidth={5} />
          {liveIsland && (
            <FlowDots x1={425} y1={108} x2={195} y2={108} phase={phase} count={6} color="#EF4444" />
          )}
          {/* Crew Person */}
          <circle cx="245" cy="148" r="10" fill={tripped ? '#4B7957' : '#EF4444'} />
          <line x1="245" y1="158" x2="245" y2="196" stroke={tripped ? '#4B7957' : '#EF4444'} strokeWidth={3.5} />
          <text x="245" y="216" textAnchor="middle" fontSize="10" fontWeight="700" fill={tripped ? '#4B7957' : '#B91C1C'}>
            {tripped ? '0 V Line (Crew Safe)' : '6.6 kV LIVE BACK-FEED!'}
          </text>

          {/* Pole Tx + Solar/V2G Home */}
          <rect x="430" y="80" width="54" height="58" rx="6" fill="#EBE7DE" stroke="#4C5760" strokeWidth={2} />
          <text x="457" y="113" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1F272D">50 kVA</text>
          <line x1="484" y1="108" x2="528" y2="108" stroke={tripped ? '#6C767E' : '#00C853'} strokeWidth={4} />
          <rect x="528" y="70" width="84" height="82" rx="8" fill="#F8F6F0" stroke={tripped ? '#1A6B6D' : '#00C853'} strokeWidth={2} />
          <text x="570" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">Solar + V2G</text>
          <text x="570" y="118" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={tripped ? '#1A6B6D' : '#C0553A'}>
            {tripped ? 'TRIPPED (180ms)' : withComponent ? 'Shift Detecting...' : 'ISLANDING ON'}
          </text>
        </g>
      );
    }

    // 13. HARMONIC FILTER
    case 'harmonic_filter': {
      return (
        <g>
          {/* Polluted Load at left */}
          <rect x="28" y="68" width="120" height="90" rx="8" fill="#EBE7DE" stroke="#B8B2A4" strokeWidth={2} />
          <text x="88" y="102" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">6-Pulse Rectifier</text>
          <text x="88" y="120" textAnchor="middle" fontSize="9.5" fill="#C0553A">Injects 5th &amp; 7th</text>
          <line x1="148" y1="108" x2="365" y2="108" stroke={VOLTAGE_COLORS['66kV']} strokeWidth={5} />
          <FlowDots x1={152} y1={108} x2={355} y2={108} phase={phase} count={5} color="#F59E0B" />

          {/* LC Trap */}
          {withComponent ? (
            <g>
              <line x1="255" y1="108" x2="255" y2="136" stroke="#1A6B6D" strokeWidth={3} />
              <path d="M 255 136 q 12 6 0 12 q 12 6 0 12" fill="none" stroke="#1A6B6D" strokeWidth={3} />
              <line x1="238" y1="164" x2="272" y2="164" stroke="#7C3AED" strokeWidth={3.5} />
              <line x1="238" y1="173" x2="272" y2="173" stroke="#7C3AED" strokeWidth={3.5} />
              <line x1="255" y1="173" x2="255" y2="198" stroke="#4C5760" strokeWidth={2.5} />
              <line x1="238" y1="198" x2="272" y2="198" stroke="#4C5760" strokeWidth={2.5} />
              <FlowDots x1={255} y1={110} x2={255} y2={196} phase={phase * 1.8} count={4} color="#7C3AED" radius={3} />
              <text x="255" y="218" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1A6B6D">
                250/350 Hz Trap Sinks Harmonics
              </text>
            </g>
          ) : (
            <text x="255" y="155" textAnchor="middle" fontSize="10" fontWeight="700" fill="#EF4444">
              NO TRAP → HARMONICS ENTER BUS!
            </text>
          )}

          {/* Output Waveform Scope */}
          <rect x="372" y="54" width="236" height="150" rx="8" fill="#F8F6F0" stroke={withComponent ? '#4B7957' : '#EF4444'} strokeWidth={2} />
          <text x="490" y="75" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">
            Substation Voltage Waveform
          </text>
          <SinePolyline
            x0={390}
            y0={132}
            width={200}
            amp={32}
            cycles={2}
            phaseRad={phaseRad}
            color={withComponent ? '#4B7957' : '#EF4444'}
            strokeWidth={3}
            harmonic5={withComponent ? 0.02 : 0.24}
            harmonic7={withComponent ? 0.01 : 0.16}
          />
          <text x="490" y="188" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'THD = 2.1% (Clean 50 Hz)' : 'THD = 14.2% (Distorted!)'}
          </text>
        </g>
      );
    }

    // 14. PETERSON COIL
    case 'peterson_coil': {
      return (
        <g>
          {/* Substation Neutral Star & Peterson Coil */}
          <rect x="34" y="46" width="126" height="90" rx="8" fill="#EBE7DE" stroke="#4C5760" strokeWidth={2} />
          <text x="97" y="74" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">66 kV Substation</text>
          <text x="97" y="92" textAnchor="middle" fontSize="9.5" fill="#4C5760">Neutral Point</text>
          {withComponent ? (
            <g>
              <line x1="97" y1="136" x2="97" y2="154" stroke="#1A6B6D" strokeWidth={3} />
              <path d="M 97 154 q 14 7 0 14 q 14 7 0 14 q 14 7 0 14" fill="none" stroke="#1A6B6D" strokeWidth={3.5} />
              <line x1="80" y1="196" x2="114" y2="196" stroke="#4B7957" strokeWidth={2.5} />
              <FlowDots x1={97} y1={196} x2={97} y2={136} phase={phase} count={3} color="#1A6B6D" />
              <text x="97" y="218" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1A6B6D">
                I_L Cancels I_C!
              </text>
            </g>
          ) : (
            <text x="97" y="168" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#C0553A">
              UNCOMPENSATED NEUTRAL
            </text>
          )}

          {/* Line + Capacitive fault path */}
          <line x1="160" y1="88" x2="540" y2="88" stroke={VOLTAGE_COLORS['66kV']} strokeWidth={5} />
          <FlowDots x1={165} y1={88} x2={530} y2={88} phase={phase} count={6} color={VOLTAGE_COLORS['66kV']} />

          {/* Fault to tree/ground at x=430 */}
          <line x1="430" y1="88" x2="430" y2="188" stroke={withComponent ? '#B8B2A4' : '#EF4444'} strokeWidth={3} strokeDasharray="4 3" />
          <line x1="412" y1="188" x2="448" y2="188" stroke="#4B7957" strokeWidth={2.5} />
          {!withComponent && <ArcBolt x={422} y={118} scale={1.5} phase={phase} color="#EF4444" />}

          <rect x="470" y="128" width="142" height="80" rx="8" fill="#F8F6F0" stroke={withComponent ? '#4B7957' : '#EF4444'} strokeWidth={2} />
          <text x="541" y="156" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">Earth Fault Current</text>
          <text x="541" y="176" textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'I_res = 3.2 A' : 'I_arc = 68.0 A'}
          </text>
          <text x="541" y="196" textAnchor="middle" fontSize="9.5" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'Arc Self-Extinguished' : 'Restriking Fire Risk'}
          </text>
        </g>
      );
    }

    // 15. INDUCTION COOKTOP
    case 'induction_cooktop': {
      return (
        <g>
          {/* 200V AC Input */}
          <rect x="26" y="72" width="110" height="106" rx="8" fill="#F8F6F0" stroke={VOLTAGE_COLORS['200V']} strokeWidth={2} />
          <text x="81" y="92" textAnchor="middle" fontSize="10" fontWeight="700" fill={VOLTAGE_COLORS['200V']}>200 V 50 Hz</text>
          <SinePolyline x0={38} y0={128} width={86} amp={18} cycles={1.5} phaseRad={phaseRad} color={VOLTAGE_COLORS['200V']} />
          <text x="81" y="166" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#4C5760">15.0 A (3.0 kW)</text>

          {/* Power Electronics Stage */}
          <line x1="136" y1="125" x2="178" y2="125" stroke={VOLTAGE_COLORS['200V']} strokeWidth={4} />
          {withComponent ? (
            <g>
              <rect x="178" y="72" width="166" height="106" rx="8" fill="#EBE7DE" stroke="#1A6B6D" strokeWidth={2} />
              <text x="261" y="94" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1A6B6D">
                Rectifier → DC → 25 kHz IGBT
              </text>
              <SinePolyline x0={192} y0={132} width={138} amp={18} cycles={9} phaseRad={phaseRad * 4} color="#0288D1" strokeWidth={2} />
              <text x="261" y="166" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#4C5760">
                f_sw = 25,000 Hz
              </text>
            </g>
          ) : (
            <g>
              <rect x="178" y="88" width="166" height="72" rx="8" fill="#FEE2E2" stroke="#EF4444" strokeWidth={2} />
              <text x="261" y="120" textAnchor="middle" fontSize="10" fontWeight="700" fill="#B91C1C">
                BYPASSED (Direct 50 Hz)
              </text>
              <text x="261" y="138" textAnchor="middle" fontSize="9" fill="#B91C1C">
                No HF Skin-Effect Flux
              </text>
            </g>
          )}

          {/* Litz Coil + Glass Top + Steel Pan + Eddy Currents */}
          <line x1="344" y1="125" x2="395" y2="125" stroke={withComponent ? '#0288D1' : '#EF4444'} strokeWidth={4} />
          {/* Steel Frying Pan */}
          <path d="M 412 104 L 424 146 L 560 146 L 572 104 Z" fill={withComponent ? '#C0553A' : '#B8B2A4'} opacity={withComponent ? 0.8 + 0.2 * pulse : 0.9} stroke="#2A343B" strokeWidth={2} />
          <line x1="572" y1="108" x2="612" y2="96" stroke="#2A343B" strokeWidth={6} strokeLinecap="round" />
          {/* Ceramic Plate */}
          <rect x="400" y="150" width="176" height="8" rx="2" fill="#2A343B" />
          {/* Litz Coil */}
          <rect x="422" y="164" width="132" height="12" rx="4" fill="#B58129" />
          {withComponent && (
            <>
              {[445, 488, 531].map((fx) => (
                <ellipse
                  key={fx}
                  cx={fx}
                  cy={142}
                  rx={12}
                  ry={22 + 3 * pulse}
                  fill="none"
                  stroke="#0288D1"
                  strokeWidth={2}
                  strokeDasharray="4 2"
                />
              ))}
              <text x="492" y="130" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#FFFFFF">
                Eddy Heat 88%
              </text>
            </>
          )}
          <text x="488" y="205" textAnchor="middle" fontSize="10" fontWeight="700" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'Cool Glass Top · Pan 220 °C' : '50 Hz Dead Short · Pan Cold!'}
          </text>
        </g>
      );
    }

    // 16. BALCONY SOLAR BREAKER BLINDNESS
    case 'balcony_solar_overload': {
      return (
        <g>
          {/* 20 A Panel MCB */}
          <rect x="28" y="64" width="128" height="104" rx="8" fill="#EBE7DE" stroke="#2A343B" strokeWidth={2} />
          <text x="92" y="88" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">20 A Panel MCB</text>
          <text x="92" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#4F46E5">
            {withComponent ? 'I_mcb = 8 A' : 'I_mcb = 18 A'}
          </text>
          <rect x="44" y="132" width="96" height="22" rx="4" fill={withComponent ? '#4B7957' : '#B58129'} />
          <text x="92" y="147" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
            {withComponent ? 'SAFE (<16 A)' : 'NO TRIP (<20 A!)'}
          </text>

          {/* Branch wire segment 1 (MCB -> Junction) */}
          <line x1="156" y1="115" x2="315" y2="115" stroke="#4F46E5" strokeWidth={5} />
          <FlowDots x1={160} y1={115} x2={310} y2={115} phase={phase} count={4} color="#4F46E5" />

          {/* Branch wire segment 2 (Junction -> Heavy Outlet) — OVERLOADED IN WITHOUT MODE! */}
          <line
            x1="315"
            y1="115"
            x2="490"
            y2="115"
            stroke={withComponent ? '#4F46E5' : `rgb(${Math.round(190 + 65 * pulse)}, 45, 30)`}
            strokeWidth={withComponent ? 5 : 8}
          />
          <FlowDots
            x1={320}
            y1={115}
            x2={485}
            y2={115}
            phase={phase * (withComponent ? 1 : 1.9)}
            count={withComponent ? 4 : 7}
            color={withComponent ? '#4F46E5' : '#EF4444'}
          />
          <text x="402" y="98" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'I_wire = 16 A (OK)' : 'I_wire = 26 A! (>20 A)'}
          </text>

          {/* Balcony Solar Injection at Junction */}
          <rect x="255" y="170" width="120" height="58" rx="8" fill="#F8F6F0" stroke="#00C853" strokeWidth={2} />
          <text x="315" y="194" textAnchor="middle" fontSize="10" fontWeight="700" fill="#008A38">Balcony Solar 800 W</text>
          <text x="315" y="212" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#008A38">+8 A Injected</text>
          <line x1="315" y1="170" x2="315" y2="115" stroke="#00C853" strokeWidth={4} />
          <FlowDots x1={315} y1={168} x2={315} y2={120} phase={phase} count={3} color="#00C853" />

          {/* Wall Appliance Load */}
          <rect x="490" y="72" width="118" height="90" rx="8" fill="#EBE7DE" stroke="#4C5760" strokeWidth={2} />
          <text x="549" y="104" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F272D">Socket Loads</text>
          <text x="549" y="122" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#1F272D">
            {withComponent ? '16 A (Capped)' : '26 A (2.6 kW)'}
          </text>
          <text x="549" y="144" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? 'Wire: 41 °C' : 'Wire: 118 °C 🔥'}
          </text>
        </g>
      );
    }

    // 17. SMART BIDIRECTIONAL METER
    case 'smart_bidirectional_meter': {
      return (
        <g>
          {/* Grid Side */}
          <rect x="26" y="76" width="120" height="92" rx="8" fill="#EBE7DE" stroke="#0D9488" strokeWidth={2} />
          <text x="86" y="114" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0D9488">6.6 kV → 200 V</text>
          <text x="86" y="132" textAnchor="middle" fontSize="9.5" fill="#4C5760">Utility Feeder</text>

          <line x1="146" y1="122" x2="470" y2="122" stroke="#00C853" strokeWidth={5} />
          <FlowDots x1={465} y1={122} x2={150} y2={122} phase={phase} count={7} color="#00C853" />

          {/* Meter Box */}
          <rect x="228" y="48" width="164" height="148" rx="10" fill="#2A343B" stroke="#B8B2A4" strokeWidth={2} />
          {withComponent ? (
            <g>
              <rect x="244" y="64" width="132" height="64" rx="4" fill="#0F172A" stroke="#1A6B6D" />
              <text x="310" y="84" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#00C853">
                EXPORT: -4.20 kW
              </text>
              <text x="310" y="102" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#E6E2D9">
                IMPORT: +1.10 kWh
              </text>
              <text x="310" y="118" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#38BDF8">
                V: 204.2 V · 50.0 Hz
              </text>
              <text x="310" y="156" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#E6E2D9">
                4-Quadrant Digital DSP
              </text>
              <text x="310" y="176" textAnchor="middle" fontSize="9" fill="#00C853">
                Wi-SUN HEMS Active
              </text>
            </g>
          ) : (
            <g>
              <ellipse cx="310" cy="108" rx="48" ry="12" fill="#D3CEC2" stroke="#94A3B8" strokeWidth={2} />
              <line x1="274" y1="108" x2="346" y2="108" stroke="#EF4444" strokeWidth={3} />
              <text x="310" y="148" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FDE68A">
                RATCHET / CYCLOMETER
              </text>
              <text x="310" y="168" textAnchor="middle" fontSize="9" fill="#EF4444">
                Billed +4.2 kW as Load!
              </text>
            </g>
          )}

          {/* Home + V2G */}
          <rect x="470" y="76" width="140" height="92" rx="8" fill="#F8F6F0" stroke="#00C853" strokeWidth={2} />
          <text x="540" y="112" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1F272D">V2G + Solar Home</text>
          <text x="540" y="130" textAnchor="middle" fontSize="10" fontWeight="700" fill="#008A38">Exporting 4.2 kW</text>
        </g>
      );
    }

    // 18. ACCC VS ACSR SAG
    case 'accc_vs_acsr_sag': {
      const sagY = withComponent ? 98 : 162 + 4 * pulse;
      return (
        <g>
          {/* Left & Right Towers */}
          <polygon points="56,205 74,45 92,205" fill="none" stroke="#4C5760" strokeWidth={3} />
          <line x1="56" y1="68" x2="104" y2="68" stroke="#4C5760" strokeWidth={4} />
          <polygon points="548,205 566,45 584,205" fill="none" stroke="#4C5760" strokeWidth={3} />
          <line x1="536" y1="68" x2="584" y2="68" stroke="#4C5760" strokeWidth={4} />

          {/* Pine trees beneath span */}
          {[220, 290, 355, 420].map((tx) => (
            <g key={tx}>
              <polygon points={`${tx - 18},205 ${tx},148 ${tx + 18},205`} fill="#4B7957" opacity={0.85} />
              <rect x={tx - 3} y="205" width="6" height="10" fill="#6C767E" />
            </g>
          ))}

          {/* Catenary Span */}
          <path
            d={`M 98 68 Q 320 ${sagY} 542 68`}
            fill="none"
            stroke={withComponent ? '#1A6B6D' : '#EF4444'}
            strokeWidth={5}
          />
          <text x="320" y="54" textAnchor="middle" fontSize="10.5" fontWeight="700" fill={withComponent ? '#1A6B6D' : '#B91C1C'}>
            {withComponent ? 'ACCC Carbon Core: 1,800 A @ 175 °C · Sag 1.9 m' : 'ACSR Steel Core: 1,400 A @ 115 °C · Sag 5.9 m!'}
          </text>
          {!withComponent && <ArcBolt x={315} y={120} scale={1.1} phase={phase} color="#EF4444" />}
          <text x="320" y="236" textAnchor="middle" fontSize="10" fontWeight="700" fill={withComponent ? '#4B7957' : '#B91C1C'}>
            {withComponent ? '7.6 m Ground Clearance Preserved (2× Corridor Capacity)' : 'Vegetation Contact → Phase-to-Ground Wildfire Trip!'}
          </text>
        </g>
      );
    }
  }
};

export const ComponentMicroAnim: React.FC<ComponentMicroAnimProps> = ({
  animationId,
  compact = false,
}) => {
  const [withComponent, setWithComponent] = useState(true);
  const [phase, setPhase] = useState(0.38);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 0.032) {
        last = now;
        setPhase((p) => (p + dt * 0.28) % 1);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animationId]);

  const meta = ANIMATION_METADATA[animationId];
  if (!meta) return null;

  const telemetry = withComponent ? meta.withTelemetry : meta.withoutTelemetry;
  const statusBg = (s: 'safe' | 'warn' | 'danger') =>
    s === 'safe'
      ? { bg: '#E3EFE6', border: '#4B7957', text: '#264D31' }
      : s === 'warn'
        ? { bg: '#F7EEDB', border: '#B58129', text: '#7C530D' }
        : { bg: '#FBE5E5', border: '#C0553A', text: '#991B1B' };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card, #F2EFE8)',
        border: '1px solid var(--border-strong, #B8B2A4)',
        borderRadius: '10px',
        padding: compact ? '10px' : '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? '8px' : '12px',
        color: 'var(--ink-primary, #1F272D)',
      }}
    >
      {/* Header + Segmented WITH / WITHOUT Toggle */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: '4px',
                backgroundColor: VOLTAGE_COLORS[meta.voltageTier],
                color: '#FFFFFF',
              }}
            >
              {meta.voltageTier}
            </span>
            <span
              style={{
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '11px',
                color: 'var(--ink-muted, #6C767E)',
              }}
            >
              {meta.sectionRef}
            </span>
          </div>
          <div
            style={{
              fontFamily: 'Newsreader, Georgia, serif',
              fontSize: compact ? '15px' : '18px',
              fontWeight: 700,
              marginTop: '2px',
            }}
          >
            {meta.title}
          </div>
        </div>

        {/* Prominent Segmented Toggle */}
        <div
          role="group"
          aria-label="Component comparison toggle"
          style={{
            display: 'inline-flex',
            backgroundColor: 'var(--bg-secondary, #EBE7DE)',
            border: '1px solid var(--border-strong, #B8B2A4)',
            borderRadius: '8px',
            padding: '3px',
            gap: '3px',
          }}
        >
          <button
            type="button"
            onClick={() => setWithComponent(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: compact ? '5px 9px' : '6px 12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: compact ? '11px' : '12px',
              fontWeight: 700,
              letterSpacing: '0.03em',
              backgroundColor: withComponent ? 'var(--teal, #1A6B6D)' : 'transparent',
              color: withComponent ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
              transition: 'all 120ms ease',
            }}
          >
            <ShieldCheck size={13} />
            WITH COMPONENT
          </button>
          <button
            type="button"
            onClick={() => setWithComponent(false)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: compact ? '5px 9px' : '6px 12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: compact ? '11px' : '12px',
              fontWeight: 700,
              letterSpacing: '0.03em',
              backgroundColor: !withComponent ? 'var(--terracotta, #C0553A)' : 'transparent',
              color: !withComponent ? '#FFFFFF' : 'var(--ink-secondary, #4C5760)',
              transition: 'all 120ms ease',
            }}
          >
            <AlertTriangle size={13} />
            WITHOUT COMPONENT
          </button>
        </div>
      </div>

      {/* Animated SVG Physics Stage */}
      <div
        style={{
          position: 'relative',
          backgroundColor: '#FAF8F3',
          border: `1.5px solid ${withComponent ? '#D3CEC2' : '#E5A99B'}`,
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '8px',
            left: '10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '2px 8px',
            borderRadius: '999px',
            fontSize: '10.5px',
            fontWeight: 700,
            backgroundColor: withComponent ? '#E3EFE6' : '#FBE5E5',
            color: withComponent ? '#264D31' : '#991B1B',
            border: `1px solid ${withComponent ? '#4B7957' : '#C0553A'}`,
          }}
        >
          <Activity size={11} />
          {withComponent ? meta.withLabel : meta.withoutLabel}
        </div>

        <svg
          viewBox="0 0 640 250"
          style={{
            width: '100%',
            height: compact ? '185px' : '265px',
            display: 'block',
          }}
        >
          {/* Subtle gridlines */}
          <defs>
            <pattern id={`grid-${animationId}`} width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#EBE7DE" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="640" height="250" fill={`url(#grid-${animationId})`} />
          {renderPhysicsScene(animationId, withComponent, phase)}
        </svg>
      </div>

      {/* Live Telemetry Readout Badges */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        {telemetry.map((t) => {
          const st = statusBg(t.status);
          return (
            <div
              key={t.label}
              style={{
                backgroundColor: st.bg,
                border: `1px solid ${st.border}`,
                borderRadius: '6px',
                padding: compact ? '5px 7px' : '7px 10px',
              }}
            >
              <div style={{ fontSize: '10px', fontWeight: 600, color: 'var(--ink-secondary, #4C5760)' }}>
                {t.label}
              </div>
              <div
                style={{
                  fontFamily: 'JetBrains Mono, monospace',
                  fontSize: compact ? '11px' : '12.5px',
                  fontWeight: 700,
                  color: st.text,
                  marginTop: '1px',
                }}
              >
                {t.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Concise Physics Explanation & Formula */}
      <div
        style={{
          backgroundColor: 'var(--bg-secondary, #EBE7DE)',
          borderRadius: '6px',
          padding: compact ? '8px 10px' : '10px 12px',
          fontSize: compact ? '12px' : '13px',
          lineHeight: 1.45,
          color: 'var(--ink-primary, #1F272D)',
        }}
      >
        <div style={{ fontWeight: 600 }}>
          {withComponent ? meta.withExplanation : meta.withoutExplanation}
        </div>
        <div
          style={{
            marginTop: '5px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: compact ? '10.5px' : '11.5px',
            color: 'var(--teal, #1A6B6D)',
          }}
        >
          <Zap size={12} />
          <span>{meta.formula}</span>
        </div>
      </div>
    </div>
  );
};

export default ComponentMicroAnim;
