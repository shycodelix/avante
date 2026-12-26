import test from "node:test";
import assert from "node:assert/strict";

import {
  cronMatchesManila,
  cronSets,
  manilaFields,
  nextCronSlot,
} from "../packages/avante-engine-sdk/src/reminders.js";

const MINUTE_MS = 60000;
const DAY_MS = 86400000;
const MANILA_OFFSET_MS = 8 * 3600000;

/** A correct hour-by-hour and minute-by-minute walk, kept here as the timing reference. */
function slowNextCronSlot(expression, instant, limitDays = 400) {
  const sets = cronSets(expression);
  if (!sets) return 0;
  let at = Math.floor(instant / MINUTE_MS) * MINUTE_MS;
  const end = at + limitDays * DAY_MS;
  while (at <= end) {
    const f = manilaFields(at);
    const dayMatches = sets[2].has(f.day) && sets[3].has(f.month) && sets[4].has(f.weekday);
    if (!dayMatches) {
      at += DAY_MS - ((at + MANILA_OFFSET_MS) % DAY_MS);
      continue;
    }
    if (!sets[1].has(f.hour)) {
      at += 3600000 - (at % 3600000);
      continue;
    }
    if (!sets[0].has(f.minute)) {
      at += MINUTE_MS;
      continue;
    }
    return at;
  }
  return 0;
}

/** The definition: the first Manila minute a cron line names at or after instant. */
function oracleNextCronSlot(expression, instant, limitDays) {
  const start = Math.floor(instant / MINUTE_MS) * MINUTE_MS;
  const end = start + limitDays * DAY_MS;
  for (let at = start; at <= end; at += MINUTE_MS) {
    if (cronMatchesManila(expression, at)) return at;
  }
  return 0;
}

test("R-527 property: nextCronSlot equals the minute-by-minute definition for seeded cron lines and start times", () => {
  const expressions = [
    "0 8 * * *",
    "*/30 * * * *",
    "15 6 * * 1",
    "0 0 1 * *",
    "59 23 * * *",
    "0,30 9-17 * * 1-5",
    "5 */6 1-15 * *",
    "45 23 31 12 *",
    "nope",
    "61 * * * *",
    "",
    "0 8 * *",
  ];
  let seed = 0x527c0de;
  const nextRandom = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const base = Date.parse("2026-12-14T12:30:20+08:00");
  for (const expression of expressions) {
    for (let i = 0; i < 8; i += 1) {
      const instant = base + Math.floor(nextRandom() * 45 * DAY_MS) + Math.floor(nextRandom() * 60) * MINUTE_MS;
      const limitDays = 2;
      const expected = oracleNextCronSlot(expression, instant, limitDays);
      assert.equal(
        nextCronSlot(expression, instant, limitDays),
        expected,
        `${JSON.stringify(expression)} at ${new Date(instant).toISOString()} agrees with the definition`,
      );
    }
  }
});

/* R-533: the fast path must stay fast, checked with a median against a stated
   absolute budget instead of a ratio of two noisy microsecond medians.

   Budget basis, per-call milliseconds:
   - 21 separate baseline runs on the pass-65 machine: fast path min 0.0010,
     median 0.0021, worst 0.0037; slow step walk min 0.0107, median 0.0211,
     worst 0.0341; ratio min 4.5x, median 10.2x, worst 14x (21/21 passed).
   - CI fast-path samples seen in the failing jobs: 0.0040 and 0.0057; CI slow
     samples: 0.0072 and 0.0087.
   Post-change spread over 20 consecutive runs with 21 batches on the same
   machine: fast min 0.0018, median 0.0034, worst 0.0066; slow min 0.0087,
   median 0.0143, worst 0.0221 (20/20 passed). The budget is 0.0120 ms per
   call: about 1.8x the post-change worst fast sample, 2.1x the worst CI fast
   sample, and below the baseline step-walk median of 0.0211 ms. A deliberate
   0.25 ms slowdown fails it. The ratio is logged for information only and is
   never asserted. */
const CRON_FAST_BUDGET_MS = 0.012;
const CRON_BATCHES = 21;
const CRON_CALLS_PER_BATCH = 1000;

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

test("R-533 speed property: median nextCronSlot per call stays under the measured absolute budget", () => {
  const specs = ["59 23 * * *", "*/30 * * * *", "0 8 * * *"];
  const instant = Date.parse("2026-12-14T12:01:20+08:00");
  for (const spec of specs) {
    for (let offset = 0; offset < 24; offset += 1) {
      const at = instant + offset * 3600000;
      assert.equal(nextCronSlot(spec, at), slowNextCronSlot(spec, at), `${spec} at +${offset}h keeps the same answer`);
    }
  }
  const measure = (run) => {
    // Warm up, then take the median of 21 timed batches of 1000 calls.
    for (let i = 0; i < CRON_CALLS_PER_BATCH; i += 1) run(i);
    const batches = [];
    for (let batch = 0; batch < CRON_BATCHES; batch += 1) {
      const start = performance.now();
      for (let i = 0; i < CRON_CALLS_PER_BATCH; i += 1) run(i);
      batches.push((performance.now() - start) / CRON_CALLS_PER_BATCH);
    }
    return median(batches);
  };
  const before = measure((i) => slowNextCronSlot(specs[i % specs.length], instant));
  const after = measure((i) => nextCronSlot(specs[i % specs.length], instant));
  console.log(`R-533 nextCronSlot per call — median of ${CRON_BATCHES}x${CRON_CALLS_PER_BATCH}: before ${before.toFixed(4)} ms (step walk), after ${after.toFixed(4)} ms (jump), ${(before / after).toFixed(1)}x faster; budget ${CRON_FAST_BUDGET_MS.toFixed(4)} ms`);
  assert.ok(
    after <= CRON_FAST_BUDGET_MS,
    `nextCronSlot median per call must stay at or under ${CRON_FAST_BUDGET_MS.toFixed(4)} ms, measured ${after.toFixed(4)} ms`,
  );
});
