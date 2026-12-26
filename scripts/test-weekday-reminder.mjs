#!/usr/bin/env node
/* R-512 (pass 81): named Manila reminder times. Tomorrow and weekday names
   with an optional clock (default 09:00) resolve to the next matching Manila
   wall clock after now. Explicit dates, clocks, relative durations and
   impossible-date rejection keep their behavior. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { parseManila, remindCommand } from "../packages/avante-engine-sdk/src/reminders.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(root, "scripts", "ava-remind.mjs");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const OFFSET = 8 * 3600000;
const DAY = 86400000;
const NOW = Date.parse("2026-12-26T13:47:00+08:00"); // Saturday in Manila
const stamp = (ms) => new Date(ms + OFFSET).toISOString().slice(0, 19).replace("T", " ");
const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

test("R-512 tomorrow and weekday forms resolve to exact Manila instants", () => {
  assert.equal(parseManila("tomorrow", NOW), Date.UTC(2026, 11, 27, 1, 0));
  assert.equal(parseManila("tomorrow 9am", NOW), Date.UTC(2026, 11, 27, 1, 0));
  assert.equal(parseManila("tomorrow 15:00", NOW), Date.UTC(2026, 11, 27, 7, 0));
  assert.equal(parseManila("tomorrow 12am", NOW), Date.UTC(2026, 11, 26, 16, 0));
  assert.equal(parseManila("tomorrow 12pm", NOW), Date.UTC(2026, 11, 27, 4, 0));
  assert.equal(parseManila("monday 8:00pm", NOW), Date.UTC(2026, 11, 28, 12, 0));
  assert.equal(parseManila("next monday 8:00pm", NOW), Date.UTC(2026, 11, 28, 12, 0));
  assert.equal(parseManila("saturday 5pm", NOW), Date.UTC(2026, 11, 26, 9, 0), "today's clock still ahead stays today");
  assert.equal(parseManila("saturday 9am", NOW), Date.UTC(2027, 0, 2, 1, 0), "today's clock already past moves a week");
  assert.equal(parseManila("saturday 9am", Date.UTC(2026, 11, 26, 1, 0)), Date.UTC(2027, 0, 2, 1, 0), "strictly after now");
  assert.equal(parseManila("saturday", NOW), Date.UTC(2027, 0, 2, 1, 0), "bare day defaults to 09:00 Manila");
  assert.equal(parseManila("sunday", NOW), Date.UTC(2026, 11, 27, 1, 0));
  assert.equal(parseManila("next friday", NOW), Date.UTC(2027, 0, 1, 1, 0));
  assert.equal(parseManila("fri 8:30pm", NOW), Date.UTC(2027, 0, 1, 12, 30));
  assert.equal(parseManila("thurs 6am", NOW), Date.UTC(2026, 11, 30, 22, 0));
});

test("R-512 invalid day phrases are not times", () => {
  for (const bad of [
    "tomorrow 25:00", "tomorrow 12:60", "tomorrow 13pm", "tomorrow foo",
    "tomorrow 9am extra", "friday 25:00", "next friday nonsense", "someday",
    "tomorrow9am", "next friday 13pm", "next tomorrow 9am",
  ]) {
    assert.equal(parseManila(bad, NOW), 0, bad);
  }
});

test("R-512 property: generated weekday phrases name the next matching wall clock", () => {
  let seed = 0x512da7;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const bases = [
    NOW,
    Date.parse("2026-12-31T23:30:00+08:00"),
    Date.parse("2028-02-28T07:15:00+08:00"),
    Date.parse("2026-03-01T00:05:00+08:00"),
    Date.parse("2027-01-01T09:00:00+08:00"),
  ];
  for (let i = 0; i < 120; i += 1) {
    const now = bases[Math.floor(random() * bases.length)];
    const wd = Math.floor(random() * 7);
    const hour = Math.floor(random() * 24);
    const minute = Math.floor(random() * 60);
    const clock = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    const prefix = random() < 0.5 ? "next " : "";
    const phrase = `${prefix}${DAY_NAMES[wd]} ${clock}`;
    const d = new Date(now + OFFSET);
    const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hour, minute) - OFFSET;
    let want = base;
    if (!(d.getUTCDay() === wd && base > now)) {
      let delta = (wd - d.getUTCDay() + 7) % 7;
      if (delta === 0) delta = 7;
      want = base + delta * DAY;
    }
    const got = parseManila(phrase, now);
    assert.equal(got, want, phrase);
    assert.ok(got > now, `${phrase} must be future`);
    const target = new Date(got + OFFSET);
    assert.equal(target.getUTCDay(), wd, `${phrase} weekday`);
    assert.equal(target.getUTCHours(), hour, `${phrase} hour`);
    assert.equal(target.getUTCMinutes(), minute, `${phrase} minute`);
    assert.ok(got - 7 * DAY <= now, `${phrase} must be the next matching weekday`);
  }
});

test("R-512 property: tomorrow crosses month and year ends at the same Manila clock", () => {
  const bases = [
    "2026-12-26T13:47:00+08:00",
    "2026-12-31T23:59:00+08:00",
    "2026-02-28T09:00:00+08:00",
    "2028-02-28T09:00:00+08:00",
    "2026-01-31T18:30:00+08:00",
  ];
  for (const text of bases) {
    const now = Date.parse(text);
    const d = new Date(now + OFFSET);
    for (const [clock, hour, minute] of [["", 9, 0], ["9am", 9, 0], ["8:15pm", 20, 15], ["00:30", 0, 30]]) {
      const phrase = clock ? `tomorrow ${clock}` : "tomorrow";
      const want = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, hour, minute) - OFFSET;
      assert.equal(parseManila(phrase, now), want, `${text} -> ${phrase}`);
    }
  }
});

test("R-512 regression: explicit dates, relative durations and impossible dates keep behavior", () => {
  assert.equal(parseManila("2026-12-26 15:00", NOW), Date.UTC(2026, 11, 26, 7, 0));
  assert.equal(parseManila("8:00pm", NOW), Date.UTC(2026, 11, 26, 12, 0));
  assert.equal(parseManila("in 2 hours", NOW), NOW + 2 * 3600000);
  assert.equal(parseManila("2h 30m", NOW), NOW + 150 * 60000);
  assert.equal(parseManila("2026-02-30 09:00", NOW), 0);
  assert.equal(parseManila("2026-12-26T24:00:00+08:00", NOW), 0);
});

test("R-512 command and CLI: /remind and ava-remind accept named day times, refuse bad ones", () => {
  for (const [input, said, when, display] of [
    ["/remind tomorrow 9am water plants", "water plants", "2026-12-27T09:00:00+08:00", "2026-12-27 09:00"],
    ["/remind next friday 8:00pm call mum", "call mum", "2027-01-01T20:00:00+08:00", "2027-01-01 20:00"],
  ]) {
    const command = remindCommand(input, { text: "", now: NOW });
    assert.match(command.reply, new RegExp(`r-000001 set: ${said}, ${display} Manila`));
    const record = JSON.parse(command.text.trim());
    assert.equal(record.text, said);
    assert.equal(record.when, when);
  }
  const badCommand = remindCommand("/remind tomorrow 25:00 bad", { text: "", now: NOW });
  assert.equal(badCommand.text, "", "bad day phrase must not write");
  assert.match(badCommand.reply, /I need a time first/);
  assert.equal(stamp(parseManila("tomorrow", NOW)), "2026-12-27 09:00:00");

  const dir = mkdtempSync(join(tmpdir(), "ava-remind-weekday-"));
  try {
    const file = join(dir, "reminders.jsonl");
    const bought = read("docs", "ava-reminders.md");
    assert.ok(bought.length > 0);
    const out = execFileSync(process.execPath, [
      CLI, "--add", "next friday 8:00pm", "call mum", "--now", "2026-12-26T13:47:00+08:00", "--file", file,
    ], { encoding: "utf8" });
    assert.match(out, /r-000001 set: call mum, 2027-01-01 20:00 Manila/);
    const journal = readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(journal.length, 1);
    assert.equal(journal[0].text, "call mum");
    assert.equal(journal[0].when, "2027-01-01T20:00:00+08:00");
    assert.throws(() => execFileSync(process.execPath, [
      CLI, "--add", "tomorrow 25:00", "bad", "--now", "2026-12-26T13:47:00+08:00", "--file", join(dir, "bad.jsonl"),
    ], { encoding: "utf8", stdio: "pipe" }));
    assert.equal(existsSync(join(dir, "bad.jsonl")), false, "bad day phrase must not create a journal");
    const fallback = execFileSync(process.execPath, [
      CLI, "--add", "tomorrow", "call mum", "--now", "2026-12-26T13:47:00+08:00", "--file", join(dir, "default.jsonl"),
    ], { encoding: "utf8" });
    assert.match(fallback, /r-000001 set: call mum, 2026-12-27 09:00 Manila/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
