import assert from "node:assert/strict";
import test from "node:test";
import { searchKnowledge } from "../packages/avante-engine-sdk/src/ava-index.js";
import { collectKnowledgeIndex } from "./lib/knowledge-sources.mjs";
import { createPracticeDrive, PRACTICE_TRACK } from "../packages/avante-engine-sdk/src/kanda-practice-drive.js";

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
