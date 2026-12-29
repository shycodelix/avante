#!/usr/bin/env node
/* R-643: whole MIT sindresorhus/map-obj v7.0.0 vendor tree,
   separate browser-safe adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/map-obj.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/map-obj/index.js")).href);
const { mapObject, mapObjectSkip } = adapter;

const PIN = "a5977f73a2b933443d849a897481dcf072344f21";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "2693526a7c4231d927c0d489107e757bd1e93d455fb44755bc48f3eddc3fe1ec",
  "package.json": "05ecfe08ab535124b548771d915164594b7c201988b0e78da82337306f499b0a",
  "index.js": "e5d153eb14dc418cda1d65b0c11a97be44751ccb2d9dfe2722f879ec4ec94e15",
  "index.d.ts": "171577f39a69aba0ffbebf19b2e1629e7a9946b41aace50a877afbec22bb098e",
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (/\.(?:m?js|cjs)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

function randomTree(random, depth = 0) {
  if (depth >= 2 || random() < 0.35) return Math.floor(random() * 20);
  if (random() < 0.25) return Array.from({ length: Math.floor(random() * 4) }, () => randomTree(random, depth + 1));
  const out = {};
  const count = Math.floor(random() * 4);
  for (let i = 0; i < count; i += 1) out[`n${i}`] = randomTree(random, depth + 1);
  return out;
}

test("R-643 vendor: whole pinned MIT map-obj repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/map-obj/license"), true);
  assert.equal(sha256(read("vendor/map-obj/license")), LICENSE_SHA);
  assert.match(read("vendor/map-obj/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "map-obj");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/map-obj");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 33137);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", ".github/workflows/test.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/map-obj/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/map-obj/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "map-obj");
  assert.ok(licence);
  assert.equal(licence.name, "map-obj 7.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/map-obj/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/map-obj/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /map-obj 7\.0\.0/);
  assert.equal(adapter.MAP_OBJ_PROVENANCE.version, "7.0.0");
  assert.equal(adapter.MAP_OBJ_PROVENANCE.commit, PIN);
  assert.equal(adapter.MAP_OBJ_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.MAP_OBJ_PROVENANCE.nested, {});
  assert.equal(adapter.default, mapObject);
  assert.equal(mapObjectSkip, raw.mapObjectSkip);
});

test("R-643 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/map-obj/package.json"));
  assert.equal(upstream.name, "map-obj");
  assert.equal(upstream.version, "7.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.sideEffects, false);
  assert.deepEqual(upstream.exports, { types: "./index.d.ts", default: "./index.js" });
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-643 adapter: fixed mapping, skip, target, deep, circular and validation behavior", () => {
  assert.equal(mapObject({ foo: "bar" }, (key) => [key, "unicorn"]).foo, "unicorn");
  assert.equal(mapObject({ foo: "bar" }, (key, value) => ["unicorn", value]).unicorn, "bar");
  assert.equal(mapObject({ foo: "bar" }, (key, value) => [value, key]).bar, "foo");
  assert.deepEqual(mapObject({ one: 1, two: 2 }, (key, value) => value === 1 ? [key, value] : mapObjectSkip), { one: 1 });

  const input = { foo: { bar: 1 }, a: { b: { c: 1 } } };
  for (const deep of [false, true]) {
    mapObject(input, (key, value, source) => {
      assert.equal(source, input);
      return [key, value];
    }, { deep });
  }

  const target = { y: 2 };
  const targetInput = { x: 1, foo: "bar" };
  const result = mapObject(targetInput, (key, value, source) => {
    assert.equal(source, targetInput);
    assert.notEqual(source, target);
    return [key === "foo" ? "baz" : key, value];
  }, { target });
  assert.equal(result, target);
  assert.deepEqual(target, { y: 2, x: 1, baz: "bar" });

  const tree = { one: 1, object: { two: 2, three: 3 }, array: [{ four: 4 }, 5] };
  assert.deepEqual(mapObject(tree, (key, value) => [key, typeof value === "number" ? value * 2 : value], { deep: true }), {
    one: 2, object: { two: 4, three: 6 }, array: [{ four: 8 }, 5],
  });

  const circular = { one: 1 };
  circular.self = circular;
  const mappedCircular = mapObject(circular, (key, value) => [key, typeof value === "number" ? value + 1 : value], { deep: true });
  assert.equal(mappedCircular.one, 2);
  assert.equal(mappedCircular.self, mappedCircular);

  const circularArray = [2];
  circularArray.push(circularArray);
  const mappedArray = mapObject({ array: circularArray }, (key, value) => [key, value], { deep: true });
  assert.equal(mappedArray.array[1], mappedArray.array);

  const shared = [1];
  const sharedOutput = mapObject({ a: shared, b: shared }, (key, value) => [key, value], { deep: true });
  assert.equal(sharedOutput.a, sharedOutput.b);
  assert.equal(sharedOutput.a[0], 1);

  assert.throws(() => mapObject(1, () => {}), { name: "TypeError", message: "Expected an object, got `1` (number)" });
  assert.throws(() => mapObject("unicorn", () => {}), { name: "TypeError", message: "Expected an object, got `unicorn` (string)" });
  assert.throws(() => mapObject([1, 2], (key, value) => [value, key]), { name: "TypeError", message: "Expected an object, got an array" });
  assert.throws(() => mapObject({ a: 1 }, () => "bad"), { name: "TypeError", message: "Mapper must return an array or mapObjectSkip, got string" });
  assert.throws(() => mapObject({ a: 1 }, () => ["only-key"]), { name: "TypeError", message: "Mapper must return an array with at least 2 elements [key, value], got 1 elements" });

  const protoInput = { ["__proto__"]: { one: 1 } };
  const protoOutput = mapObject(protoInput, (key, value) => [key, value]);
  assert.deepEqual(protoOutput, {});
  assert.equal(Object.getPrototypeOf(protoOutput), Object.prototype);

  const jestMatcher = { $$typeof: Symbol.for("jest.asymmetricMatcher"), asymmetricMatch: () => true, toString: () => "expect.anything()" };
  let calls = 0;
  mapObject({ normal: { nested: "value" }, matcher: jestMatcher }, (key, value) => {
    calls += 1;
    assert.notEqual(key, "$$typeof");
    assert.notEqual(key, "asymmetricMatch");
    assert.notEqual(key, "toString");
    return [key, value];
  }, { deep: true });
  assert.ok(calls > 0);
});

test("R-643 property: 400 seeded inputs match raw vendor and mapping invariants", () => {
  const random = seeded(643);
  for (let i = 0; i < 400; i += 1) {
    const input = {};
    const count = Math.floor(random() * 6);
    const decisions = new Map();
    for (let j = 0; j < count; j += 1) {
      const key = `k${j}`;
      input[key] = random() < 0.5 ? j : `v${j}`;
      decisions.set(key, Math.floor(random() * 3));
    }
    if (random() < 0.5) input.nested = { a: Math.floor(random() * 10), b: [Math.floor(random() * 10)] };
    const deep = random() < 0.5;
    const mapper = (key, value, source) => {
      assert.equal(source, input);
      const decision = decisions.get(key) ?? (typeof value === "number" ? 1 : 0);
      if (decision === 0) return [key, value];
      if (decision === 1) return [`m_${key}`, typeof value === "number" ? value * 2 : value];
      return value === null ? [key, value] : mapObjectSkip;
    };
    const actual = mapObject(input, mapper, { deep });
    const expected = raw.default(input, mapper, { deep });
    assert.deepEqual(actual, expected);
    assert.equal(Object.getPrototypeOf(actual), Object.prototype);
    for (const [key, decision] of decisions) {
      if (decision === 2) assert.equal(Object.hasOwn(actual, key), false);
      if (decision === 0) assert.deepEqual(actual[key], input[key]);
      if (decision === 1) {
        assert.equal(Object.hasOwn(actual, key), false);
        assert.deepEqual(actual[`m_${key}`], typeof input[key] === "number" ? input[key] * 2 : input[key]);
      }
    }
  }

  for (let i = 0; i < 100; i += 1) {
    const tree = randomTree(random);
    const input = { root: tree };
    const mapper = (key, value) => [key, typeof value === "number" ? value * 3 : value];
    assert.deepEqual(mapObject(input, mapper, { deep: true }), raw.default(input, mapper, { deep: true }));
  }
});

test("R-643 call-site evaluation: no production object-mapping adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/map-obj.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/map-obj|src\/map-obj\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-map-obj.md"), /0\s+existing production call sites were changed/);
  assert.match(read("docs/absorb-map-obj.md"), /nothing can be safely\s+halved/);
});

test("R-643 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  for (const rel of ["packages/avante-engine-sdk/src/map-obj.js", "vendor/map-obj/index.js"]) {
    const source = read(rel).replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/, rel);
  }
  assert.match(read("vendor/map-obj/index.js"), /export const mapObjectSkip/);
  assert.match(read("vendor/map-obj/index.js"), /export default function mapObject/);
  assert.match(read("docs/absorb-map-obj.md"), /No browser build or browser run was made here/);
});

test("R-643 embedded mirror: adapter and vendor ESM map objects outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-map-obj-embedded-"));
  try {
    const manifest = build({ out, revision: "r643-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/map-obj.js", "vendor/map-obj/index.js", "vendor/map-obj/package.json",
      "vendor/map-obj/license", "vendor/map-obj/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/map-obj.js")).href);
      assert.deepEqual(embedded.mapObject({ a: 1 }, (key, value) => [key, value + 1]), { a: 2 });
      assert.deepEqual(embedded.mapObject({ a: 1, b: 2 }, (key, value) => value === 1 ? [key, value] : embedded.mapObjectSkip), { a: 1 });
      assert.equal(embedded.MAP_OBJ_PROVENANCE.version, "7.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
