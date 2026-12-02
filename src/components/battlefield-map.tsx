"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { mapImage, mapSize, type Objective } from "../lib/battlefield-data";
import { objectiveIcon } from "../lib/icons";
import { constrain, home, layoutMarkers, maxZoom, zoomAt } from "../lib/map-layout";

export function BattlefieldMap({image=mapImage,objectives,selected,onSelect}:{
  image?:string;objectives:Objective[];selected?:string;onSelect:(id:string)=>void;
}) {
  const host=useRef<HTMLDivElement>(null);
  const [viewport,setViewport]=useState({width:0,height:0});
  const [camera,setCamera]=useState(home);
  const [dragging,setDragging]=useState(false);
  const [imageError,setImageError]=useState(false);
  const drag=useRef<{id:number;x:number;y:number}|null>(null);
  useEffect(()=>{
    const node=host.current;
    if (!node) return;
    const ro=new ResizeObserver(([e])=>setViewport({width:e.contentRect.width,height:e.contentRect.height}));
    ro.observe(node);
    return ()=>ro.disconnect();
  },[]);
  const ratio=Math.min(viewport.width/mapSize.width,viewport.height/mapSize.height);
  const fit=useMemo(()=>({width:mapSize.width*ratio,height:mapSize.height*ratio}),[ratio]);
  const view=constrain(camera,viewport,fit);
  const plane=useMemo(()=>({width:fit.width*view.zoom,height:fit.height*view.zoom}),[fit,view.zoom]);
  const markers=useMemo(()=>layoutMarkers(objectives,plane,viewport.width),[objectives,plane,viewport.width]);
  const zoom=(delta:number)=>setCamera(c=>zoomAt(constrain(c,viewport,fit),{x:0,y:0},c.zoom*delta,viewport,fit));
  const pan=(x:number,y:number)=>setCamera(c=>{
    const v=constrain(c,viewport,fit);
    return constrain({...v,x:v.x+x,y:v.y+y},viewport,fit);
  });
  function key(e:KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    switch(e.key) {
      case "ArrowLeft": pan(55,0); break; case "ArrowRight": pan(-55,0); break;
      case "ArrowUp": pan(0,55); break; case "ArrowDown": pan(0,-55); break;
      case "+": case "=": zoom(1.25); break; case "-": zoom(.8); break;
      case "Home": case "0": setCamera(home); break;
      default: return;
    }
    e.preventDefault();
  }
  function down(e:PointerEvent<HTMLDivElement>) {
    if (e.button!==0 || !e.isPrimary || view.zoom<=1 || (e.target as Element).closest("[data-objective]")) return;
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const current=drag.current;
    if (!current || current.id!==e.pointerId) return;
    pan(e.clientX-current.x,e.clientY-current.y);
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  function up(e:PointerEvent<HTMLDivElement>) {
    if (drag.current?.id!==e.pointerId) return;
    drag.current=null;
    setDragging(false);
  }
  const x=(viewport.width-plane.width)/2+view.x, y=(viewport.height-plane.height)/2+view.y;
  return <>
    <div className="map-tools">
      <div className="zoom-controls" role="group" aria-label="Zoom controls">
        <button className="button zoom-button" aria-label="Zoom out" disabled={view.zoom<=1} onClick={()=>zoom(.8)}>−</button>
        <output aria-label="Zoom level">{Math.round(view.zoom*100)}%</output>
        <button className="button zoom-button" aria-label="Zoom in" disabled={view.zoom>=maxZoom} onClick={()=>zoom(1.25)}>+</button>
      </div>
      <div className="pan-controls" role="group" aria-label="Pan controls">
        {([["left","←",55,0],["up","↑",0,55],["down","↓",0,-55],["right","→",-55,0]] as const).map(([direction,symbol,x,y])=>
          <button key={direction} className="button pan-button" aria-label={`Pan ${direction}`} disabled={view.zoom<=1} onClick={()=>pan(x,y)}>{symbol}</button>)}
      </div>
      <button className="button" onClick={()=>setCamera(home)}>Reset view</button>
      <span id="map-keys" className="map-hint">Zoom in, then drag to pan. Keyboard: + / −, arrows, Home.</span>
    </div>
    <div ref={host} className={"map-window"+(view.zoom>1?" zoomed":"")+(dragging?" dragging":"")}
      role="region" tabIndex={0} aria-label="Interactive battlefield map" aria-describedby="map-keys"
      onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      {viewport.width>0&&<svg width="100%" height="100%" viewBox={`0 0 ${viewport.width} ${viewport.height}`} aria-label="Battlefield terrain and selectable objectives">
        <g transform={`translate(${x} ${y})`}>
          <rect width={plane.width} height={plane.height} fill="#192823"/>
          <image href={image} width={plane.width} height={plane.height} onError={()=>setImageError(true)} aria-hidden="true"/>
          {!imageError&&<g aria-hidden="true" className="leader-lines">
            {markers.map(({objective,anchor,center})=>Math.hypot(anchor.x-center.x,anchor.y-center.y)>.5&&
              <g key={objective.id}><line x1={anchor.x} y1={anchor.y} x2={center.x} y2={center.y}/>
                <circle cx={anchor.x} cy={anchor.y} r="2.1"/></g>)}
          </g>}
          {!imageError&&markers.map(({objective,anchor,center,size})=>
            <g key={objective.id} transform={`translate(${center.x} ${center.y})`} data-objective={objective.id}
              data-anchor={`${anchor.x},${anchor.y}`} role="button" tabIndex={0} aria-label={objective.id}
              aria-pressed={selected===objective.id} className={`marker ${objective.verification}`}
              onClick={()=>onSelect(objective.id)}
              onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(objective.id);}}}>
              <title>{objective.id}</title>
              <circle className="marker-hit" r={Math.max(12,size*.65)}/>
              <circle className="marker-ring" r={size*.61}/>
              <image href={objectiveIcon(objective)} x={-size/2} y={-size/2} width={size} height={size} pointerEvents="none"/>
            </g>)}
        </g>
      </svg>}
      {imageError&&<p className="map-error" role="alert">The battlefield PNG could not be loaded. Objective details are still available in the list.</p>}
    </div>
  </>;
}
