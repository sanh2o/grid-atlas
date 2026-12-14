import { COMPONENT_BY_ID } from '../../data/componentCatalog';
import { VOLTAGE_COLORS } from '../../data/gridTopology';

const callouts = [
  ['shield_wire_opgw',68,84,486,108],['bundled_spacer_damper',68,235,383,288],
  ['acsr_conductor',68,386,388,387],
  ['porcelain_insulator',846,84,754,264],['lattice_tower_500kv',846,235,644,345],
  ['polymer_insulator',846,386,775,469],
] as const;
export function Transmission({select}:{select:(id:string)=>void}) {
  return <g className="transmission">
    <defs>
      <g id="disc">
        {Array.from({length:11},(_,i)=><rect key={i} x="-8" y={i*5} width="16" height="4" rx="2" fill="var(--teal)"/>)}
      </g>
      <g id="truss" fill="none" stroke="var(--masthead)" strokeWidth="4" strokeLinejoin="round">
        <path d="M-122 655L-36 361L-25 160L-64 90L0 154L64 90L25 160L36 361L122 655M-64 90L-62 154H62L64 90M-62 154L-31 185H31L62 154"/>
        {[0,1,2].map(i=><g key={i} transform={`translate(0,${226+i*100})`}>
          <path d={`M-30 -45L-${154+i*10} 0 H${154+i*10}L30 -45M-110 -15L-85 0L-63 -32L-35 0M110 -15L85 0L63 -32L35 0`}/>
        </g>)}
        {[26,28,31,34,36,50,65,80,95,110].map((w,i,a)=>{
          const h=a[i+1]??122;
          return <path key={i} transform={`translate(0,${155+i*50})`} strokeWidth="2.7" d={`M-${w} 0H${w}L-${h} 50H${h}L-${w} 0`}/>
        })}
      </g>
    </defs>
    <path d="M0 582L260 443L385 511L570 384L726 520L968 421L1200 572V760H0Z" fill="var(--teal-soft)"/>
    <path d="M0 648Q280 600 562 643T1200 630V760H0Z" fill="var(--sage-soft)"/>
    <use href="#truss" x="600"/>
    {[-1,1].map(side=><g key={side}>
      <path d={`M${600+side*64} 90q${side*320} 143 ${side*700} -36`} fill="none" stroke="var(--ink-secondary)" strokeWidth="3"/>
      {[0,1,2].map(i=><g key={i} transform={`translate(${600+side*(154+i*10)},${226+100*i})`}>
        <use href="#disc"/>
        {[0,7].map(d=><path key={d} d={`M0 ${55+d}q${side*360} 86 ${side*690} -34`} fill="none" stroke={VOLTAGE_COLORS['500kV']} strokeWidth="3.6"/>)}
      </g>)}
    </g>)}
    <text x="600" y="62" textAnchor="middle" fontSize="25" fontWeight="700">500 kV · Double circuit</text>
    {callouts.map(([id,x,y,tx,ty])=><g key={id} className="annotation" role="button" tabIndex={0} onClick={()=>select(id)}
      onKeyDown={e=>{if(e.key==='Enter')select(id)}}>
      <path d={`M${x+136} ${y+52} L${tx} ${ty}`} stroke="var(--teal)" strokeWidth="2" fill="none"/>
      <circle cx={tx} cy={ty} r="6" fill="var(--teal)"/>
      <rect x={x} y={y} width="283" height="104" rx="9"/>
      <image href={'./photos/'+id+'.jpg'} x={x+9} y={y+9} width="86" height="86" preserveAspectRatio="xMidYMid slice"/>
      <text x={x+99} y={y+39} fontSize="16" fill="var(--teal)">{COMPONENT_BY_ID[id].section}</text>
      <text x={x+99} y={y+65} fontSize="15" fontWeight="bold">{COMPONENT_BY_ID[id].shortName}</text>
    </g>)}
    <text x="600" y="716" textAnchor="middle" fontSize="19">Each side carries three phases. Insulators separate live conductors from the steel frame.</text>
    <text x="210" y="575" textAnchor="middle" fontSize="22" fontWeight="700">Circuit A</text>
    <text x="975" y="575" textAnchor="middle" fontSize="22" fontWeight="700">Circuit B</text>
  </g>;
}
