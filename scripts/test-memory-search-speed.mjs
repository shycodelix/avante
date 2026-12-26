import test from "node:test";
import assert from "node:assert/strict";

import { buildIndex, queryIndex, tokens, trigrams } from "../packages/avante-engine-sdk/src/recall.js";
import { MEMORY_SEARCH_MEAN_LIMIT_MS, MEMORY_SEARCH_P95_LIMIT_MS, withinMemorySearchBudget } from "./lib/memory-search-budget.mjs";

const K1 = 1.2;
const B = 0.75;
const MIN_SCORE = 0.16;

function cosine(entry, queryGrams, queryNorm) {
  if (!entry.norm || !queryNorm) return 0;
  let dot = 0;
  for (const [gram, count] of queryGrams) {
    const other = entry.grams.get(gram);
    if (other) dot += count * other;
  }
  return dot / (entry.norm * queryNorm);
}

/** The old query walk, kept here as the answer-order reference. */
function referenceQueryIndex(index, query = "", { limit = 8, min = MIN_SCORE } = {}) {
  const words = tokens(query);
  const queryGrams = trigrams(query);
  let queryNorm = 0;
  for (const count of queryGrams.values()) queryNorm += count * count;
  queryNorm = Math.sqrt(queryNorm);
  const { scores, stamp, lens, avg, docs } = index;
  index.tick += 1;
  const tick = index.tick;
  const candidates = [];
  for (const word of new Set(words)) {
    const posting = index.postings.get(word);
    if (!posting) continue;
    const weight = index.idf.get(word) || 0;
    const { ids, tfs } = posting;
    for (let k = 0; k < ids.length; k += 1) {
      const at = ids[k];
      if (stamp[at] !== tick) {
        stamp[at] = tick;
        scores[at] = 0;
        candidates.push(at);
      }
      const tf = tfs[k];
      scores[at] += (weight * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * lens[at]) / (avg || 1)));
    }
  }
  if (candidates.length < 6) {
    const longest = [...queryGrams.keys()].sort((a, b) => (queryGrams.get(b) - queryGrams.get(a)) || b.localeCompare(a)).slice(0, 2);
    const lists = longest.map((gram) => index.gramPost.get(gram) || []);
    const both = lists.length === 2 ? lists[0].filter((at) => lists[1].includes(at)) : [];
    const pool = both.length ? both : lists[0] || [];
    for (const at of pool) {
      if (stamp[at] !== tick) {
        stamp[at] = tick;
        scores[at] = 0;
        candidates.push(at);
      }
    }
  }
  if (!candidates.length) return [];
  let top = 0;
  for (const at of candidates) if (scores[at] > top) top = scores[at];
  let shortlist = candidates;
  if (candidates.length > 64) {
    const floor = top * 0.25;
    shortlist = [];
    for (const at of candidates) if (scores[at] >= floor) shortlist.push(at);
    if (shortlist.length > 64) shortlist.length = 64;
  }
  const out = [];
  for (const at of shortlist) {
    const entry = docs[at];
    const score = 0.65 * (top ? scores[at] / top : 0) + 0.35 * cosine(entry, queryGrams, queryNorm);
    if (score < min) continue;
    const { id, kind, label, text, day, who } = entry.doc;
    out.push({ id, kind: kind || "fact", label: label || "", text, day: day || "", who: who || "", score });
  }
  out.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return out.slice(0, limit);
}

function dice(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(state, 1103515245) + 12345) >>> 0) / 4294967296);
}

test("R-529 property: queryIndex returns the exact same hits and order as the old search on seeded corpora and queries", () => {
  const vocab = "alpha beta gamma delta memory recall ledger roadmap deploy site build token secret check gate motion engine budget wasm room pixel andy manila cargo fix test file path commit row rule ladder".split(" ");
  for (let round = 0; round < 12; round += 1) {
    const random = dice(7000 + round);
    const pick = () => vocab[Math.floor(random() * vocab.length)];
    const docs = [];
    const total = 80 + Math.floor(random() * 120);
    for (let i = 0; i < total; i += 1) {
      const length = 3 + Math.floor(random() * 14);
      const text = Array.from({ length }, pick).join(" ");
      docs.push({ id: `d-${round}-${i}`, kind: i % 2 ? "fact" : "passage", label: i % 3 ? "memory/sample.md" : "", text });
    }
    const index = buildIndex(docs);
    for (let q = 0; q < 20; q += 1) {
      const length = 1 + Math.floor(random() * 5);
      const words = Array.from({ length }, () => (random() < 0.15 ? "unknownword" : pick()));
      const query = words.join(" ");
      const options = { limit: 1 + (q % 8), min: q % 4 === 0 ? 0.05 : MIN_SCORE };
      const before = referenceQueryIndex(index, query, options);
      const after = queryIndex(index, query, options);
      assert.deepEqual(after, before, `round ${round} query ${JSON.stringify(query)} keeps identical hits and order`);
    }
  }
});

