#!/usr/bin/env node
/* R-754: whole MIT jonschlinkert/dashify 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/dashify.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/dashify/index.js")).href)).default;
const { dashify } = adapter;

const PIN = "fa443fb71e6be2f1f030514d8a52d318bd7c46fa";
const LICENSE_SHA = "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9";
const PUBLISHED = {
  "LICENSE": "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9",
  "README.md": "6800236409bcba01d460bd935a417f96cca8bd1f46959bce1df28053d161bc42",
  "index.js": "c5395bab0f498a3b7704e1eae3b47fc96f0c767facb8a68181ff46ccbe16ee40",
  "package.json": "ae9856383dcd99f268e8d02436b1221de875f7667bf7ed19434e3c9c025cef9e"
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

test("R-754 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/dashify/LICENSE"), true);
  assert.equal(sha256(read("vendor/dashify/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/dashify/LICENSE"), /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "dashify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/jonschlinkert/dashify");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 15706);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/dashify/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/dashify/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "dashify");
  assert.ok(licence);
  assert.equal(licence.name, "dashify 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/jonschlinkert/dashify/blob/fa443fb71e6be2f1f030514d8a52d318bd7c46fa/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/dashify/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /dashify 2\.0\.0/);
  assert.equal(adapter.DASHIFY_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.DASHIFY_PROVENANCE.commit, PIN);
  assert.equal(adapter.DASHIFY_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.DASHIFY_PROVENANCE.nested, {});
  assert.equal(adapter.default, dashify);
  assert.equal(dashify, raw);
});

test("R-754 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/dashify/package.json"));
  assert.equal(upstream.name, "dashify");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-754 adapter: fixed camelCase, spaces, underscores, duplicate dashes, condense, accents and errors", async () => {
  await (function fixedDashify() {
    assert.equal(dashify("fooBar"), "foo-bar");
    assert.equal(dashify("foo bar"), "foo-bar");
    assert.equal(dashify("foo_bar"), "foo_bar");
    assert.equal(dashify("foo--bar"), "foo--bar");
    assert.equal(dashify("foo--bar", { condense: true }), "foo-bar");
    assert.equal(dashify("  Foo  Bar  "), "foo--bar");
    assert.equal(dashify("  Foo  Bar  ", { condense: true }), "foo-bar");
    assert.equal(dashify("héllo wörld"), "héllo-wörld");
    assert.equal(dashify("a.b/c"), "a-b-c");
    assert.equal(dashify(""), "");
    assert.throws(() => dashify(1), TypeError);
  })();
});

test("R-754 property: 400 seeded strings and options match raw vendor and explicit dash model", async () => {
  await (function propertyDashify() {
    function model(str, options) {
      if (typeof str !== "string") throw new TypeError("expected a string");
      return str.trim()
        .replace(/([a-z])([A-Z])/g, "$1-$2")
        .replace(/\W/g, (m) => (/[À-ž]/.test(m) ? m : "-"))
        .replace(/^-+|-+$/g, "")
        .replace(/-{2,}/g, (m) => (options && options.condense ? "-" : m))
        .toLowerCase();
    }
    const random = seeded(754);
    const chars = ["a", "b", "Z", "0", " ", "_", "-", ".", "/", "é", "À"];
    const optionsList = [undefined, {}, { condense: true }, { condense: false }];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 16);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const options = optionsList[Math.floor(random() * optionsList.length)];
      const expected = model(string, options);
      const actual = dashify(string, options);
      assert.equal(actual, raw(string, options), "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
      assert.equal(actual.startsWith("-"), false, "leading dash " + i);
      assert.equal(actual.endsWith("-"), false, "trailing dash " + i);
    }
  })();
});

test("R-754 call-site evaluation: no production dashify adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/dashify.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/dashify|src\/dashify\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-dashify.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-dashify.md"), /nothing can\s+be safely halved/);
});

test("R-754 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/dashify/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/dashify.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/dashify/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-dashify.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-dashify.md"), /No browser\s+run was made/);
});

test("R-754 embedded mirror: adapter and vendor dashed string keys outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-dashify-embedded-"));
  try {
    const manifest = build({ out, revision: "r754-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/dashify.js",
      "vendor/dashify/index.js",
      "vendor/dashify/package.json",
      "vendor/dashify/LICENSE",
      "vendor/dashify/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/dashify.js")).href);
      await (function embeddedDashify(embedded) {
    assert.equal(embedded.dashify("fooBar"), "foo-bar");
    assert.equal(embedded.dashify("  Foo  Bar  ", { condense: true }), "foo-bar");
    assert.equal(embedded.dashify("héllo wörld"), "héllo-wörld");
    assert.equal(embedded.default, embedded.dashify);
    assert.equal(embedded.DASHIFY_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
