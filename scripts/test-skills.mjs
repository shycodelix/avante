/* ---------------------------------------------------------------------------
   The two registries, and the rule that a pick happens without a human.

   These tests read the real files in `registry/`, so a row that stops matching
   its own keywords fails here instead of at the beat.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import {
  COST_ORDER,
  FLAKY_MS,
  isFlaky,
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
  // 35 user + 16 absorbed + 69 vendored + 33 builtin = 153.
  assert.equal(registry.skills.length, 153);
  const names = registry.skills.map((skill) => skill.name);
  assert.equal(new Set(names).size, 153, "a duplicate skill name");
  // Andy's 35 own skills, 16 absorbed, 69 vendored from four repos, plus built-ins.
  assert.equal(registry.skills.filter((skill) => skill.source === "user").length, 35);
  assert.equal(registry.skills.filter((skill) => skill.source === "absorbed").length, 16);
  assert.equal(registry.skills.filter((skill) => skill.source === "vendored").length, 69);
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
  assert.match(list, /^153 skills: 35 mine, 16 absorbed, 69 vendored, 33 built in\./);
  assert.match(list, /ponytail — cheap — avante, shycodelix-site, clipfarm, avanteesports/);
  assert.match(skillsWhyReply(picks), /^ponytail — cheap, score \d+, matched: /);
  assert.match(skillsWhyReply([]), /no skill matched/i);
});
