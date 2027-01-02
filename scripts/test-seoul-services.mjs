import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createNeighborhood, readWallet, serviceRoute } from "../packages/avante-engine/src/seoul-services.js";
import { canStand } from "../packages/avante-engine/src/seoul-first-block.js";
const anchor={x:-6.4,z:5.25,yaw:.2,pitch:-.1};

test("receipts derive balance, reject malformed or unbounded history",()=>{
  const w={receipts:[],item:null,inspected:false,destination:null};
  for(let i=1;i<=10;i++)w.receipts.push({id:i,item:"barley",cost:1200});
  assert.equal(readWallet(w).balance,0);
  assert.equal(readWallet({...w,item:"yuzu"}),null);
  w.receipts.push(w.receipts[0]);assert.equal(readWallet(w),null);
  w.receipts.pop();w.receipts[0].cost=-1;assert.equal(readWallet(w),null);
});

test("kiosk exposes the existing inner-block loop as a saved walkable closed route",{skip:!process.env.KANDA_SITE},async()=>{
  const physics=await import(pathToFileURL(resolve(process.env.KANDA_SITE,"packages/avante-engine/src/room.js")));
  const b=createNeighborhood(physics,{seed:0}), {layout}=b, {x,z}=b.venues.find(v=>v.id==="kiosk");
  assert.equal(readWallet({receipts:[],item:null,inspected:false,destination:"loop"})?.destination,"loop");
  const route=serviceRoute(b,"loop");
  assert.ok(route.length===layout.loop.length+5,JSON.stringify(route));
  assert.deepEqual(route[0],[x,z+1.8]); assert.deepEqual(route.at(-1),[x,z+1.8]);
  for(const point of layout.loop)assert.ok(route.some(([px,pz])=>px===point[0]&&pz===point[1]),"every existing loop corner is on the route");
  for(let i=1;i<route.length;i++){
    const [ax,az]=route[i-1], [bx,bz]=route[i], parts=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/0.05));
    for(let j=0;j<=parts;j++){
      const px=ax+(bx-ax)*j/parts, pz=az+(bz-az)*j/parts;
      assert.ok(canStand(layout,px,pz),`route stands clear at ${px.toFixed(2)},${pz.toFixed(2)}`);
    }
  }
});

test("walk the arcade on host physics, safe closure, cancel, save, consume and return",{skip:!process.env.KANDA_SITE},async()=>{
  const physics=await import(pathToFileURL(resolve(process.env.KANDA_SITE,"packages/avante-engine/src/room.js")));
  function replay(seed){
    const b=createNeighborhood(physics,{seed}), p=b.room.player;
    assert.ok(b.ready && b.depart(anchor));
    function go(input,until){
      for(let i=0;i<3000;i++){const out=b.step(input);if(until(out))return out;}
      assert.fail(JSON.stringify(b.snapshot()));
    }
    function walk(k,target){
      const sign=Math.sign(target-p[k]);
      go(k==="x"?{right:-sign}:{forward:sign},()=>sign*(target-p[k])<.04);
    }
    const use=(action,want=true)=>assert.equal(b.step({action}).accepted,want,action);
    go({},()=>b.state.lift.phase==="open");use("buy",false);
    const [mart,cafe,kiosk]=b.venues;
    assert.deepEqual(serviceRoute(b,"missing"),[]);
    assert.deepEqual(serviceRoute(b,"store"),[[174,212.8],[174,210],[146,210],[146,211]]);
    assert.deepEqual(serviceRoute(b,"tower").at(-1),[160,183]);
    walk("z",mart.z-1);walk("x",mart.x);walk("z",mart.z+1.8);
    use("yuzu");use("cancel");use("buy",false);use("barley");use("buy");use("buy",false);
    const saved=b.snapshot();use("inspect");use("drink");use("drink",false);
    assert.ok(b.restore(JSON.parse(JSON.stringify(saved))));use("drink",false);use("inspect");use("drink");
    walk("z",cafe.z-1);walk("x",cafe.x);b.setHour(23);
    for(let i=0;i<100;i++)b.step({forward:1});
    assert.ok(p.z<cafe.z);b.setHour(20);walk("z",cafe.z+1.8);
    use("toast");use("buy");use("inspect");walk("x",cafe.x+1.1);use("sit");b.setHour(23);
    const pos=[p.x,p.z];b.step({forward:1});assert.deepEqual([p.x,p.z],pos);
    use("eat");use("stand");walk("x",cafe.x);walk("z",cafe.z-1);
    walk("x",kiosk.x);walk("z",kiosk.z+1.8);assert.ok(b.available().includes("to-loop"));use("to-loop");assert.equal(b.service.destination,"loop");use("to-store");
    walk("z",kiosk.z-1);walk("x",cafe.x);walk("z",169);use("ride-home");
    assert.deepEqual(go({},o=>o.arrived).arrived,anchor);
    const wallet=b.snapshot().wallet;
    assert.equal(wallet.balance,7800);assert.equal(wallet.destination,"store");
    assert.equal(createNeighborhood(physics,{wallet}).service.receipts.length,2);
    return b.snapshot();
  }
  assert.deepEqual(replay(0),replay(0));replay(7);
});
