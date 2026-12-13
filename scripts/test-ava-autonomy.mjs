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
import {
  NOTE_CAP, NOTE_OPEN, buildIndex, forgetIds, liveFacts, noteList, notesForStatus, passages, promptBlock, queryIndex, readJournal, saveFact, searchMemory,
} from "../packages/avante-engine-sdk/src/recall.js";
import { createPluginHost } from "../packages/avante-engine-sdk/src/plugins/index.js";
import { collect } from "./bot-status.mjs";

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

/* ---------------------------------------------------- 4. memory that lasts --- */

/** A tiny seeded generator, so a property test is random and still repeatable. */
function dice(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state, 1103515245) + 12345) >>> 0) / 4294967296);
}

const WORDS = "licence card move deploy waits fold keeps open question sha check ledger row ladder rung lesson trap stale module gate motion engine budget wasm room pixel Andy Batangas Manila cargo build token secret repo commit".split(" ");

function sentence(random) {
  const count = 4 + Math.floor(random() * 8);
  const parts = [];
  for (let i = 0; i < count; i += 1) parts.push(WORDS[Math.floor(random() * WORDS.length)]);
  return parts.join(" ");
}

test("a saved fact reads back byte-identical, and saving it twice does not duplicate the note list", () => {
  // Words as given: leading and trailing spaces, a tab, and text that is not ASCII.
  const odd = "  Licence: MIT.\tCafé ± 3 · 中文 and an em dash — kept.  ";
  const first = saveFact("", { text: odd, who: "andy", day: "2026-12-13" });
  assert.equal(first.created, true);
  const stored = readJournal(first.text).facts.find((fact) => fact.id === first.id);
  assert.equal(stored.text, odd, "the fact reads back byte for byte");
  assert.equal(stored.who, "andy");
  assert.equal(stored.day, "2026-12-13");

  // The same words again is the same fact: no second line, no second note.
  const twice = saveFact(first.text, { text: odd, who: "buffy", day: "2026-12-14" });
  assert.equal(twice.created, false);
  assert.equal(twice.id, first.id);
  assert.equal(twice.text, first.text, "saving it again writes nothing");
  assert.deepEqual(noteList(twice.text), [odd], "the note list holds it once");

  // A property: 200 random facts, each read back whole, each noted once.
  const random = dice(20261213);
  let journal = "";
  const saved = [];
  for (let i = 0; i < 200; i += 1) {
    const text = `fact ${i}: ${sentence(random)}`;
    const out = saveFact(journal, { text, who: i % 2 ? "andy" : "buffy", day: `2026-12-${String(1 + (i % 13)).padStart(2, "0")}` });
    assert.equal(out.created, true);
    journal = out.text;
    saved.push(text);
  }
  const notes = noteList(journal);
  assert.equal(notes.length, saved.length, "every distinct fact is one note");
  for (const text of saved) assert.ok(notes.includes(text), `the note list holds exactly: ${text.slice(0, 30)}`);
  assert.equal(new Set(notes).size, notes.length, "no note twice");
  assert.equal(liveFacts(journal).length, saved.length);
  // Saving all 200 again adds nothing at all.
  let again = journal;
  for (const text of saved) again = saveFact(again, { text }).text;
  assert.equal(again, journal, "no second copy of any fact");

  // One fact is one line, so a fact with a break is refused, not folded.
  assert.throws(() => saveFact("", { text: "a\nb" }), /one line/);
  assert.throws(() => saveFact("", { text: "   " }), /needs words/);
  assert.throws(() => saveFact(journal, { text: "new", replaces: "f-9999" }), /no fact f-9999/);
});

