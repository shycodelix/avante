#!/usr/bin/env node
/* R-741: whole MIT mathiasbynens/emoji-regex 11.0.0 vendor tree,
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
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/emoji-regex.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/emoji-regex/index.mjs")).href)).default;
const { emojiRegex } = adapter;

const PIN = "28a10d9e23663582faed522853d2ddae38868ca9";
const LICENSE_SHA = "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a";
const PUBLISHED = {
  "LICENSE-MIT.txt": "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a",
  "README.md": "463aef085717fda212414e37c9927956b0c2193e761a6e27b9b12038dc8d4282",
  "index.d.ts": "a44dbe81414e46c291786885e90456c8a761d1cf4000169f746a31bdfa14d4bd",
  "index.mjs": "557dcc678161aac912a3a1db1a464b6062f706303b4622689f2d6a1350fb049a",
  "package.json": "46c5e6b18c74cf3b188d9d49ed79b7df32594deb4e250c5e7f41f87cd6266639"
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

test("R-741 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/emoji-regex/LICENSE-MIT.txt"), true);
  assert.equal(sha256(read("vendor/emoji-regex/LICENSE-MIT.txt")), LICENSE_SHA);
  assert.match(read("vendor/emoji-regex/LICENSE-MIT.txt"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "emoji-regex");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/mathiasbynens/emoji-regex");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "11.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE-MIT.txt");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 18);
  assert.equal(entry.bytes, 27431);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/emoji-regex/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "index.mjs": "0".repeat(64) } } }), [
    "vendor/emoji-regex/index.mjs changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "emoji-regex");
  assert.ok(licence);
  assert.equal(licence.name, "emoji-regex 11.0.0");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/mathiasbynens/emoji-regex/blob/28a10d9e23663582faed522853d2ddae38868ca9/LICENSE-MIT.txt");
  assert.deepEqual(licence.paths, ["vendor/emoji-regex/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /emoji-regex 11\.0\.0/);
  assert.equal(adapter.EMOJI_REGEX_PROVENANCE.version, "11.0.0");
  assert.equal(adapter.EMOJI_REGEX_PROVENANCE.commit, PIN);
  assert.equal(adapter.EMOJI_REGEX_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.EMOJI_REGEX_PROVENANCE.nested, {});
  assert.equal(adapter.default, emojiRegex);
  assert.equal(emojiRegex, raw);
});

test("R-741 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/emoji-regex/package.json"));
  assert.equal(upstream.name, "emoji-regex");
  assert.equal(upstream.version, "11.0.0");
  assert.equal(upstream.license, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","format","test","test:watch"]);
});

test("R-741 adapter: fixed emoji sequences, variation selectors, skin tones and non-emoji text", async () => {
  await (function fixedEmojiRegex() {
    const regex = emojiRegex();
    assert.equal(regex instanceof RegExp, true);
    assert.equal(regex.flags, "g");
    assert.notEqual(emojiRegex(), regex);
    assert.equal(regex.test("😀"), true);
    assert.deepEqual("a😀b😃c".match(emojiRegex()), ["😀", "😃"]);
    assert.deepEqual("❤️👍🏽".match(emojiRegex()), ["❤️", "👍🏽"]);
    assert.deepEqual("👨‍👩‍👧‍👦x".match(emojiRegex()), ["👨‍👩‍👧‍👦"]);
    assert.equal("a1 中".match(emojiRegex()), null);
    assert.equal("".match(emojiRegex()), null);
  })();
});

test("R-741 property: 400 seeded token strings match raw vendor and explicit emoji token model", async () => {
  await (function propertyEmojiRegex() {
    const emojis = ["😀", "😃", "👨‍👩‍👧‍👦", "❤️", "👍🏽"];
    const plain = ["a", "1", " ", "中", "-"];
    const random = seeded(741);
    for (let i = 0; i < 400; i += 1) {
      const length = 1 + Math.floor(random() * 8);
      let input = "";
      const expected = [];
      for (let j = 0; j < length; j += 1) {
        if (random() < 0.5) {
          const value = emojis[Math.floor(random() * emojis.length)];
          input += value;
          expected.push(value);
        } else {
          input += plain[Math.floor(random() * plain.length)];
        }
      }
      const a = input.match(emojiRegex()) || [];
      const r = input.match(raw()) || [];
      assert.deepEqual(a, r, "raw parity " + i);
      assert.deepEqual(a, expected, "model parity " + i);
    }
  })();
});

test("R-741 call-site evaluation: no production emoji-regex adapter import exists", () => {
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/emoji-regex.js" || rel.startsWith("scripts/test-")) continue;
    const text = read(rel);
    if (/vendor\/emoji-regex|src\/emoji-regex\.js/.test(text)) refs += 1;
  }
  assert.equal(refs, 0, "no production JavaScript imports the adapter");
  assert.match(read("docs/absorb-emoji-regex.md"), /0 existing\s+production call sites were changed/);
  assert.match(read("docs/absorb-emoji-regex.md"), /nothing can\s+be safely halved/);
});

test("R-741 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/emoji-regex/index.mjs");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/emoji-regex.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/emoji-regex/index.mjs"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-emoji-regex.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-emoji-regex.md"), /No browser\s+run was made/);
});

test("R-741 embedded mirror: adapter and vendor emoji matching outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-emoji-regex-embedded-"));
  try {
    const manifest = build({ out, revision: "r741-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/emoji-regex.js",
      "vendor/emoji-regex/index.mjs",
      "vendor/emoji-regex/package.json",
      "vendor/emoji-regex/LICENSE-MIT.txt",
      "vendor/emoji-regex/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/emoji-regex.js")).href);
      await (function embeddedEmojiRegex(embedded) {
    assert.equal(embedded.emojiRegex().test("😀"), true);
    assert.deepEqual("😀😃".match(embedded.emojiRegex()), ["😀", "😃"]);
    assert.equal(embedded.default, embedded.emojiRegex);
    assert.equal(embedded.EMOJI_REGEX_PROVENANCE.version, "11.0.0");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
