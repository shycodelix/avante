#!/usr/bin/env node
/* R-629: whole MIT sindresorhus/decamelize v7.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/decamelize.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/decamelize/index.js")).href);
const decamelize = adapter.decamelize;

const PIN = "48866469ca1793e1f163a964fc77e839f5038a3f";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "799e5981f68d289a995861c3b95b33d5aaef1650900b7891b959b888927e603b",
  "package.json": "928eccddc38af141c977106f374738d026139a4ab7d406661e18b7190b24544c",
  "index.js": "a96f3747d88c7ed7aa780f68cd80529dd2e5b673f626e2ad1369fae0f610ec7f",
  "index.d.ts": "72578c8b42289bc8d4c0a2be27ac449b33895dc97cc3a3f12524f434e91ca5a4",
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

test("R-629 vendor: whole pinned MIT decamelize repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/decamelize/license"), true);
  assert.equal(sha256(read("vendor/decamelize/license")), LICENSE_SHA);
  assert.match(read("vendor/decamelize/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "decamelize");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/decamelize");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "7.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 38239);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/decamelize/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/decamelize/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "decamelize");
  assert.ok(licence);
  assert.equal(licence.name, "decamelize 7.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/decamelize/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/decamelize/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /decamelize 7\.0\.0/);
  assert.equal(adapter.DECAMELIZE_PROVENANCE.version, "7.0.0");
  assert.equal(adapter.DECAMELIZE_PROVENANCE.commit, PIN);
  assert.equal(adapter.DECAMELIZE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.DECAMELIZE_PROVENANCE.nested, {});
});

test("R-629 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/decamelize/package.json"));
  assert.equal(upstream.name, "decamelize");
  assert.equal(upstream.version, "7.0.0");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports.default, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-629 adapter: fixed conversion, options, Unicode marks and exact errors", () => {
  assert.equal(decamelize(""), "");
  assert.equal(decamelize("A"), "a");
  assert.equal(decamelize("A B"), "a b");
  assert.equal(decamelize("a2b"), "a2b");
  assert.equal(decamelize("A2B"), "a2_b");
  assert.equal(decamelize("myURLstring"), "my_ur_lstring");
  assert.equal(decamelize("unicornsAndRainbows"), "unicorns_and_rainbows");
  assert.equal(decamelize("unicorns-and-rainbows"), "unicorns-and-rainbows");
  assert.equal(decamelize("thisIsATest"), "this_is_a_test");
  assert.equal(decamelize("thisIsATest", { separator: " " }), "this is a test");
  assert.equal(decamelize("thisIsATest", { separator: "" }), "thisisatest");
  assert.equal(decamelize("unicornRainbow", { separator: "|" }), "unicorn|rainbow");
  assert.equal(decamelize("unicornRainbow", { separator: "-" }), "unicorn-rainbow");
  assert.equal(decamelize("myURLString"), "my_url_string");
  assert.equal(decamelize("URLString"), "url_string");
  assert.equal(decamelize("StringURL"), "string_url");
  assert.equal(decamelize("testGUILabel"), "test_gui_label");
  assert.equal(decamelize("userIDs"), "user_ids");
  assert.equal(decamelize("helloWorld", { separator: "$&" }), "hello$&world");
  assert.equal(decamelize("myURLString", { separator: "$1" }), "my$1url$1string");
  assert.equal(decamelize("testGUILabel", { separator: "!", preserveConsecutiveUppercase: true }), "test!GUI!label");
  assert.equal(decamelize("A", { preserveConsecutiveUppercase: true }), "A");
  assert.equal(decamelize("myURLString", { preserveConsecutiveUppercase: true }), "my_URL_string");
  assert.equal(decamelize("testGUILabel", { preserveConsecutiveUppercase: true }), "test_GUI_label");
  assert.equal(decamelize("numberOfDataForUSA", { preserveConsecutiveUppercase: true }), "number_of_data_for_USA");
  assert.equal(decamelize("cafe\u0301Menu"), "cafe\u0301_menu");
  assert.equal(decamelize("XMLE\u0301cole"), "xml_e\u0301cole");
  assert.equal(decamelize("E\u0301COLEName"), "e\u0301cole_name");
  assert.equal(decamelize("\u0301", { preserveConsecutiveUppercase: true }), "\u0301");
  assert.throws(() => decamelize(1), { name: "TypeError", message: "The `text` and `separator` arguments should be of type `string`" });
  assert.throws(() => decamelize("aB", { separator: 1 }), { name: "TypeError", message: "The `text` and `separator` arguments should be of type `string`" });
  assert.throws(() => decamelize(null), TypeError);
});

test("R-629 property: 400 seeded strings and options match raw vendor and invariants", () => {
  const random = seeded(629);
  const alphabet = ["a", "b", "Z", "X", "0", "2", " ", "-", "_", "\u0301", "\u0308", "Č", "Š", "$"];
  const separators = ["_", "-", " ", "", "|", "$&", "$$"];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 18);
    let text = "";
    for (let j = 0; j < length; j += 1) text += pick(alphabet);
    const options = random() < 0.3 ? undefined : { separator: pick(separators), preserveConsecutiveUppercase: random() < 0.5 };
    const actual = decamelize(text, options);
    assert.equal(actual, raw.default(text, options));
    assert.equal(typeof actual, "string");
    if (options === undefined) assert.equal(actual, decamelize(text, {}));
    assert.equal(decamelize(text, options), raw.default(text, options));
  }
});

test("R-629 call-site evaluation: no production camelCase-to-text helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/decamelize.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/decamelize|src\/decamelize\.js|decamelize\s*\(/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript converts camelCase to text");
  assert.match(read("docs/absorb-decamelize.md"), /0 existing production call sites were changed/);
  assert.match(read("docs/absorb-decamelize.md"), /nothing can be safely halved/);
});

test("R-629 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/decamelize.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/decamelize/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function decamelize/);
  assert.match(read("docs/absorb-decamelize.md"), /No browser build or browser\s+run was made here/);
});

test("R-629 embedded mirror: adapter and vendor ESM convert names outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-decamelize-embedded-"));
  try {
    const manifest = build({ out, revision: "r629-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/decamelize.js", "vendor/decamelize/index.js", "vendor/decamelize/package.json",
      "vendor/decamelize/license", "vendor/decamelize/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/decamelize.js")).href);
      assert.equal(embedded.decamelize("unicornRainbow"), "unicorn_rainbow");
      assert.equal(embedded.decamelize("testGUILabel", { preserveConsecutiveUppercase: true }), "test_GUI_label");
      assert.equal(embedded.DECAMELIZE_PROVENANCE.version, "7.0.0");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
