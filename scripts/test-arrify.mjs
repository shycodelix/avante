#!/usr/bin/env node
/* R-454 (pass 57): the vendored MIT arrify part backs local-lane.js lane lists. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { asArray } from "../packages/avante-engine-sdk/src/arrify.js";
import { createLocalLaneClient, modelPicker, routeJob } from "../packages/avante-engine-sdk/src/local-lane.js";
import arrifyBase from "../vendor/arrify/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-454 absorb: arrify is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "arrify");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/arrify");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "fae2002125a4382e547761720f05308e0dede417");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/arrify");
  assert.equal(entry.count, 15);
  assert.ok(existsSync(join(root, "vendor", "arrify", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "arrify", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "arrify", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "arrify", "package.json"));
  assert.equal(pkg.name, "arrify");
  assert.equal(pkg.version, "3.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const prov = read("vendor", "arrify", "AVANTE-PROVENANCE.md");
  assert.match(prov, /fae2002125a4382e547761720f05308e0dede417/);
  assert.match(prov, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((x) => x.id === "arrify" && x.licence === "MIT"));
});

test("R-454 property: asArray matches arrify and treats null or undefined as an empty list", () => {
  const arrays = [[], [1, 2], [{ id: "a" }]];
  for (const value of arrays) {
    assert.deepEqual(asArray(value), value);
    assert.deepEqual(asArray(value), arrifyBase(value));
  }
  for (const value of ["x", 42, true, { id: "lane" }]) {
    assert.deepEqual(asArray(value), [value]);
    assert.deepEqual(asArray(value), arrifyBase(value));
  }
  const set = new Set(["a", "b"]);
  assert.deepEqual(asArray(set), ["a", "b"]);
  assert.deepEqual(asArray(set), arrifyBase(set));
  assert.deepEqual(asArray(null), []);
  assert.deepEqual(asArray(undefined), []);
  const oldTernary = (value) => (Array.isArray(value) ? value : [value]);
  assert.deepEqual(oldTernary(null), [null], "the old hand-written ternary invented a null lane");
  assert.deepEqual(oldTernary(undefined), [undefined], "the old hand-written ternary invented an undefined lane");
  assert.deepEqual(asArray(null), [], "null now means no lanes");
});

test("R-454 bug fix: local-lane.js uses the adapter and null lane lists do not invent a lane", () => {
  const source = read("packages", "avante-engine-sdk", "src", "local-lane.js");
  assert.match(source, /import \{ asArray \} from "\.\/arrify\.js";/);
  assert.doesNotMatch(source, /Array\.isArray\(lanes\) \? lanes : \[lanes\]/);
  assert.equal(routeJob("hello", { lanes: null }).lanes.length, 0);
  assert.equal(routeJob("hello", { lanes: undefined }).lanes.length, 1, "an omitted lane list uses the default lane");
  assert.equal(modelPicker({ lanes: null, policy: null }).entries.length, 0);
  return createLocalLaneClient({ lanes: null }).health().then((health) => {
    assert.equal(health.lanes.length, 0, "a null lane list has no local lane to probe");
    assert.equal(health.line, "local lane off");
  });
});
