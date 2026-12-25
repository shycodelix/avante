/* ---------------------------------------------------------------------------
   test-night-street — R-218 MIT night-street extraction.

   Invariants:
   1. Selected source files, LICENSE and provenance stay whole in vendor/night-street.
   2. Haze phase is bounded, forward-scattering, and the fog tone is deterministic.
   3. Wet look darkens and smooths only when damp/pool rise; dry values are exact.
   4. Signage stays overhead/off the walk line and defines no animation fields.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  NIGHT_STREET,
  hazePhase,
  hazeRadiance,
  nightStreetHaze,
  nightStreetWet,
  nightStreetSignage,
} from "../packages/avante-engine/src/night-street.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

test("night-street source files, licence and provenance are whole and pinned", () => {
  const dir = join(ROOT, "vendor/night-street");
  assert.equal(sha256(join(dir, "LICENSE")), NIGHT_STREET.licenseSha256);
  assert.equal(sha256(join(dir, "LICENSE")), "fe0317b05d6938c3804ab94a6e0145e28aae9ab92738cd5e883640c61840f42f");
  for (const file of ["src/world/signage.ts", "src/scene/haze.ts", "src/scene/materials.ts", "src/scene/signs.ts"]) {
    assert.ok(existsSync(join(dir, file)), `${file} exists`);
  }
  assert.match(readFileSync(join(dir, "src/world/signage.ts"), "utf8"), /export function emitSignage/);
  assert.match(readFileSync(join(dir, "src/scene/haze.ts"), "utf8"), /export function hazePhaseGLSL/);
  assert.match(readFileSync(join(dir, "src/scene/materials.ts"), "utf8"), /vec2 dampField/);
  assert.match(readFileSync(join(dir, "src/scene/signs.ts"), "utf8"), /const F: Record<string, Glyph>/);
  const provenance = readFileSync(join(dir, "AVANTE-PROVENANCE.md"), "utf8");
  for (const needle of [NIGHT_STREET.repo, NIGHT_STREET.commit, NIGHT_STREET.licence, NIGHT_STREET.licenseSha256]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("haze phase is bounded and scatters more looking along the sun", () => {
  const forward = hazePhase(1);
  const back = hazePhase(-1);
  assert.ok(Number.isFinite(forward) && Number.isFinite(back));
  assert.ok(forward > back, `forward ${forward} must exceed back ${back}`);
  assert.ok(forward > 1 && forward < 4, `forward ${forward} stays in the tuned range`);
  assert.ok(hazePhase(0, 0) === 1, "zero gain collapses to isotropic air");
  const a = nightStreetHaze();
  const b = nightStreetHaze();
  assert.deepEqual(a, b, "fog tone is deterministic");
  assert.ok(Number.isInteger(a.color) && a.color >= 0 && a.color <= 0xffffff);
  assert.ok(a.phase > 1 && a.phase < 4);
  const radiance = hazeRadiance([0, 0.02, -1], [0, 0.1, -1], false);
  assert.equal(radiance.length, 3);
});

test("wet look darkens and smooths only when damp or pool rises", () => {
  const dry = nightStreetWet({ damp: 0, pool: 0 });
  assert.equal(dry.darken, 1);
  assert.equal(dry.color, 0x38374a);
  assert.equal(dry.roughness, 0.65);
  const damp = nightStreetWet({ damp: 0.45, pool: 0 });
  const pool = nightStreetWet({ damp: 0.45, pool: 0.22 });
  assert.ok(damp.darken < 1 && pool.darken < damp.darken);
  assert.ok(damp.roughness < 0.65 && pool.roughness < damp.roughness);
  assert.ok(pool.roughness >= 0.022);
  assert.ok(pool.darken >= 1 - 0.34 - 0.30);
});

test("signage stays overhead, off the walk line and has no animation fields", () => {
  const a = nightStreetSignage();
  const b = nightStreetSignage();
  assert.deepEqual(a, b);
  assert.ok(a.length >= 4);
  assert.ok(a.some((sign) => sign.glow), "some blades are lit");
  for (const sign of a) {
    assert.ok(sign.y - sign.height / 2 >= 2.4, `${sign.z} clears head height`);
    assert.ok(Math.abs(sign.x) >= 2.6, `${sign.z} stays off the walk line`);
    assert.ok(Math.abs(sign.x) + sign.width / 2 <= 3.5, `${sign.z} stays at the frontage`);
    for (const key of ["speed", "duration", "phase", "animate", "frame"]) {
      assert.equal(sign[key], undefined, `no motion field ${key}`);
    }
  }
});
