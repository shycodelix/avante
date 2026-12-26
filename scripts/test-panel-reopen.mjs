#!/usr/bin/env node
/* R-522 (pass 90): approval panel reopen and action dispatcher. A denied item
   can go back to pending from the Reopen button; every Yes/No/Undo/Reopen
   button in the rendered inbox maps to a real state transition. Inputs are
   never mutated. */
import test from "node:test";
import assert from "node:assert/strict";

import * as panel from "../packages/avante-engine-sdk/src/panel.js";

const {
  addApproval,
  approvalAction,
  approvalInboxText,
  createApprovalInbox,
  decideApproval,
  pendingApprovals,
  renderApprovalInbox,
  reopenApproval,
  undoApproval,
} = panel;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function buttonsIn(html) {
  return [...html.matchAll(/<button[^>]*data-decision="([^"]+)"[^>]*data-approval-id="([^"]+)"/g)]
    .map((match) => ({ action: match[1], id: match[2] }));
}

function sampleInbox() {
  let inbox = createApprovalInbox();
  inbox = addApproval(inbox, { id: "denied", title: "Deny <branch>", detail: "One-way <push>", action: "git push", undoable: false, mode: "auto-edit", now: 10 });
  inbox = addApproval(inbox, { id: "denied-undoable", title: "Deny undoable", detail: "", action: "", undoable: true, now: 11 });
  inbox = addApproval(inbox, { id: "pending", title: "Still waiting", detail: "Check", action: "send", undoable: true, now: 12 });
  inbox = addApproval(inbox, { id: "approved-undoable", title: "Approved undoable", detail: "Run", action: "run", undoable: true, now: 13 });
  inbox = addApproval(inbox, { id: "approved-one-way", title: "Approved one way", detail: "", action: "pay", undoable: false, now: 14 });
  inbox = decideApproval(inbox, "denied", "no", { by: "andy", now: 20 });
  inbox = decideApproval(inbox, "denied-undoable", "no", { by: "andy", now: 21 });
  inbox = decideApproval(inbox, "approved-undoable", "yes", { by: "andy", now: 22 });
  inbox = decideApproval(inbox, "approved-one-way", "yes", { by: "andy", now: 23 });
  return inbox;
}

test("R-522 reopenApproval reopens exactly denied items, clears decision fields, preserves other fields and refuses without mutation", () => {
  assert.equal(typeof reopenApproval, "function", "reopenApproval is exported");
  assert.equal(typeof approvalAction, "function", "approvalAction is exported");
  const inbox = sampleInbox();
  const before = JSON.stringify(inbox);
  const original = inbox.items.find((item) => item.id === "denied");

  const reopened = reopenApproval(inbox, "denied");
  assert.equal(JSON.stringify(inbox), before, "reopen does not mutate the input inbox");
  assert.notEqual(reopened, inbox);
  assert.notEqual(reopened.items, inbox.items);
  const item = reopened.items.find((entry) => entry.id === "denied");
  assert.equal(item.status, "pending");
  assert.equal(item.decision, null);
  assert.equal(item.decidedAt, null);
  assert.equal(item.decidedBy, "");
  for (const key of ["id", "title", "detail", "action", "undoable", "mode", "createdAt"]) {
    assert.equal(item[key], original[key], `${key} is preserved`);
  }
  for (const entry of inbox.items) {
    if (entry.id === "denied") continue;
    assert.deepEqual(reopened.items.find((next) => next.id === entry.id), entry, `${entry.id} is unchanged`);
  }
  assert.equal(pendingApprovals(reopened).length, pendingApprovals(inbox).length + 1);
  assert.match(approvalInboxText(reopened), /Deny <branch>[\s\S]*Reply yes or no\./);
  assert.throws(() => reopenApproval(reopened, "denied"), /pending, not denied/, "a second reopen refuses");

  const reopenedUndoable = reopenApproval(inbox, "denied-undoable");
  assert.equal(reopenedUndoable.items.find((entry) => entry.id === "denied-undoable").status, "pending");
  assert.throws(() => reopenApproval(reopenedUndoable, "denied-undoable"), /pending, not denied/, "a second reopen refuses");

  const snapshot = JSON.stringify(inbox);
  assert.throws(() => reopenApproval(inbox, "pending"), /pending, not denied/);
  assert.throws(() => reopenApproval(inbox, "approved-undoable"), /approved, not denied/);
  assert.throws(() => reopenApproval(inbox, "approved-one-way"), /approved, not denied/);
  assert.throws(() => reopenApproval(inbox, "missing"), /no approval missing/);
  assert.throws(() => reopenApproval(inbox, ""), /no approval/);
  assert.equal(JSON.stringify(inbox), snapshot, "refused reopen leaves every byte unchanged");

  const decidedAgain = decideApproval(reopened, "denied", "yes", { by: "andy", now: 30 });
  assert.equal(decidedAgain.items.find((entry) => entry.id === "denied").status, "approved");
});

