import { useRef } from 'react';
import { Expand, X } from 'lucide-react';
import references from '../data/references.json';

const captions: Record<string,string> = {
  nuclear_pwr_bwr:'Kashiwazaki-Kariwa nuclear station, Japan',
  coal_supercritical:'Coal yard and thermal power station, Japan',
  lng_ccgt:'Futtsu thermal power station, Tokyo Bay',
  ocgt_peaker:'LM6000 aeroderivative gas turbine',
  pumped_hydro:'Okukiyotsu II underground power station',
  offshore_wind:'Middelgrunden offshore wind farm, Denmark',
  solar_pv_inverter:'Asakura photovoltaic array, Japan',
  grid_lfp_bess:'Turner battery storage project, USA',
  gsu_transformer:'Transformer at Limestone generating station',
  lattice_tower_500kv:'500 kV tower in New Jersey',
  shield_wire_opgw:'Optical ground wire breakout',
  bundled_spacer_damper:'Spacer between bundled conductors',
  xlpe_tunnel_275kv:'High-voltage cable tunnel, USA',
  series_capacitor_bank:'150 kV capacitor rack, an example of bank construction',
  hvdc_valve_hall:'High-voltage thyristor valve assembly',
  hvdc_smoothing_reactor:'Smoothing reactors at Etzenricht',
  hvdc_submarine_cable:'Cross-section of a New Zealand HVDC cable',
  frequency_converter_50_60:'Shin-Shinano converter station, Japan',
  ac_harmonic_filter_yard:'AC filter at the Etzenricht converter station',
  oltc_autotransformer:'Autotransformer at Camporosso, Italy',
  sf6_gis:'Enclosed switchgear at Simmering, Austria',
  vacuum_circuit_breaker:'Fuji vacuum breaker, front panel',
  busbar_disconnector:'Outdoor high-voltage switching bay',
  shunt_reactor_ferranti:'Reactor at Bisamberg substation',
  shunt_capacitor_bank:'Outdoor capacitor bank',
  synchronous_condenser:'Templestowe synchronous condenser',
  ct_pt_pmu:'High-voltage current transformers',
  concrete_pole_crossarm:'Historic concrete pole and crossarms, Poland',
  pole_transformer_50kva:'Pole transformers in Japan',
  pad_transformer_300kva:'Ground-level transformer enclosure',
  directional_auto_recloser:'Recloser on a rural distribution line',
  sectionalizer:'Historic sectionalizing switch control',
  pole_capacitor_can:'Pole-mounted capacitor bank',
  smart_voltage_regulator:'Step voltage regulator in Ibaraki, Japan',
  dropout_expulsion_fuse:'Pole-mounted fuse cutout',
  hrc_cartridge_fuse:'NH knife-blade cartridge fuses',
  mov_surge_arrester:'Surge protection in a high-voltage yard',
  peterson_coil:'Pair of arc suppression coils',
  distance_differential_relay:'Protective relay front panel',
  anti_islanding_relay:'Solar microinverter, where islanding protection can be integrated',
  pf_correction_capacitor:'Power factor correction cabinet',
  harmonic_lc_trap_filter:'Busbars and inductive filters near Denver, USA',
  acsr_conductor:'Cut end of an overhead conductor',
  accc_conductor:'Steel and composite core conductors side by side',
  abc_bundled_cable:'Insulated aerial bundle on a street pole',
  porcelain_insulator:'Porcelain suspension discs',
  polymer_insulator:'Composite insulator on an overhead line',
  transformer_bushing:'Bushings above a power transformer tank',
  bidirectional_smart_meter:'Single-phase Aclara smart meter',
  main_service_breaker:'Industrial example of a molded-case breaker',
  rccb_gfci_breaker:'Two-pole residual current device',
  afci_breaker:'Arc-fault breaker in a residential panel',
  type_bcd_mcbs:'Inside a C10 miniature circuit breaker',
  copper_wiring_earth_rod:'Color-coded wiring in conduit',
  induction_cooktop_inverter:'Water boiling on an induction hob',
  balcony_solar_v2g_wallbox:'Home EV charging installation, shown for wallbox context',
};

export function ReferencePhoto({id,small=false}:{id:string;small?:boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = references[id as keyof typeof references];
  const src = './photos/'+id+'.jpg';
  const caption = captions[id];
  if (small) return <img loading="lazy" className="ref-thumb" src={src} alt=""/>;
  const credit = <figcaption><strong>{caption}</strong>
    <a href={photo.source} target="_blank" rel="noreferrer" title={photo.title}>Wikimedia Commons</a>
    {' · '}{photo.author} · {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
  </figcaption>;
  return <figure className="reference">
    <button type="button" aria-label={'Enlarge photo of '+caption} onClick={()=>dialog.current?.showModal()}>
      <img loading="lazy" src={src} alt={caption}/><Expand size={28}/>
    </button>
    {credit}
    <dialog ref={dialog} aria-label={caption} onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
      <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close photo"><X/></button>
      <img loading="lazy" src={src} alt={caption}/>{credit}
      <small>Reference example. The location, rating and equipment configuration may differ from the model.</small>
    </dialog>
  </figure>;
}
