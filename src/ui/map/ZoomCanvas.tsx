import { useEffect, useRef, useState, type ReactNode } from 'react';
import {select, zoom, zoomIdentity, type ZoomBehavior} from 'd3';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { ZOOM_LEVEL_META } from '../../data/gridTopology';
import type { ZoomLevel } from '../../types/grid';

type Props={level:ZoomLevel; extruded:boolean; children:ReactNode; reset:number};
export function ZoomCanvas({level,extruded,children,reset}:Props) {
  const surface=useRef<SVGSVGElement>(null);
  const world=useRef<SVGGElement>(null);
  const behavior=useRef<ZoomBehavior<SVGSVGElement,unknown>>(null);
  const [narrow,setNarrow]=useState(()=>window.innerWidth<=620);
  useEffect(()=>{
    const query=window.matchMedia('(max-width:620px)');
    const update=()=>setNarrow(query.matches);
    query.addEventListener('change',update);
    return ()=>query.removeEventListener('change',update);
  },[]);
  const meta=ZOOM_LEVEL_META[level];
  useEffect(()=>{
    const svg=select(surface.current!);
    const tool=zoom<SVGSVGElement,unknown>().scaleExtent([1,5])
      .translateExtent([[-100,-50],[1300,810]])
      .on('zoom',event=>{
        world.current?.setAttribute('transform',event.transform.toString());
        surface.current?.parentElement?.classList.toggle('magnified',event.transform.k>1.01);
      });
    behavior.current=tool;
    svg.call(tool).call(tool.transform,zoomIdentity);
    return ()=>{svg.interrupt().on('.zoom',null)};
  },[level,extruded,reset]);
  const change=(factor:number)=>{
    const svg=select(surface.current!);
    const tool=behavior.current!;
    if(factor) svg.call(tool.scaleBy,factor);
    else svg.call(tool.transform,zoomIdentity);
  };
  return <div className={'canvas '+(extruded?'extruded':level===0?'regional':'diagram')}>
    <svg ref={surface} viewBox={narrow&&level===0&&!extruded?'145 -40 930 890':'0 0 1200 760'} aria-label={extruded?'Grid elevation':meta.label} className="viewport">
      <g ref={world}>
        <g transform={extruded || level<2 ? undefined : `translate(600,380) scale(${meta.defaultScale}) translate(${-meta.focusX},${-meta.focusY})`}>
          {children}
        </g>
      </g>
    </svg>
    <div className="pan-tools">
      <button aria-label="Zoom in" onClick={()=>change(1.45)}><Plus/></button>
      <button aria-label="Zoom out" onClick={()=>change(1/1.45)}><Minus/></button>
      <button aria-label="Reset zoom" onClick={()=>change(0)}><RotateCcw/></button>
    </div>
    {level===0 && !extruded && <>
      <div className="map-title"><span className="eyebrow">Japan　/　Regional network</span>
        <h1>Hokkaido to Kansai</h1><p>Select a plant to follow its output through the day.</p>
      </div>
      <div className="legend"><span>50 Hz east</span><span>60 Hz west</span><span>DC link</span></div>
      <small className="source">Schematic routes · Fleet totals · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></small>
    </>}
  </div>;
}
