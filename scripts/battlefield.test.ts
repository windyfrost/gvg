import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {layers, parseBattlefield, toWireFormat, webAssetUrl} from "../src/lib/battlefield-data.ts";
import {constrain, home, layoutMarkers, project, zoomAt} from "../src/lib/map-layout.ts";
import {RemoteBattlefieldProvider} from "../src/lib/remote-battlefield.ts";

const load=()=>JSON.parse(readFileSync(new URL("../public/assets/maps/battlefield.json",import.meta.url),"utf8"));
const data=parseBattlefield(load());

test("preserves all original objectives and exact normalized source coordinates",()=>{
  assert.equal(data.objectives.length,20);
  assert.deepEqual(layers.map(l=>data.objectives.filter(o=>o.type===l.key).length),[6,2,2,8,2]);
  assert.deepEqual(data.objectives.map(o=>o.point),load().objectives.map((o:{coordinates:unknown})=>o.coordinates));
  assert.ok(data.objectives.every(o=>o.verification==="provisional"));
  assert.deepEqual(parseBattlefield(toWireFormat(data)),data);
});
test("only allows known map and icon paths",()=>{
  assert.equal(webAssetUrl("/workspace/assets/maps/battlefield.png"),"/assets/maps/battlefield.png");
  assert.equal(webAssetUrl("/workspace/assets/icons/goose_blue.png"),"/assets/icons/goose_blue.png");
  for (const path of ["https://example.com/assets/maps/battlefield.png","/assets/icons/../maps/battlefield.png",
    "/assets/icons/boss_neutral.png?x=1","//assets/icons/goose_blue.png","/assets/icons/untrusted.svg","/assets/icons/%2e%2e"]) {
    assert.throws(()=>webAssetUrl(path));
  }
});
test("rejects invalid axes, unknown phases, duplicate ids and unexpected factions",()=>{
  const changes = [
    (r:ReturnType<typeof load>)=>{r.objectives[0].coordinates.x=1001;},
    (r:ReturnType<typeof load>)=>{r.objectives[0].coordinates.x="385";},
    (r:ReturnType<typeof load>)=>{r.objectives[0].objective_type="implied_enemy";},
    (r:ReturnType<typeof load>)=>{r.objectives[1].id=r.objectives[0].id;},
    (r:ReturnType<typeof load>)=>{r.objectives[0].faction="FRIENDLY";},
    (r:ReturnType<typeof load>)=>{r.coordinate_system.x_direction="left";},
  ];
  for (const change of changes) {const raw=load();change(raw);assert.throws(()=>parseBattlefield(raw));}
  const raw=load();
  raw.objectives[0].verification_status="unrecognized";
  raw.objectives[1].verification_status="commander_verified";
  assert.equal(parseBattlefield(raw).objectives[0].verification,"unverified");
  assert.equal(parseBattlefield(raw).objectives[1].verification,"confirmed");
});
test("small and large map displays retain immutable anchors and displace boss overlays",()=>{
  for (const w of [300,475,750]) {
    const plane={width:w,height:w*1402/1122};
    const markers=layoutMarkers(data.objectives,plane,w);
    assert.equal(markers.length,20);
    for (const m of markers) {
      assert.deepEqual(m.anchor,project(m.objective.point,plane));
      assert.ok(m.center.x>=m.size/2&&m.center.x<=w-m.size/2);
      if (m.objective.type==="neutral_boss_spawn_location") assert.ok(Math.hypot(m.center.x-m.anchor.x,m.center.y-m.anchor.y)>m.size/2);
    }
    const distances=markers.flatMap((a,i)=>markers.slice(i+1).map(b=>
      Math.hypot(a.center.x-b.center.x,a.center.y-b.center.y) - (a.size+b.size)*.61));
    assert.ok(Math.min(...distances)>=0,"visible badge rings do not overlap");
  }
});
test("camera clamps pan and preserves home and zoom limits",()=>{
  const frame={width:500,height:500},fit={width:400,height:500};
  assert.deepEqual(constrain({zoom:1,x:5,y:5},frame,fit),home);
  assert.deepEqual(constrain({zoom:2,x:1000,y:-1000},frame,fit),{zoom:2,x:150,y:-250});
  assert.equal(zoomAt(home,{x:0,y:0},99,frame,fit).zoom,4);
});
test("remote transport keeps tokens server-side, rejects malformed and oversized JSON",async()=>{
  const endpoint="https://map.example.test/battlefield";
  assert.throws(()=>new RemoteBattlefieldProvider("http://map.example.test","token"));
  assert.throws(()=>new RemoteBattlefieldProvider("https://user@map.example.test","token"));
  const provider = new RemoteBattlefieldProvider(endpoint,"test-token",async (url,init)=>{
    assert.equal(String(url),endpoint);
    assert.equal(new Headers(init?.headers).get("authorization"),"Bearer test-token");
    assert.equal(init?.cache,"no-store");
    assert.equal(init?.redirect,"error");
    return Response.json({...load(), private_notes:"not part of allowed output"});
  });
  assert.deepEqual(await provider.read(),data);
  for (const [payload,contentType] of [["{bad json","application/json"],["a".repeat(262145),"application/json"],["{}","text/plain"]]) {
    const invalid=new RemoteBattlefieldProvider(endpoint,"test-token",async()=>new Response(payload,{headers:{"Content-Type":contentType}}));
    await assert.rejects(invalid.read());
  }
});