test("a forget is total: search finds nothing and the note list holds nothing", () => {
  const files = {
    "memory/rules.md": "The licence is signed only after the card move clears, and the deploy waits for it.\n\nA second passage about the ladder and its three rungs, which is long enough to index.",
    "memory/andy.md": "Andy works from Batangas and Makati, and his timezone is Asia/Manila.",
  };
  let journal = saveFact("", { text: "The deploy waits until the card move clears, because the licence is not signed yet.", who: "andy", day: "2026-12-01" }).text;
  journal = saveFact(journal, { text: "Andy works from Batangas and Makati, and his timezone is Asia/Manila.", who: "andy", day: "2026-12-07" }).text;
  const before = searchMemory(journal, files, "when can the deploy ship", { limit: 5 });
  const factHit = before.find((hit) => hit.kind === "fact");
  assert.ok(factHit, "the fact is found before the forget");
  const passageHit = searchMemory(journal, files, "three rungs of the ladder", { limit: 5 }).find((hit) => hit.kind === "passage");
  assert.ok(passageHit, "the passage is found before the forget");

  const out = forgetIds(journal, [factHit.id, passageHit.id]);
  assert.equal(out.count, 2, "the count says how many were forgotten");
  journal = out.text;
  assert.equal(readJournal(journal).gone.has(factHit.id), true);

  // The proof: the same query, after the forget, returns neither.
  for (const query of ["when can the deploy ship", "deploy", "card move", "three rungs of the ladder"]) {
    const hits = searchMemory(journal, files, query, { limit: 8 });
    assert.equal(hits.some((hit) => hit.id === factHit.id), false, `no fact for "${query}"`);
    assert.equal(hits.some((hit) => hit.id === passageHit.id), false, `no passage for "${query}"`);
  }
  // And the note list no longer holds it.
  assert.equal(noteList(journal).some((line) => line.includes("card move clears")), false);
  // A second forget of the same ids forgets nothing and writes nothing.
  const twice = forgetIds(journal, [factHit.id]);
  assert.equal(twice.count, 0);
  assert.equal(twice.text, journal, "a second forget writes no line");
  // Only those ids went: the other fact is still live and still found.
  assert.equal(liveFacts(journal).length, 1);
  assert.ok(searchMemory(journal, files, "where does andy work", { limit: 3 }).some((hit) => hit.text.includes("Batangas")));
  assert.throws(() => forgetIds(journal, ["f-9999"]), /no fact or passage f-9999/);
});

test("the note list is stable: twice the same bytes, and the order is not the file's order", () => {
  let journal = "";
  const facts = [
    { text: "The oldest fact about the card move.", day: "2026-11-01" },
    { text: "A middle fact about the ledger row.", day: "2026-12-01" },
    { text: "A newer fact about the engine budget.", day: "2026-12-10" },
  ];
  for (const fact of facts) journal = saveFact(journal, { ...fact, who: "buffy" }).text;
  const once = noteList(journal);
  assert.deepEqual(once, [facts[0].text, facts[1].text, facts[2].text], "oldest first");
  assert.deepEqual(noteList(journal), once, "built twice, the same bytes");

  // The order is (day, id), not the order of the journal's lines.
  const lines = journal.trimEnd().split("\n");
  const shuffled = `${[...lines].reverse().join("\n")}\n`;
  assert.deepEqual(noteList(shuffled), once, "the file's line order does not matter");
  const rotated = `${[...lines.slice(1), lines[0]].join("\n")}\n`;
  assert.deepEqual(noteList(rotated), once);

  // A replaced fact leaves the notes but keeps its line in the journal.
  const replaced = saveFact(journal, { text: "The card move cleared; the licence is signed.", day: "2026-12-13", who: "andy", replaces: readJournal(journal).facts[0].id });
  assert.equal(replaced.created, true);
  const notes = noteList(replaced.text);
  assert.equal(notes.includes(facts[0].text), false, "the older fact is not read again");
  assert.ok(replaced.text.includes(JSON.stringify(facts[0].text).slice(1, -1)), "its line stays in the journal");
  assert.equal(notes[notes.length - 1], "The card move cleared; the licence is signed.", "the newer fact is in its day's place");
  assert.equal(new Set(notes).size, notes.length);

  // A property: 50 random journals, one note per distinct fact, in day order.
  const random = dice(424242);
  let seeded = "";
  for (let i = 0; i < 50; i += 1) {
    seeded = saveFact(seeded, { text: `note ${i}: ${sentence(random)}`, day: `2026-12-${String(1 + (i % 13)).padStart(2, "0")}`, who: "buffy" }).text;
  }
  const first = noteList(seeded);
  assert.equal(first.length, 50);
  const days = liveFacts(seeded).map((fact) => fact.day).sort();
  const inOrder = [...liveFacts(seeded)].sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id, "en", { numeric: true })).map((fact) => fact.text);
  assert.deepEqual(first, inOrder);
  assert.equal(days.length, 50);
  assert.deepEqual(noteList(seeded), first);
});

