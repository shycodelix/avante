/* ---------------------------------------------------------------------------
   test-seoul-district — R-479 versioned Seoul district plan and deterministic
   accessibility graph.

   Invariants:
   1. Same seed gives byte-identical JSON in any call order and in an
      independent Node process; different seeds separate.
   2. Reserved skeleton (tower, two loops, stream, hill, market west,
      print/repair east) exists for every seed before seed variants.
   3. All coordinates are integer centimetres and cell hashes use 64 m sectors.
   4. Parcels and solid colliders do not overlap; exterior doors stay outside
      colliders and are reachable from the tower hub.
   5. Every designated establishment has a real door, hub route, paired
      interior return portal and service station/action schema; neutral blocks
      are never named or enterable.
   6. Crossings pair their portals and sockets; edge sockets are symmetric;
      pedestrian and vehicle graphs stay separate; queues are bounded.
   7. Decorations are sorted by ID; reordering decorations gives identical
      serialized plans; changing decorations never shifts roads, parcel IDs,
      asset choices, NPC schedules or vehicles.
   8. New plans hash identically while the preserved kanda-seed-v1 generator
      keeps its shape.
   9. Invalid plans fail explicitly with named error codes.
   10. The committed JSON and SVG diagnostic map are generated from the same
       graph, not hand drawn.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

import {
  SEOUL_ACCESS_GRAPH_VERSION,
  SEOUL_CELL_CM,
  SEOUL_DISTRICT_CM,
  SEOUL_DISTRICT_VERSION,
  assertSeoulDistrict,
  buildAccessibilityGraph,
  buildSeoulDistrict,
  canReserveQueue,
  reachableFrom,
  renderSeoulDistrictSvg,
  serializeSeoulDistrict,
  validateSeoulDistrict,
} from "../packages/avante-engine/src/seoul-district.js";
import { KANDA_SEED_VERSION, generateKandaWorld, generateStreet } from "../packages/avante-engine/src/kanda-seeds.js";

const SEEDS = [0, 1, 42, 20261225, 0xffffffff, "seoul-pass-60"];
const MAP_SEED = "20261225";

function allNumbersInteger(value, path = "plan") {
  if (typeof value === "number") {
    assert.equal(Number.isInteger(value), true, `${path} is integer cm (got ${value})`);
  } else if (Array.isArray(value)) {
    value.forEach((entry, i) => allNumbersInteger(entry, `${path}[${i}]`));
  } else if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) allNumbersInteger(entry, `${path}.${key}`);
  }
}

function structuralWithoutDecorations(plan) {
  const { decorations, ...rest } = plan;
  return serializeSeoulDistrict(rest);
}

test("same seed repeats byte-for-byte in any order and in an independent process", () => {
  for (const seed of SEEDS) {
    const first = serializeSeoulDistrict(buildSeoulDistrict(seed));
    buildSeoulDistrict(999);
    const second = serializeSeoulDistrict(buildSeoulDistrict(seed));
    assert.equal(first, second, `seed ${seed} repeats`);
  }
  const forward = SEEDS.map((seed) => createHash("sha256").update(serializeSeoulDistrict(buildSeoulDistrict(seed))).digest("hex"));
  const reverse = [...SEEDS].reverse().map((seed) => createHash("sha256").update(serializeSeoulDistrict(buildSeoulDistrict(seed))).digest("hex")).reverse();
  assert.deepEqual(reverse, forward, "build order does not leak between seeds");

  const script = 'import { buildSeoulDistrict, serializeSeoulDistrict } from "./packages/avante-engine/src/seoul-district.js"; process.stdout.write(serializeSeoulDistrict(buildSeoulDistrict("20261225")));';
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout, serializeSeoulDistrict(buildSeoulDistrict("20261225")), "fresh process produces the same plan");
  const hashes = new Set(SEEDS.map((seed) => createHash("sha256").update(serializeSeoulDistrict(buildSeoulDistrict(seed))).digest("hex")));
  assert.equal(hashes.size, SEEDS.length, "different seeds give different plans");
});

test("versioned district uses integer cm, 25 sector cells, 64 m grid and reserved landmarks", () => {
  for (const seed of SEEDS) {
    const plan = buildSeoulDistrict(seed);
    assert.equal(plan.version, SEOUL_DISTRICT_VERSION);
    assert.equal(plan.accessGraphVersion, SEOUL_ACCESS_GRAPH_VERSION);
    assert.equal(plan.unit, "cm");
    assert.deepEqual(plan.bounds, [0, 0, SEOUL_DISTRICT_CM, SEOUL_DISTRICT_CM]);
    assert.equal(SEOUL_CELL_CM, 6400);
    assert.equal(plan.cells.length, 25);
    assert.equal(plan.districtId.startsWith("district:seoul-district-v1:"), true);
    allNumbersInteger({
      bounds: plan.bounds,
      cells: plan.cells.map((c) => ({ bounds: c.bounds, hash: c.hash, sx: c.sx, sz: c.sz })),
      parcels: plan.parcels.map((p) => ({ bounds: p.bounds, collider: p.collider, variant: p.variant })),
      exterior: plan.exteriorPortals.map((p) => p.point),
      interior: plan.interiorPortals.map((p) => p.point),
      stations: plan.stations.map((s) => s.point),
      nodes: plan.graph.nodes.map((n) => n.point),
      edges: plan.graph.edges.map((e) => ({ points: e.points, capacity: e.queue.capacity, width: e.widthCm })),
      npcs: plan.npcs.map((n) => n.schedule.flatMap((s) => [s.startTick, s.endTick])),
      vehicles: plan.vehicles.map((v) => ({ spawnTick: v.spawnTick, point: v.point, variant: v.variant })),
      decorations: plan.decorations.map((d) => ({ offset: d.offset, variant: d.variant })),
    });
    const zones = new Set(plan.cells.map((cell) => cell.zone));
    for (const zone of ["northern-stream", "southern-hill", "west-market", "east-print-repair", "central-tower"]) {
      assert.equal(zones.has(zone), true, `zone ${zone}`);
    }
    const slugs = new Set(plan.parcels.map((parcel) => parcel.slug));
    for (const slug of ["tower", "south-hill", "north-block", "stream-0", "stream-4", "west-north", "west-mid", "west-south", "east-north", "east-mid", "east-south"]) {
      assert.equal(slugs.has(slug), true, `reserved parcel ${slug}`);
    }
    const edgeIds = new Set(plan.graph.edges.map((edge) => edge.id));
    for (const id of ["sidewalk:outer-0", "sidewalk:inner-0", "lane:outer-north", "lane:outer-south", "lane:inner-north", "lane:inner-south", "crossing:outer-north", "crossing:outer-south", "crossing:outer-east", "crossing:outer-west", "crossing:stream-2"]) {
      assert.equal(edgeIds.has(id), true, `reserved edge ${id}`);
    }
    for (const asset of plan.assets) {
      assert.equal(asset.licence, "CC0-1.0", `${asset.id} is cleared`);
      assert.ok(asset.source && asset.kind);
    }
  }
});

test("parcels, colliders, doors, crossings and queues satisfy the topology contract", () => {
  for (const seed of SEEDS) {
    const plan = buildSeoulDistrict(seed);
    const result = validateSeoulDistrict(plan);
    assert.deepEqual(result.errors, [], `seed ${seed} validates`);
    const colliders = plan.parcels.filter((parcel) => parcel.collider);
    for (const portal of plan.exteriorPortals) {
      for (const parcel of colliders) {
        const [x, z] = portal.point;
        const [x0, z0, x1, z1] = parcel.collider;
        assert.equal(x > x0 && x < x1 && z > z0 && z < z1, false, `${portal.id} is not inside ${parcel.id}`);
      }
    }
    for (const edge of plan.graph.edges) {
      assert.equal(edge.queue.mode, "bounded-fifo");
      assert.equal(edge.queue.collision, "exclusive");
      assert.equal(canReserveQueue(edge, edge.queue.capacity - 1, 1), true);
      assert.equal(canReserveQueue(edge, edge.queue.capacity, 1), false);
      assert.equal(canReserveQueue(edge, 0, 0), false);
      assert.equal(canReserveQueue(edge, -1, 1), false);
      assert.equal(canReserveQueue(edge, 0, 100), false);
      assert.equal(edge.sockets.length, 2);
      assert.equal(edge.sockets[0].opposite, edge.sockets[1].id);
      assert.equal(edge.sockets[1].opposite, edge.sockets[0].id);
      assert.notEqual(edge.sockets[0].side, edge.sockets[1].side);
      if (edge.kind === "crossing") {
        assert.equal(edge.pairedPortals.length, 2);
        assert.equal(edge.pairedPortals[0].node, edge.from);
        assert.equal(edge.pairedPortals[1].node, edge.to);
        assert.ok(edge.crossesKind === "lane" || edge.crossesKind === "stream");
      }
    }
    const graph = buildAccessibilityGraph(plan);
    const walk = reachableFrom(plan);
    assert.equal(walk.has(plan.graph.hubNodeId), true);
    for (const portal of plan.exteriorPortals) assert.equal(walk.has(portal.graphNodeId), true, `${portal.id} reachable from hub`);
    for (const portal of plan.interiorPortals) assert.equal(walk.has(portal.graphNodeId), true, `${portal.id} reachable`);
    for (const station of plan.stations) assert.equal(walk.has(station.graphNodeId), true, `${station.id} reachable`);
    for (const nodeId of graph.nodes.keys()) {
      if (nodeId.startsWith("lane:")) assert.equal(walk.has(nodeId), false, `pedestrian graph excludes ${nodeId}`);
    }
    const outerLane = reachableFrom(plan, "lane:outer-nw", { kinds: ["vehicle-lane"] });
    assert.equal(outerLane.size, 4, "outer vehicle ring is a closed 4-node loop");
    const innerLane = reachableFrom(plan, "lane:inner-nw", { kinds: ["vehicle-lane"] });
    assert.equal(innerLane.size, 4, "inner vehicle ring is a closed 4-node loop");
    assert.equal(outerLane.has("lane:inner-nw"), false, "lane rings are separate");
  }
});

test("designated establishments are real; neutral blocks stay unadvertised", () => {
  for (const seed of SEEDS) {
    const plan = buildSeoulDistrict(seed);
    assert.equal(plan.establishments.length, 6);
    const names = new Set(plan.establishments.map((est) => est.name));
    assert.equal(names.size, plan.establishments.length);
    const categories = new Set(plan.establishments.map((est) => est.category));
    for (const category of ["tower", "convenience", "cafe", "market", "print", "repair"]) assert.equal(categories.has(category), true);
    for (const est of plan.establishments) {
      const parcel = plan.parcels.find((entry) => entry.id === est.parcelId);
      assert.ok(parcel && ["establishment", "tower"].includes(parcel.kind));
      const door = plan.exteriorPortals.find((portal) => portal.id === est.exteriorPortalId);
      const back = plan.interiorPortals.find((portal) => portal.id === est.interiorReturnPortalId);
      assert.ok(door && back);
      assert.equal(door.pairedPortalId, back.id);
      assert.equal(back.pairedPortalId, door.id);
      assert.equal(back.returnsTo, door.id);
      assert.ok(est.services.length >= 1);
      for (const service of est.services) {
        assert.equal(typeof service.action, "string");
        assert.equal(typeof service.schema.verb, "string");
        assert.ok(Array.isArray(service.schema.inputs) && Array.isArray(service.schema.outputs));
        const station = plan.stations.find((entry) => entry.id === service.stationId);
        assert.ok(station && station.action === service.action);
      }
    }
    for (const parcel of plan.parcels.filter((entry) => ["neutral", "stream", "hill"].includes(entry.kind))) {
      assert.equal(plan.establishments.some((est) => est.parcelId === parcel.id), false);
      assert.equal("name" in parcel, false);
    }
  }
});

test("decorations sort by id and cannot shift roads, parcel ids or NPC schedules", () => {
  const base = buildSeoulDistrict(MAP_SEED);
  assert.deepEqual(base.decorations.map((d) => d.id), [...base.decorations.map((d) => d.id)].sort());
  const shuffled = [...base.decorations].reverse();
  const reversed = buildSeoulDistrict(MAP_SEED, { decorations: shuffled });
  assert.equal(serializeSeoulDistrict(reversed), serializeSeoulDistrict(base), "same decorations in another order serialize identically");
  const custom = base.decorations.map((entry, index) => ({
    ...entry,
    id: `custom:${String(index + 1).padStart(2, "0")}`,
    offset: [entry.offset[0] + (index % 3), entry.offset[1] - (index % 2)],
  })).reverse();
  const changed = buildSeoulDistrict(MAP_SEED, { decorations: custom });
  assert.notEqual(serializeSeoulDistrict(changed), serializeSeoulDistrict(base), "decoration values can change");
  assert.equal(structuralWithoutDecorations(changed), structuralWithoutDecorations(base), "structure, roads, parcel ids, assets, NPC schedules and vehicles stay fixed");
  const fewer = buildSeoulDistrict(MAP_SEED, { decorations: base.decorations.slice(0, 1) });
  assert.equal(structuralWithoutDecorations(fewer), structuralWithoutDecorations(base));
  const noDecor = buildSeoulDistrict(MAP_SEED, { decorations: [] });
  assert.equal(structuralWithoutDecorations(noDecor), structuralWithoutDecorations(base));
});

test("existing kanda-seed-v1 generators keep their shape and are not replaced", () => {
  assert.equal(KANDA_SEED_VERSION, "kanda-seed-v1");
  const world = generateKandaWorld(42);
  assert.deepEqual(Object.keys(world).sort(), ["crowd", "encounter", "interior", "seed", "street", "version"]);
  assert.equal(JSON.stringify(world), JSON.stringify(generateKandaWorld(42)));
  assert.equal(JSON.stringify(generateStreet(42)), JSON.stringify(world.street));
  assert.equal(generateStreet(42).blocks.length >= 4 && generateStreet(42).blocks.length <= 9, true);
});

test("invalid plans fail explicitly with named codes", () => {
  const base = buildSeoulDistrict(MAP_SEED);
  const mutate = (change) => {
    const copy = structuredClone(base);
    change(copy);
    return validateSeoulDistrict(copy);
  };
  const expectCode = (change, code) => {
    const result = mutate(change);
    assert.equal(result.ok, false, `${code} should fail validation`);
    assert.ok(result.errors.some((error) => error.startsWith(code + ":")), `${code} in ${result.errors.join("; ")}`);
    assert.throws(() => assertSeoulDistrict(copyFrom(base, change)), new RegExp(code));
  };
  const copyFrom = (plan, change) => { const copy = structuredClone(plan); change(copy); return copy; };

  expectCode((plan) => {
    const parcel = plan.parcels.find((entry) => entry.slug === "west-north");
    parcel.bounds = [6800, 6600, 14000, 10400];
  }, "parcel-overlap");
  expectCode((plan) => { plan.exteriorPortals[0].point = [16000, 16000]; }, "portal-blocked");
  expectCode((plan) => { plan.interiorPortals[0].returnsTo = "exteriorPortal:wrong"; }, "portal-unpaired");
  expectCode((plan) => { plan.establishments[0].services = []; }, "establishment-no-station");
  expectCode((plan) => { const crossing = plan.graph.edges.find((edge) => edge.kind === "crossing"); crossing.sockets[1].side = crossing.sockets[0].side; }, "socket-asymmetry");
  expectCode((plan) => { plan.graph.edges[0].queue.capacity = 0; }, "queue-limit");
  expectCode((plan) => { plan.parcels[0].bounds[0] = 0.5; }, "non-integer-coordinate");
  expectCode((plan) => { plan.parcels[0].assetRef = "unknown:asset"; }, "asset-unknown");
  expectCode((plan) => { plan.decorations.reverse(); }, "decoration-unsorted");
  expectCode((plan) => { plan.cells[1].id = plan.cells[0].id; }, "duplicate-id");
  expectCode((plan) => {
    const neutral = plan.parcels.find((entry) => entry.kind === "neutral");
    neutral.name = "Fake Shop";
  }, "establishment-neutral");
  expectCode((plan) => {
    plan.graph.edges = plan.graph.edges.filter((edge) => !edge.id.startsWith("door:market-"));
  }, "establishment-route-missing");
});

test("committed diagnostic JSON and SVG come from the same generated graph", () => {
  const plan = buildSeoulDistrict(MAP_SEED);
  const committedJson = readFileSync("docs/seoul-district-map.json", "utf8");
  const committedSvg = readFileSync("docs/seoul-district-map.svg", "utf8");
  assert.equal(serializeSeoulDistrict(JSON.parse(committedJson)), serializeSeoulDistrict(plan));
  assert.equal(committedSvg, renderSeoulDistrictSvg(plan));
  assert.match(committedSvg, new RegExp(plan.districtId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  for (const est of plan.establishments) assert.match(committedSvg, new RegExp(est.name));
  assert.equal(committedSvg.includes("<script"), false);
  assert.equal(/href\s*=\s*["']https?:/.test(committedSvg), false, "no external asset link");
  assert.equal(/<image|<use\s+href=/i.test(committedSvg), false, "map is vector geometry from the plan");
  const other = buildSeoulDistrict("other-seed");
  assert.notEqual(renderSeoulDistrictSvg(other), committedSvg, "map follows the plan, not a hand-drawn picture");
  assert.match(committedSvg, /<svg /);
  assert.match(committedSvg, /<\/svg>/);
});
