#!/usr/bin/env node
/* Pass 43: whole MIT slugify part, provenance, and night task slug wiring.
   The old hand-written slug dropped accented letters ("Łódź Việt" -> "d-vi-t");
   the wiring test fails before and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { slugifySlug } from "../packages/avante-engine-sdk/src/slugify.js";
import { slugifyTask } from "../packages/avante-engine-sdk/src/night-runner.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "78c6ee658d61d81a3a33bc1f558b50013be9ccf6";
const LICENSE_SHA = "8df3c23e3dfffa0d3d41c59fae5741ea3e2c50eb19c52a5d8912a68fdba554c2";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test("vendored slugify keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/slugify/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  assert.match(readFileSync(`${root}LICENSE`, "utf8"), /MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "slugify");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.6.9");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.branch, "master");
  assert.equal(entry.files[entry.licenseFile], entry.licenseSha256);
  assert.ok(entry.files["slugify.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["test/slugify.js"], "whole upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("slugify declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/slugify/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "slugify");
  assert.equal(pkg.version, "1.6.9");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("slugifyTask transliterates non-ASCII words, caps eight words and keeps the fallback", () => {
  assert.equal(slugifyTask("Łódź Việt"), "lodz-viet");
  assert.equal(slugifyTask("Añadir café"), "anadir-cafe");
  assert.equal(slugifyTask("Night task: build the thing that works"), "night-task-build-the-thing-that-works");
  assert.equal(slugifyTask("one two three four five six seven eight nine ten"), "one-two-three-four-five-six-seven-eight");
  assert.equal(slugifyTask("---"), "night-task");
  assert.equal(slugifyTask(""), "night-task");
});

test("property: every slugifyTask result is a bounded ASCII slug with at most eight words", () => {
  const words = ["Café", "Łódź", "Việt", "Night", "task", "123", "Añadir", "mañana", "rocket", "🚀", "a_b"];
  const rng = seeded(43);
  for (let i = 0; i < 100; i += 1) {
    const count = 1 + Math.floor(rng() * 14);
    let sample = "";
    for (let j = 0; j < count; j += 1) sample += `${words[Math.floor(rng() * words.length)]} `;
    const slug = slugifyTask(sample);
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, JSON.stringify(sample));
    assert.ok(slug !== "night-task" || sample.trim().length > 0);
    assert.ok(slug.split("-").length <= 8, "at most eight words");
  }
});

test("night-runner.js and workspots.js use the vendored slugify through the adapter", () => {
  const source = readFileSync(new URL("../packages/avante-engine-sdk/src/night-runner.js", import.meta.url), "utf8");
  assert.match(source, /import \{ slugifySlug \} from "\.\/slugify\.js";/);
  assert.match(source, /slugifySlug\(text, \{ lower: true, strict: true, trim: true \}\)/);
  assert.doesNotMatch(source, /\.replace\(\/\[\^a-z0-9\]\+\/g, "-"\)/);
  const workspots = readFileSync(new URL("../packages/avante-engine-sdk/src/workspots.js", import.meta.url), "utf8");
  assert.match(workspots, /import \{ slugifySlug \} from "\.\/slugify\.js";/);
  assert.match(workspots, /slugifySlug\(String\(text \?\? ""\), \{ lower: true, strict: true, trim: true \}\)/);
  assert.doesNotMatch(workspots, /replace\(\/\[\^a-z0-9\]\+\/g, "-"\)/);
  const absorb = readFileSync(new URL("../docs/absorb-slugify.md", import.meta.url), "utf8");
  for (const name of ["workspots.js", "self-improve.js", "game-studio.js", "authority.js"]) assert.ok(absorb.includes(name), name + " is recorded in the absorb doc");
  for (const rel of ["self-improve.js", "game-studio.js", "authority.js"]) {
    const text = readFileSync(new URL("../packages/avante-engine-sdk/src/" + rel, import.meta.url), "utf8");
    assert.match(text, /import \{ slugifySlug \} from "\.\/slugify\.js";/, rel + " imports the adapter");
    assert.doesNotMatch(text, /replace\(\/\[\^a-z0-9\]\+\/g, "-"\)|replace\(\/\[\^a-z0-9-\]\/gi, "-"\)/, rel + " deletes the old slug regex");
  }
  assert.equal(slugifySlug("Hello World", { lower: true, strict: true }), "hello-world");
});