test("a fact is found by meaning, not only by its words: 20 questions", () => {
  const fixture = JSON.parse(readFileSync("qa/recall/questions.json", "utf8"));
  let journal = "";
  for (const fact of fixture.facts) journal = saveFact(journal, { text: fact.text, who: fact.who, day: fact.day }).text;
  let hit = 0;
  let top = 0;
  const misses = [];
  for (const question of fixture.questions) {
    const hits = searchMemory(journal, {}, question.q, { limit: 3 });
    const at = hits.findIndex((found) => found.text.includes(question.want));
    if (at >= 0) {
      hit += 1;
      if (at === 0) top += 1;
    } else {
      misses.push(question.q);
    }
  }
  console.log(`memory search on qa/recall/questions.json: ${hit} of ${fixture.questions.length} questions answered in the top 3 (${top} at rank 1), ${fixture.facts.length} facts, no network, no key`);
  assert.ok(hit >= 15, `at least 15 of 20 by meaning, measured ${hit}`);
  if (misses.length) console.log(`  missed: ${misses.join(" | ")}`);
});

test("search answers in under a millisecond at 1 000 facts and 10 000 passages", () => {
  const source = ["memory/andy.md", "memory/rules.md", "memory/decisions.md", "memory/lessons.md", "knowledge/LESSONS.md", "AVA.md"]
    .map((path) => readFileSync(path, "utf8")).join(" ");
  const words = source.toLowerCase().match(/[a-z0-9]{3,}/g);
  const random = dice(90210);
  const pick = () => words[Math.floor(random() * words.length)];
  const say = (count) => Array.from({ length: count }, pick).join(" ");
  const docs = [];
  for (let i = 0; i < 1000; i += 1) docs.push({ id: `f-${i}`, kind: "fact", text: say(12) });
  for (let i = 0; i < 10000; i += 1) docs.push({ id: `p-${i}`, kind: "passage", text: say(45) });
  const built = performance.now();
  const index = buildIndex(docs);
  const buildMs = performance.now() - built;
  const queries = [
    "when can the deploy ship", "who lands a workflow file", "which commit is live on the site",
    "how do i forget a fact", "what is the wasm budget", "why is npm test red",
    "where does andy work", "can a pass print a token", "how many rungs does the ladder have",
    "when is a ledger row done",
  ];
  // Warm the code paths first, as a real pass would, then measure.
  for (let i = 0; i < 5; i += 1) for (const query of queries) queryIndex(index, query);
  const times = [];
  for (let round = 0; round < 30; round += 1) {
    for (const query of queries) {
      const start = performance.now();
      queryIndex(index, query, { limit: 8 });
      times.push(performance.now() - start);
    }
  }
  times.sort((a, b) => a - b);
  const mean = times.reduce((sum, value) => sum + value, 0) / times.length;
  const p95 = times[Math.floor(times.length * 0.95)];
  console.log(`memory search at ${docs.length} documents (1 000 facts, 10 000 passages): index build ${buildMs.toFixed(0)} ms, ${times.length} queries, mean ${mean.toFixed(3)} ms, p50 ${times[Math.floor(times.length / 2)].toFixed(3)} ms, p95 ${p95.toFixed(3)} ms, worst ${times[times.length - 1].toFixed(3)} ms`);
  // The rule Andy set is the mean: one query answers in under a millisecond.
  // The tail is a guard against a regression, not the rule: on a shared CI
  // runner the 95th percentile sits near 1.2 ms on a mean of 0.33 ms.
  assert.ok(mean < 1, `mean under a millisecond, measured ${mean.toFixed(3)}`);
  assert.ok(p95 < 3, `no tail regression: p95 under 3 ms, measured ${p95.toFixed(3)}`);
  assert.equal(passages({ "memory/a.md": "one\n\ntwo is long enough to be a passage\n\nthree is long enough too" }).length, 2, "a short block is not a passage");
});

