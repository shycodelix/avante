#!/usr/bin/env node
/* R-436 (pass 50): the vendored MIT is-plain-obj part backs plugin-manifest.js. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isPlainObject } from "../packages/avante-engine-sdk/src/is-plain-obj.js";
import { pluginManifestErrors, validatePluginManifest } from "../packages/avante-engine-sdk/src/plugin-manifest.js";
import isPlainObjectBase from "../vendor/is-plain-obj/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-436 absorb: is-plain-obj is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "is-plain-obj");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-plain-obj");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "68e8cc77bb1bbd0bf7d629d3574b6ca70289b2cc");
  assert.equal(entry.version, "4.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/is-plain-obj");
  assert.equal(entry.count, 16);
  assert.ok(existsSync(join(root, "vendor", "is-plain-obj", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "is-plain-obj", "AVANTE-PROVENANCE.md")));
  const licenceBytes = readFileSync(join(root, "vendor", "is-plain-obj", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "is-plain-obj", "package.json"));
  assert.equal(pkg.name, "is-plain-obj");
  assert.equal(pkg.version, "4.1.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "is-plain-obj", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /68e8cc77bb1bbd0bf7d629d3574b6ca70289b2cc/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
});

test("R-436 property: isPlainObject matches the vendor base for plain and non-plain values", () => {
  class Box { constructor() { this.x = 1; } }
  const plain = [{}, { a: 1 }, Object.create(null), { nested: { ok: true } }];
  const nonPlain = [[], null, undefined, 0, "", "text", true, new Date(), new Map(), new Set(), /x/, () => {}, new Box()];
  for (const [index, value] of plain.entries()) {
    assert.equal(isPlainObject(value), true, `plain value ${index} rejected`);
    assert.equal(isPlainObject(value), isPlainObjectBase(value));
  }
  for (const [index, value] of nonPlain.entries()) {
    assert.equal(isPlainObject(value), false, `non-plain value ${index} accepted`);
    assert.equal(isPlainObject(value), isPlainObjectBase(value));
  }
});

test("R-436 call site: plugin-manifest.js uses the adapter with no hand-written isObject helper", () => {
  const source = read("packages", "avante-engine-sdk", "src", "plugin-manifest.js");
  assert.match(source, /import \{ isPlainObject \} from "\.\/is-plain-obj\.js";/);
  assert.doesNotMatch(source, /const isObject =/);
  assert.doesNotMatch(source, /\bisObject\(/);
  assert.match(source, /if \(!isPlainObject\(manifest\)\) return \["manifest must be an object"\];/);
  const valid = { name: "demo", version: "1.0.0", description: "demo", author: { name: "A" }, license: "MIT" };
  assert.deepEqual(pluginManifestErrors(valid), []);
  assert.equal(validatePluginManifest(valid).name, "demo");
  const nonPlainAuthor = { ...valid, author: Object.assign(new Date(), { name: "A" }) };
  assert.ok(pluginManifestErrors(nonPlainAuthor).length > 0, "non-plain author must be rejected");
  const arrayManifest = [];
  assert.ok(pluginManifestErrors(arrayManifest).length > 0, "array manifest must be rejected");
});