test("R-522 rendered controls: every Yes, No, Undo and Reopen button dispatches to a real transition and only allowed buttons render", () => {
  const inbox = sampleInbox();
  const html = renderApprovalInbox(inbox);
  assert.match(html, /data-decision="reopen" data-approval-id="denied"[^>]*>Reopen<\/button>/);
  assert.match(html, /data-decision="reopen" data-approval-id="denied-undoable"[^>]*>Reopen<\/button>/);
  assert.match(html, /data-decision="undo" data-approval-id="approved-undoable"[^>]*>Undo<\/button>/);
  assert.ok(!html.includes('data-decision="undo" data-approval-id="denied"'), "denied item has no Undo button");
  assert.ok(!html.includes('data-decision="undo" data-approval-id="approved-one-way"'), "one-way item has no Undo button");
  assert.ok(!html.includes('data-decision="reopen" data-approval-id="pending"'), "pending item has no Reopen button");
  assert.ok(!html.includes('data-decision="reopen" data-approval-id="approved-undoable"'), "approved item has no Reopen button");
  assert.ok(!html.includes("<branch>"), "denied title is escaped");
  assert.ok(html.includes("Deny &lt;branch&gt;"));

  const buttons = buttonsIn(html);
  assert.deepEqual(buttons, [
    { action: "yes", id: "pending" },
    { action: "no", id: "pending" },
    { action: "reopen", id: "denied" },
    { action: "reopen", id: "denied-undoable" },
    { action: "undo", id: "approved-undoable" },
  ]);
  const snapshot = JSON.stringify(inbox);
  for (const button of buttons) {
    const next = approvalAction(inbox, button.id, button.action, { by: "andy", now: 50 });
    const target = next.items.find((entry) => entry.id === button.id);
    const expected = button.action === "yes" ? "approved" : button.action === "no" ? "denied" : "pending";
    assert.equal(target.status, expected, `${button.action} on ${button.id}`);
  }
  assert.equal(JSON.stringify(inbox), snapshot, "dispatching every rendered button never mutates the original inbox");

  const yes = approvalAction(inbox, "pending", "yes", { by: "andy", now: 60 });
  assert.deepEqual(yes, decideApproval(inbox, "pending", "yes", { by: "andy", now: 60 }));
  const no = approvalAction(inbox, "pending", " no ", { by: "andy", now: 61 });
  assert.deepEqual(no, decideApproval(inbox, "pending", "no", { by: "andy", now: 61 }));
  const undo = approvalAction(inbox, "approved-undoable", "undo");
  assert.deepEqual(undo, undoApproval(inbox, "approved-undoable"));
  const reopen = approvalAction(inbox, "denied", " REOPEN ");
  assert.deepEqual(reopen, reopenApproval(inbox, "denied"));
  assert.throws(() => approvalAction(inbox, "pending", "maybe"), /approval action must be yes, no, undo or reopen/);
  assert.throws(() => approvalAction(inbox, "pending", ""), /approval action must be yes, no, undo or reopen/);
  assert.throws(() => approvalAction(inbox, "pending", "undo"), /pending, not approved/);
  assert.throws(() => approvalAction(inbox, "denied", "undo"), /denied, not approved/);
  assert.throws(() => approvalAction(inbox, "approved-undoable", "reopen"), /approved, not denied/);
});

