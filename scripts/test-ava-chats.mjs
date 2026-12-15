#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-chats — stop and resume a chat, beside rename and archive.

   The named properties:
   - stop appends one line, never rewrites, and a second stop writes nothing;
   - a stopped chat keeps its journal, stays listed with a stopped marker, and
     is not the same as archived;
   - resume clears the stop; a token-shaped reason is scrubbed;
   - /stop, /resume and the CLI behave the same way, and --check validates.

   Invariants touched: the store is append-only; stop never deletes a word;
   every line is a known event.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  archiveChat, chatCommand, chatState, describeChat, liveChats, renameChat, renderChat, resumeChat, restoreChat, stopChat,
} from "../packages/avante-engine-sdk/src/chats.js";

const AT = Date.parse("2026-12-16T00:00:00Z");

test("property: stop is one appended line, idempotent, and keeps the journal", () => {
  let journal = renameChat("", "main", "the Ava port", AT).text;
  const before = journal;
  const stopped = stopChat(journal, "main", "waiting on the gate", AT);
  assert.equal(stopped.created, true);
  assert.equal(stopped.text.startsWith(before), true, "the old lines are a prefix");
  const line = JSON.parse(stopped.text.slice(before.length).trim());
  assert.deepEqual(line, { kind: "stop", chat: "main", title: "", day: "2026-12-16", reason: "waiting on the gate" });
  assert.equal(stopChat(stopped.text, "main", "again", AT).created, false, "a second stop writes nothing");
  journal = stopped.text;
  const entry = chatState(journal)[0];
  assert.equal(entry.stopped, true);
  assert.equal(entry.stopReason, "waiting on the gate");
  assert.equal(entry.archived, false, "stopped is not archived");
  assert.match(describeChat(entry), /stopped/);
  assert.deepEqual(liveChats(journal).map((row) => row.chat), ["main"], "a stopped chat stays in the list");
  // Rename still works and keeps the stop; archive hides it and restore keeps the stop.
  journal = renameChat(journal, "main", "the port", AT).text;
  assert.equal(chatState(journal)[0].stopped, true);
  assert.equal(chatState(journal)[0].title, "the port");
  const archived = archiveChat(journal, "main", AT);
  assert.equal(archived.created, true, "a stopped chat can still be archived");
  const restored = restoreChat(archived.text, "main", AT);
  assert.equal(chatState(restored.text)[0].stopped, true, "restore keeps the stop");
  // Resume clears the stop; a second resume writes nothing.
  const resumed = resumeChat(restored.text, "main", AT);
  assert.equal(resumed.created, true);
  assert.equal(chatState(resumed.text)[0].stopped, false);
  assert.equal(describeChat(chatState(resumed.text)[0]).includes("stopped"), false);
  assert.equal(resumeChat(resumed.text, "main", AT).created, false);
  assert.equal(stopChat(journal, "nope", "x", AT).created, false, "an unknown chat is not stopped");
  assert.equal(resumeChat(journal, "nope", AT).created, false);
  assert.throws(() => renderChat({ kind: "stop", chat: "a\nb" }), /one line/);
});

test("property: a reason is scrubbed before it is stored, and /stop + /resume answer", () => {
  const journal = renameChat("", "main", "port", AT).text;
  const stopped = stopChat(journal, "main", "failed with ghp_abcdefghijklmnopqrstuvwxyz0123", AT);
  assert.equal(stopped.text.includes("ghp_abcdefghijklmnopqrstuvwxyz0123"), false, "a token-shaped reason is redacted");
  assert.match(stopped.text, /\[redacted\]/);
  const command = chatCommand("/stop main waiting on the gate", { text: journal, now: AT });
  assert.equal(command.created, true);
  assert.match(command.reply, /main is stopped\. \(waiting on the gate\)/);
  assert.equal(JSON.parse(command.text.trim().split("\n").pop()).reason, "waiting on the gate");
  const again = chatCommand("/stop main", { text: command.text, now: AT });
  assert.equal(again.created, false);
  assert.match(again.reply, /No change/);
  const resumed = chatCommand("/resume main", { text: command.text, now: AT });
  assert.equal(resumed.created, true);
  assert.match(resumed.reply, /main is back/);
  assert.equal(chatState(resumed.text)[0].stopped, false);
  assert.equal(chatCommand("not a command", { text: journal }).created, false);
});

test("the chat CLI stops, lists, resumes and checks the store", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-chats-"));
  try {
    const file = join(dir, "chats.jsonl");
    writeFileSync(file, renameChat("", "main", "the Ava port", AT).text);
    const run = (args) => execFileSync(process.execPath, ["scripts/ava-chat.mjs", "--file", file, ...args], { encoding: "utf8" });
    assert.match(run(["--stop", "main", "--reason", "the gate failed"]), /main is stopped/);
    assert.match(run(["--list"]), /main · the Ava port · stopped/);
    assert.match(run(["--check"]), /well-formed — 1 chat\(s\), 1 stopped/);
    assert.match(run(["/resume", "main"]), /main is back/);
    assert.match(run(["--list"]), /main · the Ava port$/m);
    assert.match(run(["/stop", "main"]), /main is stopped/);
    const lines = readFileSync(file, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
    assert.deepEqual(lines.map((line) => line.kind), ["rename", "stop", "resume", "stop"]);
    writeFileSync(file, "{}\n");
    let failed = null;
    try {
      run(["--check"]);
    } catch (error) {
      failed = error;
    }
    assert.equal(failed.status, 1, "a bad line fails --check");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
