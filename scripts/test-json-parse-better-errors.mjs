#!/usr/bin/env node
/* R-742: whole MIT zkat/json-parse-better-errors 1.0.2 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/json-parse-better-errors.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/json-parse-better-errors/index.js")).href)).default;
const { parseJson } = adapter;

const PIN = "0f36e75d0add7e247d84a34361c8c01abd6e22c8";
const LICENSE_SHA = "6cf2891dd0e66460f7d2ed83e1e3fe4b4b4c1a8c1f1f96c222a3466ad12ff197";
const PUBLISHED = {
  "CHANGELOG.md": "0f9dd077518e9f7d1810cc5cd015f8e829352f51cd55f40e3109921332fadc31",
  "LICENSE.md": "6cf2891dd0e66460f7d2ed83e1e3fe4b4b4c1a8c1f1f96c222a3466ad12ff197",
  "README.md": "d948f026f62ae88e331253b3a4b2312dc9b85d6be59f2cf7a4350b185ab8513a",
  "index.js": "89216d9ffcaf22326ee03bf4ace9e0dda0125e65f1563ad856627d239c8cdd9f",
  "package.json": "0cef31721374b7d90ae59b0ced7bd70d57a106edd002b2821741ddcd3ceea6f4"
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

test("R-742 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/json-parse-better-errors/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/json-parse-better-errors/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/json-parse-better-errors/LICENSE.md"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "json-parse-better-errors");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/zkat/json-parse-better-errors");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "latest");
  assert.equal(entry.version, "1.0.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 218339);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/json-parse-better-errors/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/json-parse-better-errors/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "json-parse-better-errors");
  assert.ok(licence);
  assert.equal(licence.name, "json-parse-better-errors 1.0.2");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/zkat/json-parse-better-errors/blob/0f36e75d0add7e247d84a34361c8c01abd6e22c8/LICENSE.md");
  assert.deepEqual(licence.paths, ["vendor/json-parse-better-errors/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /json-parse-better-errors 1\.0\.2/);
  assert.equal(adapter.JSON_PARSE_BETTER_ERRORS_PROVENANCE.version, "1.0.2");
  assert.equal(adapter.JSON_PARSE_BETTER_ERRORS_PROVENANCE.commit, PIN);
  assert.equal(adapter.JSON_PARSE_BETTER_ERRORS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.JSON_PARSE_BETTER_ERRORS_PROVENANCE.nested, {});
  assert.equal(adapter.default, parseJson);
  assert.equal(parseJson, raw);
});

test("R-742 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/json-parse-better-errors/package.json"));
  assert.equal(upstream.name, "json-parse-better-errors");
  assert.equal(upstream.version, "1.0.2");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["postrelease","prerelease","pretest","release","test","update-coc","update-contrib"]);
});

test("R-742 adapter: fixed valid JSON, reviver, context snippets and non-string errors", async () => {
  await (function fixedParseJson() {
    assert.deepEqual(parseJson('{"a":1}'), { a: 1 });
    assert.deepEqual(parseJson('[1,2]', (key, value) => (typeof value === "number" ? value * 2 : value)), [2, 4]);
    assert.equal(parseJson("123"), 123);
    assert.equal(parseJson("null"), null);
    assert.equal(parseJson("true"), true);
    assert.throws(() => parseJson('{"a": }'), (error) => error instanceof SyntaxError && / while parsing '/.test(error.message));
    assert.throws(() => parseJson("{bad"), (error) => error instanceof SyntaxError && / while parsing '/.test(error.message));
    assert.throws(() => parseJson('{"longlonglong": bad}', null, 2), (error) => error instanceof SyntaxError && / while parsing '/.test(error.message));
    assert.throws(() => parseJson([]), (error) => error instanceof TypeError && error.message === "Cannot parse an empty array");
    assert.throws(() => parseJson(undefined), (error) => error instanceof TypeError && error.message === "Cannot parse undefined");
    assert.throws(() => parseJson({}), (error) => error instanceof TypeError && error.message === "Cannot parse [object Object]");
    const object = { nested: { list: [1, "two", null] } };
    assert.deepEqual(parseJson(JSON.stringify(object)), object);
  })();
});

test("R-742 property: 400 seeded valid, invalid and non-string inputs match raw vendor and explicit model", async () => {
  await (function propertyParseJson() {
    const random = seeded(742);
    for (let i = 0; i < 400; i += 1) {
      const kind = i % 4;
      if (kind === 0) {
        const value = { id: Math.floor(random() * 1000), text: "v" + Math.floor(random() * 1000), list: [i, Math.floor(random() * 100)] };
        const text = JSON.stringify(value);
        assert.deepEqual(parseJson(text), JSON.parse(text), "model valid " + i);
        assert.deepEqual(parseJson(text), raw(text), "raw valid " + i);
      } else if (kind === 1) {
        const value = [Math.floor(random() * 100), "s" + Math.floor(random() * 100), null, true];
        const text = JSON.stringify(value);
        const reviver = (key, item) => (typeof item === "number" ? item + 1 : item);
        assert.deepEqual(parseJson(text, reviver), JSON.parse(text, reviver), "model reviver " + i);
        assert.deepEqual(parseJson(text, reviver), raw(text, reviver), "raw reviver " + i);
      } else if (kind === 2) {
        const text = '{"a": ' + Math.floor(random() * 1000) + (i % 8 === 2 ? "}" : "") + " " + (i % 2 ? "]" : "bad");
        let adapterError = null;
        let rawError = null;
        try { parseJson(text); } catch (error) { adapterError = error; }
        try { raw(text); } catch (error) { rawError = error; }
        assert.equal(adapterError?.constructor, rawError?.constructor, "error type " + i);
        assert.equal(adapterError?.message, rawError?.message, "error message " + i);
        assert.match(adapterError.message, / while parsing /, "context suffix " + i);
      } else {
        const values = [undefined, [], {}, null, 0, 7, false];
        const value = values[Math.floor(random() * values.length)];
        let adapter;
        let rawValue;
        let adapterError = null;
        let rawError = null;
        try { adapter = parseJson(value); } catch (error) { adapterError = error; }
        try { rawValue = raw(value); } catch (error) { rawError = error; }
        if (rawError) {
          const model = new TypeError("Cannot parse " + (Array.isArray(value) && value.length === 0 ? "an empty array" : String(value)));
          assert.equal(adapterError.constructor, TypeError, "model type " + i);
          assert.equal(adapterError.message, model.message, "model non-string " + i);
          assert.equal(adapterError.message, rawError.message, "raw non-string " + i);
        } else {
          assert.deepEqual(adapter, rawValue, "raw non-error " + i);
        }
      }
    }
  })();
});

test("R-742 call-site evaluation: no production json-parse-better-errors adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/json-parse-better-errors.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/json-parse-better-errors|src\/json-parse-better-errors\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-json-parse-better-errors.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-json-parse-better-errors.md"), /nothing can\s+be safely halved/);
});

test("R-742 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/json-parse-better-errors/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/json-parse-better-errors.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/json-parse-better-errors/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-json-parse-better-errors.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-json-parse-better-errors.md"), /No browser\s+run was made/);
});

test("R-742 embedded mirror: adapter and vendor JSON parsing with context errors outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-json-parse-better-errors-embedded-"));
  try {
    const manifest = build({ out, revision: "r742-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/json-parse-better-errors.js",
      "vendor/json-parse-better-errors/index.js",
      "vendor/json-parse-better-errors/package.json",
      "vendor/json-parse-better-errors/LICENSE.md",
      "vendor/json-parse-better-errors/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/json-parse-better-errors.js")).href);
      await (function embeddedParseJson(embedded) {
    assert.deepEqual(embedded.parseJson('{"a":1}'), { a: 1 });
    assert.equal(embedded.parseJson("42"), 42);
    assert.throws(() => embedded.parseJson([]), /Cannot parse an empty array/);
    assert.equal(embedded.default, embedded.parseJson);
    assert.equal(embedded.JSON_PARSE_BETTER_ERRORS_PROVENANCE.version, "1.0.2");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
