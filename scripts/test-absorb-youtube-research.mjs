#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-youtube-research — TubeLabHQ/youtube-research-skills stays whole,
   its 18 skills load in place, /research refuses without data, and all four
   entry points share one list.

   Invariants proved:
   1. No file from vendor/ is copied into Avante's MIT source tree.
   2. Every registered YouTube skill names its repo, licence and path.
   3. Telegram, Desktop OS, CLI and engine loops see the same skill list.
   4. A research command with no data source says so in one line and makes no
      claim; /research reads skill Markdown as-is and calls no paid API.
   --------------------------------------------------------------------------- */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  SKILL_ENTRY_POINTS,
  cliSkillList,
  desktopSkillList,
  engineSkillList,
  pickSkillsForEntryPoint,
  skillListFor,
  telegramSkillList,
  validateRegistry,
  whyReport,
} from "../packages/avante-engine-sdk/src/skills.js";
import {
  SLASH_COMMANDS,
  TELEGRAM_COMMANDS,
  parseResearchCommand,
  parseSlash,
  parseTelegramCommand,
  skillsListReply,
  skillsWhyReply,
} from "../packages/avante-engine-sdk/src/ai-cli.js";
import { desktopSkills } from "../packages/avante-engine-sdk/src/ava-desktop.js";
import { loadSkillMarkdown, readSkillRegistry, runResearchTask } from "../packages/avante-engine-sdk/src/skill-load.js";
import {
  TUBELAB_DATA_ENV,
  YOUTUBE_RESEARCH_REPO,
  researchPromptFor,
  researchUnavailableReply,
  youtubeDataSource,
} from "../packages/avante-engine-sdk/src/youtube-research.js";
import { checkAbsorb, findVendorCopyFaults } from "./check-absorb.mjs";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { telegramSkills } from "./bot-task.mjs";
import { routeSkills } from "./skill-route.mjs";

const registry = readSkillRegistry();
const vendorRegistry = readRegistry();
const youtubeEntry = vendorRegistry.repos.find((entry) => entry.name === "youtube-research-skills");
const youtubeSkills = registry.skills.filter((skill) => skill.repo === YOUTUBE_RESEARCH_REPO);
const cleanEnv = { ...process.env };
for (const key of TUBELAB_DATA_ENV) delete cleanEnv[key];

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

test("the YouTube research repo is vendored whole at its pinned MIT commit", () => {
  assert.ok(youtubeEntry, "youtube-research-skills is in registry/vendor-repos.json");
  assert.equal(vendorRegistry.repos.length, 101);
  assert.equal(youtubeEntry.repo, "https://github.com/TubeLabHQ/youtube-research-skills");
  assert.equal(youtubeEntry.commit, "7ea8d6d5288e139bdf7804ee055f3fce16383779");
  assert.equal(youtubeEntry.licence, "MIT");
  assert.equal(youtubeEntry.folder, "vendor/youtube-research-skills");
  assert.deepEqual(verifyRepo({ root: process.cwd(), entry: youtubeEntry }), []);
  const licence = readFileSync("vendor/youtube-research-skills/LICENSE", "utf8");
  assert.match(licence, /^MIT License/);
  const provenance = readFileSync("vendor/youtube-research-skills/AVANTE-PROVENANCE.md", "utf8");
  for (const value of [youtubeEntry.repo, youtubeEntry.branch, youtubeEntry.commit, youtubeEntry.licence, youtubeEntry.date]) {
    assert.ok(provenance.includes(value), `provenance names ${value}`);
  }
  assert.ok(youtubeEntry.count >= 60);
});

