#!/usr/bin/env node
/* R-657: whole MIT sindresorhus/strip-json-comments v5.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/strip-json-comments.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/strip-json-comments/index.js")).href);
const { stripJsonComments } = adapter;

const PIN = "fb80504e71684a1e61eafc619edd8ba357c05470";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "669578df94938827e8bc570f904f75d255140d01c82d963458a178b71c4ac363",
  "index.js": "59893d867389476781e259225efcc132c50ef2a3e827ab5f9aeaa255bfc3d6b8",
  "license": LICENSE_SHA,
  "package.json": "286b20c63a7176c148e421a7f552fffb24da892c143e22a50f665d5f32670975",
  "readme.md": "2b62630fdec65078a32592fab01c9c4844c8e092e777aa158f5c2326f0cfd679",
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
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

function randomJsonValue(random, depth = 0) {
  const kind = Math.floor(random() * (depth >= 2 ? 5 : 7));
  if (kind === 0) return Math.floor(random() * 9) - 4;
  if (kind === 1) return random() < 0.5;
  if (kind === 2) return null;
  if (kind === 3) return ["", "a", "//not-comment", "/*also-string*/", "a\"b"][Math.floor(random() * 5)];
  if (kind === 4) return Math.floor(random() * 1000) / 10;
  if (kind === 5) return Array.from({ length: Math.floor(random() * 3) }, () => randomJsonValue(random, depth + 1));
  const object = {};
  for (let i = 0; i < Math.floor(random() * 3); i += 1) object[`k${i}`] = randomJsonValue(random, depth + 1);
  return object;
}

test("R-657 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/strip-json-comments/license"), true);
  assert.equal(sha256(read("vendor/strip-json-comments/license")), LICENSE_SHA);
  assert.match(read("vendor/strip-json-comments/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "strip-json-comments");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/strip-json-comments");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "5.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 16);
  assert.equal(entry.bytes, 779552);
  for (const expected of [
    "index.js", "index.d.ts", "test.js", "benchmark.js", "sample.json", "sample-big.json",
    "package.json", "readme.md", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/strip-json-comments/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/strip-json-comments/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "strip-json-comments");
  assert.ok(licence);
  assert.equal(licence.name, "strip-json-comments 5.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/strip-json-comments/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/strip-json-comments/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /strip-json-comments 5\.1\.0/);
  assert.equal(adapter.STRIP_JSON_COMMENTS_PROVENANCE.version, "5.1.0");
  assert.equal(adapter.STRIP_JSON_COMMENTS_PROVENANCE.commit, PIN);
  assert.equal(adapter.STRIP_JSON_COMMENTS_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.STRIP_JSON_COMMENTS_PROVENANCE.nested, {});
  assert.equal(adapter.default, stripJsonComments);
  assert.equal(stripJsonComments, raw.default);
});

test("R-657 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/strip-json-comments/package.json"));
  assert.equal(upstream.name, "strip-json-comments");
  assert.equal(upstream.version, "5.1.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports.default, "./index.js");
  assert.deepEqual(upstream.files, ["index.js", "index.d.ts"]);
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["bench", "test"]);
});

