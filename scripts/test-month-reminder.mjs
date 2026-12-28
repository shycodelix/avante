#!/usr/bin/env node
/* R583: month-name reminder dates parse as Manila time in both day orders,
   with or without an explicit year and clock, and impossible dates stay 0. */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { addReminder, parseManila, remindCommand } from "../packages/avante-engine-sdk/src/reminders.js";

const CLI = fileURLToPath(new URL("./ava-remind.mjs", import.meta.url));
const NOW = Date.parse("2026-12-28T10:00:00+08:00");
const DHAKA = 8 * 3600000;
const manila = (year, month, day, hour = 9, minute = 0) =>
  Date.UTC(year, month - 1, day, hour, minute) - DHAKA;
const MONTHS = [
  ["Jan", "January"], ["Feb", "February"], ["Mar", "March"], ["Apr", "April"],
  ["May", "May"], ["Jun", "June"], ["Jul", "July"], ["Aug", "August"],
  ["Sep", "September"], ["Oct", "October"], ["Nov", "November"], ["Dec", "December"],
];
const impossible = ["Feb 30 9am", "Feb 29 9am", "Feb 29 2026 9am", "Apr 31 9am", "Jun 31 9am", "Sep 31 9am", "Nov 31 9am", "Dec 32 9am", "31 Dec 25:00", "31 Dec 9:60", "31 Dec 13pm", "Foo 31 9am"];

test("month-name dates parse in both orders, with optional year and clock, case-insensitively", () => {
  const cases = [
    ["Dec 31 9am", manila(2026, 12, 31, 9, 0)],
    ["31 Dec 09:30", manila(2026, 12, 31, 9, 30)],
    ["December 31 2026 9am", manila(2026, 12, 31, 9, 0)],
    ["31 Dec", manila(2026, 12, 31, 9, 0)],
    ["Dec 28 9am", manila(2027, 12, 28, 9, 0)],
    ["Dec 28 11am", manila(2026, 12, 28, 11, 0)],
    ["dEc 31 9:30pm", manila(2026, 12, 31, 21, 30)],
    ["31 DECEMBER 2026 09:30", manila(2026, 12, 31, 9, 30)],
    ["31 Dec 2026", manila(2026, 12, 31, 9, 0)],
    ["31 Dec 2026 10am", manila(2026, 12, 31, 10, 0)],
    ["Feb 29 2028 9am", manila(2028, 2, 29, 9, 0)],
    ["29 February 2028", manila(2028, 2, 29, 9, 0)],
  ];
  for (const [text, want] of cases) assert.equal(parseManila(text, NOW), want, text);
  for (const bad of impossible) assert.equal(parseManila(bad, NOW), 0, bad);
  assert.throws(() => addReminder("", { text: "bad", when: "Feb 30 9am", now: NOW }), /reminders: that time is not a time/);
});

test("seeded property: month-name dates match a Manila reference year for valid days and refuse impossible days", () => {
  let seed = 583;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const refNow = Date.parse("2026-06-15T10:00:00+08:00");
  const refFields = { year: 2026, month: 6, day: 15 };
  const clocks = [["", 9, 0], [" 9am", 9, 0], [" 09:30", 9, 30], [" 8:15pm", 20, 15], [" 12am", 0, 0], [" 12pm", 12, 0]];
  const scramble = (text) => [...text].map((char, index) => (index % 2 ? char.toUpperCase() : char.toLowerCase())).join("");
  for (let round = 0; round < 80; round += 1) {
    const monthIndex = Math.floor(random() * 12);
    const day = 1 + Math.floor(random() * 28);
    const month = scramble(random() < 0.5 ? MONTHS[monthIndex][0] : MONTHS[monthIndex][1]);
    const [clock, hour, minute] = clocks[Math.floor(random() * clocks.length)];
    const explicitYear = random() < 0.25 ? 2027 : 0;
    const yearPart = explicitYear ? ` ${explicitYear}` : "";
    const phrase = random() < 0.5
      ? `${month} ${day}${yearPart}${clock}`
      : `${day} ${month}${yearPart}${clock}`;
    let expectedYear = explicitYear || refFields.year;
    if (!explicitYear) {
      const candidate = manila(expectedYear, monthIndex + 1, day, hour, minute);
      if (candidate <= refNow) expectedYear += 1;
    }
    const want = manila(expectedYear, monthIndex + 1, day, hour, minute);
    assert.equal(parseManila(phrase, refNow), want, phrase);
  }
  for (let month = 1; month <= 12; month += 1) {
    const days = new Date(Date.UTC(2026, month, 0)).getUTCDate();
    for (const day of [0, days + 1, 32]) {
      const shortName = MONTHS[month - 1][0];
      const fullName = MONTHS[month - 1][1];
      for (const phrase of [
        `${shortName} ${day} 9am`, `${day} ${shortName} 9am`,
        `${fullName} ${day} 2026`, `${day} ${fullName} 2026 09:30`,
      ]) {
        assert.equal(parseManila(phrase, NOW), 0, phrase);
      }
    }
  }
});

