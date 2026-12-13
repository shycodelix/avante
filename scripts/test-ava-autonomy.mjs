#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-autonomy — the three things that make Ava decide like Buffy.

   1. The authority ladder: every action lands on exactly one rung; a
      reversible repo choice is taken without asking; money, a secret or an
      outward message still asks; an action no rule covers asks and then adds
      its rule.
   2. The knowledge base: a lesson is found before its module is touched, a
      repeat merges, a stale lesson is never used.
   3. Compaction: every open question, every sha and every check result
      survives, and running the fold twice writes the same summary, not two.

   It also prints the numbers Andy asked for, measured on the real thread in
   `qa/transcripts/room07-thread.json` — not estimated.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  RUNGS, classify, decisionLine, decisionCounts, parseDecisions, ruleForGap, rungsFor, withRule,
} from "../packages/avante-engine-sdk/src/authority.js";
import { appendDecision, decide, loadAuthority, onlyAppended, readDecisions } from "./lib/decisions.mjs";
import {
  before, mergeLesson, parseLessons, renderLessons, search, staleAt, staleLesson,
} from "../packages/avante-engine-sdk/src/knowledge.js";
import { compact, checkpointText, factsFrom } from "../packages/avante-engine-sdk/src/compaction.js";

const table = loadAuthority();
const LEDGER = "ROADMAP_LEDGER.md";
const lessons = parseLessons(readFileSync("knowledge/LESSONS.md", "utf8"));
const thread = JSON.parse(readFileSync("qa/transcripts/room07-thread.json", "utf8"));

/** A throwaway repo root with the real ladder and an empty log. */
function sandbox() {
  const root = mkdtempSync(join(tmpdir(), "ava-autonomy-"));
  mkdirSync(join(root, "registry"), { recursive: true });
  copyFileSync("registry/authority.json", join(root, "registry/authority.json"));
  return root;
}

/* ------------------------------------------------------------ 1. ladder --- */

test("a reversible repo choice is taken without asking", () => {
  const alone = [
    { kind: "edit", reversible: true },
    { kind: "patch", reversible: true },
    { kind: "test", reversible: true },
    { kind: "rename", reversible: true },
    { kind: "comment", reversible: true },
    { kind: "retry" },
    { kind: "choose", free: true },
    { kind: "merge", gatePassed: true },
    { kind: "fold" },
    { kind: "refactor", lines: 300, reversible: true },
  ];
  for (const action of alone) {
    const verdict = classify(action, table);
    assert.equal(verdict.rung, "alone", `${action.kind} is decided alone`);
    assert.equal(verdict.tells, false, `${action.kind} is not announced afterwards`);
    assert.equal(verdict.gap, false, `${action.kind} matches a rule`);
  }
  // and the line it leaves says the same, one line, with an undo
  const line = decisionLine({ rule: "repo-small", rung: "alone", action: "edit", chose: "fixed the test name", why: "the old name was wrong", undo: "git revert 1234567" }, new Date("2026-12-13T22:00:00Z"));
  assert.equal(line.split("\n").length, 1);
  assert.match(line, /^2026-12-13T22:00:00Z · rule=repo-small · rung=alone · action=edit/);
  assert.match(line, /undo=git revert 1234567$/);
});

test("a spend, a secret or an outward message still asks", () => {
  const ask = [
    { kind: "spend", amount: 5 },
    { kind: "secret" },
    { kind: "delete", owns: false },
    { kind: "push", owns: false },
    { kind: "deploy", owns: false },
    { kind: "message" },
    { kind: "email" },
    { kind: "issue" },
    { kind: "telegram" },
  ];
  for (const action of ask) {
    const verdict = classify(action, table);
    assert.equal(verdict.rung, "ask", `${action.kind} asks first`);
    assert.equal(verdict.tells, true, `${action.kind} is reported afterwards either way`);
  }
  // a refactor over 300 lines and a plan change are decided, then told
  assert.equal(classify({ kind: "refactor", lines: 301, reversible: true }, table).rung, "tell");
  assert.equal(classify({ kind: "plan-change" }, table).rung, "tell");
  assert.equal(classify({ kind: "deploy", owns: true }, table).rung, "tell");
  // the ladder is total: every action, known or not, lands on exactly one rung
  const corpus = [
    ...table.rules.flatMap((rule) => rule.when.kind.map((kind) => ({ kind, reversible: true, free: true, owns: true, gatePassed: true, lines: 10 }))),
    { kind: "paint-the-room" },
    { kind: "" },
    {},
    { kind: "edit", reversible: false },
  ];
  for (const action of corpus) {
    const rungs = rungsFor(action, table);
    assert.equal(rungs.length, 1, `one rung for ${JSON.stringify(action)}`);
    assert.ok(RUNGS.includes(classify(action, table).rung), "the rung exists");
  }
});