test("R-657 adapter: fixed JSONC stripping cases and errors", () => {
  assert.equal(stripJsonComments(""), "");
  assert.equal(stripJsonComments('{"a": 1, "b": [true, null]}'), '{"a": 1, "b": [true, null]}');
  assert.equal(stripJsonComments("// comment\n{\"a\":1}"), "          \n{\"a\":1}");
  assert.equal(stripJsonComments("// comment\n{\"a\":1}", { whitespace: false }), "\n{\"a\":1}");
  assert.equal(stripJsonComments('{"a":1 /* block */, "b":2}'), '{"a":1            , "b":2}');
  assert.equal(stripJsonComments('{"a":1 /* block */, "b":2}', { whitespace: false }), '{"a":1 , "b":2}');
  assert.equal(stripJsonComments('{"a":"// not a comment", "b":"/* also not */"}'), '{"a":"// not a comment", "b":"/* also not */"}');
  assert.equal(stripJsonComments('{"a":"escaped \\"// still string"}'), '{"a":"escaped \\"// still string"}');
  assert.equal(stripJsonComments('// line\r\n{"a":1}'), '       \r\n{"a":1}');
  assert.equal(stripJsonComments("[1,2,]"), "[1,2,]");
  assert.equal(stripJsonComments("[1,2,]", { trailingCommas: true }), "[1,2 ]");
  assert.deepEqual(JSON.parse(stripJsonComments('{"a":[1,2,],} ', { trailingCommas: true })), { a: [1, 2] });
  for (const bad of [null, undefined, 42, true, {}, []]) {
    assert.throws(() => stripJsonComments(bad), TypeError, String(bad));
  }
});

test("R-657 property: 400 seeded inputs match raw vendor and stripping invariants", () => {
  const random = seeded(657);
  const tokens = ["{", "}", "[", "]", '"a"', '"//x"', '"/*y*/"', "1", ",", ":", " ", "\n", "\r\n", "//c\n", "/*c*/", "true", "null", '"a\\"b"', "\t"];
  const optionsList = [{}, { whitespace: false }, { trailingCommas: true }, { whitespace: false, trailingCommas: true }];
  for (let i = 0; i < 400; i += 1) {
    const input = i % 8 === 0
      ? JSON.stringify(randomJsonValue(random))
      : Array.from({ length: 1 + Math.floor(random() * 8) }, () => tokens[Math.floor(random() * tokens.length)]).join("");
    const options = optionsList[Math.floor(random() * optionsList.length)];
    const actual = stripJsonComments(input, options);
    assert.equal(actual, raw.default(input, options), `raw parity ${i}`);
    assert.equal(typeof actual, "string");
    assert.equal(stripJsonComments(actual, options), actual, `idempotent ${i}`);
    if (options.whitespace !== false) assert.equal(actual.length, input.length, `same length ${i}`);
    else assert.ok(actual.length <= input.length, `not longer ${i}`);
    try {
      JSON.parse(input);
      assert.equal(actual, input, `valid JSON unchanged ${i}`);
    } catch {}
  }
});

test("R-657 call-site evaluation: no production strip-json-comments adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/strip-json-comments.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/strip-json-comments|src\/strip-json-comments\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-strip-json-comments.md"), /0 existing production\s+call sites were changed/);
  assert.match(read("docs/absorb-strip-json-comments.md"), /nothing can be safely\s+halved/);
});

test("R-657 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/strip-json-comments/index.js");
  assert.match(vendor, /export default function stripJsonComments/);
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/strip-json-comments.js");
  assert.match(adapterText, /vendor\/strip-json-comments\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("vendor/strip-json-comments/package.json"), /"type": "module"/);
  assert.match(read("docs/absorb-strip-json-comments.md"), /browser-safe ESM adapter/);
  assert.match(read("docs/absorb-strip-json-comments.md"), /No browser run was made/);
});

test("R-657 embedded mirror: adapter and vendor ESM strip JSONC outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-strip-json-comments-embedded-"));
  try {
    const manifest = build({ out, revision: "r657-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/strip-json-comments.js", "vendor/strip-json-comments/index.js",
      "vendor/strip-json-comments/package.json", "vendor/strip-json-comments/license",
      "vendor/strip-json-comments/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/strip-json-comments.js")).href);
      assert.deepEqual(JSON.parse(embedded.stripJsonComments('// c\n{"a":[1,2,],}', { trailingCommas: true })), { a: [1, 2] });
      assert.equal(embedded.stripJsonComments('{"a":"//x"}'), '{"a":"//x"}');
      assert.equal(embedded.STRIP_JSON_COMMENTS_PROVENANCE.version, "5.1.0");
      assert.equal(embedded.default, embedded.stripJsonComments);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