test("numeric dates, clocks, relative times and named days keep their existing behavior", () => {
  assert.equal(parseManila("2026-12-26 15:00", NOW), manila(2026, 12, 26, 15, 0));
  assert.equal(parseManila("2026-12-26", NOW), manila(2026, 12, 26, 9, 0));
  assert.equal(parseManila("8:00pm", NOW), manila(2026, 12, 28, 20, 0));
  assert.equal(parseManila("9:00am", NOW), manila(2026, 12, 29, 9, 0));
  assert.equal(parseManila("in 2 hours", NOW), NOW + 2 * 3600000);
  assert.equal(parseManila("tomorrow 9am", NOW), manila(2026, 12, 29, 9, 0));
  assert.equal(parseManila("next friday 8:00pm", NOW), manila(2027, 1, 1, 20, 0));
  assert.equal(parseManila("2028-02-29 09:30", NOW), manila(2028, 2, 29, 9, 30));
  assert.equal(parseManila("2026-02-30 09:00", NOW), 0);
  assert.equal(parseManila("2026-12-26T24:00:00+08:00", NOW), 0);
});

test("CLI writes the same reminder journal shape for a month-name date and refuses impossible dates", () => {
  const dir = mkdtempSync(join(tmpdir(), "ava-remind-month-"));
  try {
    const file = join(dir, "reminders.jsonl");
    const good = spawnSync(process.execPath, [
      CLI, "--file", file, "--now", "2026-12-28T10:00:00+08:00", "--add", "Dec 31 9am", "call mum",
    ], { encoding: "utf8" });
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /r-000001 set: call mum, 2026-12-31 09:00 Manila/);
    const journal = readFileSync(file, "utf8").trim().split("\n");
    assert.equal(journal.length, 1);
    assert.deepEqual(JSON.parse(journal[0]), {
      kind: "remind", id: "r-000001", chat: "main", text: "call mum",
      when: "2026-12-31T09:00:00+08:00", repeat: "none", created: "2026-12-28T10:00:00+08:00", fired: [],
    });

    const missing = join(dir, "bad.jsonl");
    const bad = spawnSync(process.execPath, [
      CLI, "--file", missing, "--now", "2026-12-28T10:00:00+08:00", "--add", "Feb 30 9am", "bad",
    ], { encoding: "utf8" });
    assert.notEqual(bad.status, 0, "the CLI refuses an impossible month-name date");
    assert.match(bad.stderr, /usage: ava-remind|not a time/i);
    assert.equal(existsSync(missing), false, "a refused date creates no journal");

    const existing = join(dir, "existing.jsonl");
    const prior = readFileSync(file, "utf8");
    writeFileSync(existing, prior, "utf8");
    const refused = spawnSync(process.execPath, [
      CLI, "--file", existing, "--now", "2026-12-28T10:00:00+08:00", "--add", "Apr 31 9am", "bad",
    ], { encoding: "utf8" });
    assert.notEqual(refused.status, 0);
    assert.equal(readFileSync(existing, "utf8"), prior, "a refused date leaves the journal unchanged");

    const command = remindCommand("/remind 31 Dec 09:30 call mum", { text: "", now: NOW });
    assert.match(command.reply, /r-000001 set: call mum, 2026-12-31 09:30 Manila/);
    assert.equal(JSON.parse(command.text.trim()).when, "2026-12-31T09:30:00+08:00");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
