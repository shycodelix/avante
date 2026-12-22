import assert from "node:assert/strict";
import test from "node:test";

import {
  clamp,
  easeOutCubic,
  lerp,
  mapRange,
  progressBetween,
} from "../dist/index.js";

test("clamp keeps values inside the output range", () => {
  assert.equal(clamp(-2), 0);
  assert.equal(clamp(0.4), 0.4);
  assert.equal(clamp(7), 1);
  assert.equal(clamp(5, 2, 4), 4);
});

test("clamp defines NaN instead of propagating it (#632)", () => {
  assert.ok(Number.isFinite(clamp(NaN)));
  assert.equal(clamp(NaN, 2, 4), 2);
});

test("lerp interpolates both directions", () => {
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.equal(lerp(20, 10, 1), 10);
});

test("mapRange clamps input and supports reversed output", () => {
  assert.equal(mapRange(5, 0, 10, 0, 100), 50);
  assert.equal(mapRange(-1, 0, 10, 0, 100), 0);
  assert.equal(mapRange(11, 0, 10, 0, 100), 100);
  assert.equal(mapRange(10, 0, 10, 1, 0), 0);
  assert.equal(mapRange(2, 5, 5, 0, 1), 0);
});

test("progressBetween handles zero-length spans", () => {
  assert.equal(progressBetween(5, 0, 10), 0.5);
  assert.equal(progressBetween(5, 5, 5), 0);
});

test("easeOutCubic has fixed endpoints", () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.5) > 0.5);
});
