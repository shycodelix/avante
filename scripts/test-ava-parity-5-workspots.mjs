#!/usr/bin/env node
/* Part 5 properties: a workspot handoff keeps the goal, ordered pieces, where
   each lives and what is done in one file; completion wakes with the next
   piece; a piece's question is answered from what is known unless it is the
   person's own decision (money, taste, sign-in, secrets). */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  addWorkspotPiece, answerPieceQuestion, buildWorkspotPlan, checkWorkspotPlan, handoffPiece, markPieceDone, nextPiece,
  parseWorkspotPlan, pieceCompletionWake, planProgress,
} from "../packages/avante-engine-sdk/src/workspots.js";

const PLAN = buildWorkspotPlan({
  goal: "ship the shop approval card",
  created: "2026-12-16T12:00:00+08:00",
  pieces: [
    { id: "p1", title: "write the card", workspot: "ava-chat", where: "packages/avante-engine-sdk/src/cards.js" },
    { id: "p2", title: "wire the shop CLI", workspot: "ava-chat", where: "scripts/ava-shop.mjs" },
    { id: "p3", title: "review the patch", workspot: "codex", where: "patches/ava-parity/0004" },
  ],
});

test("the plan file carries goal, pieces in order, where each lives and what is done", () => {
  assert.match(PLAN, /^# Workspot handoff/);
  assert.match(PLAN, /goal: ship the shop approval card/);
  assert.match(PLAN, /\| p1 \| write the card \| ava-chat \| packages\/avante-engine-sdk\/src\/cards\.js \| \[ \] \|/);
  assert.match(PLAN, /\| p2 \| wire the shop CLI \| ava-chat \| scripts\/ava-shop\.mjs \| \[ \] \|/);
  const parsed = parseWorkspotPlan(PLAN);
  assert.equal(parsed.goal, "ship the shop approval card");
  assert.deepEqual(parsed.pieces.map((piece) => piece.id), ["p1", "p2", "p3"]);
  assert.equal(parsed.pieces[2].workspot, "codex");
  assert.equal(parsed.pieces.every((piece) => piece.state === "todo"), true);
  assert.deepEqual(checkWorkspotPlan(PLAN), []);
});

test("a handoff to another workspot edits one row, keeps the order, and wakes on completion", () => {
  const handed = handoffPiece(PLAN, "p3", { workspot: "codex-cloud", where: "workspot://codex-cloud/review-4" });
  const parsed = parseWorkspotPlan(handed.text);
  assert.equal(parsed.pieces[2].workspot, "codex-cloud");
  assert.equal(parsed.pieces[2].where, "workspot://codex-cloud/review-4");
  assert.equal(parsed.pieces[0].where, "packages/avante-engine-sdk/src/cards.js", "other rows are untouched");
  assert.equal(handed.wakeOn, "completion");
  const done1 = markPieceDone(handed.text, "p1");
  const done2 = markPieceDone(done1, "p2");
  assert.equal(nextPiece(done2).id, "p3");
  const wake = pieceCompletionWake({ plan: done2, pieceId: "p3", workspot: "codex-cloud", outcome: "finished", detail: "review passed" });
  assert.equal(wake.status, "finished");
  assert.match(wake.wake, /piece p3 "review the patch" in codex-cloud finished/);
  assert.match(wake.wake, /Every piece in the plan is done/);
  assert.equal(parseWorkspotPlan(wake.text).pieces.every((piece) => piece.state === "done"), true);
  assert.match(planProgress(done2), /2 of 3 done; next p3 review the patch/);
  const failed = pieceCompletionWake({ plan: done2, pieceId: "p3", workspot: "codex-cloud", outcome: "failed", detail: "tests red" });
  assert.equal(failed.status, "failed");
  assert.equal(parseWorkspotPlan(failed.text).pieces[2].state, "todo", "a failed piece is not marked done");
  assert.match(failed.wake, /tests red/);
  assert.equal(failed.next.id, "p3");
});

test("adding a piece keeps the plan in one file and valid", () => {
  const added = addWorkspotPiece(PLAN, { title: "publish the patch set", workspot: "ava", where: "patches/ava-parity/0004" });
  const parsed = parseWorkspotPlan(added);
  assert.equal(parsed.pieces.length, 4);
  assert.equal(parsed.pieces[3].id, "p4");
  assert.equal(parsed.pieces[3].title, "publish the patch set");
  assert.deepEqual(checkWorkspotPlan(added), []);
  assert.deepEqual(checkWorkspotPlan("# not a plan"), ["workspots: not a workspot handoff plan"]);
});

test("a piece's question is answered from what is known; only the person's own decisions are asked", () => {
  const known = {
    "which branch": "master",
    "what test command": "node --test scripts/test-ava-parity-5-workspots.mjs",
    "where does the card live": "packages/avante-engine-sdk/src/cards.js",
  };
  const branch = answerPieceQuestion("Which branch should I use?", { known, pieceId: "p1" });
  assert.equal(branch.askedUser, false);
  assert.equal(branch.answered, true);
  assert.equal(branch.answer, "master");
  assert.equal(branch.category, "known");
  for (const [question, category] of [
    ["How much should I spend on the font licence?", "money"],
    ["Which colour should the logo be?", "taste"],
    ["Please sign in to the store account", "sign-in"],
    ["What is the API key for the shop?", "secrets"],
  ]) {
    const out = answerPieceQuestion(question, { known, pieceId: "p2" });
    assert.equal(out.askedUser, true, question);
    assert.equal(out.category, category, question);
    assert.equal(out.answered, false);
  }
  const unknown = answerPieceQuestion("Which cache size should the tool use?", { known, pieceId: "p3" });
  assert.equal(unknown.askedUser, false, "an unknown non-decision is not passed to the user");
  assert.equal(unknown.assumption, true);
  assert.match(unknown.answer, /smallest reversible default/);
});
