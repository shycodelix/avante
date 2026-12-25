import assert from "node:assert/strict";
import test from "node:test";
import { searchKnowledge } from "../packages/avante-engine-sdk/src/ava-index.js";
import { collectKnowledgeIndex } from "./lib/knowledge-sources.mjs";
import { createPracticeDrive, PRACTICE_TRACK, PRACTICE_TUNES } from "../packages/avante-engine-sdk/src/kanda-practice-drive.js";

const TICK = 1 / 120;
const run = (drive, ticks, input, batch = 1) => {
  for (let i = 0; i < ticks; i += batch) drive.advance(TICK * batch, input);
  return drive.pose();
};

test("zero heading faces negative Z; reverse yaw has the opposite sign", () => {
  const drive = createPracticeDrive();
  const parked = run(drive, 240, { steer: 1 });
  assert.deepEqual([parked.x, parked.z, parked.heading], [0, 0, 0]);
  drive.restart();
  const forward = run(drive, 240, { throttle: 1 });
  assert.ok(forward.z < -7 && forward.x === 0 && forward.heading === 0);
  drive.restart();
  const reversing = run(drive, 240, { brake: 1, steer: 1 });
  assert.ok(reversing.z > 2 && reversing.heading < -0.1 && reversing.x > 0);
  assert.ok(reversing.speed < 0 && reversing.speed >= -8);
});

test("reset replaces drivetrain and partial tick without touching a separate run", () => {
  const drive = createPracticeDrive();
  const other = createPracticeDrive();
  const initial = drive.pose();
  run(drive, 240, { throttle: 1, steer: 0.4 });
  drive.advance(TICK * 0.75, { throttle: 1 });
  assert.deepEqual(other.pose(), initial);
  assert.deepEqual(drive.restart(), initial);
  assert.equal(drive.advance(TICK * 0.75), 0);
  assert.deepEqual(drive.pose(), initial);
});

test("equal simulation ticks give the same pose at 120 Hz and 60 Hz", () => {
  const once = (batch) => {
    const drive = createPracticeDrive();
    run(drive, 480, { throttle: 1, steer: 0.6 }, batch);
    return run(drive, 240, { brake: 0.5, steer: -0.4, handbrake: true }, batch);
  };
  const pose = once(1);
  assert.equal(pose.ticks, 720);
  assert.deepEqual(pose, once(2));
  assert.ok(Math.abs(pose.heading) <= Math.PI);
});

test("the wall plan stops the car at both ends of the practice loop", () => {
  const drive = createPracticeDrive();
  const { minZ, maxZ } = PRACTICE_TRACK.bounds;
  assert.equal(PRACTICE_TRACK.walls.length, 5);
  // The coupe body including bevels fits inside a 2.45 m radius.
  assert.equal(PRACTICE_TRACK.carRadius, 2.45);
  const forward = run(drive, 2400, { throttle: 1 });
  assert.ok(forward.z >= minZ + 2.45 - 1e-8 && forward.z < minZ + 2.5);
  drive.restart();
  const reverse = run(drive, 1800, { brake: 1 });
  assert.ok(reverse.z <= maxZ - 2.45 + 1e-8 && reverse.z > maxZ - 2.5);
});

test("invalid control samples cannot poison the fixed-step session", () => {
  const drive = createPracticeDrive();
  const initial = drive.pose();
  assert.equal(drive.advance(NaN, { throttle: Infinity }), 0);
  assert.deepEqual(drive.pose(), initial);
  const sanitized = run(drive, 240, { throttle: 9, steer: NaN });
  drive.restart();
  assert.deepEqual(sanitized, run(drive, 240, { throttle: 1 }));
});

