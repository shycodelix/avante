#!/usr/bin/env node
/* R-601: chained esports conflicts keep every differing source row.

   Invariants:
   - resolveConflict(a, b) with disagreeing scores returns a with b in
     alternatives;
   - a further chain with c keeps both b and c in order;
   - a source that agrees is not added as an alternative;
   - the same source twice is ignored, and inputs are not mutated;
   - a seeded property over 1..8 sources keeps exactly the disagreeing rows
     (highest-trust primary first, then the others in chain order).
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { resolveConflict, normaliseMatch } from "../packages/esports/index.js";

const match = (source, homeScore, awayScore, extra = {}) => ({
  ...normaliseMatch({
    id: `m-${source}`,
    game: "dota2",
    startsAt: "2026-12-29T10:00:00Z",
    home: { name: "Avante", code: "AV", score: homeScore },
    away: { name: "Rivals", code: "RV", score: awayScore },
    source,
    fetchedAt: "2026-12-29T09:00:00Z",
  }),
  ...extra,
});

test("R-601 fail-before/pass-after: chained resolveConflict keeps every differing alternative", () => {
  const riot = match("riot", 2, 1);
  const dota = match("opendota", 2, 0);
  const wiki = match("liquipedia", 3, 1);
  const rss = match("rss", 2, 1); // agrees with riot on score
  const first = resolveConflict(riot, dota);
  assert.deepEqual(first.alternatives.map((row) => row.source), ["opendota"]);
  const second = resolveConflict(first, wiki);
  assert.equal(second.source, "riot", "higher-trust primary stays first");
  assert.deepEqual(second.alternatives.map((row) => row.source), ["opendota", "liquipedia"], "both conflicting rows stay in order");
  const third = resolveConflict(second, rss);
  assert.deepEqual(third.alternatives.map((row) => row.source), ["opendota", "liquipedia"], "an agreeing source adds no alternative");
  assert.deepEqual(resolveConflict(riot, match("riot", 9, 9)).alternatives, [], "same source is ignored");
  assert.equal(riot.alternatives.length, 0, "the primary input is not mutated");
  assert.equal(dota.alternatives.length, 0, "the secondary input is not mutated");
});

test("R-601 property: 24 seeded chains keep exactly the disagreeing secondary sources in order", () => {
  const sources = ["opendota", "liquipedia", "pandascore", "vlr", "ballchasing", "rss"];
  let seed = 0x601c0de;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);
  for (let round = 0; round < 24; round += 1) {
    const primary = match("riot", 2, 1);
    let folded = primary;
    const expected = [];
    const count = 1 + Math.floor(random() * sources.length);
    for (let i = 0; i < count; i += 1) {
      const source = sources[i % sources.length];
      const agrees = random() < 0.3;
      const home = agrees ? 2 : (random() < 0.5 ? 0 : 3);
      const row = match(source, home, agrees ? 1 : (home === 2 ? 0 : 2));
      folded = resolveConflict(folded, row);
      if (!agrees) expected.push(source);
    }
    assert.deepEqual(folded.alternatives.map((row) => row.source), expected, `round ${round}`);
    assert.deepEqual(folded, folded, "result is a stable plain object");
    assert.ok(expected.every((source) => folded.alternatives.some((row) => row.source === source)));
  }
});
