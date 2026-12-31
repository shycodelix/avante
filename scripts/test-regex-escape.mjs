#!/usr/bin/env node
/* R-558 (pass 78): absorb the whole MIT Ionică Bizău/regex-escape.js 5.0.0
   repository and replace the hand-written regex escape maps in ai-cli.js and
   ava-voice.js with one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { composeReply } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { cleanCatchphrases } from "../packages/avante-engine-sdk/src/ava-voice.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/regex-escape.js").catch(() => null);
const vendor = await import("../vendor/regex-escape/lib/index.js").catch(() => null);
const UPSTREAM_FILES = [
  ".github/FUNDING.yml", ".gitignore", "CONTRIBUTING.md", "DOCUMENTATION.md",
  "LICENSE", "README.md", "example/index.js", "lib/index.js", "package.json",
];
const BS = String.fromCharCode(92);
const NL = String.fromCharCode(10);
const oldSpecials = new Set([".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", BS]);
const hasOldMap = (source) => source.split(NL).some((line) => line.includes(".replace(/[") && line.includes("$&"));

function oldEscape(value) {
  const input = String(value ?? "");
  let out = "";
  for (const ch of input) out += oldSpecials.has(ch) ? BS + ch : ch;
  return out;
}

test("R-558 vendor: regex-escape whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "regex-escape vendor module imports");
  assert.ok(adapter && typeof adapter.escapeRegexText === "function", "regex-escape adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "regex-escape");
  assert.ok(entry, "regex-escape is registered");
  assert.equal(registry.repos.length, 236);
  assert.equal(entry.repo, "https://github.com/IonicaBizau/regex-escape.js");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "87eb8e3a16ae2f931638c701596404fd82fd9b21");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "09451ac317211f2aa5bc2a555afb9e76272c9af574efc6a3de9997f200e6b584");
  assert.equal(entry.licenseSha256, sha256("vendor/regex-escape/LICENSE"));
  assert.equal(entry.folder, "vendor/regex-escape");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 10);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of [...UPSTREAM_FILES, "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "regex-escape", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "regex-escape", "package.json"));
  assert.equal(pkg.name, "regex-escape");
  assert.equal(pkg.version, "5.0.0");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `regex-escape has no ${hook} hook`);
  }
  const provenance = read("vendor", "regex-escape", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "regex-escape", file)), digest, `${file} hash`);
  }
  assert.ok(!existsSync(join(ROOT, "vendor", "regex-escape", ".git")), "no git metadata is vendored");
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(licences.entries.length, 297);
  assert.ok(licences.entries.some((item) => item.id === "regex-escape" && item.licence === "MIT" && item.paths.includes("vendor/regex-escape/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("regex-escape 5.0.0"));
  assert.ok(read("docs", "absorb-regex-escape.md").includes("vendor/regex-escape"));
});

test("R-558 property: adapter matches old regex escape behavior on 800 seeded patterns and raw vendor", () => {
  assert.ok(adapter && typeof adapter.escapeRegexText === "function", "adapter exists");
  const alphabet = [
    "a", "Z", "0", " ", NL, String.fromCharCode(9), "é", "😀",
    ".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", BS, "-", "/", ":", ",", "!", "&", "<", ">",
  ];
  const rng = seeded(558);
  const samples = [
    "", ".", "-", "/", "a-b/c", ".*+?^${}()|[]" + BS + "-/", "C++ (beta) [v1] {x}", "price $5.00", "a|b", "back" + BS + BS + "slash",
    null, undefined, 42, false, true, 0,
  ];
  for (let i = 0; i < 800; i += 1) {
    let text = "";
    const length = Math.floor(rng() * 24);
    for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
    samples.push(text);
  }
  for (const sample of samples) {
    const input = String(sample ?? "");
    const escaped = adapter.escapeRegexText(sample);
    assert.equal(escaped, vendor.default(input), `adapter matches raw vendor for ${JSON.stringify(sample)}`);
    assert.equal(new RegExp(escaped).test(input), true, `escaped pattern matches its literal ${JSON.stringify(sample)}`);
    if (!input.includes("-") && !input.includes("/")) {
      assert.equal(escaped, oldEscape(sample), `exact old map output when no hyphen or slash ${JSON.stringify(sample)}`);
    }
    const oldRe = new RegExp(oldEscape(sample), "g");
    const newRe = new RegExp(escaped, "g");
    assert.equal(oldRe.source === newRe.source || oldRe.test(input) === newRe.test(input), true, `old and new match the same literal ${JSON.stringify(sample)}`);
  }
  assert.equal(adapter.escapeRegexText(null), "");
  assert.equal(adapter.escapeRegexText(undefined), "");
  assert.equal(adapter.escapeRegexText(42), "42");
  assert.equal(adapter.escapeRegexText(false), "false");
  assert.equal(adapter.escapeRegexText("-"), BS + "-");
  assert.equal(adapter.escapeRegexText("/"), BS + "/");

  // Seeded pattern/haystack pairs: old and adopted escapes produce the same matching and replacement behavior.
  const hayAlphabet = ["a", "b", "-", "/", ".", " ", "x", "é", "😀", BS];
  for (let i = 0; i < 600; i += 1) {
    let pattern = "";
    const plen = 1 + Math.floor(rng() * 8);
    for (let j = 0; j < plen; j += 1) pattern += hayAlphabet[Math.floor(rng() * hayAlphabet.length)];
    let haystack = "";
    const hlen = Math.floor(rng() * 20);
    for (let j = 0; j < hlen; j += 1) haystack += hayAlphabet[Math.floor(rng() * hayAlphabet.length)];
    assert.equal(new RegExp(oldEscape(pattern), "gi").test(haystack), new RegExp(adapter.escapeRegexText(pattern), "gi").test(haystack), `case ${i} test ${JSON.stringify(pattern)} on ${JSON.stringify(haystack)}`);
    assert.equal(haystack.replace(new RegExp(oldEscape(pattern), "gi"), "X"), haystack.replace(new RegExp(adapter.escapeRegexText(pattern), "gi"), "X"), `case ${i} replace ${JSON.stringify(pattern)} on ${JSON.stringify(haystack)}`);
  }
});

test("R-558 call site: ai-cli.js and ava-voice.js import the adapter, delete the old maps, and replies keep the same behavior", () => {
  const ai = read("packages", "avante-engine-sdk", "src", "ai-cli.js");
  const voice = read("packages", "avante-engine-sdk", "src", "ava-voice.js");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "regex-escape.js");
  assert.ok(ai.includes('import { escapeRegexText as escapeText } from "./regex-escape.js";'), "ai-cli.js imports the adapter");
  assert.equal(hasOldMap(ai), false, "ai-cli.js has no hand-written regex escape map");
  assert.equal(ai.includes("const escapeText = (value) =>"), false, "ai-cli.js old escapeText helper is deleted");
  assert.ok(voice.includes('import { escapeRegexText } from "./regex-escape.js";'), "ava-voice.js imports the adapter");
  assert.equal(hasOldMap(voice), false, "ava-voice.js has no hand-written regex escape map");
  assert.equal(voice.includes("phrase.replace("), false, "ava-voice.js old inline phrase escape is deleted");
  assert.ok(adapterSource.includes('import escape from "../../../vendor/regex-escape/lib/index.js";'), "adapter imports the vendored module");
  assert.ok(adapterSource.includes("export function escapeRegexText(value)"), "adapter exports escapeRegexText");

  const expected = ["on it", "", "The answer is ready."].join(NL);
  for (const prompt of ["a-b/c", "what is a-b?", "x+y [z]", "price $5.00", "a|b"]) {
    assert.equal(
      composeReply({ ack: "on it", body: `The ${prompt} answer is ready.`, prompt }),
      expected,
      `composeReply strips echoed prompt ${JSON.stringify(prompt)} without regex corruption`,
    );
  }
  assert.equal(cleanCatchphrases("Certainly! Great question. The answer is 4."), "The answer is 4.");
  assert.equal(cleanCatchphrases("Of course, I'd be happy to help — it is done.").startsWith("Of course"), false);
  const embeddedAdapter = read("packages", "avante-embedded", "src", "regex-escape.js");
  assert.ok(embeddedAdapter.includes('import escape from "../vendor/regex-escape/lib/index.js";'), "embedded adapter imports the embedded vendor part");
  assert.ok(embeddedAdapter.includes("export function escapeRegexText(value)"), "embedded adapter exports escapeRegexText");
  assert.equal(hasOldMap(read("packages", "avante-embedded", "src", "ai-cli.js")), false, "embedded ai-cli.js has no old map");
  assert.equal(hasOldMap(read("packages", "avante-embedded", "src", "ava-voice.js")), false, "embedded ava-voice.js has no old map");
});