/* ------------------------------------------------ 5. notes in the prompt --- */

/** The prompt one turn composes, through the plugin host, for one surface. */
function turnPrompt(notes, { surface = "telegram", cap = NOTE_CAP } = {}) {
  const host = createPluginHost();
  return host.run("prompt", { surface, notes, cap })[0].value;
}

test("the notes reach the prompt every turn, once, and a forgotten fact never does", () => {
  const unicode = "Licence: MIT — café ± 3 · 中文 kept verbatim.\t(and a tab)";
  // Turn 1 saves a fact. The next turn's prompt carries it.
  let journal = saveFact("", { text: unicode, who: "andy", day: "2026-12-13" }).text;
  journal = saveFact(journal, { text: "The deploy waits until the card move clears.", who: "andy", day: "2026-12-14" }).text;
  const first = turnPrompt(journal);
  assert.ok(first.text.includes(unicode), "unicode and the tab survive journal to prompt, byte for byte");
  assert.equal(first.text.split(unicode).length - 1, 1, "the fact is in the prompt once");
  assert.ok(first.text.includes("The deploy waits until the card move clears."), "a fact saved in turn N is in the prompt of turn N+1");
  assert.ok(first.text.indexOf(NOTE_OPEN) < first.text.indexOf(unicode), "the block is a named section, not a loose line");
  assert.match(first.text, /do not repeat them back unless the person asks what you remember/);

  // Saving the same words again does not put them in twice.
  const again = turnPrompt(saveFact(journal, { text: unicode, day: "2026-12-15" }).text);
  assert.equal(again.text.split(unicode).length - 1, 1, "a duplicate fact is written once");

  // A forgotten fact never reaches the prompt, and the next turn proves it.
  const factId = readJournal(journal).facts[0].id;
  const forgotten = forgetIds(journal, [factId]).text;
  const after = turnPrompt(forgotten);
  assert.equal(after.text.includes(unicode), false, "a forgotten fact is not in the prompt");
  assert.ok(after.text.includes("The deploy waits until the card move clears."), "the other fact stays");

  // A replaced fact leaves the prompt; its line stays in the journal.
  const replaced = saveFact(journal, { text: "The licence is signed.", day: "2026-12-16", replaces: factId });
  assert.equal(turnPrompt(replaced.text).text.includes(unicode), false);
  assert.ok(replaced.text.includes(JSON.stringify(unicode).slice(1, -1)));

  // Every surface gets the block, and an empty journal gives no block at all.
  for (const surface of ["telegram", "terminal", "ci"]) {
    assert.ok(turnPrompt(journal, { surface }).text.includes(NOTE_OPEN), `${surface} carries the block`);
    assert.equal(turnPrompt("", { surface }).text.includes(NOTE_OPEN), false, `${surface}: no facts, no header`);
    assert.equal(turnPrompt("", { surface }).noteBlock, "");
  }

  // A line break cannot reach the prompt: a fact is one line, refused at save.
  assert.throws(() => saveFact("", { text: "two\nlines" }), /one line/);
});

