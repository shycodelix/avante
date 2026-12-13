# Ava = Buffy, parts 1–4 — patch for `shycodelix/avante`

The avante commit is on `master` already. This holds the same content as one
patch.

- Base: `8a91ffc` (R-065)
- Content of the head: `4c2a42c`
- Apply: `git apply 0001-ava-ladder-knowledge-fold.patch` (25 files, +1890 / −123)

## What it does

- **The authority ladder, as data.** `registry/authority.json` holds three rungs
  and 15 rules; `packages/avante-engine-sdk/src/authority.js` classifies one
  action to exactly one rung, or to the fallback rung plus a gap.
  `scripts/ava-decide.mjs` leaves one line per decision in `docs/decisions.log`:
  time, rule, rung, action, what it chose, why, how to undo it.
  `scripts/lib/decisions.mjs` is the only writer, and it only appends.
- **The lesson base.** `knowledge/LESSONS.md`, one block per module: the trap,
  the check that proves it, the proof (commit, run id or URL).
  `scripts/ava-knowledge.mjs before <path>` reads it before a pass edits a
  module; a repeat merges into the block that is there; a stale lesson names the
  commit that made it stale and is never returned again.
- **A fold that keeps the facts.** `compaction.js` went from 149 to 259 lines,
  replaced not kept. A checkpoint now carries every open question, every
  decision, every commit id and every check result, each once and whole. The
  fold is idempotent and never summarises a summary.
- **The proofs.** `scripts/test-ava-autonomy.mjs`: the six named properties and
  the three invariants (the ladder is total, compaction is idempotent, the log
  only appends). `docs/ava-gap.md` is the Buffy gap check.

## Numbers

On the real thread in `qa/transcripts/room07-thread.json` (3 turns, keep 1):
2168 bytes → 1735 bytes (80.0%). 1 open question, 2 decisions, 1 check line
and 1 commit id were kept; each appears once. Running the fold twice on that
thread gives the same summary, byte for byte.

On this pass's own log: 7 decisions, 6 `alone`, 1 `tell`, 0 `ask`. No question
was put to Andy that the brief or the repo already answered. The previous
room-07 pass also asked 0. That is a measured count from `docs/decisions.log`,
not an estimate.

## The honest gap

- No chat transcript is stored in this repository, so the real transcript used
  for the measurement is this chat's thread, saved word for word under
  `qa/transcripts/`.
- `npm test` is red only in the `sdk` part on a machine without `cargo`: 17 Rust
  parity checks are skipped, so the pinned check count is short. CI has cargo.
- Nothing was pushed to a consumer repo.