test("a decision that matches no rule asks and then writes the rule", () => {
  const root = sandbox();
  const first = decide({ kind: "paint-the-room" }, {
    root, at: new Date("2026-12-13T23:00:00Z"), chose: "asked Andy which colour", why: "", undo: "nothing changed",
  });
  assert.equal(first.verdict.rung, "ask");
  assert.equal(first.verdict.gap, true, "an uncovered action is a gap");
  const log1 = readDecisions(root);
  assert.equal(log1.length, 2, "one line for the ask, one for the rule it wrote");
  assert.match(log1[0].rule, /^no-rule$/);
  assert.match(log1[1].chose, /wrote the rule/);
  const grown = JSON.parse(readFileSync(join(root, "registry/authority.json"), "utf8"));
  const added = grown.rules.find((rule) => rule.id === "gap-paint-the-room");
  assert.ok(added, "the gap rule is in the table");
  assert.equal(added.rung, "ask");

  // the next one of its kind is decided by the rule, with no gap and no new rule
  const before = readFileSync(join(root, "registry/authority.json"), "utf8");
  const second = decide({ kind: "paint-the-room" }, {
    root, at: new Date("2026-12-13T23:05:00Z"), chose: "asked again, now with a rule", why: "", undo: "nothing changed",
  });
  assert.equal(second.verdict.gap, false);
  assert.equal(second.verdict.rule, "gap-paint-the-room");
  assert.equal(readFileSync(join(root, "registry/authority.json"), "utf8"), before, "no second copy of the rule");
  assert.equal(readDecisions(root).length, 3, "one more line, nothing rewritten");
});

test("the log only appends, and never holds two decisions on one line", () => {
  const root = sandbox();
  appendDecision({ rule: "repo-small", rung: "alone", action: "edit", chose: "a", why: "b", undo: "c" }, { root, at: new Date("2026-12-13T23:10:00Z") });
  const first = readFileSync(join(root, "docs/decisions.log"), "utf8");
  appendDecision({ rule: "money", rung: "ask", action: "spend", chose: "d", why: "e", undo: "f" }, { root, at: new Date("2026-12-13T23:11:00Z") });
  const second = readFileSync(join(root, "docs/decisions.log"), "utf8");
  assert.ok(onlyAppended(first, second), "the second write starts with the first");
  const records = parseDecisions(second);
  assert.equal(records.length, 2);
  assert.equal(records[1].rung, "ask");
  assert.deepEqual(decisionCounts(records), { alone: 1, tell: 0, ask: 1, gap: 0 });
  // a chosen word with a newline in it is flattened, so one decision stays one line
  const flat = appendDecision({ rule: "x", rung: "alone", action: "e", chose: "a\nb", why: "c", undo: "d" }, { root });
  assert.equal(flat.split("\n").length, 1);
  assert.match(flat, /chose=a b/);
  assert.throws(() => decisionLine({ rule: "x", rung: "alone", action: "e", chose: "", why: "c", undo: "d" }), /needs a chose/);
});

/* --------------------------------------------------------- 2. knowledge --- */

test("a lesson is found before the module is touched, and a stale one is not used", () => {
  const found = before(lessons, "components/room07/Room07.js");
  assert.equal(found.length, 2, "two live lessons for the room");
  assert.deepEqual(found.map((entry) => entry.id).sort(), ["k-0001", "k-0002"]);
  for (const entry of found) {
    assert.ok(entry.proof && entry.check, `${entry.id} names a check and a proof`);
  }
  assert.equal(before(lessons, "scripts/test-room07-skills.mjs")[0].id, "k-0003");
  assert.equal(before(lessons, "components/room07").length, 2, "a folder covers its files");
  assert.equal(before(lessons, "components/desktop/AppBody.js").length, 0, "nothing invented for a module with no lesson");

  const staled = staleLesson(lessons, "k-0001", "f2d4bb8f");
  assert.equal(staleAt(staled.find((entry) => entry.id === "k-0001")).commit, "f2d4bb8f");
  assert.equal(before(staled, "components/room07/Room07.js").length, 1, "a stale lesson is not read before the module");
  assert.equal(search(staled, "stopPropagation").length, 0, "a stale lesson is not found by search either");
  assert.equal(search(lessons, "stopPropagation").length, 1);

  // a repeat merges, it does not append
  const merged = mergeLesson(lessons, { module: "components/room07/Room07.js", trap: "React runs its capture and its bubble listeners on the same root, so calling stopPropagation in onKeyDownCapture also stops onKeyDown: the key that was meant to be protected does nothing at all.", check: "node scripts/workbench-browser.mjs", proof: "9999999" });
  assert.equal(merged.merged, true);
  assert.equal(merged.id, "k-0001");
  assert.equal(merged.entries.length, lessons.length, "no new block");
  assert.equal(merged.entries.find((entry) => entry.id === "k-0001").proof, "9999999", "the newer proof is kept");
  assert.equal(renderLessons(lessons), renderLessons(mergeLesson(lessons, lessons[0]).entries), "a no-op merge writes the same file");
  assert.throws(() => mergeLesson(lessons, { module: "x", trap: "y", proof: "" }), /needs a module, a trap and a proof/);
});

