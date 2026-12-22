import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { slotValue, fixedRoomClock, optionalModelLane } from "../packages/avante-engine/src/room-session.js";
import { vendingTick, available, createRainBlock, street, greeting } from "../packages/avante-engine/src/rain-block.js";
import { asphaltMask } from "../packages/avante-engine/src/wet-asphalt.js";
import { collectKnowledgeIndex } from "./lib/knowledge-sources.mjs";
import { searchKnowledge } from "../packages/avante-engine-sdk/src/ava-index.js";

const tape = new Map([[0,"open"],[195,"yuzu"],[196,"tea"],[198,"collect"],
  [240,"collect"],[241,"open"],[244,"inspect"],[249,"open"],[253,"open"]]);
function replay(schedule, world) {
  const clock = fixedRoomClock();
  const s = world?.state ?? {phase:"idle"};
  const events = [];
  let now = 0, frame = 0;
  while (clock.tick < 300) {
    clock.frame(now,tick=>{
      if (tick >= 300) return;
      const action = tape.get(tick);
      const accepted = world ? world.step({forward:Number(tick<210),action}).accepted :
        vendingTick(s,{x:0,z:Math.max(-3.86,4-tick*.04)},action);
      if (accepted) events.push([tick,action]);
    });
    if (frame === 9) { clock.pause(); now+=90000; }
    now += schedule[frame++ % schedule.length];
  }
  return {s,events,room:world?.room};
}
const slow = [16,70,600,35,43], fast = [7,11,8,10];
test("equal completed ticks yield one can and one open across stalls and resume",()=>{
  const a = replay(slow);
  assert.deepEqual(a,replay(fast));
  assert.deepEqual(a.events,[[195,"yuzu"],[240,"collect"],[244,"inspect"],[249,"open"]]);
  assert.deepEqual(a.s.can,{drink:"Yuzu soda",open:true});
  assert.deepEqual(available(a.s),[]);
  const clock = fixedRoomClock();
  clock.frame(0,()=>{});
  clock.frame(60000,()=>{});
  assert.equal(clock.tick,6);
  clock.pause();
  clock.frame(120000,()=>assert.fail("hidden time advanced"));
});
test("actions require the front of the machine and a dispensed, inspected can",()=>{
  const front = {x:0,z:-3};
  for (const pos of [{x:0,z:-5.5},{x:2,z:-3},{x:0,z:4}]) {
    const s = {phase:"idle"};
    for (const action of ["tea","yuzu","collect","inspect","open","bad"]) assert.equal(vendingTick(s,pos,action),false);
    assert.equal(s.phase,"idle");
  }
  const s={phase:"idle"};
  assert(vendingTick(s,front,"tea"));
  for (let i=0;i<41;i++) assert(!vendingTick(s,front,"collect"));
  assert(!vendingTick(s,{x:0,z:5},"collect"));
  assert(vendingTick(s,front,"collect"));
  const can=s.can;
  assert.equal(can.drink,"Roasted tea");
  assert(!vendingTick(s,front,"collect"));
  assert(!vendingTick(s,front,"open"));
  assert(vendingTick(s,front,"inspect"));
  assert(vendingTick(s,front,"open"));
  assert(!vendingTick(s,front,"open"));
  assert.equal(s.can,can);
});
test("cosmetic addresses survive extra leaves, quality changes and delivery order",()=>{
  const before=structuredClone({street,greeting,result:replay(slow)});
  const ids=["lamp.1","puddle.2","pot.3"];
  const draw=(slots,extra)=>Object.fromEntries(slots.map(slot=>{
    if(extra) slotValue(19,slot,"leaf");
    return [slot,["x","size","angle"].map(field=>slotValue(19,slot,field))];
  }));
  const original=draw(ids,false);
  assert.equal(new Set(Object.values(original).flat()).size,9);
  assert.deepEqual(draw(ids.toReversed(),true),original);
  assert.deepEqual({street,greeting,result:replay(fast)},before);
});
const asset = JSON.parse(readFileSync("registry/absorb-ledger.json")).assets.find(a=>a.name==="bench-plaza.glb");
const entry={id:"bench",kind:"model",url:asset.path,digest:asset.sha256,bytes:asset.bytes,license:asset.licence};
test("one load per frame and in flight, even if a past decoder ignores abort",async()=>{
  const mount=optionalModelLane();
  const pending=[],attached=[],released=[],errors=[];
  const open=()=>mount(entry,{
    load:(_,signal)=>new Promise((resolve,reject)=>pending.push({resolve,reject,signal})),
    attach:value=>attached.push(value),release:value=>released.push(value),failed:error=>errors.push(error),
  });
  const empty=open(); empty.dispose(); assert.equal(empty.pump(0),0);
  const old=open();
  assert.equal(old.pump(1),1); old.dispose();
  assert(pending[0].signal.aborted);
  const next=open();
  assert.equal(next.pump(2),0);
  pending[0].resolve("late"); await old.settled;
  assert.deepEqual(attached,[]); assert.deepEqual(released,["late"]);
  assert.equal(next.pump(1),0);
  assert.equal(next.pump(3),1);
  pending[1].reject(Error("offline")); await next.settled;
  assert.equal(errors.length,1); next.dispose();
  const fresh=open(); assert.equal(fresh.pump(4),1);
  pending[2].resolve("fresh"); await fresh.settled;
  assert.deepEqual(attached,["fresh"]);
  fresh.dispose(); fresh.dispose();
  assert.deepEqual(released,["late","fresh"]);
});
test("attachment failure releases ownership once",async()=>{
  let released=0,failed=0;
  const model=optionalModelLane()(entry,{load:async()=>({}),attach(){throw Error("upload");},
    release(){released++;},failed(){failed++;}});
  model.pump(1); await model.settled; model.dispose();
  assert.deepEqual([released,failed],[1,1]);
});

