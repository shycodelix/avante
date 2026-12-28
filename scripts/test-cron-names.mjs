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

  for (const line of ["0 9 * * FOO", "0 9 * * 8", "0 9 * FOO 1", "0 9 * 13 1", "0 9 * * MON-", "0 9 * * 1-MON"]) {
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
  assert.equal(cronMatchesManila("0 9 * JAN 1", manila("2027-01-01T09:00:00+08:00")), true);
  assert.equal(cronMatchesManila("0 9 * JAN 1", manila("2027-02-01T09:00:00+08:00")), false);
});

test("R-582 property: named fields agree with their numeric spelling over seeded instants", () => {
  const pairs = [
    ["0 9 * * MON-FRI", "0 9 * * 1-5"],
    ["30 8 * * SUN", "30 8 * * 0"],
    ["0 9 * * 7", "0 9 * * 0"],
    ["15 7 * JAN-MAR *", "15 7 * 1-3 *"],
    ["0 0 * * MON,WED,FRI", "0 0 * * 1,3,5"],
    ["0 0 * * 5-7", "0 0 * * 0,5,6"],
    ["0 0 * * SAT-SUN", "0 0 * * 0,6"],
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