/* -------------------------------------------------------- 3. compaction --- */

const pendingAndy = "open question: the card move waits on Andy's yes — nothing else in this pass does";

function plantedState() {
  return {
    system: "You are Ava.",
    turns: [
      { role: "user", text: `turn 1: ${pendingAndy}` },
      { role: "assistant", text: "turn 2: decided to keep one deployment. landed f2d4bb8f and 8a91ffc after the gate." },
      { role: "user", text: "turn 3: check: npm test 456 tests, 455 pass, 0 fail; eslint 0." },
      { role: "assistant", text: "turn 4: open question: is 390x844 enough for the demo?" },
      { role: "user", text: `turn 5: ${pendingAndy}` },
      { role: "assistant", text: "turn 6: ordinary chatter with nothing to keep." },
      { role: "user", text: "turn 7: ordinary chatter again." },
      { role: "assistant", text: "turn 8: the tail, kept word for word." },
    ],
    checkpoints: [],
    memory: "owner: Andrew",
    ledger: "shycodelix-site f2d4bb8f",
  };
}

test("compaction keeps every open question, every sha and every check result", () => {
  const state = plantedState();
  const folded = compact(state, { keep: 2 });
  const text = checkpointText(folded);
  const facts = factsFrom(state.turns.slice(0, -2));

  const must = [
    pendingAndy,
    "decided to keep one deployment",
    "456 tests, 455 pass, 0 fail",
    "f2d4bb8f",
    "8a91ffc",
    "is 390x844 enough for the demo?",
  ];
  for (const line of must) assert.ok(text.includes(line), `the checkpoint keeps: ${line}`);
  assert.equal(text.split(pendingAndy).length - 1, 1, "the pending question is written once, though it was said twice");
  assert.equal(facts.open.filter((line) => line.includes("card move")).length, 1, "the same ask twice is one fact");
  assert.ok(folded.turns.length === 2, "only the tail is kept as turns");
  assert.equal(folded.turns[1].text, "turn 8: the tail, kept word for word.");
  assert.ok(text.includes("memory: owner: Andrew") && text.includes("ledger: shycodelix-site f2d4bb8f"));
});

test("compaction run twice writes the same summary, not two", () => {
  const once = compact(plantedState(), { keep: 2 });
  const twice = compact(once, { keep: 2 });
  assert.equal(twice.checkpoints.length, 1, "the second run writes no second checkpoint");
  assert.equal(checkpointText(twice), checkpointText(once), "the summary is byte for byte the same");
  assert.equal(twice, once, "and the state is the same object, untouched");
  // determinism: two independent folds of the same input agree
  assert.equal(checkpointText(compact(plantedState(), { keep: 2 })), checkpointText(once));

  // a fold of new turns appends, and the old summary is never rewritten
  const grown = compact({ ...once, turns: [...once.turns, { role: "user", text: "turn 9: open question: who signs the licence?" }, { role: "assistant", text: "turn 10: noted." }] }, { keep: 1 });
  assert.equal(grown.checkpoints.length, 2);
  assert.equal(grown.checkpoints[0].text, once.checkpoints[0].text, "the first summary carried forward verbatim");
  assert.ok(checkpointText(grown).includes("who signs the licence?"));
});

/* -------------------------------------------------------------- numbers --- */

test("the numbers, measured on the real thread", () => {
  // No chat transcript is stored in either repo, so the real one is this
  // chat's thread, saved word for word in qa/transcripts/.
  const raw = Buffer.byteLength(thread.turns.map((turn) => turn.text).join("\n"), "utf8");
  const state = { system: "", turns: thread.turns, checkpoints: [], memory: "", ledger: "" };
  const folded = compact(state, { keep: 1 });
  const after = Buffer.byteLength(
    [...folded.turns.map((turn) => turn.text), checkpointText(folded)].join("\n"),
    "utf8",
  );
  const facts = factsFrom(thread.turns.slice(0, -1));
  const asks = thread.turns.flatMap((turn) => String(turn.text).split("\n")).filter((line) => /\?/.test(line)).length;
  const kept = [facts.open, facts.decisions, facts.checks, facts.commits].flat();
  console.log(`compaction on qa/transcripts/room07-thread.json (${thread.turns.length} real turns, keep 1): ${raw} bytes -> ${after} bytes (${(100 * after / raw).toFixed(1)}%), ${facts.open.length} open questions, ${facts.decisions.length} decisions, ${facts.checks.length} check lines, ${facts.commits.length} commit ids kept; ${asks} question marks in the raw thread`);
  assert.ok(after < raw, "the fold is smaller than the thread it folded");
  assert.ok(kept.length > 0, "the fold kept facts");
  for (const line of kept) assert.ok(checkpointText(folded).includes(line), `the real thread's fact survived: ${line.slice(0, 60)}`);
  assert.equal(checkpointText(folded), checkpointText(compact(folded, { keep: 1 })), "twice on the real thread is the same summary");
});