test("R-522 property: reopen works exactly for denied items, rendered buttons match allowed transitions, and no input mutates", () => {
  const rng = seeded(522);
  const modes = ["suggest", "auto-edit", "full-auto"];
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
        mode: modes[Math.floor(rng() * modes.length)],
        now: i + 1,
      });
    }
    for (const item of [...inbox.items]) {
      if (rng() < 0.75) inbox = decideApproval(inbox, item.id, rng() < 0.5 ? "yes" : "no", { by: "andy", now: 100 + item.createdAt });
    }
    const target = inbox.items[Math.floor(rng() * inbox.items.length)];
    const before = JSON.stringify(inbox);
    const allowed = target.status === "denied";
    if (allowed) {
      const reopened = reopenApproval(inbox, target.id);
      assert.equal(JSON.stringify(inbox), before, "input inbox is unchanged");
      const item = reopened.items.find((entry) => entry.id === target.id);
      assert.equal(item.status, "pending");
      assert.equal(item.decision, null);
      assert.equal(item.decidedAt, null);
      assert.equal(item.decidedBy, "");
      for (const key of ["id", "title", "detail", "action", "undoable", "mode", "createdAt"]) {
        assert.equal(item[key], target[key], `${key} preserved in round ${round}`);
      }
      assert.equal(pendingApprovals(reopened).length, pendingApprovals(inbox).length + 1);
      for (const entry of reopened.items) {
        if (entry.status === "pending") assert.equal(entry.decision, null);
        else assert.ok(entry.decision === "yes" || entry.decision === "no");
        if (entry.status === "approved") assert.equal(entry.decision, "yes");
        if (entry.status === "denied") assert.equal(entry.decision, "no");
      }
      assert.throws(() => reopenApproval(reopened, target.id), /pending, not denied/, "a second reopen refuses");
    } else {
      assert.throws(() => reopenApproval(inbox, target.id));
      assert.equal(JSON.stringify(inbox), before, "refused reopen leaves every byte unchanged");
    }

    const buttons = buttonsIn(renderApprovalInbox(inbox));
    const expectedButtons = [];
    for (const item of inbox.items) {
      if (item.status === "pending") {
        expectedButtons.push({ action: "yes", id: item.id }, { action: "no", id: item.id });
      } else if (item.status === "approved" && item.undoable) {
        expectedButtons.push({ action: "undo", id: item.id });
      } else if (item.status === "denied") {
        expectedButtons.push({ action: "reopen", id: item.id });
      }
    }
    const canonical = (list) => [...list].map((entry) => `${entry.action}:${entry.id}`).sort();
    assert.deepEqual(canonical(buttons), canonical(expectedButtons), `rendered buttons in round ${round}`);
    for (const button of buttons) {
      const next = approvalAction(inbox, button.id, button.action, { by: "andy", now: 500 });
      assert.notEqual(JSON.stringify(next), before, `${button.action} on ${button.id} changes the inbox`);
      assert.equal(JSON.stringify(inbox), before, "dispatching a rendered button never mutates the input inbox");
    }
    for (const action of ["yes", "no", "undo", "reopen"]) {
      for (const item of inbox.items) {
        const expected = (action === "yes" || action === "no")
          ? item.status === "pending"
          : action === "undo"
            ? item.status === "approved" && item.undoable
            : item.status === "denied";
        if (expected) approvalAction(inbox, item.id, action, { by: "andy", now: 700 });
        else assert.throws(() => approvalAction(inbox, item.id, action, { by: "andy", now: 700 }), `refused ${action} on ${item.status}`);
        assert.equal(JSON.stringify(inbox), before, "allowed and refused dispatches never mutate the input inbox");
      }
    }
  }
});
