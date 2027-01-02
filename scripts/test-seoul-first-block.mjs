/* R-465 engine half: penthouse elevator, lobby and first walkable block as one
   deterministic space. The pure layout checks always run. The walking checks need
   the host's real 60 Hz room step: KANDA_SITE=<site checkout> node --test <this file>. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { buildSeoulDistrict } from "../packages/avante-engine/src/seoul-district.js";
import { slotValue } from "../packages/avante-engine/src/room-session.js";
import { FIRST_BLOCK_VERSION, planFirstBlock, validateFirstBlock, createFirstBlock, canStand, directions } from "../packages/avante-engine/src/seoul-first-block.js";

const SEEDS = [0, 1, 7, 20261225, "kanda", 4294967295];
const inside = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

test("the block is derived from the R-479 graph and valid for every seed", () => {
  for (const seed of SEEDS) {
    const plan = buildSeoulDistrict(seed), layout = planFirstBlock(plan);
    assert.deepEqual(validateFirstBlock(layout), []);
    assert.equal(layout.version, FIRST_BLOCK_VERSION);
    assert.equal(layout.districtId, plan.districtId);
    const door = plan.exteriorPortals.find((p) => p.graphNodeId === "portal:central-tower-hub:exterior");
    const back = plan.interiorPortals.find((p) => p.graphNodeId === "portal:central-tower-hub:interior");
    assert.deepEqual(layout.threshold.exterior, { id: door.id, x: door.point[0] / 100, z: door.point[1] / 100 });
    assert.deepEqual(layout.threshold.interior, { id: back.id, x: back.point[0] / 100, z: back.point[1] / 100 });
    assert.equal(back.returnsTo, door.id, "portals stay paired");
    // Nothing the player can stand on may lie inside a building of the plan.
    for (const parcel of plan.parcels) {
      if (parcel.slug === "tower") continue;
      const [x0, z0, x1, z1] = parcel.bounds.map((n) => n / 100), [a, b, c, d] = layout.region;
      assert.ok(x1 <= a || x0 >= c || z1 <= b || z0 >= d, `${parcel.slug} intrudes on the street`);
    }
  }
  assert.deepEqual(planFirstBlock(buildSeoulDistrict(7)), planFirstBlock(buildSeoulDistrict(7)));
});

test("only the tower is advertised as open; every other frontage is marked scenery or a barrier", () => {
  const plan = buildSeoulDistrict(20261225), layout = planFirstBlock(plan);
  assert.deepEqual(layout.open, [plan.establishments.find((e) => e.name === "Central Tower Hub").id]);
  const fronts = layout.frontage.filter((f) => f.kind === "parcel");
  assert.ok(fronts.length >= 4);
  for (const f of layout.frontage) assert.ok(f.kind === "barrier" ? f.parcelId === null : f.playable === false && f.parcelId, JSON.stringify(f));
  // Each side is covered end to end, with no gap to walk or see through.
  for (const side of ["north", "south", "west", "east"]) {
    const spans = layout.frontage.filter((f) => f.side === side), [x0, z0, x1, z1] = layout.region;
    const [from, to] = side === "north" || side === "south" ? [x0, x1] : [z0, z1];
    assert.equal(spans[0].from, from); assert.equal(spans.at(-1).to, to);
    for (let i = 1; i < spans.length; i++) assert.equal(spans[i].from, spans[i - 1].to);
  }
});

test("decorations cannot move a wall, a door or the route", () => {
  const plain = planFirstBlock(buildSeoulDistrict(7)), bare = planFirstBlock(buildSeoulDistrict(7, { decorations: [] }));
  assert.deepEqual(bare, plain);
});

test("a blocked route, a thin wall or a broken pair is named, and the lift then refuses to leave", () => {
  const good = planFirstBlock(buildSeoulDistrict(7)), codes = (layout) => validateFirstBlock(layout).map((e) => e.split(":")[0]);
  const blocked = structuredClone(good); blocked.solids.push({ id: "crate", bounds: [159, 190, 161, 191], height: 1 });
  assert.ok(codes(blocked).includes("route-blocked"));
  const thin = structuredClone(good); thin.solids.push({ id: "sheet", bounds: [120, 120, 120.2, 125], height: 3 });
  assert.ok(codes(thin).includes("thin-solid"));
  const unpaired = structuredClone(good); unpaired.threshold.returnsTo = "elsewhere";
  assert.ok(codes(unpaired).includes("portal-unpaired"));
  const world = createFirstBlock(stub(), { layout: blocked });
  assert.equal(world.depart({ x: -6.7, z: 6.2, yaw: 0, pitch: 0 }), false);
  assert.equal(world.state.place, "home");
});

test("directions follow the pedestrian graph and only name places this block can reach", () => {
  const plan = buildSeoulDistrict(7), layout = planFirstBlock(plan);
  assert.ok(layout.destinations.length >= 3);
  for (const id of layout.destinations) {
    const hint = directions(plan, layout, id);
    assert.equal(hint.nodes[0], "station:central-tower-hub:wayfinding"); assert.equal(hint.nodes.at(-1), id);
    const kinds = new Map(plan.graph.nodes.map((n) => [n.id, n.kind]));
    for (const n of hint.nodes) assert.notEqual(kinds.get(n), "vehicle-lane");
    const end = plan.graph.nodes.find((n) => n.id === id).point;
    assert.ok(inside(layout.region, end[0] / 100, end[1] / 100)); assert.ok(hint.metres > 0);
  }
  assert.equal(directions(plan, layout, "sidewalk:outer-nw"), null, "outside this block");
});

/** No physics: enough of the host interface to drive the state machine by hand. */
function stub() {
  return { ROOM_STEP: 1 / 60, box: (min, max, name, o = {}) => ({ name, min, max, solid: o.solid !== false }),
    createRoom: ({ boxes }) => ({ boxes, bodies: [], player: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, steps: 0, elapsed: 0 }),
    stepRoom: (room) => { room.steps++; room.elapsed += 1 / 60; } };
}
const HOME = Object.freeze({ x: -6.62, z: 6.31, yaw: -1.234567, pitch: .0815, held: "cup" });
const until = (world, ready, limit = 900, input = {}) => { for (let i = 0; i < limit; i++) { if (ready()) return i; world.step(input); } assert.fail("never became ready"); };