test("invariant: no file from vendor/ is copied into Avante's MIT source tree", () => {
  assert.deepEqual(
    findVendorCopyFaults({ root: process.cwd(), folders: vendorRegistry.repos.map((entry) => entry.folder) }),
    [],
  );
  assert.deepEqual(checkAbsorb(), []);

  const root = mkdtempSync(join(tmpdir(), "avante-youtube-copy-"));
  mkdirSync(join(root, "vendor", "youtube-research-skills", "skills", "niche-finder"), { recursive: true });
  mkdirSync(join(root, "src"), { recursive: true });
  const body = readFileSync("vendor/youtube-research-skills/skills/niche-finder/SKILL.md", "utf8");
  writeFileSync(join(root, "vendor", "youtube-research-skills", "skills", "niche-finder", "SKILL.md"), body);
  const copy = join(root, "src", "niche-finder-SKILL.md");
  writeFileSync(copy, body);
  const faults = findVendorCopyFaults({ root, folders: ["vendor/youtube-research-skills"] });
  assert.equal(faults.length, 1);
  assert.match(faults[0], /src\/niche-finder-SKILL\.md is a copy of vendor\/youtube-research-skills\/skills\/niche-finder\/SKILL\.md/);
  writeFileSync(copy, "Avante's own words\n");
  assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/youtube-research-skills"] }), []);
});

test("property: copying a random YouTube vendor file into source is caught", () => {
  const rng = seeded(171);
  const root = mkdtempSync(join(tmpdir(), "avante-youtube-copy-prop-"));
  mkdirSync(join(root, "vendor", "youtube-research-skills", "skills", "one"), { recursive: true });
  mkdirSync(join(root, "src"), { recursive: true });
  for (let i = 0; i < 20; i += 1) {
    const body = `---\nname: skill-${i}\n---\n${rng()}\n`;
    writeFileSync(join(root, "vendor", "youtube-research-skills", "skills", "one", "SKILL.md"), body);
    const copy = join(root, "src", `copy-${i}.md`);
    writeFileSync(copy, body);
    assert.ok(findVendorCopyFaults({ root, folders: ["vendor/youtube-research-skills"] }).some((fault) => fault.includes(`src/copy-${i}.md`)));
    writeFileSync(copy, `${body}changed`);
    assert.deepEqual(findVendorCopyFaults({ root, folders: ["vendor/youtube-research-skills"] }), []);
  }
});

test("invariant: every registered YouTube skill names its repo, licence and path", () => {
  assert.equal(registry.skills.length, 171);
  assert.equal(youtubeSkills.length, 18);
  assert.equal(registry.skills.filter((skill) => skill.source === "vendored").length, 87);
  const expected = ["audit-channel-risk", "comment-mining", "creator-prospecting", "niche-bending", "niche-finder", "niche-validator", "niche-watchlist", "revenue-maxxing", "reverse-engineer-channel", "reverse-engineer-niche", "roast-channel", "script-breakdown", "sponsor-prospecting", "thumbnail-concepts", "title-formulas", "trend-report", "tubelab-mcp", "video-ideation"];
  assert.deepEqual(youtubeSkills.map((skill) => skill.name).sort(), expected);
  for (const skill of youtubeSkills) {
    assert.equal(skill.source, "vendored");
    assert.equal(skill.repo, YOUTUBE_RESEARCH_REPO);
    assert.equal(skill.licence, "MIT");
    assert.equal(skill.path, `vendor/youtube-research-skills/skills/${skill.name}/SKILL.md`);
    assert.ok(existsSync(skill.path), `${skill.name} exists in vendor/`);
    const onDisk = readFileSync(skill.path, "utf8");
    const { markdown } = loadSkillMarkdown(registry, skill.name);
    assert.equal(markdown, onDisk, `${skill.name} Markdown is read as-is`);
    assert.match(markdown, /^---\n/);
  }
});

test("property: mutating a YouTube skill's repo, licence or path is rejected", () => {
  const rng = seeded(114);
  const fields = ["repo", "licence", "path"];
  for (let i = 0; i < 36; i += 1) {
    const row = youtubeSkills[Math.floor(rng() * youtubeSkills.length)];
    const doc = JSON.parse(JSON.stringify({ skills: [row] }));
    const field = fields[Math.floor(rng() * fields.length)];
    delete doc.skills[0][field];
    assert.throws(() => validateRegistry(doc), new RegExp(`has no ${field}`));
  }
});

