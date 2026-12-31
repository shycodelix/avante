#!/usr/bin/env node
/* R-779: whole MIT thlorenz/sql-escape-string 1.1.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/sql-escape-string.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/sql-escape-string/sql-escape-string.js")).href)).default;
const { escapeString } = adapter;

const PIN = "496768a2c9d00662e24afb8500140a70e8c31a2f";
const LICENSE_SHA = "a2e19265f99903753f8b0cbc3327b8ea09bc912905755601d5e1e8124025bcbc";
const PUBLISHED = {
  "LICENSE": "a2e19265f99903753f8b0cbc3327b8ea09bc912905755601d5e1e8124025bcbc",
  "README.md": "df4d6b5f00dc20741667dcf7cd22c9c569a649e51c702c30c840d48f22fbdae3",
  "package.json": "90cc36a659f7d7ce17fd351efc4868f2f78095f29de2a6575c548251388ce03d",
  "sql-escape-string.js": "64e400f6a4f584a4e3b97fae2e2917e37aeb314c71592a879c5f958baa22acfa"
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

test("R-779 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/sql-escape-string/LICENSE"), true);
  assert.equal(sha256(read("vendor/sql-escape-string/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/sql-escape-string/LICENSE"), /Permission is hereby granted/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "sql-escape-string");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/thlorenz/sql-escape-string");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 9);
  assert.equal(entry.bytes, 9909);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/sql-escape-string/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "sql-escape-string.js": "0".repeat(64) } } }), [
    "vendor/sql-escape-string/sql-escape-string.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "sql-escape-string");
  assert.ok(licence);
  assert.equal(licence.name, "sql-escape-string 1.1.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/thlorenz/sql-escape-string/blob/496768a2c9d00662e24afb8500140a70e8c31a2f/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/sql-escape-string/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /sql-escape-string 1\.1\.0/);
  assert.equal(adapter.SQL_ESCAPE_STRING_PROVENANCE.version, "1.1.0");
  assert.equal(adapter.SQL_ESCAPE_STRING_PROVENANCE.commit, PIN);
  assert.equal(adapter.SQL_ESCAPE_STRING_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.SQL_ESCAPE_STRING_PROVENANCE.nested, {});
  assert.equal(adapter.default, escapeString);
  assert.equal(escapeString, raw);
});

test("R-779 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/sql-escape-string/package.json"));
  assert.equal(upstream.name, "sql-escape-string");
  assert.equal(upstream.version, "1.1.0");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-779 adapter: fixed quoting, doubled quotes, backslash mode, control escapes, empty input and errors", async () => {
  await (function fixedSqlEscapeString() {
    assert.equal(escapeString("foo"), "'foo'");
    assert.equal(escapeString("it's"), "'it''s'");
    assert.equal(escapeString("a\\b"), "'a\\b'");
    assert.equal(escapeString("a\\b", {backslashSupported: false}), "'a\\b'");
    assert.equal(escapeString("a\\b", {backslashSupported: true}), "'a\\\\b'");
    assert.equal(escapeString("a'b\"c", {backslashSupported: true}), "'a\\'b\\\"c'");
    assert.equal(escapeString("line\nbreak\t\0\r\x1a\b", {backslashSupported: true}), "'line\\nbreak\\t\\0\\r\\Z\\b'");
    assert.equal(escapeString(""), "''");
    assert.equal(escapeString("", {backslashSupported: true}), "''");
    assert.throws(() => escapeString(null), /Need to pass a valid string/);
    assert.throws(() => escapeString(undefined), /Need to pass a valid string/);
    assert.throws(() => escapeString(123), TypeError);
    assert.throws(() => escapeString([]), TypeError);
  })();
});

test("R-779 property: 400 seeded strings and option values match raw vendor and explicit escaping model", async () => {
  await (function propertySqlEscapeString() {
    function model(value, backslashSupported) {
      if (value === null || value === undefined) throw new Error("Need to pass a valid string");
      if (typeof value !== "string") throw new TypeError("value must be a string");
      if (!backslashSupported) return "'" + value.split("'").join("''") + "'";
      const map = {"\0": "\\0", "\b": "\\b", "\t": "\\t", "\n": "\\n", "\r": "\\r", "\x1a": "\\Z", "\"": "\\\"", "'": "\\'", "\\": "\\\\"};
      let output = "";
      for (const ch of value) output += Object.prototype.hasOwnProperty.call(map, ch) ? map[ch] : ch;
      return "'" + output + "'";
    }
    const random = seeded(779);
    const chars = ["a", "Z", " ", "'", "\"", "\\", "\n", "\t", "\r", "\0", "\x1a", "\b", "é", "😀", ";", "-"];
    const options = [undefined, {}, {backslashSupported: false}, {backslashSupported: true}, {backslashSupported: 0}, {backslashSupported: 1}];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 60);
      let input = "";
      for (let j = 0; j < length; j += 1) input += chars[Math.floor(random() * chars.length)];
      const opt = options[Math.floor(random() * options.length)];
      const enabled = !!(opt && opt.backslashSupported);
      const expected = model(input, enabled);
      const rawOut = raw(input, opt);
      const actOut = escapeString(input, opt);
      assert.equal(actOut, rawOut, "raw parity " + i);
      assert.equal(actOut, expected, "model parity " + i);
    }
  })();
});

test("R-779 call-site evaluation: no production sql-escape-string adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/sql-escape-string.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/sql-escape-string|src\/sql-escape-string\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-sql-escape-string.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-sql-escape-string.md"), /nothing can\s+be safely halved/);
});

test("R-779 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/sql-escape-string/sql-escape-string.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/sql-escape-string.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/sql-escape-string/sql-escape-string.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-sql-escape-string.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-sql-escape-string.md"), /No browser\s+run was made/);
});

test("R-779 embedded mirror: adapter and vendor SQL string literal escaping outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-sql-escape-string-embedded-"));
  try {
    const manifest = build({ out, revision: "r779-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/sql-escape-string.js",
      "vendor/sql-escape-string/sql-escape-string.js",
      "vendor/sql-escape-string/package.json",
      "vendor/sql-escape-string/LICENSE",
      "vendor/sql-escape-string/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/sql-escape-string.js")).href);
      await (function embeddedSqlEscapeString(embedded) {
    assert.equal(embedded.escapeString("it's"), "'it''s'");
    assert.equal(embedded.escapeString("a\\b", {backslashSupported: true}), "'a\\\\b'");
    assert.equal(embedded.escapeString("line\nbreak\t\0\r\x1a\b", {backslashSupported: true}), "'line\\nbreak\\t\\0\\r\\Z\\b'");
    assert.throws(() => embedded.escapeString(null), /Need to pass a valid string/);
    assert.equal(embedded.default, embedded.escapeString);
    assert.equal(embedded.SQL_ESCAPE_STRING_PROVENANCE.version, "1.1.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
