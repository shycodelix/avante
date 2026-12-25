#!/usr/bin/env node
/* R-434 (pass 49): the vendored MIT array-uniq part backs work-receipt.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { arrayUniq } from "../packages/avante-engine-sdk/src/array-uniq.js";
import { intentBriefFor } from "../packages/avante-engine-sdk/src/work-receipt.js";
import arrayUniqBase from "../vendor/array-uniq/index.js";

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

test("R-434 absorb: array-uniq is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "array-uniq");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/array-uniq");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "42335f573218c511c18551a22ab5605056e1fb97");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/array-uniq");
  assert.ok(existsSync(join(root, "vendor", "array-uniq", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "array-uniq", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "array-uniq", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "array-uniq", "package.json"));
  assert.equal(pkg.name, "array-uniq");
  assert.equal(pkg.version, "3.0.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  const provenance = read("vendor", "array-uniq", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /42335f573218c511c18551a22ab5605056e1fb97/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
});

test("R-434 property: arrayUniq keeps first order and matches the old Set helper", () => {
  const rng = seeded(49);
  const alphabet = ["a", "b", "c", "d", "e"];
  for (let i = 0; i < 200; i += 1) {
    const values = [];
    const length = Math.floor(rng() * 30);
    for (let j = 0; j < length; j += 1) values.push(alphabet[Math.floor(rng() * alphabet.length)]);
    const expected = [...new Set(values)];
    assert.deepEqual(arrayUniq(values), expected, `sample ${i}`);
    assert.deepEqual(arrayUniq(values), arrayUniqBase(values));
  }
  assert.deepEqual(arrayUniq([]), []);
});

test("R-434 call site: work-receipt.js uses the adapter with no hand-written Set helper", () => {
  const source = read("packages", "avante-engine-sdk", "src", "work-receipt.js");
  assert.match(source, /import \{ arrayUniq \} from "\.\/array-uniq\.js";/);
  assert.match(source, /const unique = \(values\) => arrayUniq\(values\.map\(clean\)\.filter\(Boolean\)\);/);
  assert.doesNotMatch(source, /new Set\(values\.map\(clean\)\.filter\(Boolean\)\)/);
  const brief = intentBriefFor("Edit scripts/a.js and scripts/a.js and scripts/b.js");
  assert.equal(brief.ok, true);
  assert.deepEqual(brief.brief.allowedScope, ["scripts/a.js", "scripts/b.js"]);
});
