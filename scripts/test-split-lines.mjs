#!/usr/bin/env node
/* R-765: whole MIT sindresorhus/split-lines 3.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/split-lines.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/split-lines/index.js")).href)).default;
const { splitLines } = adapter;

const PIN = "149eec42a2e946321ea2b2e5cc6b2df9a4c04653";
const LICENSE_SHA = "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3";
const PUBLISHED = {
  "index.d.ts": "d51ee8ace1b3562a8b1368b3f1ee8d48fbe22d24df9fc964dc3c45a3a3cd935b",
  "index.js": "5ae18aa58ef2d9d436ee75811151ddf4b3a9ac24506f1f1dc2dcea42b7b4f3c2",
  "license": "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  "package.json": "7eb93b0ddb2113d77afdf18ddde0289b041212b9c9bbb4d91c9a04d36e5f3802",
  "readme.md": "695375079b847896728fa124792532df4320dbf397ebed438f50a2a82c6ec332"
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

test("R-765 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/split-lines/license"), true);
  assert.equal(sha256(read("vendor/split-lines/license")), LICENSE_SHA);
  assert.match(read("vendor/split-lines/license"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "split-lines");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/sindresorhus/split-lines");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "3.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 13);
  assert.equal(entry.bytes, 5884);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/split-lines/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.js": "0".repeat(64) } } }), [
    "vendor/split-lines/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "split-lines");
  assert.ok(licence);
  assert.equal(licence.name, "split-lines 3.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/sindresorhus/split-lines/blob/149eec42a2e946321ea2b2e5cc6b2df9a4c04653/license");
  assert.deepEqual(licence.paths, ["vendor/split-lines/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /split-lines 3\.0\.0/);
  assert.equal(adapter.SPLIT_LINES_PROVENANCE.version, "3.0.0");
  assert.equal(adapter.SPLIT_LINES_PROVENANCE.commit, PIN);
  assert.equal(adapter.SPLIT_LINES_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.SPLIT_LINES_PROVENANCE.nested, {});
  assert.equal(adapter.default, splitLines);
  assert.equal(splitLines, raw);
});

test("R-765 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/split-lines/package.json"));
  assert.equal(upstream.name, "split-lines");
  assert.equal(upstream.version, "3.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-765 adapter: fixed LF, CRLF, mixed, trailing, empty, lone CR, preserved newlines and error cases", async () => {
  await (function fixedSplitLines() {
    assert.deepEqual(splitLines("a\nb"), ["a", "b"]);
    assert.deepEqual(splitLines("a\r\nb\nc"), ["a", "b", "c"]);
    assert.deepEqual(splitLines("a\rb"), ["a\rb"]);
    assert.deepEqual(splitLines(""), [""]);
    assert.deepEqual(splitLines("a\n"), ["a", ""]);
    assert.deepEqual(splitLines("a\r\n"), ["a", ""]);
    assert.deepEqual(splitLines("\n"), ["", ""]);
    assert.deepEqual(splitLines("a\nb", {preserveNewlines: true}), ["a\n", "b"]);
    assert.deepEqual(splitLines("a\r\nb\nc", {preserveNewlines: true}), ["a\r\n", "b\n", "c"]);
    assert.deepEqual(splitLines("a\r\nb\r\n", {preserveNewlines: true}), ["a\r\n", "b\r\n", ""]);
    assert.deepEqual(splitLines("", {preserveNewlines: true}), [""]);
    assert.throws(() => splitLines(123), TypeError);
    assert.throws(() => splitLines("a", null), TypeError);
  })();
});

test("R-765 property: 400 seeded strings and option modes match raw vendor and explicit line-splitting model", async () => {
  await (function propertySplitLines() {
    function model(string, options) {
      if (typeof string !== "string") throw new TypeError("Expected a string");
      const preserve = options === undefined ? false : (options.preserveNewlines ?? false);
      const lines = [];
      let start = 0;
      if (!preserve) {
        for (let i = 0; i < string.length; i += 1) {
          if (string[i] === "\n") {
            const end = (i > start && string[i - 1] === "\r") ? i - 1 : i;
            lines.push(string.slice(start, end));
            start = i + 1;
          }
        }
      } else {
        for (let i = 0; i < string.length; i += 1) {
          if (string[i] === "\n") {
            lines.push(string.slice(start, i + 1));
            start = i + 1;
          }
        }
      }
      lines.push(string.slice(start));
      return lines;
    }
    const random = seeded(765);
    const chars = ["a", "b", " ", "\r", "\n"];
    for (let i = 0; i < 400; i += 1) {
      const length = Math.floor(random() * 16);
      let string = "";
      for (let j = 0; j < length; j += 1) string += chars[Math.floor(random() * chars.length)];
      const options = i % 3 === 0 ? undefined : {preserveNewlines: i % 3 === 1};
      const actual = splitLines(string, options);
      const rawOut = raw(string, options);
      const expected = model(string, options);
      assert.deepEqual(actual, rawOut, "raw parity " + i);
      assert.deepEqual(actual, expected, "model parity " + i);
    }
  })();
});

test("R-765 call-site evaluation: no production split-lines adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/split-lines.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/split-lines|src\/split-lines\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-split-lines.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-split-lines.md"), /nothing can\s+be safely halved/);
});

test("R-765 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/split-lines/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/split-lines.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/split-lines/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-split-lines.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-split-lines.md"), /No browser\s+run was made/);
});

test("R-765 embedded mirror: adapter and vendor line splitting outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-split-lines-embedded-"));
  try {
    const manifest = build({ out, revision: "r765-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/split-lines.js",
      "vendor/split-lines/index.js",
      "vendor/split-lines/package.json",
      "vendor/split-lines/license",
      "vendor/split-lines/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/split-lines.js")).href);
      await (function embeddedSplitLines(embedded) {
    assert.deepEqual(embedded.splitLines("a\nb"), ["a", "b"]);
    assert.deepEqual(embedded.splitLines("a\r\nb\nc"), ["a", "b", "c"]);
    assert.deepEqual(embedded.splitLines("a\r\nb\r\n", {preserveNewlines: true}), ["a\r\n", "b\r\n", ""]);
    assert.deepEqual(embedded.splitLines(""), [""]);
    assert.equal(embedded.default, embedded.splitLines);
    assert.equal(embedded.SPLIT_LINES_PROVENANCE.version, "3.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
