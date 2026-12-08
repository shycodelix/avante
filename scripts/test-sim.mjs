#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-sim — the JavaScript mirror of the open-world modules, held to the same
   fixture the Rust test reads.

   `crates/avante-engine/tests/stream.rs` asserts `place`/`placement_hash` and the
   ring counts against `tests/fixtures/stream-golden.json`. This asserts the JS
   mirror against the same file, so a change to placement on one side that is not
   made on the other fails a test instead of moving a building.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";
import {
  FixedClock,
  PLACEMENT_STRIDE,
  SLOTS_PER_SECTOR,
  SLOT_KIND,
  RingStream,
  attachSim,
  blendWeights,
  placementAt,
  placementHash,
  sectorCoordOf,
  slotKind,
} from "../packages/avante-engine-sdk/src/sim.js";
import { SECTOR_M } from "../packages/avante-engine-sdk/src/procgen.js";

const problems = [];
let checks = 0;
const check = (condition, message) => {
  checks += 1;
  if (!condition) problems.push(message);
};
const equal = (actual, expected, message) => {
  checks += 1;
  if (!Object.is(actual, expected)) problems.push(`${message} — got ${actual}, expected ${expected}`);
};

const fixture = JSON.parse(
  readFileSync(new URL("../crates/avante-engine/tests/fixtures/stream-golden.json", import.meta.url), "utf8"),
);

/* ---------- placement parity with Rust ---------- */
const [sectorX, sectorZ] = fixture.sector;
equal(
  placementHash(fixture.seed, sectorX, sectorZ, fixture.slot).toString(),
  fixture.hash,
  "placement hash matches the Rust fixture",
);
// The bake asked for a building in slot 5 — slot *kind* is the caller's choice,
// so pass it explicitly rather than letting the slot default decide.
const placement = placementAt(fixture.seed, sectorX, sectorZ, fixture.slot, SLOT_KIND.BUILDING);
const actual = [placement.kind, placement.x, placement.y, placement.z, placement.yaw, placement.scale, placement.variant];
fixture.placement.forEach((want, index) => {
  check(Math.abs(actual[index] - want) < 1e-3, `placement[${index}] ${actual[index]} != ${want}`);
});
equal(PLACEMENT_STRIDE, 7, "stride matches the bindings packing");
equal(SECTOR_M, 64, "sector size matches Rust");

/* ---------- the ring, against the same baked counts ---------- */
const ring = new RingStream(fixture.seed, 1);
const first = ring.update(0, 0);
equal(first.instantiate.length, fixture.ring.first_instantiate, "first ring instantiate count");
equal(first.live, fixture.ring.first_live, "first ring live count");
equal(first.recycle.length, 0, "a fresh ring recycles nothing");
const moved = ring.update(1, 0);
equal(moved.instantiate.length, fixture.ring.moved_instantiate, "one sector forward instantiates a column");
equal(moved.recycle.length, fixture.ring.moved_recycle, "one sector forward recycles a column");
equal(moved.recycled, fixture.ring.moved_recycled, "the recycled counter check:crowd reads");
equal(ring.update(1, 0).instantiate.length, 0, "standing still instantiates nothing");
equal(ring.live, moved.live, "the ring keeps its size while moving");

/* ---------- policy that must hold on both sides ---------- */
check(first.instantiate.every((p) => slotKind(p.slot) === p.kind), "every placement has its slot's kind");
check(
  first.instantiate.every((p) => {
    const originX = p.sector[0] * SECTOR_M;
    const originZ = p.sector[1] * SECTOR_M;
    return p.x > originX && p.x < originX + SECTOR_M && p.z > originZ && p.z < originZ + SECTOR_M;
  }),
  "placements stay inside their own sector",
);
equal(slotKind(0), SLOT_KIND.VEHICLE, "slot 0 is traffic");
equal(slotKind(3), SLOT_KIND.PROP, "slot 3 is a prop");
equal(slotKind(SLOTS_PER_SECTOR - 1), SLOT_KIND.BUILDING, "the last slot is a building");
equal(slotKind(SLOTS_PER_SECTOR), slotKind(0), "slot kinds repeat per sector");
const ids = new Set(first.instantiate.map((p) => `${p.sector[0]},${p.sector[1]},${p.slot}`));
equal(ids.size, first.instantiate.length, "no slot is instantiated twice");

/* ---------- sectors floor, so negatives are not truncated ---------- */
equal(sectorCoordOf(-0.5, 0)[0], -1, "the sector left of the origin is -1");
equal(sectorCoordOf(63.9, 0)[0], 0, "the sector right of the origin is 0");
equal(sectorCoordOf(64, 0)[0], 1, "the next sector starts at 64 m");

/* ---------- the fixed clock, 120 Hz from any frame rate ---------- */
const clock = new FixedClock();
let steps = 0;
for (let frame = 0; frame < 60; frame += 1) steps += clock.advance(1 / 60);
equal(steps, 120, "a second of 60 Hz frames is 120 steps");
const fast = new FixedClock();
let fastSteps = 0;
for (let frame = 0; frame < 144; frame += 1) fastSteps += fast.advance(1 / 144);
// 1/144 does not divide exactly in f64, so the accumulator can come up one step
// short of a second; what it must never do is award a step it was not given.
check(Math.abs(fastSteps - 120) <= 1, `144 Hz frames give 120 steps ± 1 (got ${fastSteps})`);
equal(new FixedClock().advance(-1), 0, "a negative delta runs nothing");
equal(new FixedClock().advance(30), 8, "a stalled frame is clamped, not fast-forwarded");

/* ---------- blend weights sum to one everywhere ---------- */
let worst = 0;
for (let step = 0; step <= 100; step += 1) {
  const speed = step * 0.06;
  const weights = blendWeights(speed);
  const total = weights.reduce((sum, entry) => sum + entry.weight, 0);
  worst = Math.max(worst, Math.abs(total - 1));
}
check(worst < 1e-6, `blend weights always sum to one (worst ${worst})`);
equal(blendWeights(0).length, 1, "idle is one clip");
equal(blendWeights((1.6 + 5) / 2).length, 2, "mid-walk-run is two clips");

/* ---------- the wasm adapters are opt-in and honest ---------- */
equal(attachSim(null), null, "no bindings build means no adapters, not a fake runtime");

console.log(`test-sim: ${checks} checks, ${problems.length} problem(s)`);
if (problems.length) {
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
