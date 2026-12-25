/* ---------------------------------------------------------------------------
   The two registries, and the rule that a pick happens without a human.

   These tests read the real files in `registry/`, so a row that stops matching
   its own keywords fails here instead of at the beat.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import {
  COST_ORDER,
  FLAKY_MS,
  isFlaky,
  keywordHit,
  scoreSkill,
  pickSkills,
  recordFailure,
  skillsLine,
  skipReason,
  validateRegistry,
  whyReport,
} from "../packages/avante-engine-sdk/src/skills.js";
import {
  findIntegration,
  isReady,
  publicView,
  validateIntegrations,
} from "../packages/avante-engine-sdk/src/integrations.js";

const registry = JSON.parse(readFileSync("registry/skills.json", "utf8"));
const integrationDoc = JSON.parse(readFileSync("registry/integrations.json", "utf8"));

test("the skill registry has every row, and every row is complete", () => {
  validateRegistry(registry);
  // 35 user + 16 absorbed + 87 vendored + 33 builtin = 171.
  assert.equal(registry.skills.length, 171);
  const names = registry.skills.map((skill) => skill.name);
  assert.equal(new Set(names).size, 171, "a duplicate skill name");
  // Andy's 35 own skills, 16 absorbed, 87 vendored from five repos, plus built-ins.
  assert.equal(registry.skills.filter((skill) => skill.source === "user").length, 35);
  assert.equal(registry.skills.filter((skill) => skill.source === "absorbed").length, 16);
  assert.equal(registry.skills.filter((skill) => skill.source === "vendored").length, 87);
  assert.equal(registry.skills.filter((skill) => skill.source === "builtin").length, 33);
  for (const skill of registry.skills) {
    assert.ok(skill.repo && skill.licence && skill.path, `${skill.name} names repo, licence and path`);
  }
  assert.ok(registry.skills.some((skill) => skill.name.startsWith("phaser:")));
  assert.ok(registry.skills.some((skill) => skill.name.startsWith("threejs:")));
  assert.ok(registry.skills.some((skill) => skill.name === "ios:imessage-extension-ui"));
});

test("a bad row is a loud error, not a silent skip", () => {
  assert.throws(() => validateRegistry({ skills: [{ name: "x" }] }), /has no when/);
  assert.throws(
    () => validateRegistry({ skills: [{ name: "x", when: "y", keywords: [], cost: "free", applies_to: ["chat"] }] }),
    /has cost "free"/,
  );
  assert.throws(
    () => validateRegistry({ skills: [{ name: "x", when: "y", keywords: [], cost: "cheap", applies_to: [] }] }),
    /names no surface/,
  );
});

test("a Rust change in the engine picks rust-anything, and only there", () => {
  const picks = pickSkills({
    registry,
    text: "a Rust and WASM change to the engine crate: cargo build and wasm-bindgen",
    repo: "avante",
    surface: "heartbeat",
  });
  assert.equal(picks[0].name, "rust-anything");
  // The same words in a repo outside its scope never pick rust-anything.
  const elsewhere = pickSkills({
    registry,
    text: "a Rust and WASM change to the engine crate",
    repo: "shycodelix-site",
    surface: "heartbeat",
  });
  assert.ok(!elsewhere.some((pick) => pick.name === "rust-anything"), "rust-anything ran outside its scope");
});

test("model lanes beat on karpaty-llm-wiki, and a lane pick never lands outside avante", () => {
  const picks = pickSkills({ registry, text: "the lane order and the provider pool", repo: "avante", surface: "command" });
  assert.equal(picks[0].name, "karpaty-llm-wiki");
  const outside = pickSkills({ registry, text: "the lane order and the provider pool", repo: "clipfarm", surface: "command" });
  assert.ok(!outside.some((pick) => pick.name === "karpaty-llm-wiki"));
});

test("a screen picks frontend-design or impeccable, not both, and never a third", () => {
  const picks = pickSkills({
    registry,
    text: "a new screen and layout for the site, with spacing and typography detail",
    repo: "shycodelix-site",
    surface: "chat",
    limit: 2,
  });
  const design = picks.filter((pick) => ["frontend-design", "impeccable"].includes(pick.name));
  assert.equal(design.length, 1, `picked both: ${picks.map((pick) => pick.name).join(", ")}`);
  assert.ok(picks.length <= 2);
});

test("make it smaller picks ponytail, and the cheapest wins a tie", () => {
  const picks = pickSkills({ registry, text: "make it smaller, the simplest thing that works", repo: "avante", surface: "command" });
  assert.equal(picks[0].name, "ponytail");
  // Every pick is at most as expensive as the one after it.
  for (let i = 1; i < picks.length; i += 1) {
    assert.ok(COST_ORDER[picks[i - 1].cost] <= COST_ORDER[picks[i].cost]);
  }
});

test("the surface is respected: a command-only skill does not run in the beat", () => {
  const beats = pickSkills({ registry, text: "grill the plan and stress-test it", repo: "avante", surface: "heartbeat" });
  assert.ok(!beats.some((pick) => pick.name === "grill-me"));
  const chat = pickSkills({ registry, text: "grill the plan and stress-test it", repo: "avante", surface: "chat" });
  assert.ok(chat.some((pick) => pick.name === "grill-me"));
});

test("nothing matching is an empty pick, not a padded one", () => {
  assert.deepEqual(pickSkills({ registry, text: "zzzz qqqq", repo: "avante", surface: "command" }), []);
  assert.equal(skillsLine([]), "skills: none");
  assert.match(whyReport([])[0], /no skill matched/);
});

test("two failures make a skill flaky for a day, with the reason kept", () => {
  const now = Date.parse("2026-12-11T03:00:00Z");
  let state = recordFailure({}, "rust-anything", "cargo build failed: missing target", now);
  assert.equal(isFlaky(state, "rust-anything", now), false, "one failure is not flaky");
  state = recordFailure(state, "rust-anything", "cargo build failed: missing target", now);
  assert.equal(isFlaky(state, "rust-anything", now), true);
  assert.equal(state["rust-anything"].flakyUntil, new Date(now + FLAKY_MS).toISOString());
  assert.match(state["rust-anything"].lastReason, /missing target/);

  const picks = pickSkills({
    registry,
    text: "a Rust and WASM change to the engine crate",
    repo: "avante",
    surface: "heartbeat",
    state,
    now,
  });
  assert.ok(!picks.some((pick) => pick.name === "rust-anything"), "a flaky skill was picked");
  // And it is back after the day passes.
  assert.equal(isFlaky(state, "rust-anything", now + FLAKY_MS + 1), false);
});

test("the skip reason names the rule that stopped it", () => {
  const rust = registry.skills.find((entry) => entry.name === "rust-anything");
  assert.match(skipReason(rust, { repo: "shycodelix-site", surface: "command", state: {} }), /outside its scope/);
  assert.equal(skipReason(rust, { repo: "avante", surface: "command", state: {} }), null);
  // grill-me is chat and command only, so the beat must not run it.
  const grill = registry.skills.find((entry) => entry.name === "grill-me");
  assert.match(skipReason(grill, { repo: "avante", surface: "heartbeat", state: {} }), /not on the heartbeat surface/);
});

test("the integrations registry is valid, and an MCP server is one entry", () => {
  validateIntegrations(integrationDoc);
  const ids = integrationDoc.integrations.map((entry) => entry.id);
  for (const id of ["github", "vercel", "gmail", "calendar", "drive", "sheets"]) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
  const mcp = integrationDoc.integrations.filter((entry) => entry.kind === "mcp");
  assert.ok(mcp.length >= 1);
  for (const entry of mcp) assert.equal(typeof entry.command, "string");
  assert.equal(findIntegration(integrationDoc, "vercel").kind, "bespoke");
  assert.equal(findIntegration(integrationDoc, "nope"), null);
});

test("an env entry is a name, never a value", () => {
  const bad = (env) => ({
    integrations: [{ id: "x", kind: "mcp", command: "npx x", scopes: [], env, actions: [] }],
  });
  assert.throws(() => validateIntegrations(bad(["sk-live-abc123"])), /a NAME in capitals/);
  assert.throws(() => validateIntegrations(bad(["TOKEN=abc"])), /a NAME in capitals/);
  validateIntegrations(bad(["A_VALID_NAME"]));
});

test("the public view carries no value, only a name and a boolean", () => {
  const view = publicView(integrationDoc, { GH_PAT: "a-real-looking-token", GH_DISPATCH_TOKEN: "another", VERCEL_TOKEN: "" });
  const text = JSON.stringify(view);
  assert.ok(!text.includes("a-real-looking-token"), "the token leaked into the public view");
  const github = view.integrations.find((entry) => entry.id === "github");
  assert.equal(github.configured, true);
  assert.deepEqual(github.env, ["GH_PAT", "GH_DISPATCH_TOKEN"]);
  const vercel = view.integrations.find((entry) => entry.id === "vercel");
  assert.equal(vercel.configured, false, "an empty variable is not configured");
  // github needs both names: one of two is not ready.
  assert.equal(isReady(findIntegration(integrationDoc, "github"), { GH_PAT: "x" }), false);
  assert.equal(isReady(findIntegration(integrationDoc, "github"), { GH_PAT: "x", GH_DISPATCH_TOKEN: "y" }), true);
});

test("a reply carries its pick, once, and the two questions answer from the registry", async () => {
  const { skillLine, withSkillLine, parseSkillsCommand, skillsListReply, skillsWhyReply } = await import(
    "../packages/avante-engine-sdk/src/ai-cli.js"
  );
  const picks = pickSkills({ registry, text: "make it smaller, the simplest thing that works", repo: "avante", surface: "chat" });
  assert.equal(skillLine(picks), "skills: ponytail");
  assert.equal(skillLine([]), "skills: none");

  const once = withSkillLine("on it\n\nthe change is two lines.", picks);
  assert.match(once, /^skills: ponytail$/m);
  assert.equal(withSkillLine(once, picks), once, "the pick line is added once");

  assert.deepEqual(parseSkillsCommand("skills: list"), { action: "list" });
  assert.deepEqual(parseSkillsCommand("skills:"), { action: "list" });
  assert.deepEqual(parseSkillsCommand("skills: why"), { action: "why" });
  assert.deepEqual(parseSkillsCommand("/skills"), { action: "list" });
  assert.deepEqual(parseSkillsCommand("/skills why"), { action: "why" });
  assert.equal(parseSkillsCommand("go next"), null);
  assert.deepEqual(parseSkillsCommand("skills: maybe"), { action: "unknown", arg: "maybe" });

  const list = skillsListReply(registry);
  assert.match(list, /^171 skills: 35 mine, 16 absorbed, 87 vendored, 33 built in\./);
  assert.match(list, /ponytail — cheap — avante, shycodelix-site, avanteesports/);
  assert.match(skillsWhyReply(picks), /^ponytail — cheap, score \d+, matched: /);
  assert.match(skillsWhyReply([]), /no skill matched/i);
});

/* R-472: exercise the real Node entry rather than only its exported helper. */
const fixtureSkill = (name, applies_to, overrides = {}) => ({
  name, applies_to, when: "alpha beta gamma", keywords: ["zebra"],
  cost: "cheap", scope: null, repo: "fixture", licence: "MIT", path: "SKILL.md",
  ...overrides,
});
const entryFixture = { skills: [
  fixtureSkill("chat-only", ["chat"]),
  fixtureSkill("command-only", ["command"]),
  fixtureSkill("heartbeat-only", ["heartbeat"]),
] };
function runEntry(t, args) {
  const dir = mkdtempSync(join(tmpdir(), "ava-route-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "skills.json");
  writeFileSync(file, JSON.stringify(entryFixture));
  return spawnSync(process.execPath, ["scripts/skill-route.mjs", "--registry", file, "--json", ...args], { encoding: "utf8" });
}
test("R-472: actual CLI entry controls automatic selection and reported surface", (t) => {
  for (const [entry, surface, conflicting] of [
    ["telegram", "chat", "command"], ["desktop", "chat", "heartbeat"],
    ["cli", "command", "chat"], ["engine", "heartbeat", "chat"],
  ]) {
    const result = runEntry(t, ["--text", "zebra", "--entry", entry, "--surface", conflicting]);
    assert.equal(result.status, 0, result.stderr);
    const out = JSON.parse(result.stdout);
    assert.equal(out.surface, surface, entry);
    assert.deepEqual(out.picks.map(pick => pick.name), [surface + "-only"], entry);
  }
  const plain = runEntry(t, ["--text", "zebra", "--surface", "chat"]);
  assert.equal(plain.status, 0);
  assert.deepEqual(JSON.parse(plain.stdout).picks.map(pick => pick.name), ["chat-only"]);
  const list = runEntry(t, ["--list", "--entry", "desktop"]);
  assert.equal(list.status, 0);
  assert.equal(JSON.parse(list.stdout).entry, "desktop");
  assert.equal(JSON.parse(list.stdout).skills.length, 3);
});
test("R-472: actual CLI rejects unknown, empty and missing entries on pick and list", (t) => {
  for (const mode of [["--text", "zebra"], ["--list"]]) {
    for (const entry of [["--entry", "untrusted"], ["--entry", ""], ["--entry"]]) {
      const result = runEntry(t, [...mode, ...entry]);
      assert.notEqual(result.status, 0, JSON.stringify([mode, entry]));
      assert.match(result.stderr, /unknown skill entry point/i);
      assert.equal(result.stdout, "");
    }
  }
});
test("R-472: automatic router needs a genuine keyword, explicit still bypasses scoring", () => {
  const skill = fixtureSkill("fixture-skill", ["chat"], { keywords: ["xylophone"] });
  const options = { registry: { skills: [skill] }, repo: "avante", surface: "chat", now: 0 };
  assert.deepEqual(scoreSkill(skill, "alpha beta gamma"), { score: 0, hits: [] });
  assert.deepEqual(scoreSkill(skill, "alpha beta gamma xylophone"), { score: 6, hits: ["xylophone", "alpha", "beta", "gamma"] });
  assert.deepEqual(pickSkills({ ...options, text: "alpha beta gamma" }), []);
  assert.deepEqual(pickSkills({ ...options, text: "alpha beta gamma xylophones" }), []);
  assert.deepEqual(pickSkills({ ...options, text: "alpha beta gamma xylophone" }).map(p => p.name), [skill.name]);
  const explicit = pickSkills({ ...options, text: "use the fixture-skill skill" });
  assert.equal(explicit[0].explicit, true);
  assert.equal(explicit[0].name, skill.name);
  assert.deepEqual(pickSkills({ ...options, text: "use the fixture-skill skill", surface: "command" }), []);
  assert.deepEqual(pickSkills({ ...options, text: "use the fixture-skill skill", registry: { skills: [{ ...skill, scope: ["elsewhere"] }] } }), []);
  const state = { [skill.name]: { flakyUntil: new Date(FLAKY_MS).toISOString() } };
  assert.deepEqual(pickSkills({ ...options, text: "use the fixture-skill skill", state }), []);
  assert.deepEqual(pickSkills({ ...options, text: "xylophone", state }), []);
  assert.deepEqual(pickSkills({ ...options, text: "xylophone", limit: 0 }), []);
});
test("R-472: real keyword candidates preserve group exclusivity and cap of two", () => {
  const registry = { skills: [
    fixtureSkill("a", ["chat"], { group: "same" }),
    fixtureSkill("b", ["chat"], { group: "same", cost: "heavy" }),
    fixtureSkill("c", ["chat"]), fixtureSkill("d", ["chat"]),
  ] };
  const options = { registry, text: "zebra", repo: "avante", surface: "chat", now: 0 };
  assert.deepEqual(pickSkills({ ...options, limit: 99 }).map(p => p.name), ["a", "c"]);
  assert.deepEqual(pickSkills({ ...options, limit: 1 }).map(p => p.name), ["a"]);
});

// Frozen rubric: 11 representative intended matches and seven unrelated
// requests. Judge positives by intended inclusion, negatives by zero picks;
// additionally, every automatic pick must have a real keyword hit.
const corpus = [
  ["rust", "a Rust and WASM change to the engine crate: cargo build and wasm-bindgen", "avante", "heartbeat", "rust-anything"],
  ["model", "the lane order and the provider pool", "avante", "command", "karpaty-llm-wiki"],
  ["small", "make it smaller, the simplest thing that works", "avante", "chat", "ponytail"],
  ["design", "a new screen and layout for the site, with spacing and typography detail", "shycodelix-site", "chat", "@design"],
  ["grill", "grill the plan and stress-test it", "avante", "chat", "grill-me"],
  ["test-natural", "for this bug fix, write a test first", "avante", "command", "tdd"],
  ["unslop-natural", "this screen looks AI-made with purple gradients and emoji labels", "shycodelix-site", "chat", "unslop"],
  ["scrape-natural", "read a site at scale and on a schedule, politely within its rules", "avante", "command", "scraping-official"],
  ["assets-natural", "choose free game art and check its licence", "avante", "command", "phaser:game-assets"],
  ["video-natural", "cut a long recording into short useful clips", "avante", "command", "video-use"],
  ["test-explicit-key", "add a regression test for the parser", "avante", "command", "tdd"],
  ["negative-noise", "zzzz qqqq", "avante", "command", null],
  ["negative-lunch", "what time is lunch today?", "avante", "chat", null],
  ["negative-weather", "will it rain tomorrow afternoon?", "avante", "chat", null],
  ["negative-book", "I enjoyed the book and went for a walk", "avante", "chat", null],
  ["negative-general", "the first thing is a change that works", "avante", "command", null],
  ["negative-when", "first read the rules and schedule a visit", "avante", "chat", null],
  ["negative-video", "the recording was long and useful", "avante", "chat", null],
];
for (const [id, text, repo, surface, expected] of corpus) {
  test(`R-472 registry corpus: ${id}`, () => {
    const picks = pickSkills({ registry, text, repo, surface, now: 0 });
    const names = picks.map(pick => pick.name);
    if (expected === null) assert.deepEqual(names, []);
    else if (expected === "@design") assert.equal(names.filter(name => ["frontend-design", "impeccable"].includes(name)).length, 1);
    else assert.ok(names.includes(expected), `expected ${expected}, got ${names.join(", ")}`);
    const haystack = text.toLowerCase().replace(/\s+/g, " ");
    for (const pick of picks) {
      const skill = registry.skills.find(row => row.name === pick.name);
      assert.ok(skill.keywords.some(keyword => keywordHit(haystack, keyword)), `${id}: ${pick.name} has no keyword hit`);
    }
  });
}
