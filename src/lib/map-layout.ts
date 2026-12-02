import type { Objective, Point } from "./battlefield-data.ts";

export type Camera = { zoom: number; x: number; y: number };
export type Frame = { width: number; height: number };
export const home: Camera = {zoom:1,x:0,y:0};
export const maxZoom = 4;
export const cap = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export function constrain(c: Camera, frame: Frame, fit: Frame): Camera {
  const rangeX = Math.max(0, (fit.width*c.zoom-frame.width)/2);
  const rangeY = Math.max(0, (fit.height*c.zoom-frame.height)/2);
  return {...c,x:cap(c.x,-rangeX,rangeX),y:cap(c.y,-rangeY,rangeY)};
}

export function zoomAt(c: Camera, at: Point, zoom: number, frame: Frame, fit: Frame): Camera {
  const z = cap(zoom,1,maxZoom);
  const ratio = z/c.zoom;
  return constrain({zoom:z, x:at.x-(at.x-c.x)*ratio, y:at.y-(at.y-c.y)*ratio},frame,fit);
}
export const project = (p: Point, fit: Frame): Point => ({x:p.x*fit.width/1000,y:p.y*fit.height/1000});
type Marker = { objective: Objective; anchor: Point; center: Point; size: number };
type Footprint = { center: Point; radius: number };

// Reference Map v1.0: measured artwork footprints, not gameplay positions.
export const printedBoss = [{x:404,y:157},{x:598,y:810}] as const;

export function layoutMarkers(objectives: Objective[], plane: Frame, displayWidth: number): Marker[] {
  if (plane.width <= 0 || plane.height <= 0) return [];
  const nominal = cap(18+displayWidth*.017,23,35);
  const placed: Marker[] = [];
  const occupied: Footprint[] = printedBoss.map(p=>({center:project(p,plane),radius:plane.width*.035}));
  const remaining = objectives.map(o=>({objective:o,anchor:project(o.point,plane)}));
  for (const {objective,anchor} of remaining) {
    const preferred = objective.type === "apparent_jungle_camp" ? nominal*.88 : nominal;
    const minSize = Math.min(preferred,18);
    const sizes = [preferred, Math.max(minSize,preferred*.88), Math.max(minSize,preferred*.76),minSize];
    const candidates: {center:Point; size:number; score:number}[] = [];
    for (const size of new Set(sizes)) {
      const isBoss = objective.type === "neutral_boss_spawn_location";
      // Position the badge beside the printed icon even if the anchor is exactly at its center.
      const radius = size*.65;
      const base = isBoss ? Math.min(plane.width*.035+radius+3,plane.width*.12) : 0;
      for (const step of [0,4,8,12,18,25,32]) {
        const offset = base+step;
        const angles = offset ? (isBoss ? [0,180,90,270,45,135,225,315] : [0,45,90,135,180,225,270,315]) : [0];
        for (const a of angles) {
          const angle = a*Math.PI/180;
          const center = {x:cap(anchor.x+Math.cos(angle)*offset,radius,plane.width-radius),y:cap(anchor.y+Math.sin(angle)*offset,radius,plane.height-radius)};
          const overlap = occupied.reduce((sum,o)=>sum+Math.max(0,radius+o.radius+2-Math.hypot(center.x-o.center.x,center.y-o.center.y)),0);
          const encroachment = remaining.reduce((sum,p)=>p.objective.id === objective.id ? sum :
            sum+Math.max(0,radius+4-Math.hypot(center.x-p.anchor.x,center.y-p.anchor.y)),0);
          candidates.push({center,size,score:overlap*150+encroachment*5+Math.hypot(center.x-anchor.x,center.y-anchor.y)+(preferred-size)*.7});
        }
      }
    }
    const best = candidates.reduce((a,b)=>b.score<a.score?b:a);
    placed.push({objective,anchor,center:best.center,size:best.size});
    occupied.push({center:best.center,radius:best.size*.65});
  }
  return placed;
}