test("invariant: all four entry points see the same 171-skill list including YouTube", () => {
  const lists = SKILL_ENTRY_POINTS.map((entryPoint) => skillListFor(registry, entryPoint));
  for (const list of lists) assert.deepEqual(list, lists[0]);
  assert.deepEqual(telegramSkillList(registry), lists[0]);
  assert.deepEqual(desktopSkillList(registry), lists[0]);
  assert.deepEqual(cliSkillList(registry), lists[0]);
  assert.deepEqual(engineSkillList(registry), lists[0]);
  assert.deepEqual(desktopSkills(registry), lists[0]);
  assert.deepEqual(telegramSkills(registry), lists[0]);
  assert.equal(lists[0].length, 171);
  for (const skill of youtubeSkills) assert.ok(lists[0].some((row) => row.name === skill.name), `${skill.name} visible`);
  for (const entry of SKILL_ENTRY_POINTS) {
    const out = spawnSync(process.execPath, ["scripts/skill-route.mjs", "--list", "--entry", entry, "--json"], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(JSON.parse(out.stdout).skills, lists[0]);
  }
});

test("plain words 'find outlier videos in this niche' pick the niche research skill", () => {
  const text = "find outlier videos in this niche";
  for (const entryPoint of SKILL_ENTRY_POINTS) {
    const picks = pickSkillsForEntryPoint({ entryPoint, registry, text, repo: "avante" });
    assert.equal(picks[0]?.name, "reverse-engineer-niche", `${entryPoint} picked ${picks.map((pick) => pick.name).join(", ")}`);
    assert.match(picks[0].why, /outlier videos/);
    assert.equal(routeSkills({ registry, text, repo: "avante", entryPoint })[0].name, "reverse-engineer-niche");
  }
  assert.match(skillsWhyReply([{ name: "reverse-engineer-niche", cost: "cheap", score: 7, why: "outlier videos, find outlier videos, niche" }]), /reverse-engineer-niche — cheap, score 7, matched: outlier videos/);
  assert.match(whyReport(pickSkillsForEntryPoint({ entryPoint: "cli", registry, text, repo: "avante" }))[0], /outlier videos/);
  assert.match(skillsListReply(registry), /reverse-engineer-niche — cheap — any repo — TubeLabHQ\/youtube-research-skills \(MIT\)/);
  assert.match(skillsListReply(registry), /^171 skills: 35 mine, 16 absorbed, 87 vendored, 33 built in\./);
});

test("property: case and spacing variants of the outlier phrase pick the same skill", () => {
  const rng = seeded(77);
  const forms = [
    "find outlier videos in this niche",
    "FIND OUTLIER VIDEOS IN THIS NICHE",
    "find  outlier   videos in this niche",
    "show me outlier videos in this niche",
    "find outlier videos for a niche",
  ];
  for (let i = 0; i < 24; i += 1) {
    const form = forms[Math.floor(rng() * forms.length)];
    const picks = pickSkillsForEntryPoint({ entryPoint: SKILL_ENTRY_POINTS[i % 4], registry, text: form, repo: "avante" });
    assert.equal(picks[0]?.name, "reverse-engineer-niche", form);
  }
});

test("invariant: /research with no data source says so in one line and makes no claim", () => {
  assert.deepEqual(youtubeDataSource({}), { connected: false, source: "tubelab-mcp", envName: null });
  const out = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", "/research fitness niche"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: cleanEnv,
  });
  assert.equal(out.status, 0, out.stderr);
  const parsed = JSON.parse(out.stdout);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.action, "research");
  assert.equal(parsed.target, "fitness niche");
  assert.equal(parsed.skill, "reverse-engineer-niche");
  assert.equal(parsed.repo, YOUTUBE_RESEARCH_REPO);
  assert.equal(parsed.licence, "MIT");
  assert.equal(parsed.path, "vendor/youtube-research-skills/skills/reverse-engineer-niche/SKILL.md");
  assert.equal(parsed.markdown, readFileSync(parsed.path, "utf8"), "the skill Markdown is returned as-is");
  assert.equal(parsed.apiCalled, false);
  assert.equal(parsed.reply.includes("\n"), false, "the refusal is one line");
  assert.match(parsed.reply, /TubeLab MCP/);
  assert.match(parsed.reply, /not connected/);
  assert.match(parsed.reply, /makes no claim/);
  assert.doesNotMatch(parsed.reply, /\d/);
});

