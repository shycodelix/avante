#!/usr/bin/env node
/* R-439 (pass 52): the vendored MIT pad-start part backs reminders.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { padStart } from "../packages/avante-engine-sdk/src/pad-start.js";
import { manilaMinute, manilaStamp } from "../packages/avante-engine-sdk/src/reminders.js";
import padStartBase from "../vendor/pad-start/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-439 absorb: pad-start is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "pad-start");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/gearcase/pad-start");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "817502d9220cba146dd2cf130ec37d634f84e5b0");
  assert.equal(entry.version, "1.0.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "6f19793f004670a8c873dde23d0f970eb32dd3bba8078980a42a4fb71cb1a048");
  assert.equal(entry.folder, "vendor/pad-start");
  assert.equal(entry.count, 12);
  assert.ok(existsSync(join(root, "vendor", "pad-start", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "pad-start", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "pad-start", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "pad-start", "package.json"));
  assert.equal(pkg.name, "pad-start");
  assert.equal(pkg.version, "1.0.2");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "pad-start", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /817502d9220cba146dd2cf130ec37d634f84e5b0/);
  assert.match(provenance, /6f19793f004670a8c873dde23d0f970eb32dd3bba8078980a42a4fb71cb1a048/);
});

test("R-439 property: padStart matches the vendor base for integer inputs", () => {
  for (const value of [0, 1, 7, 12, 59, 99, 123, 9999]) {
    assert.equal(padStart(value, 2), padStartBase(String(value), 2, "0"));
    assert.equal(padStart(value, 4), padStartBase(String(value), 4, "0"));
    assert.equal(padStart(value, 2), String(value).padStart(2, "0"));
  }
  assert.equal(padStart(5, 2), "05");
  assert.equal(padStart(59, 2), "59");
  assert.equal(padStart(123, 2), "123");
  assert.equal(padStart(5, 4), "0005");
});

test("R-439 call site: reminders.js uses the adapter with no hand-written pad helper", () => {
  const source = read("packages", "avante-engine-sdk", "src", "reminders.js");
  assert.match(source, /import \{ padStart \} from "\.\/pad-start\.js";/);
  assert.doesNotMatch(source, /const pad = \(value, size = 2\) => String\(value\)\.padStart\(size, "0"\);/);
  assert.ok(!source.includes("pad(f."), "old pad helper calls are gone");
  const instant = new Date("2026-12-14T07:00:05Z");
  assert.equal(manilaStamp(instant), "2026-12-14T15:00:05+08:00");
  assert.equal(manilaMinute(instant), "2026-12-14T15:00+08:00");
});
