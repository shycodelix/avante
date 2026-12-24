#!/usr/bin/env node
/* Pass 45: whole MIT word-wrap part, provenance, and whisper splitWords wiring.
   Invariants: wrapWords matches the old greedy splitter on seeded word lists;
   whisper.js calls the adapter and no hand-written splitWords helper remains. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { wrapWords } from "../packages/avante-engine-sdk/src/word-wrap.js";
import { segmentsToCues } from "../packages/avante-engine-sdk/src/whisper.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "207044ebda1dd3809d15b6000a48409266536771";
const LICENSE_SHA = "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function referenceSplit(text, maxChars) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const chunks = [];
  let current = "";
  for (const word of words) {
    if (!current) current = word;
    else if ((current + " " + word).length <= maxChars) current += " " + word;
    else { chunks.push(current); current = word; }
  }
  if (current) chunks.push(current);
  return chunks.length ? chunks : [String(text).trim()];
}

test("vendored word-wrap keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/word-wrap/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "word-wrap");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.2.5");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.branch, "master");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("word-wrap declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/word-wrap/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "word-wrap");
  assert.equal(pkg.version, "1.2.5");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("property: wrapWords matches the greedy splitter and keeps every word", () => {
  const rng = seeded(45);
  const vocab = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "a", "to"];
  for (let i = 0; i < 150; i += 1) {
    const count = 1 + Math.floor(rng() * 12);
    let text = "";
    for (let j = 0; j < count; j += 1) text += `${j ? " " : ""}${vocab[Math.floor(rng() * vocab.length)]}`;
    const width = 8 + Math.floor(rng() * 21);
    const actual = wrapWords(text, width);
    assert.deepEqual(actual, referenceSplit(text, width), `width ${width}, text ${JSON.stringify(text)}`);
    assert.deepEqual(actual.join(" ").split(/\s+/), text.split(/\s+/), "every word survives in order");
  }
  assert.deepEqual(wrapWords("", 8), [""]);
  assert.deepEqual(wrapWords("   ", 8), [""]);
});

test("whisper.js calls the vendored word-wrap adapter at the real cue split", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/whisper.js", import.meta.url), "utf8");
  assert.match(source, /import \{ wrapWords \} from "\.\/word-wrap\.js";/);
  assert.match(source, /wrapWords\(segment\.text, limitChars\)/);
  assert.doesNotMatch(source, /function splitWords/);
  const cues = segmentsToCues([{ start: 1, end: 3, text: "one two three four" }], { maxChars: 8, maxDuration: 5 });
  assert.ok(cues.length > 1, "long segment still splits into cues");
  assert.equal(cues.map((cue) => cue.text).join(" "), "one two three four");
});
