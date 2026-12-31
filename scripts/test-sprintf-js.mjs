#!/usr/bin/env node
/* R-743: whole BSD-3-Clause alexei/sprintf.js 1.1.3 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/sprintf-js.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/sprintf-js/src/sprintf.js")).href)).default;
const { sprintf } = adapter;

const PIN = "3a0d8c26d291b5bd9f1974877ecc50739921d6f5";
const LICENSE_SHA = "f8287e4dd9480be58c56aca4a55c23b782c43a86e69aabad78fff4df0d29edef";
const PUBLISHED = {
  "CONTRIBUTORS.md": "63258da288e3a6e6a3698da014604a9559cdaf1526e8033aa14287881abe4ff0",
  "LICENSE": "f8287e4dd9480be58c56aca4a55c23b782c43a86e69aabad78fff4df0d29edef",
  "README.md": "7ad0f2cd7d75197c892c08dfa0321d7340197e5b6d090aafef791db3dc2f275b",
  "dist/.gitattributes": "5fe8be92b049e572e3f758d827c449428d5d0f4ca5dd0e01ba11de9825535b03",
  "dist/angular-sprintf.min.js": "5523439b6fe5f56589dc6699d8b4a11693f43c95df70d834c74f6d1a81fc2be8",
  "dist/angular-sprintf.min.js.map": "82bf338159a9a886a7812557119a0fe0aac7a6bc4c5e14d0597ce617d5e7f9ee",
  "dist/sprintf.min.js": "bcb857eed98349cb9713aea1cdf05561eca5ec7ffed0aa04985ade0af1765980",
  "dist/sprintf.min.js.map": "cffb6e85a53dd2fbeaee6e32b38a142ecf3e99ed3841a639a4695ebb1f41b726",
  "package.json": "c97349295cae4e40a6f16a26096330997257c00be67bd8fd0ac3391719e4ee5f",
  "src/angular-sprintf.js": "3757c85856985cfaf6692a66e78fc838f8f70d59108be186cfd64173460b0c9c",
  "src/sprintf.js": "95add43f116385be221745307fae02d06751b01d4f939df1debb17dbe2ebf4eb"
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

test("R-743 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/sprintf-js/LICENSE"), true);
  assert.equal(sha256(read("vendor/sprintf-js/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/sprintf-js/LICENSE"), /Redistribution and use in source and binary forms/);
  const entry = readRegistry().repos.find((repo) => repo.name === "sprintf-js");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/alexei/sprintf.js");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.3");
  assert.equal(entry.licence, "BSD-3-Clause");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 26);
  assert.equal(entry.bytes, 209716);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/sprintf-js/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "src/sprintf.js": "0".repeat(64) } } }), [
    "vendor/sprintf-js/src/sprintf.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "sprintf-js");
  assert.ok(licence);
  assert.equal(licence.name, "sprintf-js 1.1.3");
  assert.equal(licence.licence, "BSD-3-Clause");
  assert.equal(licence.licenceUrl, "https://github.com/alexei/sprintf.js/blob/3a0d8c26d291b5bd9f1974877ecc50739921d6f5/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/sprintf-js/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /sprintf-js 1\.1\.3/);
  assert.equal(adapter.SPRINTF_JS_PROVENANCE.version, "1.1.3");
  assert.equal(adapter.SPRINTF_JS_PROVENANCE.commit, PIN);
  assert.equal(adapter.SPRINTF_JS_PROVENANCE.licence, "BSD-3-Clause");
  assert.deepEqual(adapter.SPRINTF_JS_PROVENANCE.nested, {});
  assert.equal(adapter.default, raw);
  assert.equal(sprintf, raw.sprintf);
  assert.equal(adapter.vsprintf, raw.vsprintf);
});

test("R-743 upstream pin: BSD-3-Clause licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/sprintf-js/package.json"));
  assert.equal(upstream.name, "sprintf-js");
  assert.equal(upstream.version, "1.1.3");
  assert.equal(upstream.license, "BSD-3-Clause");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["lint","lint:fix","pretest","test"]);
});

test("R-743 adapter: fixed flags, width, precision, positional, named, JSON and array arguments", async () => {
  await (function fixedSprintfJs() {
    const vsprintf = adapter.vsprintf;
    assert.equal(sprintf("%s %d", "x", 2), "x 2");
    assert.equal(sprintf("%05d", 42), "00042");
    assert.equal(sprintf("%-5s|", "a"), "a    |");
    assert.equal(sprintf("%+d", 7), "+7");
    assert.equal(sprintf("%%"), "%");
    assert.equal(sprintf("%2$s %1$s", "a", "b"), "b a");
    assert.equal(sprintf("%(name)s is %(age)d", { name: "A", age: 3 }), "A is 3");
    assert.equal(sprintf("%.2f", 1.25), "1.25");
    assert.equal(sprintf("%x %X %o %b", 255, 255, 8, 5), "ff FF 10 101");
    assert.equal(sprintf("%c", 65), "A");
    assert.equal(sprintf("%j", { a: 1 }), '{"a":1}');
    assert.equal(vsprintf("%s:%d", ["a", 3]), "a:3");
    assert.equal(typeof vsprintf, "function");
    assert.equal(typeof adapter.default, "object");
  })();
});

test("R-743 property: 400 seeded formatted strings match raw vendor and explicit JS model", async () => {
  await (function propertySprintfJs() {
    const vsprintf = adapter.vsprintf;
    const random = seeded(743);
    for (let i = 0; i < 400; i += 1) {
      const kind = i % 10;
      const n = Math.floor(random() * 10000);
      const text = "v" + Math.floor(random() * 1000);
      let fmt;
      let args;
      let model;
      if (kind === 0) { fmt = "%d"; args = [n]; model = String(n); }
      else if (kind === 1) { fmt = "%05d"; args = [n]; model = String(n).padStart(5, "0"); }
      else if (kind === 2) { fmt = "[%-8s]"; args = [text]; model = "[" + text.padEnd(8) + "]"; }
      else if (kind === 3) { fmt = "%x"; args = [n]; model = n.toString(16); }
      else if (kind === 4) { fmt = "%o"; args = [n]; model = n.toString(8); }
      else if (kind === 5) { fmt = "%b"; args = [n]; model = n.toString(2); }
      else if (kind === 6) { fmt = "%+d"; args = [n]; model = "+" + n; }
      else if (kind === 8) { fmt = "%j"; args = [{ id: n % 100, name: text }]; model = JSON.stringify({ id: n % 100, name: text }); }
      else if (kind === 7) { fmt = "%2$s-%1$s"; args = ["a" + n, "b" + text]; model = "b" + text + "-a" + n; }
      else { fmt = "%d%%"; args = [n]; model = n + "%"; }
      assert.equal(sprintf(fmt, ...args), model, "model parity " + i + " " + fmt);
      assert.equal(sprintf(fmt, ...args), raw.sprintf(fmt, ...args), "raw sprintf parity " + i);
      assert.equal(vsprintf(fmt, args), model, "vsprintf model " + i);
      assert.equal(vsprintf(fmt, args), raw.vsprintf(fmt, args), "raw vsprintf parity " + i);
    }
  })();
});

test("R-743 call-site evaluation: no production sprintf-js adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/sprintf-js.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/sprintf-js|src\/sprintf-js\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-sprintf-js.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-sprintf-js.md"), /nothing can\s+be safely halved/);
});

test("R-743 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/sprintf-js/src/sprintf.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/sprintf-js.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/sprintf-js/src/sprintf.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-sprintf-js.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-sprintf-js.md"), /No browser\s+run was made/);
});

test("R-743 embedded mirror: adapter and vendor string formatting outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-sprintf-js-embedded-"));
  try {
    const manifest = build({ out, revision: "r743-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/sprintf-js.js",
      "vendor/sprintf-js/src/sprintf.js",
      "vendor/sprintf-js/package.json",
      "vendor/sprintf-js/LICENSE",
      "vendor/sprintf-js/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/sprintf-js.js")).href);
      await (function embeddedSprintfJs(embedded) {
    assert.equal(embedded.sprintf("%s %d", "x", 2), "x 2");
    assert.equal(embedded.vsprintf("%05d", [42]), "00042");
    assert.equal(embedded.default.sprintf, embedded.sprintf);
    assert.equal(embedded.default.vsprintf, embedded.vsprintf);
    assert.equal(embedded.SPRINTF_JS_PROVENANCE.version, "1.1.3");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
