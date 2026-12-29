#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-582: standard cron month and weekday names and Sunday as 7.

   Invariants:
   - cronValid accepts case-insensitive JAN-DEC in the month field and SUN-SAT
     in the weekday field, in single values, lists, ranges and steps, and 7 as
     Sunday; cronSets and cronMatches see the same expanded values.
   - nextCronSlot("30 8 * * MON-FRI") from Friday 09:00 Manila gives Monday
     08:30 Manila.
   - Unknown names (FOO) and out-of-range values (8, 13) stay invalid.
   - Name and numeric spellings agree over seeded random instants.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { cronMatches, cronValid } from "../packages/avante-engine-sdk/src/ai-cli.js";
import { cronMatchesManila, cronSets, nextCronSlot } from "../packages/avante-engine-sdk/src/reminders.js";

import * as r609SdkCron from "../packages/avante-engine-sdk/src/ai-cli.js";
import * as r609EmbeddedCron from "../packages/avante-embedded/src/ai-cli.js";
import * as r609SdkReminders from "../packages/avante-engine-sdk/src/reminders.js";
import * as r609EmbeddedReminders from "../packages/avante-embedded/src/reminders.js";

const MINUTE = 60000;
const manila = (text) => Date.parse(text);

test("R-582 fail-before/pass-after: names and Sunday as 7 are valid, match and schedule", () => {
  for (const line of [
    "0 9 * * MON-FRI",
    "0 9 * * mon-fri",
    "0 9 * * 7",
    "0 9 * JAN 1",
    "30 8 * * SUN",
    "0 0 1 JAN-MAR *",
    "0 0 * * MON,WED,FRI",
    "0 0 * * 5-7",
    "0 0 * * SUN/2",
    "0 0 1-31/5 JAN-JUN *",
    "0 9 * dec 0",
  ]) assert.equal(cronValid(line), true, `cronValid ${line}`);

  for (const line of ["0 9 * * FOO", "0 9 * * 8", "0 9 * FOO 1", "0 9 * 13 1", "0 9 * * MON-", "0 9 * * MOM"]) {
    assert.equal(cronValid(line), false, `cronValid rejects ${line}`);
  }

  assert.deepEqual([...cronSets("0 9 * * MON-FRI")[4]], [1, 2, 3, 4, 5]);
  assert.deepEqual([...cronSets("0 9 * * 7")[4]], [0]);
  assert.deepEqual([...cronSets("0 9 * * 5-7")[4]], [0, 5, 6]);
  assert.deepEqual([...cronSets("0 9 * JAN-MAR *")[3]], [1, 2, 3]);
  assert.equal(cronSets("0 9 * * FOO"), null);

  const sunday = new Date("2026-12-27T09:00:00Z");
  assert.equal(sunday.getUTCDay(), 0);
  assert.equal(cronMatches("0 9 * * 7", sunday), true, "weekday 7 matches Sunday");
  assert.equal(cronMatches("0 9 * * SUN", sunday), true);
  assert.equal(cronMatches("0 9 * * MON-FRI", new Date("2026-12-28T09:00:00Z")), true);
  assert.equal(cronMatches("0 9 * * MON-FRI", sunday), false);

  const friday = manila("2026-12-25T09:00:00+08:00");
  const next = nextCronSlot("30 8 * * MON-FRI", friday);
  assert.equal(new Date(next).toISOString(), new Date(manila("2026-12-28T08:30:00+08:00")).toISOString());
  assert.equal(cronMatchesManila("0 9 1 JAN *", manila("2027-01-01T09:00:00+08:00")), true);
  assert.equal(cronMatchesManila("0 9 1 JAN *", manila("2027-02-01T09:00:00+08:00")), false);
});

test("R-582 property: named fields agree with their numeric spelling over seeded instants", () => {
  const pairs = [
    ["0 9 * * MON-FRI", "0 9 * * 1-5"],
    ["30 8 * * SUN", "30 8 * * 0"],
    ["0 9 * * 7", "0 9 * * 0"],
    ["15 7 * JAN-MAR *", "15 7 * 1-3 *"],
    ["0 0 * * MON,WED,FRI", "0 0 * * 1,3,5"],
    ["0 0 * * 5-7", "0 0 * * 0,5,6"],
    ["0 0 * * SAT,SUN", "0 0 * * 0,6"],
  ];
  let seed = 0x582c0de;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);
  const base = manila("2026-12-25T00:00:00+08:00");
  for (const [named, numeric] of pairs) {
    assert.equal(cronValid(numeric), true, `numeric ${numeric}`);
    assert.deepEqual([...cronSets(named).map((s) => [...s].sort((a, b) => a - b))], [...cronSets(numeric).map((s) => [...s].sort((a, b) => a - b))], `sets ${named}`);
    for (let i = 0; i < 40; i += 1) {
      const at = base + Math.floor(random() * 90 * 24 * 60) * MINUTE;
      assert.equal(cronMatchesManila(named, at), cronMatchesManila(numeric, at), `${named} at ${new Date(at).toISOString()}`);
    }
  }
});

