#!/usr/bin/env node
/* R-773: whole MIT IonicaBizau/wrap-text 2.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/wrap-text.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/wrap-text/lib/index.js")).href)).default;
const { wrapText } = adapter;

const PIN = "9a35cd99d001f84fc594f2a89a40b67c100c44fc";
const LICENSE_SHA = "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489";
const PUBLISHED = {
  "LICENSE": "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  "README.md": "c9777e556627efb4896cfcc8a95d2132b61704c98fa436434c4d4fe9127b89f2",
  "lib/index.js": "7e56c760110eb920779165d2a11ef32379d3c7cdb1d1f3f9f1ce738435e48e03",
  "package.json": "4c3a9dbee2721adb3262613844380e4f768de6c4169c68d33968cadd278eb8c8"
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

test("R-773 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/wrap-text/LICENSE"), true);
  assert.equal(sha256(read("vendor/wrap-text/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/wrap-text/LICENSE"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "wrap-text");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/IonicaBizau/wrap-text");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 10);
  assert.equal(entry.bytes, 14780);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/wrap-text/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/index.js": "0".repeat(64) } } }), [
    "vendor/wrap-text/lib/index.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "wrap-text");
  assert.ok(licence);
  assert.equal(licence.name, "wrap-text 2.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/IonicaBizau/wrap-text/blob/9a35cd99d001f84fc594f2a89a40b67c100c44fc/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/wrap-text/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /wrap-text 2\.0\.0/);
  assert.equal(adapter.WRAP_TEXT_PROVENANCE.version, "2.0.0");
  assert.equal(adapter.WRAP_TEXT_PROVENANCE.commit, PIN);
  assert.equal(adapter.WRAP_TEXT_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.WRAP_TEXT_PROVENANCE.nested, {});
  assert.equal(adapter.default, wrapText);
  assert.equal(wrapText, raw);
});

test("R-773 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/wrap-text/package.json"));
  assert.equal(upstream.name, "wrap-text");
  assert.equal(upstream.version, "2.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["test"]);
});

test("R-773 adapter: fixed wraps, default and custom separators, empty and long words, spaces, width coercion and errors", async () => {
  await (function fixedWrapText() {
    assert.equal(wrapText("the quick brown fox", 10), "the quick\nbrown fox");
    assert.equal(wrapText("one two three", 7), "one two\nthree");
    assert.equal(wrapText("abc", 2), "\nabc");
    assert.equal(wrapText("a b c", 1), "a\nb\nc");
    assert.equal(wrapText("a  b", 10), "a  b");
    assert.equal(wrapText("", 10), "");
    assert.equal(wrapText("a b", 1, "::"), "a::b");
    assert.equal(wrapText("a b", 1, 123), "a\nb");
    assert.equal(wrapText("a b", -1), "\na\nb");
    assert.equal(wrapText(" a ", 5), "a ");
    assert.equal(wrapText("a b", "3px"), "a b");
    assert.equal(wrapText("a b", "0"), "a b");
    assert.throws(() => wrapText(null, 10), TypeError);
    assert.throws(() => wrapText(123, 10), TypeError);
  })();
});

test("R-773 property: 400 seeded texts, widths and separators match raw vendor and explicit wrapping model", async () => {
  await (function propertyWrapText() {
    function model(input, width, lineBreak) {
      if (typeof input !== "string") throw new TypeError("Expected a string");
      const limit = parseInt(width) || 80;
      const separator = typeof lineBreak === "string" ? lineBreak : "\n";
      const words = input.split(" ");
      const lines = [];
      let current = "";
      for (let i = 0; i < words.length; i += 1) {
        const word = words[i];
        if ((current + word).length <= limit) current += (current ? " " : "") + word;
        else { lines.push(current); current = word; }
      }
      if (current) lines.push(current);
      return lines.join(separator);
    }
    const random = seeded(773);
    const words = ["a", "b", "the", "quick", "brown", "fox", ""];
    const widths = [undefined, null, 0, "0", 1, 2, 3, 5, 10, "4", "4px", "-1", -2, 2.5, true, Infinity];
    const breaks = [undefined, null, 123, "", "|", "::", "\n", "\t"];
    for (let i = 0; i < 400; i += 1) {
      const count = Math.floor(random() * 6);
      const parts = [];
      for (let j = 0; j < count; j += 1) parts.push(words[Math.floor(random() * words.length)]);
      const input = parts.join(" ");
      const width = widths[Math.floor(random() * widths.length)];
      const lineBreak = breaks[Math.floor(random() * breaks.length)];
      const actual = wrapText(input, width, lineBreak);
      const rawOut = raw(input, width, lineBreak);
      const expected = model(input, width, lineBreak);
      assert.equal(actual, rawOut, "raw parity " + i);
      assert.equal(actual, expected, "model parity " + i);
    }
  })();
});

test("R-773 call-site evaluation: no production wrap-text adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/wrap-text.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/wrap-text|src\/wrap-text\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-wrap-text.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-wrap-text.md"), /nothing can\s+be safely halved/);
});

test("R-773 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/wrap-text/lib/index.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/wrap-text.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/wrap-text/lib/index.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-wrap-text.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-wrap-text.md"), /No browser\s+run was made/);
});

test("R-773 embedded mirror: adapter and vendor width-based text wrapping outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-wrap-text-embedded-"));
  try {
    const manifest = build({ out, revision: "r773-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/wrap-text.js",
      "vendor/wrap-text/lib/index.js",
      "vendor/wrap-text/package.json",
      "vendor/wrap-text/LICENSE",
      "vendor/wrap-text/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/wrap-text.js")).href);
      await (function embeddedWrapText(embedded) {
    assert.equal(embedded.wrapText("the quick brown fox", 10), "the quick\nbrown fox");
    assert.equal(embedded.wrapText("a b", 1, "::"), "a::b");
    assert.equal(embedded.wrapText("abc", 2), "\nabc");
    assert.equal(embedded.wrapText("", 10), "");
    assert.equal(embedded.default, embedded.wrapText);
    assert.equal(embedded.WRAP_TEXT_PROVENANCE.version, "2.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