test("property: any /research target with no data source gives one line and no claim", () => {
  const rng = seeded(404);
  const targets = ["fitness niche", "@mrbeast", "youtube.com/@somechannel", "title formulas for cooking", "sponsor prospecting", "roast a channel"];
  for (let i = 0; i < 30; i += 1) {
    const target = `${targets[Math.floor(rng() * targets.length)]} ${Math.floor(rng() * 1000)}`;
    const task = runResearchTask({ root: process.cwd(), registry, target, env: {}, entryPoint: SKILL_ENTRY_POINTS[i % 4] });
    assert.equal(task.ok, false);
    assert.equal(task.apiCalled, false);
    assert.equal(task.reply.includes("\n"), false);
    assert.match(task.reply, /not connected/);
    assert.match(task.reply, /makes no claim/);
    assert.equal(task.markdown, readFileSync(task.path, "utf8"));
  }
  for (const key of TUBELAB_DATA_ENV) {
    const task = runResearchTask({ root: process.cwd(), registry, target: "fitness niche", env: { [key]: "present" } });
    assert.equal(task.ok, true);
    assert.equal(task.apiCalled, false);
    assert.equal(task.markdown, readFileSync(task.path, "utf8"));
    assert.ok(task.prompt.includes(task.markdown), "the prompt includes the Markdown unchanged");
  }
});

test("/research picks channel skills for a channel, normalizes spacing and has a known command name", () => {
  assert.deepEqual(parseResearchCommand("/research fitness niche"), { action: "research", target: "fitness niche", missing: false });
  assert.deepEqual(parseResearchCommand("  /RESEARCH   fitness   niche  "), { action: "research", target: "fitness niche", missing: false });
  assert.deepEqual(parseResearchCommand("/research"), { action: "research", target: "", missing: true });
  assert.equal(parseResearchCommand("research fitness"), null);
  assert.equal(parseResearchCommand("go next"), null);
  assert.equal(researchPromptFor("@mrbeast"), "reverse engineer channel @mrbeast");
  assert.equal(researchPromptFor("fitness niche"), "find outlier videos in this niche fitness niche");

  const channel = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", "/research @mrbeast"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: cleanEnv,
  });
  assert.equal(channel.status, 0, channel.stderr);
  const channelParsed = JSON.parse(channel.stdout);
  assert.equal(channelParsed.skill, "reverse-engineer-channel");
  assert.equal(channelParsed.markdown, readFileSync(channelParsed.path, "utf8"));

  const noTarget = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", "/research"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: cleanEnv,
  });
  assert.equal(noTarget.status, 2);
  assert.match(JSON.parse(noTarget.stdout).reply, /^usage: \/research <niche or channel>$/);

  for (const entry of [SLASH_COMMANDS, TELEGRAM_COMMANDS]) {
    assert.ok(entry.some((command) => command.id === "research"), "research is listed");
  }
  assert.equal(parseSlash("/research fitness niche").known, true);
  assert.equal(parseTelegramCommand("/research fitness niche").known, true);

  const rng = seeded(19);
  const quiet = researchUnavailableReply("reverse-engineer-niche", "fitness niche");
  assert.equal(quiet.includes("\n"), false);
  for (let i = 0; i < 20; i += 1) {
    const env = {};
    if (rng() > 0.5) env[`NOT_A_TUBELAB_KEY_${i}`] = "x";
    assert.equal(youtubeDataSource(env).connected, false);
  }
});

