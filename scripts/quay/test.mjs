import assert from "node:assert/strict";
import test from "node:test";
import { ids, order, summary, verifyPlacement } from "./contract.mjs";

test("a request or catalog entry is not proof of a placed clone", () => {
  const models = ids.map(id=>({id,meshes:1,attached:true,visible:true,error:0}));
  verifyPlacement(models);
  for (const i of models.keys()) {
    for (const bad of [{id:"other"},{meshes:0},{attached:false},{visible:false},{error:.01},{error:NaN}]) {
      assert.throws(()=>verifyPlacement(models.with(i,{...models[i],...bad})), /misplaced/);
    }
    assert.throws(()=>verifyPlacement(models.slice(i+1)), /four/);
  }
});

const sample = () => order.map(on=>({
  on, calls:on?20:12, triangles:on?100:50, view:{gpu:"same",camera:[0,1],lights:[1],backing:[265,573,265,573]},
  ms:Array.from({length:20},(_,i)=>i+1)
}));

test("balanced pairs pool all intervals and use nearest-rank p95", () => {
  const rows = sample();
  assert.deepEqual(rows.map(r=>r.on),[true,false,false,true,true,false,false,true]);
  for (const row of rows) if (!row.on) row.ms.reverse();
  for (const stats of Object.values(summary(rows,20))) {
    assert.equal(stats.samples,80);
    assert.equal(stats.median,10.5);
    assert.equal(stats.p95,19);
  }
});

test("never accept unequal work, lost frames or mixed poses", () => {
  for (const i of order.keys()) {
    for (const bad of [{on:!order[i]}, {ms:[]}, {ms:Array(20).fill(NaN)}, {calls:0}, {triangles:13}]) {
      const rows = sample();
      Object.assign(rows[i],bad);
      assert.throws(()=>summary(rows,20));
    }
    for (const key of ["gpu","camera","lights","backing"]) {
      const rows = sample();
      rows[i].view[key] = 1;
      assert.throws(()=>summary(rows,20));
    }
  }
  const rows = sample();
  for (const row of rows) row.view.backing[2]++;
  assert.throws(()=>summary(rows,20),/backing/);
});

test("the recorded R-161 baseline replays at both backing sizes", async () => {
  const {readFile} = await import("node:fs/promises");
  const data = JSON.parse(await readFile(new URL("../../benches/quay.json",import.meta.url)));
  assert.equal(data.cold.length,4);
  assert.equal(new Set(data.cold.map(r=>r.url)).size,4);
  for (const row of data.cold) assert(row.transfer >= row.bytes && row.bytes > 0 && row.ms > 0);
  for (const width of [390,1440]) {
    const {views, placement, controlTicks} = data.profiles[width];
    verifyPlacement(placement);
    assert.equal(controlTicks,480);
    assert(views.lounge.changedPixels>0);
    for (const {runs,view,stats} of [views.lounge,views.entry]) {
      assert.equal(view.gpu, data.profiles[390].views.lounge.view.gpu);
      assert.deepEqual(summary(runs.map(run=>({...run,view})),data.count),stats);
    }
  }
});
