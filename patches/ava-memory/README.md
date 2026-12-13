# Ava = Buffy, part 5 — memory that lasts, for `shycodelix/avante`

The change is on `master` already. This holds the same content as one patch.

- Base: `806eabb`
- Content of the head: `1539502`
- Apply: `git apply 0001-ava-memory-that-lasts.patch` (16 files, +1465 / −44)

## What it does

- **Save, word for word.** `memory/facts.jsonl` is an append-only journal. One
  fact is one line: id, day, who said it, and the words exactly as given.
  `save` writes a `save` record, `--replaces f-0003` adds a `replace` record, and
  `forget` adds a `forget` record. The older fact keeps its line and is only
  never read again. Saving the same words twice writes nothing.
- **Find by meaning, offline.** `packages/avante-engine-sdk/src/recall.js` builds
  an index from the live facts and from the paragraphs of `AVA.md`,
  `memory/*.md` and `knowledge/LESSONS.md`. Score is BM25 over the words plus
  cosine over character trigrams, with a synonym table written in the file. No
  model, no key, no network, no card.
- **Forget on request.** `forget <id> …` adds one record per id and prints how
  many it forgot. A forgotten fact and a forgotten passage are both gone from
  search and from the note list, and a second forget writes no line.
- **A note list every turn.** `noteList()` returns the live facts, one per line,
  oldest first, exactly as saved. `npm run memory:notes` prints it.
- **One finder, not two.** The literal search in `knowledge.js` is gone: a
  lesson and a fact are ranked by the same function.
- **Proof.** `scripts/test-ava-autonomy.mjs` holds the four properties and the
  two numbers. It already runs in the CI step, so no workflow file was touched.

## Numbers, measured

- `qa/recall/questions.json`: 20 questions asked in other words. **20 of 20**
  answered inside the top 3, **17 at rank 1**.
- 1 000 facts and 10 000 passages, 300 queries: **mean 0.248 ms, p50 0.183 ms,
  p95 0.569 ms, worst 4.141 ms**. Index build 703 ms.
- The first cut scored every candidate with a trigram cosine and took 22 ms per
  query; that is `knowledge/LESSONS.md` k-0004, and the speed test now holds it.

## The honest gap

- The note list is built and printed on demand. It is not yet pushed into the
  worker's prompt each turn; that wiring is the next piece.
- `searchMemory` builds the index on each call, so a CLI search pays the 703 ms
  build. A long-lived pass builds it once.
- `npm test` is red only in `sdk` on a machine without `cargo` (17 Rust parity
  checks skipped). CI has cargo.
- Nothing was pushed to a consumer repo.
