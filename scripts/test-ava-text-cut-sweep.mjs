#!/usr/bin/env node
/* R-434: finish the safe text-cut sweep with the shared cutTextAt helper.
   Every remaining real user or AI text cut keeps an emoji whole at its cap. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sourceNote } from "../packages/avante-engine-sdk/src/absorb-url.js";
import { chunkMarkdown } from "../packages/avante-engine-sdk/src/ava-index.js";
import { learnedSkillFromTask, searchSessions } from "../packages/avante-engine-sdk/src/ava-learning.js";
import { planEditorAction } from "../packages/avante-engine-sdk/src/editor-tools.js";
import { addFeed } from "../packages/avante-engine-sdk/src/feeds.js";
import { addHighScore } from "../packages/avante-engine-sdk/src/game-studio.js";
import { goalLine } from "../packages/avante-engine-sdk/src/handoff.js";
import { recordLesson } from "../packages/avante-engine-sdk/src/lessons.js";
import { extractIdeas } from "../packages/avante-engine-sdk/src/night-runner.js";
import { ocrImage } from "../packages/avante-engine-sdk/src/ocr.js";
import { ogCardModel, renderOgSvg } from "../packages/avante-engine-sdk/src/og-cards.js";
import { toolCallView } from "../packages/avante-engine-sdk/src/panel.js";
import { rea } from "../packages/avante-engine-sdk/src/plugins/rea.js";
import { rulesForStatus } from "../packages/avante-engine-sdk/src/rules-file.js";
import { proposalDraft, queueImprovement } from "../packages/avante-engine-sdk/src/self-improve.js";
import { recordFailure } from "../packages/avante-engine-sdk/src/skills.js";
import { intentLine } from "../packages/avante-engine-sdk/src/telegram-turn.js";
import { addWatcher } from "../packages/avante-engine-sdk/src/watchers.js";
import { buildWorkspotPlan, parseWorkspotPlan } from "../packages/avante-engine-sdk/src/workspots.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const loneSurrogate = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const noLone = (value, label) => assert.doesNotMatch(String(value), loneSurrogate, label);

test("R-434 absorb-url, ava-index and ava-learning keep cut text whole", () => {
  const note = sourceNote({ url: "https://example.com", text: `${"a".repeat(3999)}😀tail` });
  assert.equal(note.text, "a".repeat(3999));
  noLone(note.text, "sourceNote");

  const chunks = chunkMarkdown(`${"a".repeat(58)}😀x`);
  assert.equal(chunks[0].title, `${"a".repeat(58)}…`);
  noLone(chunks[0].title, "chunk title");

  const found = searchSessions(
    [{ chat: "c", turns: [{ day: "2026-12-24", who: "user", text: `alpha ${"s".repeat(393)}😀tail` }] }],
    "alpha",
  );
  assert.equal(found[0].text, `alpha ${"s".repeat(393)}`);
  noLone(found[0].text, "searchSessions");

  const skill = learnedSkillFromTask({ task: { goal: `${"g".repeat(159)}😀tail` }, outcome: "ok", day: "2026-12-24" });
  assert.equal(skill.description, "g".repeat(159));
  noLone(skill.description, "description");
  const when = learnedSkillFromTask({ task: { goal: `${"w".repeat(119)}😀tail` }, outcome: "ok", day: "2026-12-24" });
  assert.equal(when.when, `Use when a task looks like: ${"w".repeat(119)}`);
  noLone(when.when, "when");
  const done = learnedSkillFromTask({ task: { goal: "Task" }, outcome: `${"r".repeat(599)}😀tail`, day: "2026-12-24" });
  assert.ok(done.body.includes(`- ${"r".repeat(599)}`));
  noLone(done.body, "body result");
});

test("R-434 editor-tools, feeds and game-studio keep cut args and names whole", () => {
  const table = JSON.parse(read("registry", "authority.json"));
  const content = `${"c".repeat(31)}😀tail`;
  const plan = planEditorAction("editor.writeFile", { path: "scripts/x.js", content }, { table });
  assert.equal(plan.ok, true);
  assert.match(plan.summary, new RegExp(`content=${"c".repeat(31)}…`));
  noLone(plan.summary, "editor summary");

  const added = addFeed("", { text: `${"a".repeat(7999)}😀tail`, licence: `${"l".repeat(79)}😀tail` }, { day: "2026-12-24" });
  assert.equal(added.feed.text, "a".repeat(7999));
  assert.equal(added.feed.licence, "l".repeat(79));
  noLone(added.feed.text, "feed text");
  noLone(added.feed.licence, "feed licence");

  const project = addHighScore({ scores: [] }, { name: `${"p".repeat(23)}😀tail`, score: 10, at: 1 });
  assert.equal(project.scores[0].name, "p".repeat(23));
  noLone(project.scores[0].name, "high score name");
});

test("R-434 handoff, lessons, night-runner and workspots keep cut text whole", () => {
  assert.equal(goalLine(`## Goal\n${"g".repeat(119)}😀tail`), "g".repeat(119));
  noLone(goalLine(`## Goal\n${"g".repeat(119)}😀tail`), "goalLine");

  const lesson = recordLesson("", {
    task: `${"t".repeat(238)}😀tail`,
    asked: "ask",
    learned: "did it",
    day: "2026-12-24",
  });
  assert.equal(lesson.lesson.task, `${"t".repeat(238)}…`);
  noLone(lesson.lesson.task, "lesson task");

  const ideas = extractIdeas({ files: [{ path: "notes.md", text: `- idea: ${"i".repeat(238)}😀tail` }] });
  assert.equal(ideas[0].text, `${"i".repeat(238)}…`);
  noLone(ideas[0].text, "idea text");

  const plan = buildWorkspotPlan({
    goal: `${"w".repeat(398)}😀tail`,
    pieces: [{ title: "one", workspot: "w", where: "x" }],
    created: "2026-12-24",
  });
  const parsed = parseWorkspotPlan(plan);
  assert.equal(parsed.goal, `${"w".repeat(398)}…`);
  noLone(parsed.goal, "workspot goal");
});

test("R-434 ocr, og-cards, panel, rea and rules keep cut output whole", () => {
  const errText = `${"e".repeat(159)}😀tail`;
  const thrown = ocrImage({ path: "x.png", spawn: () => { throw new Error(errText); } });
  assert.equal(thrown.line, `OCR failed: ${"e".repeat(159)}`);
  noLone(thrown.line, "ocr throw");
  const failed = ocrImage({ path: "x.png", spawn: () => ({ error: new Error(errText), status: 1, stderr: "" }) });
  assert.equal(failed.line, `OCR failed: ${"e".repeat(159)}`);
  noLone(failed.line, "ocr error");
  const exited = ocrImage({ path: "x.png", spawn: () => ({ status: 2, stderr: errText }) });
  assert.equal(exited.line, `OCR failed: ${"e".repeat(159)}`);
  noLone(exited.line, "ocr stderr");

  const model = ogCardModel({
    title: "T",
    subtitle: `${"s".repeat(179)}😀tail`,
    kicker: `${"k".repeat(79)}😀tail`,
    site: `${"w".repeat(79)}😀tail`,
  });
  assert.equal(model.subtitle, "s".repeat(179));
  assert.equal(model.kicker, "k".repeat(79));
  assert.equal(model.site, "w".repeat(79));
  noLone(model.subtitle, "og subtitle");
  noLone(model.kicker, "og kicker");
  noLone(model.site, "og site");
  const svg = renderOgSvg({ title: `${"t".repeat(69)}😀tail`, subtitle: `${"u".repeat(99)}😀tail` });
  assert.ok(svg.includes(`${"t".repeat(69)}</text>`));
  assert.ok(svg.includes(`${"u".repeat(99)}</text>`));
  noLone(svg, "og svg");

  const call = {
    id: "1",
    name: "tool",
    args: { a: `${"z".repeat(230)}😀tail` },
    startedAt: 0,
    endedAt: 1,
    status: "done",
    mode: "suggest",
    result: `${"r".repeat(399)}😀tail`,
  };
  const view = toolCallView(call, 1);
  assert.equal(view.resultText, "r".repeat(399));
  noLone(view.resultText, "panel result");
  noLone(view.argsText, "panel args");

  const tape = rea.create({ maxChars: 40 });
  tape.trace({ reasoning: `${"r".repeat(39)}😀tail` });
  assert.equal(tape.view(), "r".repeat(39));
  noLone(tape.view(), "rea trace");
  assert.equal(rulesForStatus(`${"r".repeat(39)}😀tail`, { cap: 40 }), "r".repeat(39));
  noLone(rulesForStatus(`${"r".repeat(39)}😀tail`, { cap: 40 }), "rules status");
});

test("R-434 self-improve, skills, telegram, watchers and internal helpers keep cuts whole", () => {
  const queued = queueImprovement("", {
    title: `${"t".repeat(159)}😀tail`,
    reason: `${"r".repeat(239)}😀tail`,
    rule: `${"u".repeat(199)}😀tail`,
    kind: "docs",
  });
  assert.equal(queued.improvement.title, "t".repeat(159));
  assert.equal(queued.improvement.reason, "r".repeat(239));
  assert.equal(queued.improvement.rule, "u".repeat(199));
  noLone(queued.improvement.title, "improvement title");
  noLone(queued.improvement.reason, "improvement reason");
  noLone(queued.improvement.rule, "improvement rule");

  const draft = proposalDraft({
    title: `${"d".repeat(118)}😀tail`,
    reason: `${"e".repeat(238)}😀tail`,
    what: `${"f".repeat(238)}😀tail`,
    kind: "docs",
  });
  assert.doesNotMatch(JSON.stringify(draft), loneSurrogate, "proposal draft");

  const state = recordFailure({}, "skill", `${"f".repeat(299)}😀tail`, 0);
  assert.equal(state.skill.lastReason, "f".repeat(299));
  noLone(state.skill.lastReason, "skill lastReason");

  const line = intentLine("run", { command: `${"c".repeat(79)}😀tail` });
  assert.equal(line, `running ${"c".repeat(79)}`);
  noLone(line, "intentLine");

  const added = addWatcher("", {
    kind: "schedule",
    spec: "*/30 * * * *",
    prompt: `${"p".repeat(59)}😀tail`,
    now: Date.parse("2026-12-24T00:00:00Z"),
  });
  const watcher = JSON.parse(added.text.trim().split("\n").at(-1));
  assert.equal(watcher.label, "p".repeat(59));
  noLone(watcher.label, "watcher label");

  const fccSource = read("packages", "avante-engine-sdk", "src", "fcc.js");
  assert.match(fccSource, /cutTextAt\(String\(raw\)\.replace/);
  assert.doesNotMatch(fccSource, /\.slice\(0, 180\)/);
  const botSource = read("packages", "avante-engine-sdk", "src", "telegram-bot.js");
  assert.match(botSource, /return cutTextAt\(text, 120\);/);
  assert.doesNotMatch(botSource, /return text\.slice\(0, 120\);/);
  const turnSource = read("packages", "avante-engine-sdk", "src", "telegram-turn.js");
  assert.match(turnSource, /cutTextAt\(String\(result\.answer\), 120\)/);
  assert.doesNotMatch(turnSource, /String\(result\.answer\)\.slice\(0, 120\)/);
});
