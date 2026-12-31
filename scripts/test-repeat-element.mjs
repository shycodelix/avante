#!/usr/bin/env node
/* R-752: whole MIT jonschlinkert/repeat-element 1.1.4 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/repeat-element.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/repeat-element/index.js")).href)).default;
const { repeatElement } = adapter;

const PIN = "f2314f3fcf642c7c1c30cdefbd087a1da775e0d7";
const LICENSE_SHA = "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9";
const PUBLISHED = {
  "LICENSE": "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9",
  "README.md": "74dc0d88d4aa53ea530d3a2452c91d9fb839192eeb71f724c09ff45dcb63794c",
  "index.js": "fe76d99b49764af4e989a2e9486fbe5514ed833ac6e8be273f2fe2930490ef37",
  "package.json": "9ee724bc05dba9deae2dc1d3ce8f8b2dba07f0866ccb29b7037d3405deab5865"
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

test("R-752 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/repeat-element/LICENSE"), true);
  assert.equal(sha256(read("vendor/repeat-element/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/repeat-element/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "repeat-element");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/repeat-element");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 52);
  assert.equal(entry.bytes, 18615);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/repeat-element/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/repeat-element/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "repeat-element");
  assert.ok(licence);
  assert.equal(licence.name, "repeat-element 1.1.4");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/repeat-element/blob/f2314f3fcf642c7c1c30cdefbd087a1da775e0d7/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/repeat-element/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /repeat-element 1\.1\.4/);
  assert.equal(adapter.REPEAT_ELEMENT_PROVENANCE.version, "1.1.4");
  assert.equal(adapter.REPEAT_ELEMENT_PROVENANCE.commit, PIN);
  assert.equal(adapter.REPEAT_ELEMENT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.REPEAT_ELEMENT_PROVENANCE.nested, {});
  assert.equal(adapter.default, repeatElement);
  assert.equal(repeatElement, raw);
});

test("R-752 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/repeat-element/package.json"));
  assert.equal(upstream.name, "repeat-element");
  assert.equal(upstream.version, "1.1.4");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-752 adapter: fixed counts, zero, shared references, undefined, null and range errors", async () => {
  await (function fixedRepeatElement() {
    assert.deepEqual(repeatElement("a", 3), ["a", "a", "a"]);
    assert.deepEqual(repeatElement(0, 0), []);
    assert.deepEqual(repeatElement(undefined, 2), [undefined, undefined]);
    assert.deepEqual(repeatElement(null, 2), [null, null]);
    const shared = { id: 1 };
    const repeated = repeatElement(shared, 3);
    assert.equal(repeated.length, 3);
    assert.equal(repeated[0], shared);
    assert.equal(repeated[1], shared);
    assert.equal(repeated[2], shared);
    assert.throws(() => repeatElement("a", -1), RangeError);
    assert.throws(() => repeatElement("a", 1.5), RangeError);
  })();
});

test("R-752 property: 400 seeded element and count pairs match raw vendor and explicit fill model", async () => {
  await (function propertyRepeatElement() {
    const random = seeded(752);
    for (let i = 0; i < 400; i += 1) {
      const count = Math.floor(random() * 25);
      let element;
      const kind = i % 6;
      if (kind === 0) element = Math.floor(random() * 1000);
      else if (kind === 1) element = "v" + Math.floor(random() * 100);
      else if (kind === 2) element = null;
      else if (kind === 3) element = undefined;
      else if (kind === 4) element = i % 2 === 0;
      else element = { id: i, text: "x" + Math.floor(random() * 10) };
      const expected = Array(count).fill(element);
      const actual = repeatElement(element, count);
      assert.deepEqual(actual, raw(element, count), "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
      assert.equal(actual.length, count, "length " + i);
      for (let j = 0; j < count; j += 1) assert.equal(actual[j], element, "element " + i + " " + j);
    }
  })();
});

test("R-752 call-site evaluation: no production repeat-element adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/repeat-element.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/repeat-element|src\/repeat-element\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-repeat-element.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-repeat-element.md"), /nothing can\s+be safely halved/);
});

test("R-752 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/repeat-element/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/repeat-element.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/repeat-element/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-repeat-element.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-repeat-element.md"), /No browser\s+run was made/);
});

test("R-752 embedded mirror: adapter and vendor repeated array values outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-repeat-element-embedded-"));
  try {
    const manifest = build({ out, revision: "r752-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/repeat-element.js",
      "vendor/repeat-element/index.js",
      "vendor/repeat-element/package.json",
      "vendor/repeat-element/LICENSE",
      "vendor/repeat-element/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/repeat-element.js")).href);
      await (function embeddedRepeatElement(embedded) {
    assert.deepEqual(embedded.repeatElement("x", 2), ["x", "x"]);
    assert.deepEqual(embedded.repeatElement(0, 0), []);
    assert.deepEqual(embedded.repeatElement(undefined, 2), [undefined, undefined]);
    assert.equal(embedded.default, embedded.repeatElement);
    assert.equal(embedded.REPEAT_ELEMENT_PROVENANCE.version, "1.1.4");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
