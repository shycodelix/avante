#!/usr/bin/env node
/* R-631: whole MIT sindresorhus/camelcase v10.0.1 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/camelcase.js")).href);
const raw = await import(pathToFileURL(join(ROOT, "vendor/camelcase/index.js")).href);
const camelCase = adapter.camelCase;

const PIN = "78cb275991c513b7fc824a4ba8f6a99de021df57";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "license": LICENSE_SHA,
  "readme.md": "ea2a9a9da798ec0ce87fef34eec039106f93963390a8f03e942952bbf1c0890f",
  "package.json": "5b990a39e03ce107d074b6df152dc4ae3f9e2d5e7a6cb9b249e14b7bec852191",
  "index.js": "c61ad483ee82eca6ccc43325ef197d3cca2ca9420a5d9c8d657c172835128f01",
  "index.d.ts": "bc3c22097e0f7ca16fb894b7af669dc781bea8ad0d4e9c39d317b04e1cb5bb81",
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

test("R-631 vendor: whole pinned MIT camelcase repo, licence, notices and provenance", () => {
  assert.equal(exists("vendor/camelcase/license"), true);
  assert.equal(sha256(read("vendor/camelcase/license")), LICENSE_SHA);
  assert.match(read("vendor/camelcase/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "camelcase");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/camelcase");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "10.0.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 80994);
  for (const expected of ["index.js", "index.d.ts", "test.js", "index.test-d.ts", "package.json", ".github/workflows/main.yml", "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/camelcase/index.js changed after it was vendored",
  ]);
  assert.equal(exists("vendor/camelcase/.git"), false);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], `${rel} matches published hash`);
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "camelcase");
  assert.ok(licence);
  assert.equal(licence.name, "camelcase 10.0.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, `https://github.com/sindresorhus/camelcase/blob/${PIN}/license`);
  assert.deepEqual(licence.paths, ["vendor/camelcase/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /camelcase 10\.0\.1/);
  assert.equal(adapter.CAMELCASE_PROVENANCE.version, "10.0.1");
  assert.equal(adapter.CAMELCASE_PROVENANCE.commit, PIN);
  assert.equal(adapter.CAMELCASE_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.CAMELCASE_PROVENANCE.nested, {});
});

test("R-631 upstream pin: MIT licence, zero deps/peers/optional, no build or install hooks", () => {
  const upstream = JSON.parse(read("vendor/camelcase/package.json"));
  assert.equal(upstream.name, "camelcase");
  assert.equal(upstream.version, "10.0.1");
  assert.equal(upstream.license, "MIT");
  assert.equal(upstream.type, "module");
  assert.equal(upstream.exports.default, "./index.js");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "build"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
});

test("R-631 adapter: fixed casing, options, arrays, Unicode and exact errors", () => {
  assert.equal(camelCase("foo-bar"), "fooBar");
  assert.equal(camelCase("foo_bar"), "fooBar");
  assert.equal(camelCase("Foo-Bar"), "fooBar");
  assert.equal(camelCase("foo bar"), "fooBar");
  assert.equal(camelCase("  foo  bar  "), "fooBar");
  assert.equal(camelCase("-"), "");
  assert.equal(camelCase("fooBar"), "fooBar");
  assert.equal(camelCase("fooBar-baz"), "fooBarBaz");
  assert.equal(camelCase("FooBar"), "fooBar");
  assert.equal(camelCase("FOO"), "foo");
  assert.equal(camelCase("XMLHttpRequest"), "xmlHttpRequest");
  assert.equal(camelCase("AjaxXMLHttpRequest"), "ajaxXmlHttpRequest");
  assert.equal(camelCase(["foo", "bar"]), "fooBar");
  assert.equal(camelCase(["foo", "-bar", "baz"]), "fooBarBaz");
  assert.equal(camelCase(["", ""]), "");
  assert.equal(camelCase([]), "");
  assert.equal(camelCase("_"), "_");
  assert.equal(camelCase("__"), "__");
  assert.equal(camelCase("--__--_--_"), "");
  assert.equal(camelCase("foo-bar", { pascalCase: true }), "FooBar");
  assert.equal(camelCase("Foo", { pascalCase: true }), "Foo");
  assert.equal(camelCase("XMLHttpRequest", { preserveConsecutiveUppercase: true }), "XMLHttpRequest");
  assert.equal(camelCase("foo-bar", { preserveConsecutiveUppercase: true }), "fooBar");
  assert.equal(camelCase("Hello1World", { capitalizeAfterNumber: false }), "hello1World");
  assert.equal(camelCase("Hello1world"), "hello1World");
  assert.equal(camelCase("розовый_пушистый_единорог"), "розовыйПушистыйЕдинорог");
  assert.equal(camelCase("café-bar"), "caféBar");
  assert.equal(camelCase("foo-bar", { locale: false }), "fooBar");
  assert.throws(() => camelCase(1), { name: "TypeError", message: "Expected the input to be `string | string[]`" });
  assert.throws(() => camelCase(null), TypeError);
  assert.throws(() => camelCase({}), TypeError);
});

test("R-631 property: 400 seeded inputs and options match raw vendor output", () => {
  const random = seeded(631);
  const alphabet = ["a", "b", "Z", "X", "0", "2", " ", "-", "_", ".", "\u0301", "Č", "Š", "é", "Ж", "$"];
  const optionSets = [
    undefined, {}, { pascalCase: true }, { preserveConsecutiveUppercase: true },
    { capitalizeAfterNumber: false }, { pascalCase: true, preserveConsecutiveUppercase: true },
    { locale: false }, { pascalCase: true, capitalizeAfterNumber: false },
  ];
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 400; i += 1) {
    const length = Math.floor(random() * 17);
    let text = "";
    for (let j = 0; j < length; j += 1) text += pick(alphabet);
    const input = random() < 0.2 ? text.split("-") : text;
    const options = pick(optionSets);
    const actual = camelCase(input, options);
    assert.equal(actual, raw.default(input, options));
    assert.equal(typeof actual, "string");
    assert.equal(camelCase(input, options), actual);
  }
  for (let i = 0; i < 100; i += 1) {
    let text = "";
    for (let j = 0; j < 8; j += 1) text += pick(["a", "B", "1", "_", "-"]);
    const options = pick(optionSets);
    assert.equal(camelCase([text, text], options), raw.default([text, text], options));
  }
});

test("R-631 call-site evaluation: no production casing helper or adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/camelcase.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/camelcase|src\/camelcase\.js|toCamelCase|toPascalCase|\bcamelCase\s*\(/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript converts to camelCase");
  assert.match(read("docs/absorb-camelcase.md"), /0 existing production call sites\s+were changed/);
  assert.match(read("docs/absorb-camelcase.md"), /nothing can be safely halved/);
});

test("R-631 browser boundary: adapter and vendor runtime are plain ESM with no Node API", () => {
  assert.doesNotMatch(read("packages/avante-engine-sdk/src/camelcase.js").replace(/\/\*[\s\S]*?\*\//g, ""), /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  const source = read("vendor/camelcase/index.js");
  assert.doesNotMatch(source, /\bnode:|\brequire\s*\(|\bprocess\.|\bBuffer\.|\bfetch\s*\(/);
  assert.match(source, /export default function camelCase/);
  assert.match(read("docs/absorb-camelcase.md"), /No browser build or browser\s+run was made here/);
});

test("R-631 embedded mirror: adapter and vendor ESM convert identifiers outside the repository", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-camelcase-embedded-"));
  try {
    const manifest = build({ out, revision: "r631-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/camelcase.js", "vendor/camelcase/index.js", "vendor/camelcase/package.json",
      "vendor/camelcase/license", "vendor/camelcase/AVANTE-PROVENANCE.md",
    ]) {
      assert.ok(existsSync(join(out, rel)), `${rel} is in the embedded mirror`);
      assert.ok(manifest.files[rel], `${rel} is in the embedded manifest`);
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/camelcase.js")).href);
      assert.equal(embedded.camelCase("foo-bar"), "fooBar");
      assert.equal(embedded.camelCase("foo-bar", { pascalCase: true }), "FooBar");
      assert.equal(embedded.CAMELCASE_PROVENANCE.version, "10.0.1");
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
