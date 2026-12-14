import { Atom, BatteryCharging, Factory, Flame, Sun, Waves, Wind, Zap } from 'lucide-react';
import type { DispatchHourResult } from '../../types/grid';
import { EAST_JAPAN_LINES } from '../../data/gridTopology';
import { fleet, gw, plants } from '../../data/plants';
import { coast } from '../../data/coast';

type Point = [number, number];
const nodes: Record<string,Point> = {
  bus_hokkaido:[659,178], bus_tohoku_north:[644,313], bus_fukushima:[633,480],
  bus_niigata:[559,482], bus_gunma:[556,548], bus_shin_shinano:[519,558],
  bus_ibaraki:[627,553], bus_tokyo_core:[588,597], bus_yokohama:[575,611], bus_chiba:[608,612]
};
const markers = [
  ['wind',822,278,'Wind',Wind,'bus_tohoku_north'],
  ['solar',822,365,'Solar PV',Sun,'bus_fukushima'],
  ['coal',822,452,'Coal',Factory,'bus_ibaraki'],
  ['bess',822,539,'Battery',BatteryCharging,'bus_chiba'],
  ['lng_ccgt',822,626,'Gas · CCGT',Flame,'bus_yokohama'],
  ['nuclear',171,345,'Nuclear',Atom,'bus_niigata'],
  ['pumped_hydro',171,432,'Pumped hydro',Waves,'bus_gunma'],
  ['ocgt_peaker',171,519,'Gas · peaker',Zap,'bus_shin_shinano'],
] as const;
const fc = 'frequency_converter_50_60';
const cable = 'hvdc_submarine_cable';
function action(id:string, choose:(id:string)=>void) {
  return {role:'button',tabIndex:0,onClick:()=>choose(id),onKeyDown:(e:React.KeyboardEvent)=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(id)}
  }};
}
type Props = { hour: DispatchHourResult; select:(id:string)=>void; highlight?:string };
export function MacroIslandLayer({hour,select,highlight}:Props){
  return <g className="islands">
    <defs>
      <path id="land" d={coast}/>
      <clipPath id="coast"><use href="#land"/></clipPath>
      <pattern id="graticule" width="94" height="115" x="36" y="3.25" patternUnits="userSpaceOnUse">
        <path d="M0 115V0H94" stroke="currentColor" strokeWidth="1.3" fill="none" opacity=".09"/>
      </pattern>
    </defs>
    <rect width="4000" height="2400" x="-1400" y="-800" fill="url(#graticule)"/>
    <use href="#land" stroke="var(--shelf)" strokeWidth="13" strokeLinejoin="round"/>
    <use href="#land" fill="var(--land)" stroke="var(--shore)" strokeWidth="2"/>
    <image href="./relief.png" x="-11" y="-54.25" width="1222" height="805" preserveAspectRatio="none" clipPath="url(#coast)" opacity=".66" style={{mixBlendMode:'multiply'}}/>
    <g className="sea" textAnchor="middle">
      <text x="399" y="260">Sea of Japan</text>
      <text x="1015" y="218">Pacific Ocean</text>
    </g>
    <g className="region"><text x="685" y="139">HOKKAIDO</text><text x="683" y="389">TOHOKU</text>
      <text x="287" y="615">KANSAI</text><text x="403" y="600">CHUBU</text></g>
    <g {...action(fc,select)} aria-label="Western Japan and frequency converters" className="route">
      <title>60 Hz network · Osaka to Nagoya and the eastern converters</title>
      <path d="M389 655L457 624L519 558" className="wire" stroke="var(--west)"/>
      <path d="M389 655L457 624L519 558" stroke="transparent" strokeWidth="24" fill="none"/>
      <circle cx="389" cy="655" r="7"/><circle cx="457" cy="624" r="7"/>
      <text x="356" y="686">Osaka</text><text x="447" y="657">Nagoya</text>
    </g>
    {EAST_JAPAN_LINES.map(line=>{
      const flow=hour.lineFlows.find(f=>f.lineId===line.id)!;
      const id = line.isSubmarine?cable:line.isHvdc?fc:line.voltageTier==='275kV'?'xlpe_tunnel_275kv':'lattice_tower_500kv';
      const d='M'+nodes[line.fromBusId].join(' ')+(line.isSubmarine?'L623 213L638 263':'')+'L'+nodes[line.toBusId].join(' ');
      return <g key={line.id} {...action(id,select)} className="route" aria-label={line.name}>
        <title>{line.name} · illustrative {flow.flowMw.toLocaleString()} MW</title>
        <path d={d} className="wire" stroke={line.isHvdc?'var(--dc)':'var(--east)'} strokeDasharray={line.isHvdc?'9 5':undefined}/>
        {flow.flowMw>0 && <path d={d} className="flow"/>}
        <path d={d} strokeWidth="19" stroke="transparent" fill="none"/>
      </g>
    })}
    <g className="towns">
      {Object.entries(nodes).map(([id,[x,y]])=><circle key={id} cx={x} cy={y} r={id==='bus_tokyo_core'?10:6}/>)}
      <text x="556" y="171">Sapporo</text><text x="665" y="342">Aomori</text>
      <text x="652" y="467">Fukushima</text><text x="451" y="453">Niigata</text>
      <text x="630" y="589" className="tokyo">Tokyo</text>
    </g>
    <g {...action(cable,select)} className="tie" aria-label="Northern submarine cable">
      <path d="M636 241H706"/><text x="716" y="248">Kitahon · HVDC</text>
    </g>
    <g {...action(fc,select)} className="tie" aria-label="East–west converter">
      <rect x="510" y="549" width="18" height="18" transform="rotate(45 519 558)"/>
      <path d="M519 570L523 686H562"/><text x="574" y="693">60 → 50 Hz · {hour.westImportMw} MW</text>
    </g>
    {markers.map(([fuel,x,y,label,Icon,key])=>{
      const [tx,ty]=nodes[key], left=x<600;
      const {output}=fleet(hour,fuel);
      return <g key={fuel} className={'pin '+(highlight===plants[fuel].id?'chosen':'')}
        style={{color:'var(--'+fuel+')'}} {...action(plants[fuel].id,select)} aria-label={'Inspect '+plants[fuel].name}>
        <path d={`M${left?x+214:x} ${y+30}h${left?38:-38}L${tx} ${ty}`} fill="none" stroke="var(--leader)" strokeWidth="1.6" strokeDasharray="4 4"/>
        <g transform={`translate(${x} ${y})`}>
          <rect width="214" height="60" rx="11"/>
          <circle cx="31" cy="30" r="21" fill="currentColor"/>
          <Icon x={18} y={17} size={26} color="white"/>
          <text x="63" y="25">{label}</text>
          <text x="63" y="47" className="pin-val">{output<1?'Idle':gw(output)+' GW'}</text>
        </g>
      </g>
    })}
  </g>;
}

