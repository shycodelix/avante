#!/usr/bin/env node
/* R-610: whole ISC npm/node-semver v7.8.6 vendor tree, separate adapter,
   call-site evaluation, seeded parsing/order/range invariants and embedded
   mirror proof. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/semver.js")).href);
const require = createRequire(import.meta.url);
const raw = require(join(ROOT, "vendor/semver/index.js"));

const PIN = "b37b033b585ad5e575afeccadb426ea41bc6cea4";
const LICENSE_SHA = "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-610 vendor: whole pinned ISC semver, provenance, registry, licence and notices", () => {
  assert.equal(exists("vendor/semver/LICENSE"), true);
  assert.equal(sha256(read("vendor/semver/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/semver/LICENSE"), /Permission to use, copy, modify, and\/or distribute/);
  const entry = readRegistry().repos.find((repo) => repo.name === "semver");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/npm/node-semver");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.8.6");
  assert.equal(entry.licence, "ISC");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 159);
  assert.equal(entry.bytes, 354233);
  for (const expected of [
    "index.js",
    "classes/semver.js",
    "classes/range.js",
    "functions/satisfies.js",
    "internal/re.js",
    "ranges/subset.js",
    "package.json",
    "AVANTE-PROVENANCE.md",
  ]) assert.ok(entry.files[expected], `manifest has ${expected}`);
  assert.equal(Object.keys(entry.files).some((path) => path === ".git" || path.startsWith(".git/")), false);
  assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
  assert.match(read("vendor/semver/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/semver/AVANTE-PROVENANCE.md"), /Licence: ISC/);

  const licences = JSON.parse(read("licenses.json"));
  const byId = Object.fromEntries(licences.entries.map((item) => [item.id, item]));
  assert.equal(byId.semver.licence, "ISC");
  assert.deepEqual(byId.semver.paths, ["vendor/semver/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### semver 7\.8\.6/);
  assert.match(read("lib/licences.generated.js"), /"id": "semver"/);
});

test("R-610 upstream pin: ISC semver 7.8.6, zero runtime deps, no peers/optional deps or install hooks", () => {
  const pkg = JSON.parse(read("vendor/semver/package.json"));
  assert.equal(pkg.name, "semver");
  assert.equal(pkg.version, "7.8.6");
  assert.equal(pkg.license, "ISC");
  assert.equal(pkg.main, "index.js");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  assert.deepEqual(pkg.optionalDependencies || {}, {});
  assert.equal(pkg.engines.node, ">=10");
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);
  assert.ok(Object.keys(pkg.devDependencies || {}).length > 0, "upstream devDependencies are recorded");
  assert.equal(adapter.SEMVER_PROVENANCE.version, "7.8.6");
  assert.equal(adapter.SEMVER_PROVENANCE.commit, PIN);
  assert.equal(adapter.SEMVER_PROVENANCE.licenseSha256, LICENSE_SHA);
  assert.equal(typeof adapter.valid, "function");
  assert.equal(typeof adapter.satisfies, "function");
  assert.equal(typeof adapter.compare, "function");
  assert.equal(adapter.default.valid("1.2.3"), "1.2.3");
});

test("R-610 adapter: parsing, comparison, range comparison and pre-release semantics match upstream raw vendor", () => {
  const fixed = [
    ["1.2.3", "1.2.3"],
    ["v1.2.3", "1.2.3"],
    [" 1.2.3 ", "1.2.3"],
    ["1.2", null],
    ["1", null],
    ["1.2.3-alpha+build.1", "1.2.3-alpha"],
    ["1.2.3-0", "1.2.3-0"],
    ["1.2.3-01", null],
    ["1.2.3+", null],
    ["1.2.3-alpha..x", null],
    ["not-a-version", null],
  ];
  for (const [input, expected] of fixed) {
    assert.equal(adapter.valid(input), expected, `valid ${input}`);
    assert.equal(adapter.valid(input), raw.valid(input));
    if (expected !== null) {
      assert.equal(adapter.parse(input).version, expected);
      assert.equal(adapter.clean(input), expected);
    } else assert.equal(adapter.parse(input), null);
  }
  assert.equal(adapter.compare("1.2.3", "1.2.4"), -1);
  assert.equal(adapter.compare("1.2.3-alpha", "1.2.3"), -1);
  assert.equal(adapter.compare("1.2.3-alpha.1", "1.2.3-alpha.beta"), -1);
  assert.equal(adapter.compare("1.2.3+build.1", "1.2.3+build.2"), 0);
  assert.equal(adapter.gt("2.0.0", "2.0.0-rc.1"), true);
  assert.equal(adapter.lt("1.9.9", "2.0.0"), true);
  assert.equal(adapter.eq("1.2.3", "v1.2.3"), true);
  assert.deepEqual(adapter.sort(["1.2.3", "1.0.0", "2.0.0", "1.10.0"]), ["1.0.0", "1.2.3", "1.10.0", "2.0.0"]);
  assert.equal(adapter.inc("1.2.3", "minor"), "1.3.0");
  assert.equal(adapter.major("4.5.6"), 4);
  assert.equal(adapter.minor("4.5.6"), 5);
  assert.equal(adapter.patch("4.5.6"), 6);
  assert.equal(adapter.diff("1.2.3", "1.3.0"), "minor");
  assert.equal(adapter.coerce("v2.3").version, "2.3.0");
  assert.equal(adapter.coerce("1.2").version, "1.2.0");
  assert.equal(adapter.coerce("1").version, "1.0.0");
  assert.equal(adapter.validRange(">=1.0.0 <2.0.0"), ">=1.0.0 <2.0.0");
  assert.equal(adapter.satisfies("1.2.3", ">=1.0.0 <2.0.0"), true);
  assert.equal(adapter.satisfies("2.0.0", ">=1.0.0 <2.0.0"), false);
  assert.equal(adapter.satisfies("1.2.3-alpha", ">=1.0.0"), false);
  assert.equal(adapter.satisfies("1.2.3-alpha", ">=1.2.3-alpha"), true);
  assert.equal(adapter.satisfies("1.2.3", "^1.0.0"), true);
  assert.equal(adapter.satisfies("2.0.0", "^1.0.0"), false);
  assert.equal(adapter.satisfies("1.2.9", "~1.2.3"), true);
  assert.equal(adapter.satisfies("1.3.0", "~1.2.3"), false);
  assert.equal(adapter.maxSatisfying(["1.0.0", "1.5.0", "2.0.0"], "^1.0.0"), "1.5.0");
  assert.equal(adapter.intersects("^1.0.0", ">=1.2.0 <2.0.0"), true);
  assert.equal(adapter.subset("^1.2.0", "^1.0.0"), true);
  assert.equal(adapter.neq("1.2.3", "1.2.4"), true);
  assert.equal(adapter.cmp("1.2.3", "<", "1.2.4"), true);
});

test("R-610 property: seeded parsing parity, total order and range membership invariants", () => {
  const rng = seeded(20261229);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const versions = [];
  for (let round = 0; round < 300; round += 1) {
    const v = `${Math.floor(rng() * 5)}.${Math.floor(rng() * 8)}.${Math.floor(rng() * 10)}${pick(["", "-0", "-alpha", "-alpha.1", "+build", "-rc.1+build"])}`;
    versions.push(v);
    assert.equal(adapter.valid(v), raw.valid(v), `valid parity ${v}`);
    assert.equal(adapter.parse(v)?.version, raw.parse(v)?.version, `parse parity ${v}`);
    assert.equal(adapter.parse(v)?.version, adapter.valid(v), `parse/valid ${v}`);
    assert.equal(adapter.compare(v, v), 0, `reflexive ${v}`);
  }
  for (let round = 0; round < 300; round += 1) {
    const a = pick(versions);
    const b = pick(versions);
    assert.equal(adapter.compare(a, b), raw.compare(a, b), `compare parity ${a} ${b}`);
    assert.equal(adapter.compare(a, b), -adapter.compare(b, a), `antisymmetry ${a} ${b}`);
    assert.equal(adapter.gt(a, b), adapter.compare(a, b) > 0);
    assert.equal(adapter.lt(a, b), adapter.compare(a, b) < 0);
    assert.equal(adapter.eq(a, b), adapter.compare(a, b) === 0);
  }
  for (let round = 0; round < 200; round += 1) {
    const a = pick(versions);
    const b = pick(versions);
    const c = pick(versions);
    if (adapter.compare(a, b) <= 0 && adapter.compare(b, c) <= 0) {
      assert.ok(adapter.compare(a, c) <= 0, `transitivity ${a} ${b} ${c}`);
    }
  }
  for (let round = 0; round < 200; round += 1) {
    const v = pick(versions);
    const base = adapter.parse(pick(versions));
    const floor = `${base.major}.${base.minor}.${base.patch}`;
    const range = `>=${floor} <${base.major + 1}.0.0`;
    const expected = adapter.compare(v, floor) >= 0 && adapter.compare(v, `${base.major + 1}.0.0`) < 0;
    assert.equal(adapter.satisfies(v, range), raw.satisfies(v, range), `range parity ${v} ${range}`);
    const vParsed = adapter.parse(v);
    const prereleaseExcluded = vParsed.prerelease.length > 0 && !range.includes("-");
    assert.equal(adapter.satisfies(v, range), prereleaseExcluded ? false : expected, `range membership ${v} ${range}`);
  }
  const sorted = adapter.sort([...versions]);
  for (let i = 1; i < sorted.length; i += 1) assert.ok(adapter.compare(sorted[i - 1], sorted[i]) <= 0, "sort order");
});

test("R-610 call-site evaluation: 0 release/pin scripts import semver; plugin SEMVER regex is not equivalent", () => {
  const manifest = read("packages/avante-engine-sdk/src/plugin-manifest.js");
  assert.ok(manifest.includes("const SEMVER = /^\\d+\\.\\d+\\.\\d+(?:[-+][0-9A-Za-z.-]+)?$/;"));
  assert.doesNotMatch(manifest, /semver\.js|from\s+["'][^"']*semver["']/);
  assert.equal(adapter.valid("1.2.3-01"), null);
  assert.equal(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test("1.2.3-01"), true);
  assert.equal(adapter.valid("1.2.3-alpha+build"), "1.2.3-alpha");
  assert.equal(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test("1.2.3-alpha+build"), false);
  for (const rel of ["scripts/sync-avante.mjs", "scripts/check-avante.mjs", "scripts/test-release.mjs", "scripts/build-avante.sh"]) {
    const text = read(rel);
    assert.doesNotMatch(text, /semver\.js|from\s+["'][^"']*vendor\/semver/, `${rel} does not call the adapter`);
  }
});

test("R-610 embedded mirror: adapter and semver runtime answer outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-semver-embedded-"));
  try {
    const manifest = build({ out, revision: "r610-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of ["src/semver.js", "vendor/semver/index.js", "vendor/semver/classes/range.js", "vendor/semver/LICENSE", "vendor/semver/AVANTE-PROVENANCE.md"]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/semver.js")).href);
      assert.equal(embedded.valid("v1.2.3"), "1.2.3");
      assert.equal(embedded.satisfies("1.2.3", "^1.0.0"), true);
      assert.equal(embedded.compare("1.2.3", "2.0.0"), -1);
      assert.equal(embedded.SEMVER_PROVENANCE.version, "7.8.6");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