test("the YouTube research inventory doc names the repo, all 18 skills and what Ava can do", () => {
  const doc = readFileSync("docs/absorb-youtube-research.md", "utf8");
  assert.match(doc, /TubeLabHQ\/youtube-research-skills/);
  assert.match(doc, /7ea8d6d5288e139bdf7804ee055f3fce16383779/);
  assert.match(doc, /vendor\/youtube-research-skills/);
  for (const skill of youtubeSkills) assert.ok(doc.includes(`\`${skill.name}\``), `doc names ${skill.name}`);
  assert.match(doc, /\/research/);
  assert.match(doc, /\/skills why/);
  assert.match(doc, /find outlier videos in this niche/);
});

function draftCli(value, env = cleanEnv) {
  const body = typeof value === "string" ? value : JSON.stringify(value);
  const result = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", `/research draft ${body}`], {
    cwd: process.cwd(), encoding: "utf8", env,
  });
  assert.ok(result.stdout, result.stderr);
  return { status: result.status, out: JSON.parse(result.stdout) };
}

test("R400 offline creator brief preserves source evidence and does not invent missing criteria or metrics", () => {
  const result = draftCli({
    target: "original mechanical keyboard repairs",
    sources: [{ id: "a", kind: "user-observation", label: "My channel notes", observedOn: "2026-12-20" }],
    criteria: [{ name: "production-effort", score: 4, assessment: "I own the tools", sourceIds: ["a"] }],
    competitors: [{ pattern: "Recorded repair videos", gap: "Try original troubleshooting episodes", sourceIds: ["a"] }],
    identity: { audience: "Beginners", positioning: "Original repair walkthroughs", voice: "Clear", series: ["Fixing old keyboards"] },
    keywords: [{ phrase: "how to fix a switch", type: "question", intent: "informational", sourceIds: ["a"] }],
    production: { draftsPerWeek: 1, assets: [{ id: "keyboard", label: "My keyboard" }], drafts: [{ topic: "Switch troubleshooting", assetIds: ["keyboard"] }] },
    checkpoints: [{ day: 30, condition: "If comments ask for more repairs", nextAction: "Plan a second repair episode" }],
  });
  assert.equal(result.status, 0);
  assert.equal(result.out.ok, true);
  assert.equal(result.out.action, "research-draft");
  assert.equal(result.out.apiCalled, false);
  assert.equal(result.out.modelCalled, false);
  assert.equal(result.out.published, false);
  const brief = result.out.brief;
  assert.equal(brief.target, "original mechanical keyboard repairs");
  assert.equal(brief.criteria.find(c => c.name === "production-effort").score, 4);
  assert.equal(brief.criteria.find(c => c.name === "demand").score, null);
  assert.equal(brief.totalScore, null);
  assert.equal(brief.metrics.find(m => m.kind === "rpm").value, null);
  assert.equal(brief.metrics.find(m => m.kind === "search-volume").value, null);
  assert.equal(brief.sources[0].observedOn, "2026-12-20");
  assert.equal(brief.sources[0].verification, "supplied-not-independently-verified");
  assert.deepEqual(brief.competitors[0].sourceIds, ["a"]);
  assert.equal(brief.identity.status, "proposal");
  assert.equal(brief.keywords[0].type, "question");
  assert.equal(brief.calendar.days.length, 30);
  assert.equal(brief.calendar.days.filter(d => d.draft).length, 1);
  assert.equal(brief.checkpoints[0].status, "conditional");
  assert.equal(brief.eligibility.status, "not-assessed");
  assert.ok(brief.eligibility.references.some(r => r.includes("answer/72851")));
  assert.ok(result.out.skills.some(s => s === "niche-validator"), "existing registered research skill selected");
});

