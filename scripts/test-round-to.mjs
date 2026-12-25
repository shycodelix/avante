#!/usr/bin/env node
/* R-437 (pass 51): the vendored MIT round-to part backs proposal-tools.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { roundTo } from "../packages/avante-engine-sdk/src/round-to.js";
import { normalizeTiers } from "../packages/avante-engine-sdk/src/proposal-tools.js";
import { roundTo as roundToBase } from "../vendor/round-to/index.js";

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

test("R-437 absorb: round-to is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "round-to");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/round-to");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "1f6af16f96a7fbc0200779a9b10668cd8303313a");
  assert.equal(entry.version, "6.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/round-to");
  assert.equal(entry.count, 13);
  assert.ok(existsSync(join(root, "vendor", "round-to", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "round-to", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "round-to", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "round-to", "package.json"));
  assert.equal(pkg.name, "round-to");
  assert.equal(pkg.version, "6.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "round-to", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /1f6af16f96a7fbc0200779a9b10668cd8303313a/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
});

test("R-437 property: roundTo keeps two-decimal rounding stable and bounded", () => {
  const rng = seeded(51);
  for (let i = 0; i < 500; i += 1) {
    const value = rng() * 1_000_000;
    const rounded = roundTo(value, 2);
    assert.equal(rounded, roundToBase(value, 2));
    assert.ok(Number.isFinite(rounded), `sample ${i} is finite`);
    assert.ok(Math.abs(rounded - value) <= 0.005 + 1e-9, `sample ${i} stays within half a cent`);
    assert.equal(Number(rounded.toFixed(2)), rounded, `sample ${i} has at most two decimals`);
  }
  assert.equal(roundTo("1.005", 2), 1.01);
  assert.equal(roundTo(1.234, 2), 1.23);
  assert.throws(() => roundTo(1.2, 1.5), TypeError);
});

test("R-437 call site: proposal-tools.js uses the adapter with no hand-written round2 maths", () => {
  const source = read("packages", "avante-engine-sdk", "src", "proposal-tools.js");
  assert.match(source, /import \{ roundTo \} from "\.\/round-to\.js";/);
  assert.match(source, /const round2 = \(value\) => roundTo\(value, 2\);/);
  assert.doesNotMatch(source, /Math\.round\(\(Number\(value\) \+ Number\.EPSILON\) \* 100\) \/ 100/);
  const tiers = normalizeTiers([{ id: "one", name: "One", price: 12.345 }]);
  assert.equal(tiers[0].price, 12.35);
});