test("the lift leaves once, opens in the lobby, and returns the exact anchor", () => {
  const world = createFirstBlock(stub(), { seed: 7 }), { state } = world;
  assert.deepEqual(world.available(), []);
  assert.equal(world.step({ forward: 1 }).accepted, false, "nothing moves before departure");
  assert.equal(world.room.steps, 0);
  for (const bad of [null, {}, { x: NaN, z: 0, yaw: 0, pitch: 0 }, { x: 0, z: 0, yaw: Infinity, pitch: 0 }]) assert.equal(world.depart(bad), false);
  assert.equal(world.depart(HOME), true);
  assert.equal(world.depart({ ...HOME, x: 9 }), false, "a second call cannot replace the anchor");
  assert.equal(state.lift.phase, "riding"); assert.deepEqual(world.available(), []);
  until(world, () => state.lift.phase === "open");
  assert.deepEqual(world.available(), ["ride-home"]);
  assert.equal(world.step({ action: "ride-home" }).accepted, true);
  let arrived = null; for (let i = 0; i < 900 && !arrived; i++) arrived = world.step({}).arrived;
  assert.deepEqual(arrived, HOME); assert.equal(state.place, "home");
  assert.deepEqual(world.available(), []); assert.equal(world.step({}).arrived, null, "arrival is reported once");
});

test("snapshots are plain data, restore exactly and refuse a stranger's state", () => {
  const world = createFirstBlock(stub(), { seed: 7 }); world.depart(HOME);
  until(world, () => world.state.lift.phase === "open");
  const saved = JSON.parse(JSON.stringify(world.snapshot()));
  const again = createFirstBlock(stub(), { seed: 7 });
  assert.equal(again.restore(saved), true); assert.deepEqual(again.snapshot(), world.snapshot());
  const refuse = (edit, seed = 7) => { const s = structuredClone(saved); edit(s); const w = createFirstBlock(stub(), { seed }); const before = w.snapshot(); assert.equal(w.restore(s), false); assert.deepEqual(w.snapshot(), before, "a refused save changes nothing"); };
  refuse(() => {}, 8); refuse((s) => { s.version = "seoul-first-block-v0"; }); refuse((s) => { s.player.x = 145; s.player.z = 150; });
  refuse((s) => { s.player.x = null; }); refuse((s) => { s.anchor = null; }); refuse((s) => { s.lift.phase = "flying"; }); refuse((s) => { s.player.z = 400; });
  assert.equal(createFirstBlock(stub(), { seed: 7 }).restore(null), false);
});

const site = process.env.KANDA_SITE;
const real = (name, run) => test(name, { skip: site ? false : "needs KANDA_SITE for the real room step" }, async () =>
  run(await import(pathToFileURL(resolve(site, "packages/avante-engine/src/room.js")))));