const r609Modes = [
  ["SDK", r609SdkCron, r609SdkReminders],
  ["embedded", r609EmbeddedCron, r609EmbeddedReminders],
];
const allMonths = Array.from({ length: 12 }, (_, i) => i + 1);
const allWeekdays = Array.from({ length: 7 }, (_, i) => i);
const allDays = Array.from({ length: 31 }, (_, i) => i + 1);
const namePairs = [
  [3, [
    ["JAN", "1"], ["jan", "1"], ["Dec", "12"], ["JAN-MAR", "1-3"],
    ["JAN-12", "1-12"], ["01-JAN", "01-1"], ["JAN/2", "1/2"], ["JAN-DEC/3", "1-12/3"],
    ["JAN,MAR,DEC", "1,3,12"], ["JAN,*/2", "1,*/2"], ["JAN-012", "1-012"], ["FEB/01", "2/01"],
    ["*,JAN", "*,1"], ["JAN,4-6", "1,4-6"], ["2-MAR/2", "2-3/2"], ["APR-JUL/10", "4-7/10"],
  ]],
  [4, [
    ["SUN", "0"], ["mon", "1"], ["SAT", "6"], ["SUN/2", "0/2"],
    ["MON-FRI/2", "1-5/2"], ["MON-5", "1-5"], ["1-FRI/2", "1-5/2"], ["FRI-7/2", "5-7/2"],
    ["SUN-7", "0-7"], ["MON,WED,FRI", "1,3,5"], ["7,SUN", "7,0"], ["SAT,7", "6,7"],
    ["MON,*/02", "1,*/02"], ["*,SUN", "*,0"], ["MON,5-7", "1,5-7"], ["SUN-0", "0-0"],
  ]],
];
const r609CronLine = (index, field) => index === 3 ? `0 9 * ${field} *` : `0 9 * * ${field}`;
const cronValues = (expression, reminders) => reminders.cronSets(expression)?.map((set) => [...set]) ?? null;

// Recorded from the existing matcher on the pre-fix source, including permissive
// numeric-only/unmapped components. Admission changes only alias-bearing fields.
const legacyFields = [
  [3, [
    ["1,FOO", [1]], ["1-13", allMonths], ["1,", [1]], ["1,,2", [1, 2]],
    ["1,MON", [1]], ["1,JANITOR", [1]], ["1-5", [1, 2, 3, 4, 5]], ["*/2", [1, 3, 5, 7, 9, 11]],
    ["1/2", [1, 3, 5, 7, 9, 11]], ["1", [1]], ["13", null], ["FOO", null],
    ["0-1", [1]], ["1,0-99", allMonths], ["1,13", [1]],
  ]],
  [4, [
    ["1,FOO", [1]], ["5-8", [5, 6]], ["1,", [1]], ["1,,2", [1, 2]],
    ["1,JAN", [1]], ["1,MONDAY", [1]], ["1-5", [1, 2, 3, 4, 5]], ["*/2", [0, 2, 4, 6]],
    ["1/2", [1, 3, 5]], ["7/2", [0]], ["5-7", [0, 5, 6]], ["7", [0]],
    ["0", [0]], ["8", null], ["0-8", allWeekdays], ["4/3", [4]], ["FOO", null], ["1,99", [1]],
  ]],
];
const legacyExpressions = [
  ["0 9 31 2 *", [[0], [9], [31], [2], allWeekdays]],
  ["0 9 29 2 *", [[0], [9], [29], [2], allWeekdays]],
  ["0,MON 9 * JAN *", [[0], [9], allDays, [1], allWeekdays]],
  ["0 9 * JAN 1,FOO", [[0], [9], allDays, [1], [1]]],
  ["0 9 * 1,FOO MON", [[0], [9], allDays, [1], [1]]],
];

for (const [mode, cron, reminders] of r609Modes) {
  test(`R-609 ${mode}: 32 valid named fields retain numeric match and set parity`, () => {
    let count = 0;
    for (const [index, fields] of namePairs) for (const [named, numeric] of fields) {
      const line = r609CronLine(index, named), reference = r609CronLine(index, numeric);
      assert.equal(cron.cronValid(line), true, line);
      assert.equal(cron.cronValid(reference), true, reference);
      assert.deepEqual(cronValues(line, reminders), cronValues(reference, reminders), line);
      // Fixed samples cover every month and weekday. No scheduler runs.
      for (let month = 0; month < 12; month++) for (let day = 1; day <= 7; day++) {
        const at = Date.UTC(2027, month, day, 9);
        assert.equal(cron.cronMatches(line, new Date(at)), cron.cronMatches(reference, new Date(at)), line);
        assert.equal(reminders.cronMatchesManila(line, at - 8 * 60 * MINUTE), reminders.cronMatchesManila(reference, at - 8 * 60 * MINUTE), line);
      }
      count++;
    }
    assert.equal(count, 32);
  });
  test(`R-609 ${mode}: 38 legacy numeric, unmapped, other-field and calendar controls are unchanged`, () => {
    let count = 0;
    for (const [index, fields] of legacyFields) for (const [field, expected] of fields) {
      const line = r609CronLine(index, field);
      assert.equal(cron.cronValid(line), expected !== null, line);
      assert.deepEqual(cronValues(line, reminders)?.[index] ?? null, expected, line);
      count++;
    }
    for (const [line, sets] of legacyExpressions) {
      assert.equal(cron.cronValid(line), true, line);
      assert.deepEqual(cronValues(line, reminders), sets, line);
      count++;
    }
    assert.equal(count, 38);
  });
}
