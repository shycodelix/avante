#!/usr/bin/env node
/* Pass 46: whole MIT string-truncate part, provenance, and cards.js oneLine wiring.
   Invariants: the vendored tree matches its pinned manifest and license;
   truncateText matches the old truncation helper on seeded strings; cards.js
   calls the adapter and has no hand-written truncation. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { truncateText } from "../packages/avante-engine-sdk/src/string-truncate.js";
import { documentCard, renderCardText } from "../packages/avante-engine-sdk/src/cards.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "f88b80573bf8a97e3e26f02e25c6034adfd33004";
const LICENSE_SHA = "8d1d01f99e8c0120f5ab012cfcb39475bcaf09bf09188a1cc5b0139e3c36a712";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const oldCut = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1)}…`);

test("vendored string-truncate keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/string-truncate/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE.md`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE.md`, "utf8"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "string-truncate");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE.md");
  assert.equal(entry.branch, "main");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/index.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("string-truncate declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/string-truncate/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "string-truncate");
  assert.equal(pkg.version, "1.0.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("property: truncateText matches the old cut and stays within the requested length", () => {
  const rng = seeded(46);
  const alphabet = ["a", "b", "c", " ", "x", "é", "😀", "-"];
  for (let i = 0; i < 120; i += 1) {
    const length = Math.floor(rng() * 80);
    let text = "";
    for (let j = 0; j < length; j += 1) text += alphabet[Math.floor(rng() * alphabet.length)];
    const max = 2 + Math.floor(rng() * 78);
    const actual = truncateText(text, max);
    assert.equal(actual, oldCut(text, max), `max ${max}, text ${JSON.stringify(text)}`);
    assert.ok(actual.length <= max, `result ${actual.length} > max ${max}`);
  }
  assert.equal(truncateText("abcdef", 4), "abc…");
  assert.equal(truncateText("abc", 4), "abc");
});

test("cards.js uses the string-truncate adapter at the real card title and summary cut", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/cards.js", import.meta.url), "utf8");
  assert.match(source, /import \{ truncateText \} from "\.\/string-truncate\.js";/);
  assert.match(source, /return truncateText\(flat, max\);/);
  assert.doesNotMatch(source, /flat\.length > max/);
  assert.doesNotMatch(source, /flat\.slice\(0, max - 1\)/);
  const card = documentCard({ title: "a".repeat(300), path: "docs/brief.md", summary: "b".repeat(500) });
  assert.equal(card.title.length, 240);
  assert.ok(card.title.endsWith("…"));
  assert.equal(card.summary.length, 400);
  assert.ok(card.summary.endsWith("…"));
  assert.ok(renderCardText(card).includes(card.title));
});
