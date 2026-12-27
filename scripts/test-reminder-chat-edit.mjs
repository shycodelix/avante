#!/usr/bin/env node
/* R-555 (pass 77): a reminder's chat can be changed with editReminder(), the
   ava-remind --edit --chat flag and Telegram /remind edit <id> chat <name>.
   Fails before chat is an editable field and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as reminders from "../packages/avante-engine-sdk/src/reminders.js";
import { AVA_CLI_HELP, cliHelpText } from "./lib/ava-cli-help.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "scripts", "ava-remind.mjs");
const NOW_TEXT = "2026-12-26T10:30:00+08:00";
const NOW = Date.parse(NOW_TEXT);

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function runCli(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

function reminderOf(text, id) {
  return reminders.reminderState(text).find((entry) => entry.id === id);
}

test("R-555 fail-before / pass-after: editReminder changes chat, appends one edit line and keeps the original bytes", () => {
  const added = reminders.addReminder("", { text: "call mum", when: "2026-12-26 15:00", chat: "main", now: NOW });
  const base = added.text;
  const id = added.id;
  const out = reminders.editReminder(base, id, { chat: "work" }, NOW);
  assert.equal(out.created, true, "chat is an edit");
  assert.ok(out.text.startsWith(base), "the original reminder line stays byte for byte");
  assert.equal(reminderOf(out.text, id).chat, "work");
  const editLine = JSON.parse(out.text.trimEnd().split("\n").at(-1));
  assert.deepEqual(editLine, { kind: "edit", id, chat: "work", day: "2026-12-26" });
  assert.equal(reminders.editReminder(out.text, id, { chat: "work" }, NOW).created, false, "same chat is no change");
  assert.equal(reminders.checkReminders(out.text).length, 0, "a chat edit line is well formed");

  const spaced = reminders.editReminder(out.text, id, { chat: "  family group  " }, NOW);
  assert.equal(reminderOf(spaced.text, id).chat, "family group", "the chat name is trimmed");
  const moved = reminders.editReminder(spaced.text, id, { text: "call dad" }, NOW);
  assert.equal(reminderOf(moved.text, id).chat, "family group", "a later text edit keeps the edited chat");

  assert.throws(() => reminders.editReminder(base, id, { chat: "" }, NOW), /needs a chat/);
  assert.throws(() => reminders.editReminder(base, id, { chat: "   " }, NOW), /needs a chat/);
  assert.throws(() => reminders.editReminder(base, id, { chat: "a\nb" }, NOW), /chat is one line/);
  assert.throws(() => reminders.editReminder(base, id, {}, NOW), /at least one of text, prompt, when or repeat.*chat/);
  const missing = reminders.editReminder(base, "r-999999", { chat: "work" }, NOW);
  assert.equal(missing.created, false);
  assert.equal(missing.text, base);
  const cancelled = reminders.cancelReminder(base, id, NOW).text;
  const off = reminders.editReminder(cancelled, id, { chat: "work" }, NOW);
  assert.equal(off.created, false, "a cancelled reminder is not edited");
  assert.equal(off.text, cancelled);
});

test("R-555 fail-before / pass-after: ava-remind --edit --chat changes the chat seen by --due", () => {
  const root = mkdtempSync(join(tmpdir(), "ava-remind-chat-"));
  try {
    const file = join(root, "reminders.jsonl");
    const added = reminders.addReminder("", { text: "call mum", when: "2026-12-26 15:00", chat: "main", now: NOW });
    const id = added.id;
    const base = added.text;
    writeFileSync(file, base, "utf8");

    const edit = runCli(["--edit", id, "--chat", "work", "--file", file, "--now", NOW_TEXT]);
    assert.equal(edit.status, 0, edit.stderr);
    assert.equal(edit.stderr, "");
    assert.match(edit.stdout, new RegExp(`${id} edited: call mum`));
    const journal = readFileSync(file, "utf8");
    assert.ok(journal.startsWith(base), "CLI edit appends and never rewrites the reminder");
    assert.equal(reminderOf(journal, id).chat, "work");
    assert.equal(JSON.parse(journal.trimEnd().split("\n").at(-1)).chat, "work");
    assert.equal(runCli(["--check", "--file", file]).status, 0, "the edited journal passes --check");

    const bad = runCli(["--edit", id, "--chat", "", "--file", file, "--now", NOW_TEXT]);
    assert.equal(bad.status, 1, "an empty chat is refused");
    assert.match(bad.stderr, /needs a chat/);
    assert.equal(readFileSync(file, "utf8"), journal, "a refused edit leaves the journal unchanged");
    const noId = runCli(["--edit", "--chat", "work", "--file", file]);
    assert.equal(noId.status, 2);
    assert.match(noId.stderr, /--edit <id>.*--chat <chat>/);

    const due = runCli(["--due", "--file", file, "--now", "2026-12-26T15:00:30+08:00"]);
    assert.equal(due.status, 0, due.stderr);
    const line = JSON.parse(due.stdout.trim());
    assert.equal(line.id, id);
    assert.equal(line.chat, "work", "--due sends the edited chat");
    assert.equal(line.text, "call mum");

    const again = runCli(["--edit", id, "--chat", "work", "--file", file, "--now", NOW_TEXT]);
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout, "No change: already fired.\n", "a fired one-off reminder is not edited");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-555 fail-before / pass-after: Telegram /remind edit chat changes the stored chat without mutation on bad forms", () => {
  const added = reminders.remindCommand("/remind 14:00 call mum", { text: "", now: NOW });
  const id = reminders.reminderState(added.text)[0].id;
  assert.equal(reminderOf(added.text, id).chat, "main");
  const out = reminders.remindCommand(`/remind edit ${id} chat family`, { text: added.text, now: NOW });
  assert.equal(out.text.startsWith(added.text), true, "Telegram edit appends one line");
  assert.equal(reminderOf(out.text, id).chat, "family");
  assert.match(out.reply, new RegExp(`${id} edited: call mum`));
  assert.equal(reminders.checkReminders(out.text).length, 0);

  const spaced = reminders.remindCommand(`/remind edit ${id} chat work room`, { text: out.text, now: NOW });
  assert.equal(reminderOf(spaced.text, id).chat, "work room");
  const missing = reminders.remindCommand(`/remind edit ${id} chat`, { text: spaced.text, now: NOW });
  assert.match(missing.reply, /text\|at\|prompt\|repeat\|chat <value>/);
  assert.equal(missing.text, spaced.text, "missing value leaves the journal unchanged");
  const badTarget = reminders.remindCommand("/remind edit r-999999 chat work", { text: spaced.text, now: NOW });
  assert.match(badTarget.reply, /No change: no such reminder/);
  assert.equal(badTarget.text, spaced.text);
});

test("R-555 property: SDK and CLI chat edits match on 20 seeded chat names and preserve every earlier byte", () => {
  const rng = seeded(555);
  const root = mkdtempSync(join(tmpdir(), "ava-remind-chat-prop-"));
  const names = ["work", " family group ", "ops-room", "desk_2", "room with spaces", "main", "team-alpha", "quiet chat"];
  try {
    const file = join(root, "reminders.jsonl");
    for (let i = 0; i < 20; i += 1) {
      const rawName = `${names[Math.floor(rng() * names.length)]}${i % 3 === 0 ? ` ${i}` : ""}`;
      const added = reminders.addReminder("", { text: `reminder ${i}`, when: "2026-12-26 15:00", chat: "main", now: NOW });
      const base = added.text;
      const id = added.id;
      const expected = reminders.editReminder(base, id, { chat: rawName }, NOW).text;
      assert.equal(reminderOf(expected, id).chat, rawName.trim());
      assert.ok(expected.startsWith(base));
      assert.equal(reminders.checkReminders(expected).length, 0);
      if (i < 10) {
        writeFileSync(file, base, "utf8");
        const run = runCli(["--edit", id, "--chat", rawName, "--file", file, "--now", NOW_TEXT]);
        assert.equal(run.status, 0, `case ${i}: ${run.stderr}`);
        assert.equal(run.stderr, "", `case ${i} writes no stderr`);
        const wrote = readFileSync(file, "utf8");
        assert.equal(wrote, expected, `case ${i} CLI equals editReminder for ${JSON.stringify(rawName)}`);
        assert.ok(wrote.startsWith(base), `case ${i} keeps the original line bytes`);
        assert.equal(reminderOf(wrote, id).chat, rawName.trim());
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("R-555 help and docs: --edit names --chat and Telegram names chat in both directions", () => {
  const help = cliHelpText("remind");
  assert.equal(help, AVA_CLI_HELP.remind.body.trimEnd());
  assert.match(help, /--edit <id> \[--text "<text>"\] \[--prompt "<text>"\] \[--at "<when>"\] \[--repeat "<cron\|none>"\] \[--chat <chat>\]/);
  assert.match(help, /--chat <chat>\s+send the reminder to a named chat \(default main\)/);
  const source = readFileSync(CLI, "utf8");
  assert.match(source, /if \(has\("chat"\)\) changes\.chat = arg\("chat"\)/);
  assert.match(source, /--edit <id> \[--text "<text>"\] \[--prompt "<text>"\] \[--at "<when>"\] \[--repeat "<cron\|none>"\] \[--chat <chat>\]/);
  const docs = readFileSync(join(ROOT, "docs", "ava-reminders.md"), "utf8");
  assert.match(docs, /--repeat "<cron\|none>"` and `--chat "<chat>"/);
  assert.match(docs, /Telegram uses\s+`<field>` as `text`, `at`, `prompt` \(with `-` to clear\), `repeat` or `chat`/);
});
