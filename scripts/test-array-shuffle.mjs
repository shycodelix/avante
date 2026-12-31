#!/usr/bin/env node
/* R-771: whole MIT sindresorhus/array-shuffle 4.1.0 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { arrayShuffle as rawArrayShuffle, arrayToShuffled as rawArrayToShuffled } from "../vendor/array-shuffle/index.js";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/array-shuffle.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/array-shuffle/index.js")).href)).default;
const { arrayToShuffled } = adapter;

const PIN = "7a3bd16755529d8b2caebe357a74d71a7e5f022c";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "c0f4d0ca7fbbe0144572535b042d3c58dccffeb3be7971e6500fab01d0c4ad2c",
  "index.js": "39065fa8aef8aaea831a306d6010ce6ac982bff875415ef19b02d3651905eb83",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "d032a7e0ebf561e516af54d2ee8792a8128e19baffd12536bb0909316f7d768b",
  "readme.md": "58ddf04d46a6e5cdcda8ad44616b3588acfab71324f3c9e5ce04066bc03073e7"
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
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-771 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/array-shuffle/license"), true);
  assert.equal(sha256(read("vendor/array-shuffle/license")), LICENSE_SHA);
  assert.match(read("vendor/array-shuffle/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "array-shuffle");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/array-shuffle");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "4.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 11643);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/array-shuffle/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/array-shuffle/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "array-shuffle");
  assert.ok(licence);
  assert.equal(licence.name, "array-shuffle 4.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/array-shuffle/blob/7a3bd16755529d8b2caebe357a74d71a7e5f022c/license");
  assert.deepEqual(licence.paths, ["vendor/array-shuffle/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /array-shuffle 4\.1\.0/);
  assert.equal(adapter.ARRAY_SHUFFLE_PROVENANCE.version, "4.1.0");
  assert.equal(adapter.ARRAY_SHUFFLE_PROVENANCE.commit, PIN);
  assert.equal(adapter.ARRAY_SHUFFLE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.ARRAY_SHUFFLE_PROVENANCE.nested, {});
  assert.equal(adapter.default, arrayToShuffled);
  assert.equal(arrayToShuffled, raw);
  assert.equal(adapter.arrayShuffle, rawArrayShuffle);
  assert.equal(arrayToShuffled, rawArrayToShuffled);
});

test("R-771 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/array-shuffle/package.json"));
  assert.equal(upstream.name, "array-shuffle");
  assert.equal(upstream.version, "4.1.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-771 adapter: fixed seeded permutations, immutable copies, mutable in-place shuffles, empty and singleton arrays and errors", async () => {
  await (function fixedArrayShuffle() {
    assert.deepEqual(arrayToShuffled([1, 2, 3, 4], {randomNumberGenerator: () => 0}), [2, 3, 4, 1]);
    assert.deepEqual(arrayToShuffled([1, 2, 3, 4], {randomNumberGenerator: () => 0.5}), [1, 4, 2, 3]);
    const original = [1, 2, 3, 4];
    const copy = arrayToShuffled(original, {randomNumberGenerator: () => 0});
    assert.deepEqual(copy, [2, 3, 4, 1]);
    assert.deepEqual(original, [1, 2, 3, 4]);
    const mutable = [1, 2, 3, 4];
    const returned = adapter.arrayShuffle(mutable, {randomNumberGenerator: () => 0});
    assert.equal(returned, mutable);
    assert.deepEqual(mutable, [2, 3, 4, 1]);
    assert.deepEqual(arrayToShuffled([], {randomNumberGenerator: () => 0}), []);
    assert.deepEqual(arrayToShuffled([1], {randomNumberGenerator: () => 0}), [1]);
    assert.deepEqual(arrayToShuffled([]), []);
    assert.throws(() => arrayToShuffled("abc"), /Expected an array, got string/);
    assert.throws(() => adapter.arrayShuffle(null), /Expected an array, got object/);
    assert.throws(() => arrayToShuffled([1], null), /Expected options to be an object, got object/);
    assert.throws(() => arrayToShuffled([1], 5), /Expected options to be an object, got number/);
    assert.throws(() => arrayToShuffled([1], {randomNumberGenerator: 5}), /Expected randomNumberGenerator to be a function, got number/);
    assert.throws(() => arrayToShuffled([1], {randomNumberGenerator: null}), /Expected randomNumberGenerator to be a function, got object/);
  })();
});

test("R-771 property: 400 seeded arrays with injected RNG match raw vendor and explicit Fisher-Yates model", async () => {
  await (function propertyArrayShuffle() {
    function model(input, options, mutate) {
      if (!Array.isArray(input)) throw new TypeError("Expected an array, got " + typeof input);
      if (options !== undefined && (options === null || typeof options !== "object")) throw new TypeError("Expected options to be an object, got " + typeof options);
      const provided = options === undefined ? undefined : options.randomNumberGenerator;
      const rng = provided === undefined ? Math.random : provided;
      if (typeof rng !== "function") throw new TypeError("Expected randomNumberGenerator to be a function, got " + typeof rng);
      const out = mutate ? input : [...input];
      for (let index = out.length - 1; index > 0; index -= 1) {
        const newIndex = Math.floor(rng() * (index + 1));
        const temp = out[index];
        out[index] = out[newIndex];
        out[newIndex] = temp;
      }
      return out;
    }
    const random = seeded(771);
    const pool = ["a", "b", 0, 1, 2, 3, 4];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 8);
      const input = [];
      for (let j = 0; j < length; j += 1) input.push(pool[Math.floor(random() * pool.length)]);
      const seed = 10000 + i * 131;
      const rawInput = [...input], actInput = [...input];
      const rawOut = raw(rawInput, {randomNumberGenerator: seeded(seed)});
      const actOut = arrayToShuffled(actInput, {randomNumberGenerator: seeded(seed)});
      const expected = model(input, {randomNumberGenerator: seeded(seed)}, false);
      assert.deepEqual(actOut, rawOut, "raw immutable parity " + i);
      assert.deepEqual(actOut, expected, "model immutable parity " + i);
      assert.deepEqual(actInput, input, "adapter immutable leaves input unchanged " + i);
      assert.deepEqual(rawInput, input, "raw immutable leaves input unchanged " + i);
      const rawMutable = [...input], actMutable = [...input], modelMutable = [...input];
      const rawMutOut = rawArrayShuffle(rawMutable, {randomNumberGenerator: seeded(seed)});
      const actMutOut = adapter.arrayShuffle(actMutable, {randomNumberGenerator: seeded(seed)});
      const expectedMutable = model(modelMutable, {randomNumberGenerator: seeded(seed)}, true);
      assert.equal(rawMutOut, rawMutable, "raw mutable identity " + i);
      assert.equal(actMutOut, actMutable, "adapter mutable identity " + i);
      assert.deepEqual(actMutOut, rawMutOut, "raw mutable parity " + i);
      assert.deepEqual(actMutOut, expectedMutable, "model mutable parity " + i);
      assert.deepEqual(modelMutable, expectedMutable, "model mutable identity " + i);
      const key = (value) => typeof value + ":" + String(value);
      assert.deepEqual(actOut.map(key).sort(), input.map(key).sort(), "permutation " + i);
    }
  })();
});

test("R-771 call-site evaluation: no production array-shuffle adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/array-shuffle.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/array-shuffle|src\/array-shuffle\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-array-shuffle.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-array-shuffle.md"), /nothing can\s+be safely halved/);
});

test("R-771 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/array-shuffle/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/array-shuffle.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/array-shuffle/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-array-shuffle.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-array-shuffle.md"), /No browser\s+run was made/);
});

test("R-771 embedded mirror: adapter and vendor seeded array shuffling outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-array-shuffle-embedded-"));
  try {
    const manifest = build({ out, revision: "r771-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/array-shuffle.js",
      "vendor/array-shuffle/index.js",
      "vendor/array-shuffle/package.json",
      "vendor/array-shuffle/license",
      "vendor/array-shuffle/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/array-shuffle.js")).href);
      await (function embeddedArrayShuffle(embedded) {
    assert.deepEqual(embedded.arrayToShuffled([1, 2, 3, 4], {randomNumberGenerator: () => 0}), [2, 3, 4, 1]);
    const arr = [1, 2, 3, 4];
    const returned = embedded.arrayShuffle(arr, {randomNumberGenerator: () => 0.5});
    assert.equal(returned, arr);
    assert.deepEqual(arr, [1, 4, 2, 3]);
    assert.deepEqual(embedded.arrayToShuffled([]), []);
    assert.equal(embedded.default, embedded.arrayToShuffled);
    assert.equal(embedded.ARRAY_SHUFFLE_PROVENANCE.version, "4.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