/** Steer with the same intent a stick gives, never by writing a position. */
function walk(world, points, { run = false, limit = 20000 } = {}) {
  const p = world.room.player; let ticks = 0, jump = 0;
  for (const [x, z] of points) {
    while (Math.hypot(x - p.x, z - p.z) > .25) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), cos = Math.cos(p.yaw), sin = Math.sin(p.yaw), from = { x: p.x, z: p.z };
      world.step({ right: (dx * cos + dz * sin) / d, forward: -(-dx * sin + dz * cos) / d, run });
      jump = Math.max(jump, Math.hypot(p.x - from.x, p.z - from.z));
      assert.ok(++ticks < limit, `stuck at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x}, ${z}`);
    }
  }
  return { ticks, jump };
}

real("walk out of the lift, through the lobby, around the whole block and ride home", (engine) => {
  for (const run of [false, true]) {
    const world = createFirstBlock(engine, { seed: 20261225 }), { layout, room, state } = world;
    world.depart(HOME); until(world, () => state.lift.phase === "open");
    const out = walk(world, layout.route, { run }), loop = walk(world, layout.loop, { run });
    assert.ok(out.jump < .1 && loop.jump < .1, `no pop on the route: ${out.jump}, ${loop.jump}`);
    assert.ok(inside(layout.region, room.player.x, room.player.z));
    walk(world, layout.route.toReversed(), { run });
    assert.deepEqual(world.available(), ["ride-home"]);
    assert.ok(world.step({ action: "ride-home" }).accepted);
    let home = null; for (let i = 0; i < 900 && !home; i++) home = world.step({}).arrived;
    assert.deepEqual(home, HOME); assert.equal(state.place, "home");
    assert.ok(world.depart(HOME), "the trip can be made again");
  }
});

real("the wayfinder answers only at its station and never blocks the way", (engine) => {
  const world = createFirstBlock(engine, { seed: 7 }), { layout, state } = world;
  world.depart(HOME); until(world, () => state.lift.phase === "open");
  assert.equal(world.step({ action: "ask-way" }).accepted, false);
  walk(world, [[layout.station.x, layout.station.z]]);
  assert.deepEqual(world.available(), ["ask-way"]);
  const seen = layout.destinations.map(() => { assert.ok(world.step({ action: "ask-way" }).accepted); return state.hint.to; });
  assert.deepEqual(new Set(seen), new Set(layout.destinations));
});

real("a door never closes on the player and a lift call from the doorway is refused", (engine) => {
  const world = createFirstBlock(engine, { seed: 7 }), { layout, state, room } = world, { cab } = layout;
  world.depart(HOME);
  for (let i = 0; i < 60; i++) world.step({ forward: 1, right: 0 });
  assert.ok(room.player.z < cab.bounds[3], "the closed lift holds the player in");
  until(world, () => state.lift.phase === "open");
  walk(world, [[160, cab.bounds[3] + .5]]);
  assert.equal(world.step({ action: "ride-home" }).accepted, false);
  walk(world, [[160, (cab.bounds[1] + cab.bounds[3]) / 2]]);
  assert.ok(world.step({ action: "ride-home" }).accepted);
  walk(world, [[160, cab.bounds[3] + .5]], { limit: 200 });
  assert.notEqual(state.lift.phase, "riding", "stepping into the doorway stops it closing");
  assert.ok(until(world, () => state.lift.phase === "open") <= 31);
  walk(world, [[160, 179], [160, 182.5]]);
  for (let i = 0; i < 600; i++) world.step({});
  assert.ok(state.street > .99, "the street door waits");
});

