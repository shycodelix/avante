/**
 * The governor under test, without a browser or a build.
 *
 * `scripts/test-openworld.mjs` is the real home of these assertions, but it
 * imports three.js, so it needs `npm ci`. This file imports one module with no
 * dependencies at all, which is what lets the patch gate prove the change on a
 * machine that cannot install the site's toolchain:
 *
 *   node scripts/passes/data/governor-check.mjs      (run from the site root)
 */
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const { createAdaptiveGovernor, DETAIL_STEPS, PROFILES } = await import(
  pathToFileURL(`${root}/packages/avante-engine/src/device.js`).href
);

/* The promise: the picture is drawn at the display's resolution. */
const govern = createAdaptiveGovernor({ targetFps: 60, windowMs: 500 });
assert.equal(govern.scale, 1, "the scale starts at 1");
assert.equal(govern.detail.id, "full");

const decisions = [];
for (let index = 0; index < 80; index += 1) {
  const decision = govern.push(30);
  if (decision) decisions.push(decision);
}
const first = decisions.find((decision) => decision.direction === "down");
assert.ok(first, "a missed budget sheds a rung");
assert.equal(first.detail.id, "shadows", "shadow resolution goes first");
assert.equal(first.detail.shadowMap, 512);
assert.equal(first.scale, 1, "the render scale never drops below the display");

for (let index = 0; index < 600; index += 1) govern.push(30);
assert.equal(govern.detail.id, "draw", "the ladder stops at its last rung");
assert.equal(govern.detail.effects, false);
assert.equal(govern.scale, 1);

const lowest = govern.step;
for (let index = 0; index < 900; index += 1) govern.push(4);
assert.ok(govern.step < lowest, "sustained headroom climbs back");
assert.equal(govern.scale, 1);

assert.deepEqual(
  DETAIL_STEPS.map((step) => step.id),
  ["full", "shadows", "effects", "draw"],
  "one order, down and up",
);
for (const [id, profile] of Object.entries(PROFILES)) {
  assert.ok(profile.scale >= 1, `${id} must not downscale: ${profile.scale}`);
}

/* Nonsense samples still answer null, and reset returns to the start rung. */
const idle = createAdaptiveGovernor({ targetFps: 60, windowMs: 100, step: 2 });
assert.equal(idle.push(Number.NaN), null);
assert.equal(idle.push(9999), null);
idle.reset();
assert.equal(idle.step, 2, "reset returns to the start rung, not to full");
assert.equal(idle.scale, 1);

process.stdout.write("governor: scale pinned at 1, sheds shadows -> effects -> draw, restores in reverse\n");
