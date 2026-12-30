#!/usr/bin/env node
/* R-663: whole MIT json5/json5 v2.2.3 vendor tree,
   separate Node-only ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/json5.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/json5/lib/index.js")).href)).default;
const { parse, stringify } = adapter;

const PIN = "c3a75242772a5026a49c4017a16d9b3543b62776";
const LICENSE_SHA = "53e59feb13058722d977c699eb0407c7bce2f93c949b681bbd2ff31698535927";
const PUBLISHED = {
  "LICENSE.md": LICENSE_SHA,
  "README.md": "93c950af1dea94ecafb6bd78457e36582048e0380dba3861e94033a59eb0e2c2",
  "lib/index.js": "e7b7e397d488b168e08e867d599f2ea4ce8e64a65a94cb91bb26584df3234700",
  "lib/parse.js": "a0a7c71884a9b55f336da99227c901993b5c4af975adfa21ad1af1e873e605ba",
  "lib/stringify.js": "2da4304f0fd2eeb02bde5914abc3ed03fad91f9f7972d96e407b927a8d209609",
  "lib/util.js": "2a72dabfd1dc982a11749b561809de1e4eb1f47a5baa17520633693bbce4679d",
  "lib/unicode.js": "13b9e922ff410bec1cc288cf229e6e3b30941ccd86e910cd507fb72a8eac7fe1",
  "package.json": "1927c4592e3811cf9b8c86e568df1c41a373b628b4b322f88872395ef87e2ba5",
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

function randomValue(random, depth = 0) {
  const pick = Math.floor(random() * (depth < 3 ? 8 : 5));
  if (pick === 0) return Math.floor(random() * 2001) - 1000;
  if (pick === 1) return (random() - 0.5) * 2000;
  if (pick === 2) return ["", "plain", "line\nbreak", "quote'\"\\", "tab\t", "é", "한글", "\u0000"][Math.floor(random() * 8)] + Math.floor(random() * 100);
  if (pick === 3) return random() < 0.5;
  if (pick === 4) return null;
  if (pick === 5) return random() < 0.5 ? Infinity : random() < 0.5 ? -Infinity : NaN;
  if (pick === 6) return Array.from({ length: Math.floor(random() * 4) }, () => randomValue(random, depth + 1));
  const object = {};
  const count = Math.floor(random() * 5);
  for (let i = 0; i < count; i += 1) {
    const key = ["a", "b", "under_score", "$dollar", "key", "한글", "quote'key", "with space"][Math.floor(random() * 8)] + i;
    object[key] = randomValue(random, depth + 1);
  }
  return object;
}

test("R-663 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/json5/LICENSE.md"), true);
  assert.equal(sha256(read("vendor/json5/LICENSE.md")), LICENSE_SHA);
  assert.match(read("vendor/json5/LICENSE.md"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "json5");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/json5/json5");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.2.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 40);
  assert.equal(entry.bytes, 326805);
  for (const expected of [
    "lib/index.js", "lib/parse.js", "lib/stringify.js", "lib/util.js", "lib/unicode.js",
    "lib/cli.js", "build/package.js", "package.json", "README.md", "AVANTE-PROVENANCE.md",
  ]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/json5/.git"), false);
  assert.equal(exists("vendor/json5/dist"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/index.js": "0".repeat(64) } } }), [
    "vendor/json5/lib/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "json5");
  assert.ok(licence);
  assert.equal(licence.name, "json5 2.2.3");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/json5/json5/blob/${PIN}/LICENSE.md`);
  assert.deepEqual(licence.paths, ["vendor/json5/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /json5 2\.2\.3/);
  assert.equal(adapter.JSON5_PROVENANCE.version, "2.2.3");
  assert.equal(adapter.JSON5_PROVENANCE.commit, PIN);
  assert.equal(adapter.JSON5_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.JSON5_PROVENANCE.nested, {});
  assert.equal(adapter.default, adapter.json5);
  assert.equal(adapter.json5, raw);
});

test("R-663 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/json5/package.json"));
  assert.equal(upstream.name, "json5");
  assert.equal(upstream.version, "2.2.3");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.main, "lib/index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.equal(typeof upstream.scripts?.prepublishOnly, "string");
  assert.equal(typeof upstream.scripts?.preversion, "string");
  assert.equal(typeof upstream.scripts?.version, "string");
});

test("R-663 adapter: fixed JSON5 comments, quotes, trailing commas, numbers, reviver, stringify and errors", () => {
  assert.deepEqual(parse("{ // comment\n a: 1, b: 'two', c: [1, 2,], d: 0x10, e: +5, f: .5, }"), {
    a: 1, b: "two", c: [1, 2], d: 16, e: 5, f: 0.5,
  });
  assert.deepEqual(parse("/* block */ { a: 'line\\\ncontinued', b: [1,], }"), { a: "linecontinued", b: [1] });
  const special = parse("{ inf: Infinity, ninf: -Infinity, nan: NaN, negzero: -0 }");
  assert.equal(special.inf, Infinity);
  assert.equal(special.ninf, -Infinity);
  assert.equal(Number.isNaN(special.nan), true);
  assert.equal(Object.is(special.negzero, -0), true);
  assert.deepEqual(parse(" { $id: 'ok', _x: 2 } ", (key, value) => (key === "$id" ? undefined : value)), { _x: 2 });
  assert.deepEqual(parse(JSON.stringify({ a: 1, b: [2, 3] })), { a: 1, b: [2, 3] });
  assert.equal(stringify({ a: 1, b: ["x", true, null] }), "{a:1,b:['x',true,null]}");
  assert.equal(stringify({ a: 1, b: 2 }, null, 2), "{\n  a: 1,\n  b: 2,\n}");
  assert.equal(stringify({ a: 1, b: 2 }, ["a"]), "{a:1}");
  assert.equal(stringify({ a: 1 }, (key, value) => (key === "a" ? 2 : value)), "{a:2}");
  for (const bad of ["{", "{a:}", "{a:1 b:2}", "'unterminated", "/* open"]) assert.throws(() => parse(bad), SyntaxError);
  assert.equal(parse(123), 123);
  assert.equal(parse(null), null);
});

