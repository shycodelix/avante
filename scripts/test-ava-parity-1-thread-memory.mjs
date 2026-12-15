#!/usr/bin/env node
/* Part 1 properties: a lasting preference is kept word for word, the same words
   are kept once, a question is never kept, and a forgotten fact never comes
   back on the next turn. */

import { test } from "node:test";
import assert from "node:assert/strict";

import { memoryIntent, rememberFromText, forgetIds, noteList, promptBlock } from "../packages/avante-engine-sdk/src/recall.js";
import { appendTurn, readBack, foldThread, promptThread } from "../packages/avante-engine-sdk/src/thread.js";

test("a lasting preference or a remember request is kept; a question is not", () => {
  const asked = memoryIntent("Remember that the deploy branch is master");
  assert.equal(asked.shouldSave, true);
  assert.equal(asked.reason, "request");
  assert.equal(asked.fact, "the deploy branch is master");
  const pref = memoryIntent("I prefer short replies, no bullet lists");
  assert.equal(pref.shouldSave, true);
  assert.equal(pref.reason, "preference");
  assert.equal(pref.fact, "I prefer short replies, no bullet lists");
  assert.equal(memoryIntent("Do you remember my name?").shouldSave, false);
  assert.equal(memoryIntent("what is the timezone?").shouldSave, false);
  assert.equal(memoryIntent("list files in src").shouldSave, false);
});

test("same preference twice is one fact and the journal is byte-identical the second time", () => {
  const first = rememberFromText("", "from now on keep replies to two lines", { who: "andy", day: "2026-12-16" });
  assert.equal(first.saved, true);
  assert.equal(first.id, "f-0001");
  const second = rememberFromText(first.text, "from now on keep replies to two lines", { who: "andy", day: "2026-12-16" });
  assert.equal(second.created, false);
  assert.equal(second.id, "f-0001");
  assert.equal(second.text, first.text);
  assert.deepEqual(noteList(first.text), ["from now on keep replies to two lines"]);
  assert.match(promptBlock(first.text), /from now on keep replies to two lines/);
});

test("a forgotten fact is gone from the next turn, and a later turn sees the kept one", () => {
  const first = rememberFromText("", "remember that my timezone is Asia/Manila", { who: "andy", day: "2026-12-16" });
  const second = rememberFromText(first.text, "I prefer dark mode in the desktop", { who: "andy", day: "2026-12-16" });
  assert.match(promptBlock(second.text), /my timezone is Asia\/Manila/);
  const gone = forgetIds(second.text, [first.id]);
  assert.equal(gone.count, 1);
  const block = promptBlock(gone.text);
  assert.doesNotMatch(block, /timezone/);
  assert.match(block, /dark mode in the desktop/);
});

test("a long thread can be read back by day, by exact words, and folded without losing a word", () => {
  let journal = "";
  for (let i = 1; i <= 30; i += 1) {
    const out = appendTurn(journal, { day: i <= 15 ? "2026-12-14" : "2026-12-15", who: i % 2 ? "andy" : "ava", role: i % 2 ? "user" : "assistant", text: `turn ${i} says milk` });
    journal = out.text;
  }
  assert.equal(readBack(journal, { day: "2026-12-14" }).length, 15);
  assert.equal(readBack(journal, { query: "turn 7 says" }).length, 1);
  const folded = foldThread(journal, { keep: 5, day: "2026-12-15" });
  assert.equal(folded.created, true);
  assert.equal(readBack(folded.text, { day: "2026-12-14" }).length, 15);
  assert.equal(promptThread(folded.text, { keep: 5 }).turns.length, 5);
  assert.equal(foldThread(folded.text, { keep: 5, day: "2026-12-15" }).created, false);
});