test("the note block is a pure function of the live journal, and the cap drops the oldest", () => {
  const random = dice(777);
  let journal = "";
  for (let i = 0; i < 40; i += 1) {
    journal = saveFact(journal, { text: `note ${String(i).padStart(2, "0")}: ${sentence(random)}`, day: `2026-12-${String(1 + (i % 20)).padStart(2, "0")}`, who: "buffy" }).text;
  }
  const block = promptBlock(journal);
  assert.equal(promptBlock(journal), block, "the same journal gives the same bytes");
  assert.ok(NOTE_OPEN && block.includes(NOTE_OPEN) && block.trimEnd().endsWith("</ava-notes>"), "the block is closed");
  const lines = promptBlock(journal).split("\n").filter((line) => /^note \d\d:/.test(line));
  assert.equal(lines.length, 40, "every live fact is one line in the block");
  assert.equal(new Set(lines).size, 40, "no fact twice");
  // The lines are exactly the saved words, oldest first.
  assert.deepEqual(lines, noteList(journal));

  // The journal's line order does not change a byte, because the block is sorted.
  const raw = journal.trimEnd().split("\n");
  assert.equal(promptBlock(`${[...raw].reverse().join("\n")}\n`), block, "reversed journal, same block");
  assert.equal(promptBlock(`${[...raw.slice(3), ...raw.slice(0, 3)].join("\n")}\n`), block, "rotated journal, same block");

  // The cap: 1 000 facts, a 4 KB block, the newest kept and the oldest left out.
  let many = "";
  for (let i = 0; i < 1000; i += 1) {
    many = saveFact(many, { text: `fact ${String(i).padStart(4, "0")} ${sentence(random)}`, day: "2026-12-13", who: "buffy" }).text;
  }
  const capped = promptBlock(many);
  const bytes = new TextEncoder().encode(capped).length;
  assert.ok(bytes <= NOTE_CAP, `the block fits the cap: ${bytes} of ${NOTE_CAP} bytes`);
  assert.ok(capped.includes("fact 0999 "), "the newest fact is kept");
  assert.equal(capped.includes("fact 0000 "), false, "the oldest is left out");
  assert.match(capped, /older notes? left out to keep this under 4096 bytes/, "the block says what it dropped");
  // Nothing dropped, no line about dropping.
  assert.equal(/(older notes? left out)/.test(block), false, "a block inside the cap says nothing about dropping");
  // A zero cap is no block, not a broken one.
  assert.equal(promptBlock(journal, { cap: 0 }), "");
});

