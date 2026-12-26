#!/usr/bin/env node
/* R-514 (pass 83): approval inbox undo. An approved item marked undoable can
   return to pending; every other undo attempt refuses and leaves the inbox
   unchanged. Inputs are never mutated. */
import test from "node:test";
import assert from "node:assert/strict";

import * as panel from "../packages/avante-engine-sdk/src/panel.js";

const { addApproval, approvalInboxText, createApprovalInbox, decideApproval, pendingApprovals, renderApprovalInbox, undoApproval } = panel;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("R-514 undoApproval returns an approved undoable item to pending", () => {
  assert.equal(typeof undoApproval, "function", "undoApproval is exported");
  let inbox = createApprovalInbox();
  inbox = addApproval(inbox, { id: "a1", title: "Push <branch>", detail: "Run git push", action: "git push", undoable: true, mode: "auto-edit", now: 10 });
  inbox = addApproval(inbox, { id: "a2", title: "Delete cache", detail: "", action: "", undoable: false, now: 20 });
  inbox = decideApproval(inbox, "a1", "yes", { by: "andy", now: 30 });
  const before = JSON.stringify(inbox);
  const undoHtml = renderApprovalInbox(inbox);
  assert.match(undoHtml, /data-decision="undo" data-approval-id="a1"[^>]*>Undo<\/button>/);
  assert.ok(!undoHtml.includes('data-decision="undo" data-approval-id="a2"'), "non-undoable item has no Undo button");
  assert.ok(!undoHtml.includes("<branch>"), "title stays escaped");

  const undone = undoApproval(inbox, "a1", { now: 40 });
  assert.equal(JSON.stringify(inbox), before, "undo does not mutate the input inbox");
  assert.notEqual(undone, inbox);
  assert.notEqual(undone.items, inbox.items);
  const item = undone.items[0];
  assert.equal(item.status, "pending");
  assert.equal(item.decision, null);
  assert.equal(item.decidedAt, null);
  assert.equal(item.decidedBy, "");
  for (const key of ["id", "title", "detail", "action", "undoable", "mode", "createdAt"]) {
    assert.equal(item[key], inbox.items[0][key], `${key} is preserved`);
  }
  assert.equal(pendingApprovals(undone).length, 2, "the undone item joins the waiting list beside a2");
  assert.match(approvalInboxText(undone), /Approval 1: Push <branch>[\s\S]*Reply yes or no\./);
  assert.ok(!renderApprovalInbox(undone).includes('data-decision="undo"'), "pending item has no Undo button");

  const redecided = decideApproval(undone, "a1", "no", { by: "andy", now: 50 });
  assert.equal(redecided.items[0].status, "denied");
  assert.equal(redecided.items[0].decision, "no");
  assert.equal(redecided.items[0].decidedAt, 50);
  assert.throws(() => undoApproval(redecided, "a1"), /denied, not approved/);
});

test("R-514 undoApproval refuses non-undoable, denied, pending and missing ids without mutation", () => {
  assert.equal(typeof undoApproval, "function", "undoApproval is exported");
  let inbox = createApprovalInbox();
  inbox = addApproval(inbox, { id: "yes-undo", title: "Undoable approval", undoable: true, now: 1 });
  inbox = addApproval(inbox, { id: "no-undo", title: "One-way approval", undoable: false, now: 2 });
  inbox = addApproval(inbox, { id: "denied", title: "Denied undoable", undoable: true, now: 3 });
  inbox = addApproval(inbox, { id: "pending", title: "Still waiting", undoable: true, now: 4 });
  inbox = decideApproval(inbox, "yes-undo", "yes", { by: "andy", now: 10 });
  inbox = decideApproval(inbox, "no-undo", "yes", { by: "andy", now: 11 });
  inbox = decideApproval(inbox, "denied", "no", { by: "andy", now: 12 });
  const snapshot = JSON.stringify(inbox);
  assert.throws(() => undoApproval(inbox, "no-undo"), /cannot be undone/);
  assert.throws(() => undoApproval(inbox, "denied"), /denied, not approved/);
  assert.throws(() => undoApproval(inbox, "pending"), /pending, not approved/);
  assert.throws(() => undoApproval(inbox, "missing"), /no approval missing/);
  assert.throws(() => undoApproval(inbox, ""), /no approval/);
  assert.equal(JSON.stringify(inbox), snapshot, "refused undo does not mutate the inbox");

  const html = renderApprovalInbox(inbox);
  assert.match(html, /data-decision="undo" data-approval-id="yes-undo"/);
  assert.ok(!html.includes('data-decision="undo" data-approval-id="no-undo"'));
  assert.ok(!html.includes('data-decision="undo" data-approval-id="denied"'));
  assert.ok(!html.includes('data-decision="undo" data-approval-id="pending"'));
});

test("R-514 property: undo works exactly for approved undoable items and keeps every invariant", () => {
  assert.equal(typeof undoApproval, "function", "undoApproval is exported");
  const rng = seeded(514);
  for (let round = 0; round < 100; round += 1) {
    let inbox = createApprovalInbox();
    const count = 1 + Math.floor(rng() * 5);
    for (let i = 0; i < count; i += 1) {
      inbox = addApproval(inbox, {
        id: `item-${round}-${i}`,
        title: `Task ${i}`,
        detail: i % 2 ? "detail" : "",
        action: i % 3 ? "run" : "",
        undoable: rng() < 0.5,
        mode: ["suggest", "auto-edit", "full-auto"][Math.floor(rng() * 3)],
        now: i + 1,
      });
    }
    // Decide each item at most once in this round.
    for (const item of [...inbox.items]) {
      if (rng() < 0.75) inbox = decideApproval(inbox, item.id, rng() < 0.5 ? "yes" : "no", { by: "andy", now: 100 + item.createdAt });
    }
    const target = inbox.items[Math.floor(rng() * inbox.items.length)];
    const before = JSON.stringify(inbox);
    const allowed = target.status === "approved" && target.undoable;
    if (allowed) {
      const undone = undoApproval(inbox, target.id);
      assert.equal(JSON.stringify(inbox), before, "input inbox is unchanged");
      const item = undone.items.find((entry) => entry.id === target.id);
      assert.equal(item.status, "pending");
      assert.equal(item.decision, null);
      assert.equal(item.decidedAt, null);
      assert.equal(item.decidedBy, "");
      assert.equal(pendingApprovals(undone).length, pendingApprovals(inbox).length + 1);
      for (const entry of undone.items) {
        if (entry.status === "pending") assert.equal(entry.decision, null);
        else assert.ok(entry.decision === "yes" || entry.decision === "no");
        if (entry.status === "approved") assert.equal(entry.decision, "yes");
        if (entry.status === "denied") assert.equal(entry.decision, "no");
      }
      assert.throws(() => undoApproval(undone, target.id), /pending, not approved/, "a second undo refuses");
    } else {
      assert.throws(() => undoApproval(inbox, target.id));
      assert.equal(JSON.stringify(inbox), before, "refused undo leaves every byte unchanged");
    }
  }
});