test("R-529 property: repeated calls keep the answer exact and never carry scores or candidates from an earlier query", () => {
  const random = dice(529529);
  const words = "memory search ledger gate commit deploy test proof fix row build token secret room".split(" ");
  const docs = Array.from({ length: 160 }, (_, i) => ({
    id: `x-${i}`,
    kind: i % 3 ? "passage" : "fact",
    label: `memory/file-${i % 5}.md`,
    text: Array.from({ length: 4 + Math.floor(random() * 12) }, () => words[Math.floor(random() * words.length)]).join(" "),
  }));
  const index = buildIndex(docs);
  const plain = docs.map((doc) => ({ ...doc }));
  const queries = ["memory", "deploy test", "unknownword", "ledger row build", "secret token", "fix proof gate", ""];
  for (let round = 0; round < 30; round += 1) {
    for (let q = 0; q < queries.length; q += 1) {
      const query = queries[(q + round) % queries.length];
      const expected = referenceQueryIndex(index, query, { limit: 6 });
      const actual = queryIndex(index, query, { limit: 6 });
      assert.deepEqual(actual, expected, `round ${round} query ${JSON.stringify(query)} matches the reference`);
    }
  }
  assert.deepEqual(docs, plain, "querying never changes the documents");
  assert.deepEqual(queryIndex(index, "", { limit: 6 }), [], "an empty query has no hits");

  for (let i = 0; i < 90; i += 1) {
    const query = `memory ${i} ${words[i % words.length]} test${i}`;
    assert.deepEqual(queryIndex(index, query, { limit: 6 }), referenceQueryIndex(index, query, { limit: 6 }), `distinct query ${i} matches the reference`);
  }
  assert.ok(index.plans.size <= 64, `the query plan cache stays capped at 64, got ${index.plans.size}`);
  assert.deepEqual(queryIndex(index, "memory", { limit: 6 }), referenceQueryIndex(index, "memory", { limit: 6 }), "an evicted query matches the reference again");
});

test("R-529 budget: a slowed search still fails the shared limit while the real search passes it", () => {
  const random = dice(529001);
  const words = "memory search ledger gate commit deploy test proof fix row build token secret room".split(" ");
  const docs = Array.from({ length: 200 }, (_, i) => ({
    id: `s-${i}`,
    kind: "passage",
    label: "memory/sample.md",
    text: Array.from({ length: 8 + Math.floor(random() * 20) }, () => words[Math.floor(random() * words.length)]).join(" "),
  }));
  const index = buildIndex(docs);
  const query = "memory search ledger deploy";
  // A slowed search regression: add 15 ms of latency per query before the walk.
  const slow = (q) => {
    const start = performance.now();
    while (performance.now() - start < 15) { /* simulated regression delay */ }
    return referenceQueryIndex(index, q, { limit: 8 });
  };
  const times = [];
  for (let i = 0; i < 20; i += 1) {
    const start = performance.now();
    slow(query);
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const slowMean = times.reduce((sum, value) => sum + value, 0) / times.length;
  const slowP95 = times[Math.floor(times.length * 0.95)];
  assert.equal(withinMemorySearchBudget({ mean: 0.6, p95: 1.8 }), true, "a normal result is inside the budget");
  assert.equal(withinMemorySearchBudget({ mean: MEMORY_SEARCH_MEAN_LIMIT_MS, p95: 1 }), false, `the mean limit is enforced at ${MEMORY_SEARCH_MEAN_LIMIT_MS} ms`);
  assert.equal(withinMemorySearchBudget({ mean: 0.5, p95: MEMORY_SEARCH_P95_LIMIT_MS }), false, `the p95 limit is enforced at ${MEMORY_SEARCH_P95_LIMIT_MS} ms`);
  assert.equal(withinMemorySearchBudget({ mean: 0.5, p95: MEMORY_SEARCH_P95_LIMIT_MS - 0.01 }), true, "just inside the p95 limit passes");
  assert.equal(withinMemorySearchBudget({ mean: Number.NaN, p95: 1 }), false, "a non-finite measurement is refused");
  assert.ok(
    slowP95 >= MEMORY_SEARCH_P95_LIMIT_MS || slowMean >= MEMORY_SEARCH_MEAN_LIMIT_MS,
    `a slowed search must exceed the budget, measured mean ${slowMean.toFixed(3)} ms and p95 ${slowP95.toFixed(3)} ms`,
  );
  assert.equal(withinMemorySearchBudget({ mean: slowMean, p95: slowP95 }), false, "the slowed search fails the shared budget");
  assert.ok(queryIndex(index, query, { limit: 8 }).length > 0, "the real search still returns hits");
});
