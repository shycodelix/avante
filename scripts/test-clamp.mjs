#!/usr/bin/env node
/* R-433 (pass 48): the vendored MIT clamp part backs media-compute.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { clamp } from "../packages/avante-engine-sdk/src/clamp.js";
import { reframeCrops, scoreWindow } from "../packages/avante-engine-sdk/src/media-compute.js";
import clampBase from "../vendor/clamp/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

test("R-433 absorb: clamp is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "clamp");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/hughsk/clamp");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "377851f0cca9f3f134b53881e294782cccdae4d8");
  assert.equal(entry.version, "1.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, "c6db45c144aeabf87a299c54e57f0a9b68ba043012d728d560209169c91ef4bc");
  assert.equal(entry.folder, "vendor/clamp");
  assert.ok(existsSync(join(root, "vendor", "clamp", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "clamp", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "clamp", "LICENSE.md"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "clamp", "package.json"));
  assert.equal(pkg.name, "clamp");
  assert.equal(pkg.version, "1.0.1");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  const provenance = read("vendor", "clamp", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /377851f0cca9f3f134b53881e294782cccdae4d8/);
  assert.match(provenance, /c6db45c144aeabf87a299c54e57f0a9b68ba043012d728d560209169c91ef4bc/);
});

test("R-433 property: clamp matches the old helper for low <= high and stays bounded", () => {
  const oldClamp = (value, low, high) => (value < low ? low : value > high ? high : value);
  const rng = seeded(48);
  for (let i = 0; i < 240; i += 1) {
    const low = rng() * 200 - 100;
    const high = low + rng() * 100;
    const value = rng() * 300 - 150;
    const actual = clamp(value, low, high);
    assert.equal(actual, oldClamp(value, low, high), `sample ${i}`);
    assert.equal(actual, clampBase(value, low, high));
    assert.ok(actual >= low && actual <= high, `sample ${i} bounded`);
  }
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(5, 0, 10), 5);
});

test("R-433 call site: media-compute.js uses the clamp adapter with no hand-written copy", () => {
  const source = read("packages", "avante-engine-sdk", "src", "media-compute.js");
  assert.match(source, /import \{ clamp \} from "\.\/clamp\.js";/);
  assert.doesNotMatch(source, /function clamp\(/);
  const scores = scoreWindow({
    words: [{ text: "never", start: 0, end: 0.4 }, { text: "give up", start: 0.5, end: 1.2 }],
    start: 0,
    end: 1.2,
    speech: [{ start: 0, end: 1.2 }],
  });
  assert.ok(scores);
  const crops = reframeCrops({ width: 1920, height: 1080 }, "9:16", "full-crop", { x: 0.5, y: 0.5 });
  assert.ok(crops && crops.length >= 1);
});