test("the note block adds less than a millisecond to a turn at 1 000 facts", () => {
  const random = dice(31337);
  let journal = "";
  for (let i = 0; i < 1000; i += 1) {
    journal = saveFact(journal, { text: `fact ${String(i).padStart(4, "0")} ${sentence(random)}`, day: "2026-12-13", who: "buffy" }).text;
  }
  const host = createPluginHost();
  const rounds = 200;
  /** Per-turn times, then the median: a garbage-collection pause is not a turn. */
  const measure = (run) => {
    for (let i = 0; i < 20; i += 1) run();
    const times = [];
    for (let i = 0; i < rounds; i += 1) {
      const start = performance.now();
      run();
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    return {
      median: times[Math.floor(times.length / 2)],
      mean: times.reduce((sum, value) => sum + value, 0) / times.length,
      p95: times[Math.floor(times.length * 0.95)],
    };
  };
  // Before: the prompt path as it was, with no notes.
  const before = measure(() => host.run("prompt", { surface: "telegram" }));
  // After: the same path, one call per turn with the journal's text.
  const after = measure(() => host.run("prompt", { surface: "telegram", notes: journal }));
  const added = after.median - before.median;
  const block = promptBlock(journal);
  console.log(`prompt build at 1 000 facts, ${rounds} turns each: without notes ${before.median.toFixed(4)} ms, with notes ${after.median.toFixed(4)} ms (mean ${after.mean.toFixed(4)}, p95 ${after.p95.toFixed(4)}), the block adds ${added.toFixed(4)} ms a turn; block ${new TextEncoder().encode(block).length} bytes of ${NOTE_CAP}`);
  assert.ok(added < 1, `the block adds less than a millisecond a turn, measured ${added.toFixed(4)} ms`);
  // And the block alone: one build a turn, a pure function of the journal.
  const alone = measure(() => promptBlock(journal));
  console.log(`the block alone at 1 000 facts: ${alone.median.toFixed(4)} ms a turn (mean ${alone.mean.toFixed(4)}, p95 ${alone.p95.toFixed(4)})`);
  assert.ok(alone.median < 1, `the block alone is under a millisecond, measured ${alone.median.toFixed(4)} ms`);
});

/* -------------------------------------------- 6. the notes the bot reads --- */

test("status.json publishes the live journal, once each, unicode whole, and never a forgotten fact", () => {
  const unicode = "Licence: MIT — café ± 3 · 中文, kept as it was given.";
  let journal = saveFact("", { text: unicode, who: "andy", day: "2026-12-13" }).text;
  journal = saveFact(journal, { text: "The deploy waits until the card move clears.", who: "andy", day: "2026-12-14" }).text;
  // The same words again is one line, in the journal and in the published array.
  journal = saveFact(journal, { text: unicode, day: "2026-12-15" }).text;
  const published = notesForStatus(journal);
  assert.equal(published.filter((line) => line === unicode).length, 1, "a duplicate fact is one line");
  assert.equal(published[0], unicode, "oldest first, and the words byte for byte");
  assert.equal(new Set(published).size, published.length, "no duplicate entry");
  assert.equal(published.some((line) => line.startsWith("-") || line.includes("<ava-notes>")), false, "no bullets and no tags");

  // A forgotten fact is not published, and the next write proves it.
  const factId = readJournal(journal).facts[0].id;
  const afterForget = notesForStatus(forgetIds(journal, [factId]).text);
  assert.equal(afterForget.includes(unicode), false, "a forgotten fact is absent from status.json");
  assert.ok(afterForget.includes("The deploy waits until the card move clears."));

  // The array is a pure function of the journal, whatever order its lines are in.
  const raw = journal.trimEnd().split("\n");
  assert.deepEqual(notesForStatus(`${[...raw].reverse().join("\n")}\n`), published, "reversed journal, same array");
  assert.deepEqual(notesForStatus(journal), published, "the same journal, the same array");
  assert.deepEqual(notesForStatus(""), [], "no facts, no lines");
});

test("the published notes stop at 20, keep the newest and say what went", () => {
  const random = dice(606);
  let journal = "";
  for (let i = 0; i < 60; i += 1) {
    journal = saveFact(journal, { text: `fact ${String(i).padStart(2, "0")} ${sentence(random)}`, day: "2026-12-14", who: "buffy" }).text;
  }
  const published = notesForStatus(journal);
  assert.equal(published.length, 20, "at most 20 entries, the marker included");
  // 20 entries includes the marker line, so 19 facts are kept and 41 went.
  assert.match(published[0], /^\(41 older notes left out\)$/, "one short first line, only when something went");
  assert.ok(published[1].startsWith("fact 41 "), "the oldest kept is the newest that fits");
  assert.ok(published[19].startsWith("fact 59 "), "the newest fact survives");
  assert.equal(published.some((line) => line.startsWith("fact 40 ")), false, "the oldest went first");
  assert.equal(new Set(published.slice(1)).size, 19, "each fact once");

  // Under the cap: no marker at all.
  const few = notesForStatus(journal, { limit: 100 });
  assert.equal(few.length, 60);
  assert.equal(few.some((line) => /left out/.test(line)), false, "no marker when nothing was left out");
  assert.deepEqual(notesForStatus(journal, { limit: 3 }), ["(58 older notes left out)", ...[...noteList(journal)].slice(-2)]);
});

test("a fact saved before the status write is in the published status.json", () => {
  // The real file on master: what the deployed bridge reads. A stale one fails
  // here, in the CI step that already runs this file, so no workflow is edited.
  const journal = readFileSync("memory/facts.jsonl", "utf8");
  const status = JSON.parse(readFileSync("status.json", "utf8"));
  assert.deepEqual(status.memory, notesForStatus(journal), "status.json memory matches the journal");
  assert.ok(status.memory.length <= 20, "the site keeps the first 20");

  // Turn order: a fact saved after the last write is not in the old file, and is
  // in the next one. This is the property, on a throwaway root.
  const root = mkdtempSync(join(tmpdir(), "ava-status-"));
  mkdirSync(join(root, "memory"), { recursive: true });
  writeFileSync(join(root, "package.json"), JSON.stringify({ version: "0.4.0" }));
  let facts = saveFact("", { text: "first fact before the write", who: "buffy", day: "2026-12-14" }).text;
  writeFileSync(join(root, "memory", "facts.jsonl"), facts);
  assert.deepEqual(collect(root).memory, ["first fact before the write"]);
  facts = saveFact(facts, { text: "second fact before the next write", who: "andy", day: "2026-12-14" }).text;
  writeFileSync(join(root, "memory", "facts.jsonl"), facts);
  assert.deepEqual(collect(root).memory, ["first fact before the write", "second fact before the next write"], "a saved fact is in the next status write");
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