// Run against the actual host, without a second copy of its physics in Avante.
if (process.env.KANDA_SITE) test("Kanda's 60 Hz step stops at the dispenser and all four walls",async()=>{
  const engine=await import(pathToFileURL(resolve(process.env.KANDA_SITE,"packages/avante-engine/src/room.js")));
  const a=replay(slow,createRainBlock(engine));
  assert.deepEqual(a,replay(fast,createRainBlock(engine)));
  assert.deepEqual(a.events,replay(fast).events);
  assert.equal(a.room.steps,300);
  assert(Math.abs(a.room.player.z+3.86)<.001);
  for (const x of [-1,1]) for (const z of [-1,1]) {
    const w=createRainBlock(engine);
    for(let i=0;i<600;i++) w.step({right:x,forward:z});
    assert(Math.abs(w.room.player.x)<=3.22 && Math.abs(w.room.player.z)<=7.72);
  }
});

test("the counter greets once per visit, never across the street or over drinks",()=>{
  const s={phase:"idle",greeted:false};
  for(const [x,z] of [[-3.22,-.8],[0,-.8],[1.379,-.8],[2.11,-.8],[1.6,-1.601],[1.6,.001]]){
    vendingTick(s,{x,z});
    assert.equal(s.greeted,false,`unexpected greeting at ${x},${z}`);
  }
  for(const [x,z] of [[1.38,-1.6],[2.1,0]]){
    const visit={phase:"idle"};
    vendingTick(visit,{x,z});
    assert(visit.greetingTicks>0);
    vendingTick(visit,{x:0,z:-3});
    assert.deepEqual(available(visit),["yuzu","tea"]);
    assert.equal(visit.greetingTicks,0);
    vendingTick(visit,{x,z});
    assert.ok(visit.greetingTicks>0,"a new visit greets again");
    assert.equal(visit.counterVisits,2,"the second visit counts once");
    const ticks=visit.greetingTicks;
    vendingTick(visit,{x,z});
    assert.ok(visit.greetingTicks<ticks,"staying at the counter does not greet again");
    const held={phase:"held"};
    vendingTick(held,{x,z});
    assert(!held.greeted);
    assert.deepEqual(available(held),["inspect"]);
  }
});

if(process.env.KANDA_SITE) test("both render schedules reach the solid counter and greet on the same tick",async()=>{
  const engine=await import(pathToFileURL(resolve(process.env.KANDA_SITE,"packages/avante-engine/src/room.js")));
  function visit(cadence){
    const block=createRainBlock(engine),clock=fixedRoomClock(),starts=[];
    let frame=0,now=0;
    while(clock.tick<400){
      clock.frame(now,tick=>{
        if(tick>=400)return;
        const before=block.state.greetingTicks;
        block.step(tick<120?{forward:1}:{right:1});
        if(!before&&block.state.greetingTicks)starts.push(tick);
      });
      now+=cadence[frame++%cadence.length];
    }
    assert.equal(starts.length,1);
    assert.equal(block.state.greetingTicks,0);
    assert(Math.abs(block.room.player.x-2.1)<.001);
    return {starts,player:block.room.player,steps:block.room.steps};
  }
  assert.deepEqual(visit(slow),visit(fast));
});

test("a separate linear green channel has stable transverse streaks within 32 KiB",()=>{
  const {data,size}=asphaltMask("lantern-lane");
  assert.equal(data.length,size*size*2);
  assert.equal(data.byteLength,32768);
  slotValue("lantern-lane","extra-leaf","tint");
  assert.deepEqual(asphaltMask("lantern-lane").data,data);
  assert.notDeepEqual(asphaltMask("other").data,data);
  const g=(x,y)=>data[((y%size)*size+x%size)*2+1];
  let across=0,along=0,wet=0,dry=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=g(x,y);
    across+=Math.abs(a-g(x+1,y));
    along+=Math.abs(a-g(x,y+1));
    if(a<115)wet++;
    if(a>175)dry++;
  }
  assert(along>across*2 && across>0);
  assert(wet>size*size*.1 && dry>size*size*.1);
});
if(process.env.KANDA_SITE)test("only roughness separates from the Shy road grain",()=>{
  const read=p=>readFileSync(resolve(process.env.KANDA_SITE,p),"utf8");
  const scene=read("lib/penthouse/rain-scene.js");
  assert.match(scene,/map:grain,bumpMap:grain/);
  assert.match(scene,/roughnessMap:wet/);
  const file="packages/avante-engine/src/wet-asphalt.js";
  assert.equal(read(file),readFileSync(file,"utf8"));
});
test("Ava retrieves the material recipe without displacing competition help",()=>{
  const {index}=collectKnowledgeIndex({root:process.cwd()});
  const first=q=>searchKnowledge(index,q)[0]?.source;
  assert.match(first("Lantern Lane wet asphalt roughness streaks"),/^docs\/KANDA-ASPHALT.md#/);
  assert.equal(first("Manila esports competition filters"),"ROADMAP_LEDGER.md#R-172");
});
