#!/usr/bin/env node
/* R-789: whole MIT sindresorhus/p-throttle 8.1.1 vendor tree, separate
   browser-safe ESM adapter, fail-before/pass-after rate-limit property tests
   and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/p-throttle.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/p-throttle/index.js")).href)).default;
const { pThrottle } = adapter;

const PIN = "09f6e9503dd590b9a3c9e33711ff65a23cf1032b";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.js": "5567e2731fa0393079ac096c10ebbedbec5a1cd7e687a8ba2021e96c44ef3fcf",
  "index.d.ts": "e9acee9f1deb7fcd78d0dd9c6352994a80e32ed6846335fa9d10f915ada7e21a",
  license: LICENSE_SHA,
  "readme.md": "bbfa76e1ee80871b57ad1c1a3566dcf3917f0453177ffca999b178ed071d7db7",
  "package.json": "a9b0766abfe0ab13a804c4c019dec89e317274d09d280991f2fc45b66c7445d6",
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-789 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/p-throttle/license"), true);
  assert.equal(sha256(read("vendor/p-throttle/license")), LICENSE_SHA);
  assert.match(read("vendor/p-throttle/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "p-throttle");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/p-throttle");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "8.1.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 16);
  assert.equal(entry.bytes, 88161);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/p-throttle/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/p-throttle/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "p-throttle");
  assert.ok(licence);
  assert.equal(licence.name, "p-throttle 8.1.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/p-throttle/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/p-throttle/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /p-throttle 8\.1\.1/);
  assert.equal(adapter.P_THROTTLE_PROVENANCE.version, "8.1.1");
  assert.equal(adapter.P_THROTTLE_PROVENANCE.commit, PIN);
  assert.equal(adapter.P_THROTTLE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.P_THROTTLE_PROVENANCE.nested, {});
  assert.equal(adapter.default, pThrottle);
  assert.equal(pThrottle, raw);
});

test("R-789 upstream pin: MIT licence, zero runtime deps/peers/optional, no install hook", () => {
  const upstream = JSON.parse(read("vendor/p-throttle/package.json"));
  assert.equal(upstream.name, "p-throttle");
  assert.equal(upstream.version, "8.1.1");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "prepare", "prepack", "prepublish"]) {
    assert.equal(upstream.scripts[hook], undefined, hook + " hook");
  }
  assert.deepEqual(Object.keys(upstream.devDependencies || {}).sort(), ["ava", "delay", "in-range", "pretty-bytes", "time-span", "tsd", "xo"]);
});

test("R-789 fail-before/pass-after: an unthrottled fan-out breaks the 2-per-40ms limit, p-throttle holds it", async () => {
  const limit = 2;
  const interval = 40;
  const calls = 6;
  const direct = [];
  const start = Date.now();
  for (let i = 0; i < calls; i += 1) direct.push({ at: Date.now() - start, value: i });
  let unthrottledBroken = false;
  for (let i = limit; i < calls; i += 1) {
    if (direct[i].at - direct[i - limit].at < interval) unthrottledBroken = true;
  }
  assert.equal(unthrottledBroken, true, "fail-before: unthrottled calls violate the 2-per-40ms window");

  const throttle = pThrottle({ limit, interval });
  const seen = [];
  const run = throttle(async (i) => {
    seen.push({ at: Date.now(), i });
    return i * 2;
  });
  const results = await Promise.all(Array.from({ length: calls }, (_, i) => run(i)));
  assert.deepEqual(results, [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(seen.map((row) => row.i), [0, 1, 2, 3, 4, 5], "call order is preserved");
  for (let i = limit; i < calls; i += 1) {
    const gap = seen[i].at - seen[i - limit].at;
    assert.ok(gap >= interval - 5, `pass-after: call ${i} started ${gap}ms after call ${i - limit}`);
  }
});

test("R-789 seeded property: p-throttle never exceeds a seeded limit in any interval window", async () => {
  const rng = seeded(789);
  for (let round = 0; round < 12; round += 1) {
    const limit = 1 + Math.floor(rng() * 3);
    const interval = 30;
    const calls = limit + 2;
    const throttle = pThrottle({ limit, interval });
    const seen = [];
    const run = throttle(async (i) => {
      seen.push({ at: Date.now(), i });
      return i;
    });
    const results = await Promise.all(Array.from({ length: calls }, (_, i) => run(i)));
    assert.deepEqual(results, Array.from({ length: calls }, (_, i) => i));
    for (let i = limit; i < calls; i += 1) {
      const gap = seen[i].at - seen[i - limit].at;
      assert.ok(gap >= interval - 10, `round ${round}: limit ${limit}, gap ${gap}ms at call ${i}`);
    }
  }
});

test("R-789 adapter validation: invalid throttle options fail loudly", () => {
  assert.throws(() => pThrottle({ limit: Number.NaN, interval: 10 }), /Expected `limit` to be a finite number/);
  assert.throws(() => pThrottle({ limit: 1, interval: Number.NaN }), /Expected `interval` to be a finite number/);
  assert.throws(() => pThrottle({ limit: -1, interval: 10 }), /Expected `limit` to be >= 0/);
  assert.throws(() => pThrottle({ limit: 1, interval: -1 }), /Expected `interval` to be >= 0/);
  assert.throws(() => pThrottle({ limit: 1, interval: 10, weight: 2 }), /Expected `weight` to be a function/);
  assert.throws(() => pThrottle({ limit: 1, interval: 0, weight: () => 1 }), /`weight` option cannot be used with `interval` of 0/);
});

test("R-789 embedded mirror: adapter and vendor throttle work outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-p-throttle-embedded-"));
  try {
    const manifest = build({ out, revision: "r789-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/p-throttle.js",
      "vendor/p-throttle/index.js",
      "vendor/p-throttle/package.json",
      "vendor/p-throttle/license",
      "vendor/p-throttle/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/p-throttle.js")).href);
      const throttle = embedded.pThrottle({ limit: 1, interval: 30 });
      const times = [];
      const run = throttle(async () => {
        times.push(Date.now());
        return "ok";
      });
      assert.deepEqual(await Promise.all([run(), run()]), ["ok", "ok"]);
      assert.ok(times[1] - times[0] >= 20, `embedded calls spaced ${times[1] - times[0]}ms`);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