test("R400 Shorts observations keep starts/replays distinct from Engaged views and preserve windows without aggregation", () => {
  const { status, out } = draftCli({
    target: "original short repairs",
    sources: [{ id: "a", kind: "public-url", url: "https://www.youtube.com/watch?v=abc123", observedOn: "2026-12-20" }],
    metrics: [
      { kind: "shorts-public-starts-replays", format: "shorts", value: 120, unit: "count", sourceId: "a", window: { start: "2026-12-01", end: "2026-12-10" } },
      { kind: "shorts-engaged-views", format: "shorts", value: 55, unit: "count", sourceId: "a", window: { start: "2026-12-10", end: "2026-12-20" } },
    ],
  }, { ...cleanEnv, TUBELAB_API_KEY: "fixture-only-never-called" });
  assert.equal(status, 0);
  assert.equal(out.action, "research-draft");
  assert.equal(out.apiCalled, false);
  assert.equal(out.modelCalled, false);
  const [starts, engaged] = ["shorts-public-starts-replays", "shorts-engaged-views"].map(k => out.brief.metrics.find(m => m.kind === k));
  assert.equal(starts.value, 120);
  assert.equal(engaged.value, 55);
  assert.notEqual(starts.definition, engaged.definition);
  assert.notDeepEqual(starts.window, engaged.window);
  assert.equal(out.brief.eligibility.status, "not-assessed");
  assert.ok(out.brief.eligibility.references.some(r => r.includes("answer/10059070")));
});

test("R400 malformed/oversized drafts, invalid source and unknown metric references fail closed", () => {
  for (const input of [
    "{ bad JSON",
    "{" + "x".repeat(17000),
    { target: "test", sources: [{ id: "a", kind: "public-url", url: "file:///etc/passwd", observedOn: "2026-12-20" }] },
    { target: "test", sources: [{ id: "a", kind: "user-observation", label: "note", observedOn: "2026-02-30" }] },
    { target: "test", criteria: [{ name: "demand", score: 5, assessment: "unknown", sourceIds: ["missing"] }] },
    { target: "test", sources: [{ id: "a", kind: "example", label: "hypothetical", observedOn: "2026-12-20" }], criteria: [{ name: "demand", score: 5, assessment: "hypothetical", sourceIds: ["a"] }] },
    { target: "test", metrics: [{ kind: "shorts-engaged-views", format: "longform", value: 5, unit: "count", sourceId: "a", window: { start: "2026-12-01", end: "2026-12-10" } }] },
  ]) {
    const { status, out } = draftCli(input);
    assert.equal(status, 2);
    assert.equal(out.ok, false);
    assert.equal(out.action, "research-draft");
    assert.equal(out.apiCalled, false);
    assert.equal(out.modelCalled, false);
    assert.equal(out.brief, undefined);
    assert.ok(out.reply.length < 500, "bounded refusal without input echo");
  }
});

test("R400 calendar obeys capacity and does not schedule unavailable assets or invent posts", () => {
  const out = draftCli({
    target: "repair originals",
    production: { draftsPerWeek: 1, assets: [{ id: "a", label: "own kit" }], drafts: [
      { topic: "One", assetIds: ["a"] }, { topic: "Two", assetIds: ["a"] }, { topic: "Three", assetIds: ["a"] },
      { topic: "Four", assetIds: ["a"] }, { topic: "Five", assetIds: ["a"] }, { topic: "Unavailable", assetIds: ["missing"] },
    ] },
  }).out;
  assert.equal(out.ok, true);
  assert.equal(out.brief.calendar.days.length, 30);
  assert.equal(out.brief.calendar.days.filter(d => d.draft).length, 4);
  assert.equal(out.brief.calendar.unscheduled.length, 2);
  assert.ok(out.brief.calendar.unscheduled.some(d => d.reason === "missing-assets"));
  for (let week = 0; week < 4; week += 1) assert.ok(out.brief.calendar.days.slice(week * 7, week * 7 + 7).filter(d => d.draft).length <= 1);
  assert.equal(out.brief.calendar.days.slice(28).some(d => d.draft), false);
});