test("Ava's offline index retrieves the coupe-coordinate lesson only when relevant", () => {
  const { index } = collectKnowledgeIndex({ root: process.cwd() });
  const id = "knowledge/LESSONS.md#k-0020";
  const relevant = searchKnowledge(index, "Kanda practice coupe coordinate sign reset accumulator");
  assert.ok(relevant.some((hit) => hit.source === id));
  const unrelated = searchKnowledge(index, "Manila esports competition filters");
  assert.ok(!unrelated.some((hit) => hit.source === id));
});

test("original tunes normalize, reset a run and preserve explicit Stock", () => {
  const drive = createPracticeDrive();
  assert.deepEqual(PRACTICE_TUNES.map(({ id }) => id), ["stock", "power", "grip"]);
  assert.ok(Object.isFrozen(PRACTICE_TUNES) && PRACTICE_TUNES.every(Object.isFrozen));
  assert.equal(drive.tune(), "stock");
  assert.deepEqual(run(drive, 300, { throttle: 1 }), run(createPracticeDrive("stock"), 300, { throttle: 1 }));
  const staged = drive.setTune("power");
  assert.equal(drive.tune(), "power");
  assert.equal(staged.ticks, 0);
  assert.deepEqual(staged, drive.restart());
  const powered = run(drive, 300, { throttle: 1 });
  assert.deepEqual(powered, run(createPracticeDrive("power"), 300, { throttle: 1 }, 2));
  for (const id of ["__proto__", "constructor", "Grip", {}, null]) {
    assert.equal(createPracticeDrive(id).tune(), "stock");
    drive.setTune(id);
    assert.equal(drive.tune(), "stock");
  }
});

test("Power pulls harder in a straight line; Grip calms matched-entry slides", () => {
  const stock = createPracticeDrive("stock");
  const grip = createPracticeDrive("grip");
  const entry = run(stock, 300, { throttle: 1 });
  assert.deepEqual(entry, run(grip, 300, { throttle: 1 }));
  const power = run(createPracticeDrive("power"), 300, { throttle: 1 });
  assert.ok(power.speed > entry.speed * 1.1 && power.z < entry.z * 1.1);
  const slide = { steer: 0.8, handbrake: true };
  const stockSlide = run(stock, 60, slide);
  const gripSlide = run(grip, 60, slide);
  assert.ok(stockSlide.slip > 1 && gripSlide.slip < stockSlide.slip * 0.8);
  assert.ok(gripSlide.heading > 0 && gripSlide.heading < stockSlide.heading);
  for (const drive of [stock, grip]) {
    assert.ok(Math.abs(run(drive, 120, {}).slip) < 0.01);
  }
});

test("all three tunes respect the island and west perimeter during sustained throttle", () => {
  const island = PRACTICE_TRACK.walls[4];
  const radius = PRACTICE_TRACK.carRadius;
  const westLimit = PRACTICE_TRACK.bounds.minX + radius;
  for (const { id } of PRACTICE_TUNES) {
    const drive = createPracticeDrive(id);
    run(drive, 420, { throttle: 1 });
    run(drive, 720, { throttle: 0.5, steer: 1 });
    let closest = Infinity;
    for (let i = 0; i < 720; i++) {
      drive.advance(TICK, { throttle: 1 });
      const { x, z } = drive.pose();
      const dx = Math.max(island.min.x - x, 0, x - island.max.x);
      const dz = Math.max(island.min.z - z, 0, z - island.max.z);
      closest = Math.min(closest, Math.hypot(dx, dz));
    }
    assert.ok(Math.abs(closest - radius) < 1e-7, `${id} must actually contact the island`);
    drive.restart();
    let i = 0;
    while (drive.pose().heading > -1.55 && i++ < 5000) drive.advance(TICK, { throttle: 1, steer: -0.8 });
    assert.ok(i < 5000);
    let west = Infinity;
    for (let tick = 0; tick < 1200; tick++) {
      drive.advance(TICK, { throttle: 1 });
      west = Math.min(west, drive.pose().x);
    }
    assert.ok(Math.abs(west - westLimit) < 1e-7, `${id} must actually contact the west wall`);
  }
});
