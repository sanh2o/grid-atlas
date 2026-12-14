import type { V2gSimResult } from '../../types/grid';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

const bays = [
  ['sf6_gis','Gas-insulated switchgear','Switches incoming circuits'],
  ['oltc_autotransformer','Power transformer','Steps down to 66 kV'],
  ['synchronous_condenser','Synchronous condenser','Supports voltage'],
  ['busbar_disconnector','Busbar and isolator','Connects switchgear bays'],
  ['vacuum_circuit_breaker','Vacuum breaker','Interrupts fault current'],
  ['shunt_capacitor_bank','Capacitor bank','Provides reactive power'],
  ['peterson_coil','Grounding coil','Limits earth fault current'],
  ['distance_differential_relay','Protection relay','Detects faults'],
] as const;

export function CitySubstationLayer({feederSim,onSelectComponent:select}:{
  feederSim: V2gSimResult; onSelectComponent:(id:string)=>void;
}){
  const {reversePowerFlow:reverse,totalNetExportKw:net}=feederSim;
  const columns = [
    [60,'01   Bulk substation','275 kV → 66 kV',VOLTAGE_COLORS['275kV']],
    [457,'02   Distribution','66 kV → 6.6 kV',VOLTAGE_COLORS['66kV']],
    [854,'03   Feeders','6.6 kV',VOLTAGE_COLORS['6.6kV']],
  ] as const;
  const districts = [
    ['pad_transformer_300kva','Commercial loop','300 kVA pad transformer'],
    ['pole_transformer_50kva','Residential street',(reverse?'Exporting ':'Drawing ')+Math.abs(net).toFixed(1)+' kW'],
    ['pf_correction_capacitor','Industrial loads','Power factor correction'],
  ] as const;
  return <g transform="translate(480 504) scale(.2)" className="substations">
    <text x="60" y="78" fontSize="33" fontWeight="bold">From the transmission grid to a Tokyo street</text>
    {columns.map(([x,name,label,color],i)=><g key={name} transform={`translate(${x} 130)`}>
      <text fontWeight="bold" fontSize="22">{name}</text>
      <text y="36" fontSize="22" fill={color}>{label}</text>
      <path d="M0 68H298" stroke={color} strokeWidth="8"/>
      {i<2 && <path d="M298 68H374m-12 -12l12 12 -12 12" stroke={color} strokeWidth="5" fill="none"/>}
    </g>)}
    {bays.map(([id,title,desc],i)=><g className="annotation" key={id} transform={`translate(${i<4?60:457} ${226+i%4*108})`}
      role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')select(id)}} onClick={()=>select(id)}>
      <rect width="334" height="94" rx="9"/>
      <image href={'./photos/'+id+'.jpg'} x="9" y="9" width="77" height="76" preserveAspectRatio="xMidYMid slice"/>
      <text x="98" y="41" fontSize="17" fontWeight="bold">{title}</text>
      <text x="98" y="65" fill="var(--ink-secondary)" fontSize="16">{desc}</text>
    </g>)}
    {districts.map(([id,name,detail],i)=><g className="annotation" key={id} transform={`translate(872 ${226+i*145})`}
      role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')select(id)}} onClick={()=>select(id)}>
      <path d={`M-18 ${-28-145*i}V60H0`} stroke={VOLTAGE_COLORS['6.6kV']} strokeWidth="4" fill="none"/>
      <rect width="280" height="126" rx="9"/>
      <text x="18" y="36" fontSize="21" fontWeight="bold">{name}</text>
      <text x="18" y="69" fontSize="17">{detail}</text>
      <text x="18" y="100" fontSize="15" fill="var(--teal)">{i===1?'50 kVA · 100 / 200 V':i===0?'Underground supply':'Direct 6.6 kV service'}</text>
    </g>)}
    <g className="annotation" onClick={()=>select('xlpe_tunnel_275kv')} role="button" tabIndex={0}
      onKeyDown={e=>{if(e.key==='Enter')select('xlpe_tunnel_275kv')}}>
      <rect x="60" y="672" width="1092" height="54" rx="9"/>
      <path d="M77 698H195" stroke={VOLTAGE_COLORS['275kV']} strokeWidth="9"/>
      <text x="213" y="704" fontSize="18">Underground alternative · A 275 kV cable tunnel brings power into dense urban areas.</text>
    </g>
  </g>;
}
