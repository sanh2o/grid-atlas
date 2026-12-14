import { useMemo } from 'react';
import type { DispatchHourResult, FuelType, GlobalSimState } from '../../types/grid';
import { simulateHour } from '../../sim/annualDispatchEngine';
import { plants, fleet, gw } from '../../data/plants';

export function PlantDetails({ fuel, state, hour }: {fuel: FuelType; state: GlobalSimState; hour: DispatchHourResult}) {
  const {units, output, available, capacity, floor, curtailed, inertia} = fleet(hour, fuel);
  const day = useMemo(() => Array.from({length:24}, (_,hourOfDay) =>
    fleet(simulateHour({...state,hourOfDay}), fuel)), [state, fuel]);
  const status = available < 1 ? 'Unavailable' : curtailed > 1 ? 'Curtailed' : output < 1 ? 'On standby' :
    floor > 0 && output <= floor+1 ? 'At minimum' : output >= available-1 ? 'All available power in use' : 'Partly loaded';
  return <section className="plant-detail" style={{color:'var(--'+fuel+')'}}>
    <div className="between"><strong>{plants[fuel].role}</strong><span>{status}</span></div>
    <p>{plants[fuel].text}</p>
    <div className="between"><b>{gw(output)} GW now</b><span>{gw(capacity)} GW installed</span></div>
    <svg viewBox="-2 0 316 92" role="img" aria-label="Hourly fleet output compared with available power and minimum output">
      {day.map((d,i) => <g key={i} transform={`translate(${13*i},0)`}>
        <title>{i}:00 · {gw(d.output)} GW of {gw(d.available)} GW available</title>
        <rect width="10" height={68*d.available/capacity} y={74-68*d.available/capacity} fill="var(--border-hairline)"/>
        <rect width="10" height={68*d.output/capacity} y={74-68*d.output/capacity} fill="currentColor"/>
        {i===Math.floor(hour.hourOfDay) && <rect x="-1" y="2" width="12" height="73" stroke="var(--ink-primary)" fill="none"/>}
        {i%6===0 && <text y="89" fontSize="11" fill="var(--ink-secondary)">{String(i).padStart(2,'0')}:00</text>}
      </g>)}
      {floor>0 && <path d={`M0 ${74-68*floor/capacity}h310`} stroke="var(--ink-primary)" strokeDasharray="4 3" strokeWidth="1.5"/>}
    </svg>
    <small><b style={{color:'currentColor'}}>■ Output</b>　□ Available　{floor>0 && '┄ Minimum'}</small>
    <dl>{[['Available',gw(available)+' GW'],['Minimum',gw(floor)+' GW'],['Curtailed',gw(curtailed)+' GW'],['Inertia',inertia.toFixed(1)+' GW·s']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {units.map(u=><div key={u.unitId} className="between unit"><span>{u.name}</span><b>{gw(u.dispatchedMw)} GW</b></div>)}
    <small>Simulated eastern fleet · {hour.physicalConstraints?'operating limits on':'ideal market, limits off'}</small>
  </section>;
}
