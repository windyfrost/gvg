"use client";
import { useEffect, useMemo, useState } from "react";
import { layers, parseBattlefield, type Battlefield, type Layer, type Objective } from "../lib/battlefield-data";
import { iconUrl } from "../lib/icons";
import { BattlefieldMap } from "./battlefield-map";
const allLayers = layers.map(l=>l.key);
const statusNames = {confirmed:"Confirmed",provisional:"Provisional",unverified:"Unverified"};
const number = (n:number)=>n.toString();

function Inspection({objective,onClear}:{objective:Objective|undefined;onClear:()=>void}) {
  return <section className="panel inspector" id="objective-inspector" aria-labelledby="inspector-title">
    <div className="panel-heading"><span className="eyebrow">03 / INTEL</span><h2 id="inspector-title">Objective inspector</h2></div>
    <div aria-live="polite" className="inspection-content">
      {!objective ? <div className="empty-intel"><span aria-hidden="true">⌖</span><p>Select a marker on the map or in the objective list to inspect it.</p></div> :
        <>
          <div className="inspection-title"><h3>{objective.id}</h3><button className="mini-button" onClick={onClear} aria-label="Clear selected objective">×</button></div>
          <dl>
            <div><dt>Type</dt><dd>{layers.find(l=>l.key===objective.type)?.label}</dd></div>
            <div><dt>Faction</dt><dd className={"faction "+objective.faction.toLowerCase()}>{objective.faction}</dd></div>
            <div><dt>Coordinates</dt><dd><span className="coord">X {number(objective.point.x)} / Y {number(objective.point.y)}</span></dd></div>
            <div><dt>Verification</dt><dd><span className={"status "+objective.verification}>{statusNames[objective.verification]}</span></dd></div>
          </dl>
          {objective.verification !== "confirmed" && <p className="qualification">Do not treat this position as confirmed. Source status: <code>{objective.reportedStatus}</code>.</p>}
        </>
      }
    </div>
  </section>;
}

export function BattlefieldConsole({initial,interval}:{initial:Battlefield|null;interval:number}) {
  const [data,setData]=useState(initial);
  const [stale,setStale]=useState(!initial);
  const [enabled,setEnabled]=useState<Layer[]>(allLayers);
  const [selectedId,select]=useState<string|null>(null);
  useEffect(()=>{
    let stopped=false, timer:ReturnType<typeof setTimeout>|undefined, controller:AbortController|undefined;
    async function check() {
      if (stopped || document.hidden || controller) return;
      controller=new AbortController();
      const local=controller;
      const timeout=setTimeout(()=>local.abort(),8000);
      try {
        const response=await fetch("/api/battlefield",{cache:"no-store",signal:local.signal,headers:{Accept:"application/json"}});
        if (!response.ok) throw new Error("Battlefield response failed");
        const next=parseBattlefield(await response.json());
        if (!stopped) {setData(current=>JSON.stringify(current)===JSON.stringify(next)?current:next);setStale(false);}
      } catch { if (!stopped) setStale(true); }
      finally {
        clearTimeout(timeout);
        controller=undefined;
        if (!stopped && !document.hidden) timer=setTimeout(check,interval*1000);
      }
    }
    function visibility() {
      clearTimeout(timer);
      if (!document.hidden) void check();
    }
    timer=setTimeout(check,initial ? interval*1000 : 0);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{stopped=true;clearTimeout(timer);controller?.abort();document.removeEventListener("visibilitychange",visibility);};
  },[initial,interval]);
  const visible=useMemo(()=>data?.objectives.filter(o=>enabled.includes(o.type))??[],[data,enabled]);
  const selected=visible.find(o=>o.id===selectedId);
  const toggle=(key:Layer)=>{
    if (selected?.type===key) select(null);
    setEnabled(previous=>previous.includes(key)?previous.filter(l=>l!==key):[...previous,key]);
  };
  const confirmedCount=data?.objectives.filter(o=>o.verification==="confirmed").length??0;
  return <>
    <div className="data-strip">
      <span><i className="indicator" aria-hidden="true"/> {data?.version??"Map data unavailable"}</span>
      <span>{data ? `${data.objectives.length} objectives · ${confirmedCount} confirmed` : "Waiting for battlefield data"}</span>
      {stale&&<span role="status" className="stale">{data ? "Refresh unavailable · showing last loaded data" : "Retrying automatically"}</span>}
    </div>
    <div className="operations-grid">
      <section className="panel map-panel" aria-labelledby="map-title">
        <div className="panel-heading map-heading"><div><span className="eyebrow">01 / FIELD VIEW</span><h2 id="map-title">Tactical map</h2></div>
          <div className="map-status-key"><span className="status provisional">Provisional</span><span className="status confirmed">Confirmed</span></div>
        </div>
        <BattlefieldMap image={data?.image} objectives={visible} selected={selected?.id} onSelect={select}/>
        <footer className="map-footer"><span>{visible.length} visible</span>{selected && <a href="#objective-inspector">{selected.id} ↓</a>}<span>0–1000 image coordinates · origin: top left</span></footer>
      </section>
      <aside className="secondary" aria-label="Battlefield controls and intel">
        <section className="panel layer-panel" aria-labelledby="layer-title">
          <div className="panel-heading"><span className="eyebrow">02 / OVERLAYS</span><h2 id="layer-title">Objective layers</h2></div>
          <div className="bulk"><button className="button" onClick={()=>setEnabled(allLayers)}>Show all</button>
            <button className="button" onClick={()=>{setEnabled([]);select(null);}}>Hide all</button></div>
          <div className="layer-list">
            {layers.map(l=><label key={l.key} className="layer">
              <span className="layer-art" aria-hidden="true">{l.icons.map(k=>
                // eslint-disable-next-line @next/next/no-img-element
                <img key={k} src={iconUrl(k)} width="19" height="19" alt=""/>)}</span>
              <span><strong>{l.label}</strong><small>{l.caption}</small></span>
              <span className="layer-count" aria-hidden="true">{data?.objectives.filter(o=>o.type===l.key).length??0}</span>
              <input type="checkbox" aria-label={l.label} checked={enabled.includes(l.key)} onChange={()=>toggle(l.key)}/>
            </label>)}
          </div>
          <div className="layer-note">
            <p><b>Blue</b> and <b>Red</b> are faction labels, not friendly or hostile sides.</p>
            <p>Gold dragons are printed on the base map and remain visible when the Boss overlay is off.</p>
          </div>
        </section>
        <Inspection objective={selected} onClear={()=>select(null)}/>
        <details className="panel directory">
          <summary>Objective list <span>{visible.length}</span></summary>
          <ul>{visible.map(o=><li key={o.id}><button aria-pressed={selected?.id===o.id} onClick={()=>select(o.id)}>{o.id}<span>{statusNames[o.verification]}</span></button></li>)}</ul>
          {!visible.length&&<p>No visible objectives.</p>}
        </details>
      </aside>
    </div>
  </>;
}
