#!/usr/bin/env node
/* Part 3 properties: every registered write tool has an exact outbound card
   before the yes, the card never carries a secret, and a read tool is not
   treated as an outward action. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { outboundCard, validateAppsRegistry, findApp, toolsOf } from "../packages/avante-engine-sdk/src/apps.js";

const registry = validateAppsRegistry(JSON.parse(readFileSync(new URL("../registry/apps.json", import.meta.url), "utf8")));
const names = ["gmail", "googlecalendar", "googledrive", "googlesheets", "github", "vercel", "slack", "notion", "linear"];

const sampleArgs = {
  gmail: { send_message: { threadId: "th1", to: "andy@example.com", subject: "Re: plan", body: "ok" }, create_draft: { threadId: "th1", to: "andy@example.com", subject: "Re: plan", body: "ok" } },
  googlecalendar: { create_event: { summary: "Call", start: "2026-12-17T09:00:00+08:00", end: "2026-12-17T09:30:00+08:00" }, update_event: { eventId: "ev1", summary: "Call" }, delete_event: { eventId: "ev1" } },
  googlesheets: { append_rows: { spreadsheetId: "s1", range: "A1:B2", values: [["a", "b"]] }, write_cells: { spreadsheetId: "s1", range: "A1:B2", values: [["a", "b"]] } },
  github: { dispatch_workflow: { repo: "o/r", workflowId: "ci.yml", ref: "main" }, push_file: { repo: "o/r", path: "a.txt", branch: "main", content: "hi", message: "add a" }, merge_pull: { repo: "o/r", number: 2 } },
  slack: { post_message: { channel: "C1", text: "hello" } },
  notion: { append_blocks: { pageId: "p1", blocks: [{ type: "paragraph" }] } },
  linear: { create_issue: { teamId: "t1", title: "Fix it" }, update_issue: { id: "i1", title: "Fix it again" } },
};

test("every registered app from part 9 is present with one uniform shape", () => {
  assert.equal(names.every((name) => registry.apps.some((app) => app.id === name)), true);
  for (const id of names) {
    const app = findApp(registry, id);
    assert.ok(app, id);
    for (const tool of toolsOf(app)) {
      assert.ok(["list", "read", "write"].includes(tool.kind));
      if (tool.kind === "write") assert.equal(tool.confirm, true, `${id}/${tool.id} must ask`);
    }
  }
});

test("every write tool shows exactly what will go out, still needs a yes, and never leaks a secret", () => {
  let checked = 0;
  for (const app of registry.apps) {
    for (const tool of app.writeTools) {
      const args = sampleArgs[app.id]?.[tool.id] || { value: "sample" };
      const secret = "supersecret-token-value-12345";
      const withSecret = { ...args, note: secret };
      const card = outboundCard(app.id, tool.id, withSecret, { secrets: [secret] });
      assert.equal(card.kind, "approval");
      assert.equal(card.needsYes, true, `${app.id}/${tool.id}`);
      assert.equal(card.confirmed, false);
      assert.equal(card.sends, false);
      assert.ok(card.summary.length > 0);
      assert.ok(card.preview.length > 0);
      assert.equal(card.preview.includes(secret), false, `${app.id}/${tool.id} preview leaked the secret`);
      const ready = outboundCard(app.id, tool.id, withSecret, { confirmed: true, secrets: [secret] });
      assert.equal(ready.needsYes, false);
      assert.equal(ready.sends, false, "a card is a preview, not a send");
      checked += 1;
    }
  }
  assert.equal(checked >= 14, true, `expected at least 14 write tools, checked ${checked}`);
});

test("read tools are always allowed and are never turned into an approval card", () => {
  for (const app of registry.apps) {
    for (const tool of app.readTools) {
      assert.ok(tool.kind === "list" || tool.kind === "read");
      assert.equal(tool.confirm, undefined, "a read needs no confirmation");
    }
  }
});