test("R-663 property: 400 seeded JSON5 inputs match raw vendor and parse/stringify invariants", () => {
  const random = seeded(663);
  for (let i = 0; i < 400; i += 1) {
    const value = randomValue(random);
    const space = [undefined, 0, 2, "\t"][Math.floor(random() * 4)];
    const text = raw.stringify(value, null, space);
    const actual = parse(text);
    const expected = raw.parse(text);
    assert.deepEqual(actual, expected, `raw parse parity ${i}`);
    assert.equal(stringify(value, null, space), raw.stringify(value, null, space), `raw stringify parity ${i}`);
    assert.deepEqual(parse(stringify(actual, null, space)), expected, `round-trip parity ${i}`);
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      assert.deepEqual(Object.keys(actual), Object.keys(value), `object key order ${i}`);
      assert.equal(Object.getPrototypeOf(actual), Object.prototype, `plain prototype ${i}`);
    }
    if (Array.isArray(value)) assert.equal(Array.isArray(actual), true, `array result ${i}`);
  }
});

test("R-663 call-site evaluation: no production json5 adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/json5.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/json5|src\/json5\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-json5.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-json5.md"), /nothing can\s+be safely halved/);
});

test("R-663 Node-only ESM boundary: adapter uses Node CJS interop, browser safety not claimed", () => {
  const vendor = read("vendor/json5/lib/index.js");
  assert.match(vendor, /module\.exports = JSON5/);
  assert.match(vendor, /require\(/);
  const adapterText = read("packages/avante-engine-sdk/src/json5.js");
  assert.match(adapterText, /vendor\/json5\/lib\/index\.js/);
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(adapterText, /Node-only ESM adapter/);
  assert.match(read("vendor/json5/package.json"), /"main": "lib\/index\.js"/);
  assert.match(read("docs/absorb-json5.md"), /Node-only ESM\s+adapter/);
  assert.match(read("docs/absorb-json5.md"), /No browser\s+run was made/);
});

test("R-663 embedded mirror: adapter and vendor JSON5 parse outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-json5-embedded-"));
  try {
    const manifest = build({ out, revision: "r663-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/json5.js", "vendor/json5/lib/index.js", "vendor/json5/lib/parse.js",
      "vendor/json5/lib/stringify.js", "vendor/json5/lib/util.js", "vendor/json5/lib/unicode.js",
      "vendor/json5/package.json", "vendor/json5/LICENSE.md", "vendor/json5/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/json5.js")).href);
      assert.deepEqual(embedded.parse("{ // c\n a: 0x10, b: [1,], }"), { a: 16, b: [1] });
      assert.equal(embedded.stringify({ a: 16 }), "{a:16}");
      assert.equal(embedded.JSON5_PROVENANCE.version, "2.2.3");
      assert.equal(embedded.default, embedded.json5);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