test("R400 bare draft is explicit and existing non-draft parsing is unaffected", () => {
  assert.equal(draftCli("").status, 2);
  assert.deepEqual(parseResearchCommand("/research draft strategy trends"), { action: "research", target: "draft strategy trends", missing: false });
  const legacy = spawnSync(process.execPath, ["scripts/ava-agent.mjs", "--json", "/research draft strategy trends"], {
    cwd: process.cwd(), encoding: "utf8", env: cleanEnv,
  });
  assert.equal(legacy.status, 0, legacy.stderr);
  const result = JSON.parse(legacy.stdout);
  assert.equal(result.action, "research");
  assert.equal(result.target, "draft strategy trends");
  assert.equal(result.apiCalled, false);
  assert.match(result.reply, /not connected/);
  assert.deepEqual(parseResearchCommand("/research fitness niche"), { action: "research", target: "fitness niche", missing: false });
  assert.equal(parseResearchCommand("create a draft"), null);
});

test("R400 a complete supplied rubric can total only its explicit scores; examples do not replace unknown observations", () => {
  const { status, out } = draftCli({
    target: "original repair tutorials",
    sources: [
      { id: "a", kind: "user-observation", label: "own notes", observedOn: "2026-12-20" },
      { id: "b", kind: "example", label: "illustrative only", observedOn: "2026-12-20" },
    ],
    criteria: ["economic-potential", "demand", "competitive-feasibility", "evergreen-interest", "production-effort"].map(name => ({
      name, score: 3, assessment: "User supplied assessment", sourceIds: ["a"],
    })),
    metrics: [{ kind: "rpm", format: "channel", value: 5.5, unit: "USD", sourceId: "b",
      window: { start: "2026-12-01", end: "2026-12-10" } }],
  });
  assert.equal(status, 0);
  assert.equal(out.brief.totalScore, 15);
  assert.equal(out.brief.metrics.find(m => m.kind === "rpm" && m.status === "illustrative-example").value, 5.5);
  assert.equal(out.brief.metrics.find(m => m.kind === "rpm" && m.status === "unknown").value, null);
  assert.equal(out.brief.eligibility.status, "not-assessed");
});

test("R400 invalid metric date ranges, mismatched formats and credentialed citation URLs refuse without echo", () => {
  const source = { id: "s", kind: "public-url", url: "https://www.youtube.com/watch?v=abc123", observedOn: "2026-12-20" };
  const metric = { kind: "shorts-engaged-views", format: "shorts", value: 10, unit: "count", sourceId: "s",
    window: { start: "2026-12-01", end: "2026-12-10" } };
  for (const value of [
    { sources: [source], metrics: [{ ...metric, format: "longform" }] },
    { sources: [source], metrics: [{ ...metric, value: 4111111111111111 }] },
    { sources: [source], metrics: [{ ...metric, window: { start: "2026-12-21", end: "2026-12-22" } }] },
    { sources: [source], metrics: [{ ...metric, window: { start: "2026-12-10", end: "2026-12-01" } }] },
    { sources: [{ ...source, url: "https://user:fixture-pass@example.org/notes" }] },
  ]) {
    const { status, out } = draftCli({ target: "test", ...value });
    assert.equal(status, 2);
    assert.equal(out.action, "research-draft");
    assert.equal(out.ok, false);
    assert.doesNotMatch(JSON.stringify(out), /fixture-pass/);
  }
});

test("R400 encoded token-shaped evidence is scrubbed in structured and plain output", () => {
  const raw = '{"target":"test","sources":[{"id":"a","kind":"user-observation","label":"\\u0073k-abcdefghijklmnop","observedOn":"2026-12-20"}]}';
  const { status, out } = draftCli(raw);
  assert.equal(status, 0);
  assert.equal(out.brief.sources[0].label, "[redacted]");
  assert.doesNotMatch(JSON.stringify(out), /sk-abcdefghijklmnop/);
});
