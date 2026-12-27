/* ---------------------------------------------------------------------------
   R-546 (pass 72): the whole MIT rgb-hex part backs night-street colour packing.

   Invariants:
   1. vendor/rgb-hex stays whole, MIT, pinned and recorded in registry/licences/notices.
   2. The adapter equals the old hand-written toHex on 600 seeded RGB arrays and edges.
   3. night-street.js imports the adapter, has no old bitwise helper, and keeps the
      deterministic haze colour unchanged.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import rgbHex from "../vendor/rgb-hex/index.js";
import { toHex } from "../packages/avante-engine-sdk/src/rgb-hex.js";
import { nightStreetHaze } from "../packages/avante-engine/src/night-street.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};
const oldToHex = (rgb) => {
  const clamped = rgb.map((c) => Math.max(0, Math.min(1, c)));
  return (Math.round(clamped[0] * 255) << 16) | (Math.round(clamped[1] * 255) << 8) | Math.round(clamped[2] * 255);
};

test("R-546 vendor: rgb-hex whole tree, MIT licence, provenance, registry and notices match", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "rgb-hex");
  assert.ok(entry, "rgb-hex is registered");
  assert.equal(entry.repo, "https://github.com/sindresorhus/rgb-hex");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "49e46afac871cf2adde9b27bce4a6958deffffbd");
  assert.equal(entry.version, "4.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/rgb-hex");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 7812);
  assert.equal(sha256("vendor/rgb-hex/license"), entry.licenseSha256);
  for (const file of ["index.js", "package.json", "test.js", "readme.md", "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "rgb-hex", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "rgb-hex", "package.json"));
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.postinstall, undefined);
  const provenance = read("vendor", "rgb-hex", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "rgb-hex", file)), digest, `${file} hash`);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "rgb-hex" && item.licence === "MIT" && item.paths.includes("vendor/rgb-hex/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("rgb-hex 4.1.0"));
  assert.ok(read("docs", "absorb-rgb-hex.md").includes("vendor/rgb-hex"));
});

test("R-546 property: adapter equals the old RGB packing on 600 seeded arrays and edge values", () => {
  const rng = seeded(546);
  for (let i = 0; i < 600; i += 1) {
    const rgb = [0, 1, 2].map(() => rng() * 1.6 - 0.3);
    assert.equal(toHex(rgb), oldToHex(rgb), `sample ${i}: ${JSON.stringify(rgb)}`);
  }
  for (const rgb of [
    [0, 0, 0],
    [1, 1, 1],
    [0.5, 0.5, 0.5],
    [0.23040691051888817, 0.22955636808725843, 0.32],
    [Infinity, -Infinity, NaN],
    ["0.5", null, true],
  ]) {
    assert.equal(toHex(rgb), oldToHex(rgb), `edge ${JSON.stringify(rgb)}`);
  }
  assert.equal(rgbHex(255, 0, 0), "ff0000");
  assert.equal(rgbHex(56, 57, 74), "38394a");
  assert.equal(rgbHex(56, 57, 74), rgbHex("rgb(56, 57, 74)"));
});

test("R-546 call site: night-street imports the adapter, has no old helper, and keeps the haze colour", () => {
  const source = read("packages", "avante-engine", "src", "night-street.js");
  const adapter = read("packages", "avante-engine-sdk", "src", "rgb-hex.js");
  assert.match(source, /import \{ toHex \} from "\.\.\/\.\.\/avante-engine-sdk\/src\/rgb-hex\.js";/);
  assert.doesNotMatch(source, /function toHex\s*\(/);
  assert.doesNotMatch(source, /Math\.round\(clamped\[0\] \* 255\)\s*<<\s*16/);
  assert.match(adapter, /import rgbHex from "\.\.\/\.\.\/\.\.\/vendor\/rgb-hex\/index\.js";/);
  const haze = nightStreetHaze();
  assert.equal(haze.color, 3881810);
  assert.equal(haze.color, oldToHex(haze.rgb));
  assert.deepEqual(haze.rgb, [0.23040691051888817, 0.22955636808725843, 0.32]);
  assert.equal(haze.phase, 1.0021535153003607);
  assert.equal(haze.gain, 0.8496);
});
