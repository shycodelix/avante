#!/usr/bin/env node
/* R-239: whole MIT transliterate part, applied to Ava's session and skill search. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { searchSessions, learnedSkillFromTask } from "../packages/avante-engine-sdk/src/ava-learning.js";

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

test("transliterate is vendored whole with MIT licence, provenance and registry pin", () => {
  const registry = JSON.parse(readFileSync(new URL("../registry/vendor-repos.json", import.meta.url), "utf8"));
  const entry = registry.repos.find((repo) => repo.name === "transliterate");
  assert.ok(entry, "registry names transliterate");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.commit, "a35dc7a99c6ee7e1e3e14aa1e0f06bd059ad1290");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  const root = new URL("../vendor/transliterate/", import.meta.url);
  assert.equal(sha256(new URL("license", root)), entry.licenseSha256);
  const provenance = readFileSync(new URL("AVANTE-PROVENANCE.md", root), "utf8");
  for (const needle of [entry.repo, entry.commit, entry.licence, entry.licenseSha256]) assert.ok(provenance.includes(needle));
  assert.equal(entry.files["index.js"], sha256(new URL("index.js", root)));
});

test("session search finds accented words typed without accents or combining marks", () => {
  const sessions = [{
    chat: "c1",
    turns: [
      { who: "andy", day: "2026-12-22", text: "Acer Việt Nam đăng cai Predator League ở Łódź" },
      { who: "andy", day: "2026-12-21", text: "unrelated harbour note" },
    ],
  }];
  assert.equal(searchSessions(sessions, "viet").length, 1);
  assert.equal(searchSessions(sessions, "acer viet nam").length, 1);
  assert.equal(searchSessions(sessions, "lodz").length, 1);
  assert.equal(searchSessions(sessions, "predator").length, 1);
  assert.equal(searchSessions(sessions, "harbour").length, 1);
});

test("learned skill slugs fold non-ASCII letters to ASCII", () => {
  const skill = learnedSkillFromTask({ task: { id: "Łódź Việt" }, outcome: "checked", day: "2026-12-22" });
  assert.equal(skill.name, "lodz-viet");
  assert.match(skill.name, /^[a-z0-9-]+$/);
});