real("leaning on any face of the tower slides along it and never snags", (engine) => {
  const world = createFirstBlock(engine, { seed: 7 }), { layout, room, state } = world, [x0, z0, x1, z1] = layout.tower;
  world.depart(HOME); until(world, () => state.lift.phase === "open"); walk(world, layout.route);
  const p = room.player, off = .5;
  // [start, travel, lean]: both ways along each face, with the lean pushing into the wall.
  const faces = [[[x0 - off, z0 - 1], [0, 1], [1, 0]], [[x0 - off, z1 + 1], [0, -1], [1, 0]], [[x1 + off, z0 - 1], [0, 1], [-1, 0]], [[x1 + off, z1 + 1], [0, -1], [-1, 0]],
    [[x0 - 1, z0 - off], [1, 0], [0, 1]], [[x1 + 1, z0 - off], [-1, 0], [0, 1]], [[x0 - 1, z1 + off], [1, 0], [0, -1]], [[x1 + 1, z1 + off], [-1, 0], [0, -1]]];
  for (const [start, along, lean] of faces) {
    Object.assign(p, { x: start[0], z: start[1], yaw: 0 });
    const south = along[0] !== 0 && lean[1] < 0, far = along[0] ? x1 - x0 + 2 : z1 - z0 + 2;
    let slowest = Infinity, mark = 0;
    for (let i = 1; i <= 1500; i++) {
      const into = south && Math.abs(p.x - layout.threshold.exterior.x) < 2.2 ? 0 : .5;
      // Lean once alongside: the host's step holds a walker who leans into any outside corner, even a lone box's.
      const gone0 = (p.x - start[0]) * along[0] + (p.z - start[1]) * along[1], clear = gone0 < 1.5 || gone0 > far - .6;
      const push = clear ? 0 : into, dx = along[0] + lean[0] * push, dz = along[1] + lean[1] * push;
      world.step({ right: dx, forward: -dz });
      const gone = (p.x - start[0]) * along[0] + (p.z - start[1]) * along[1];
      if (i % 60 === 0) { slowest = Math.min(slowest, gone - mark); mark = gone; }
      if (gone >= far) break;
      assert.ok(i < 1500, `snagged at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} going ${along}`);
    }
    assert.ok(slowest > 1.5, `slowed to ${slowest.toFixed(2)} m/s along ${along} leaning ${lean}`);
  }
});

real("20 000 wandering steps per seed stay inside open space and replay exactly", (engine) => {
  const wander = (seed, frames) => {
    const world = createFirstBlock(engine, { seed }), { layout, room, state } = world; world.depart(HOME);
    until(world, () => state.lift.phase === "open"); walk(world, seed % 2 ? layout.route : layout.route.slice(0, 2));
    const p = room.player; let worst = 0;
    for (let i = 0; i < frames; i++) {
      const slot = Math.floor(i / 45), a = slotValue(seed, slot, "a") * Math.PI * 2, from = { x: p.x, z: p.z };
      world.step({ forward: Math.cos(a), right: Math.sin(a), turn: (slotValue(seed, slot, "t") - .5) * .05, run: slot % 3 === 0 });
      worst = Math.max(worst, Math.hypot(p.x - from.x, p.z - from.z));
      assert.ok(canStand(layout, p.x, p.z), `inside a wall at ${p.x}, ${p.z}`);
    }
    return { end: world.snapshot(), worst };
  };
  for (const seed of [2, 3, 5, 8]) {
    const a = wander(seed, 20000); console.log(`seed ${seed}: largest single-step move ${a.worst.toFixed(3)} m`);
    // The host's step escapes through the nearest face: at most one body width plus one running step.
    assert.ok(a.worst <= 2 * engine.PLAYER.radius + engine.PLAYER.run / 60 + 1e-6, `thrown ${a.worst} m`); assert.deepEqual(wander(seed, 20000), a);
  }
});

real("save on the street, load in a new world, and both walk on identically", (engine) => {
  const a = createFirstBlock(engine, { seed: 7 }); a.depart(HOME); until(a, () => a.state.lift.phase === "open"); walk(a, a.layout.route);
  const b = createFirstBlock(engine, { seed: 7 }); assert.ok(b.restore(JSON.parse(JSON.stringify(a.snapshot()))));
  for (const w of [a, b]) { walk(w, w.layout.loop.slice(0, 3)); walk(w, w.layout.loop.slice(0, 3).toReversed()); walk(w, w.layout.route.toReversed()); w.step({ action: "ride-home" }); }
  assert.deepEqual(b.snapshot(), a.snapshot());
  let home = null; for (let i = 0; i < 900 && !home; i++) home = b.step({}).arrived;
  assert.deepEqual(home, HOME, "the penthouse anchor survives the save");
});


test("the lift door stays solid until the lift is fully open, then yields", () => {
  const world = createFirstBlock(stub(), { seed: 7 }), { state, room } = world;
  const liftDoor = () => room.boxes.find((b) => b.name === "lift-door");
  assert.equal(world.depart(HOME), true);
  until(world, () => state.lift.phase === "opening");
  assert.equal(liftDoor().solid, true, "shut while the doors are opening");
  until(world, () => state.lift.phase === "open");
  assert.equal(liftDoor().solid, false, "passable once open");
  world.step({ action: "ride-home" });
  assert.equal(liftDoor().solid, false, "the doorway stays passable while closing so a step back reopens it");
});
