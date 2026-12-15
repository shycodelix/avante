# 0001 — endless thread and lasting memory (part 1)

- Base: `9503af66b0c0fd5df8bcf282b3d459d725b2bf66` (`9503af6`)
- Content head: `ce7f7a7737e5db79dd4b7d40477e7fba4ae2156d` (`ce7f7a7`)
- Apply: `git apply patches/ava-parity/0001/0001-thread-memory.patch`
- Lines: **+135 / −2** (4 files)

## What it adds

- `memoryIntent(text)` recognises exactly two ways a turn becomes a lasting
  memory: an explicit request (`remember that …`, `keep in mind …`, `save this
  …`, `note …`) and a lasting preference (`from now on …`, `I prefer …`, `I
  always …`, `call me …`, `my name is …`, `my timezone is …`, `I'm allergic to
  …`). A question, a one-off instruction and text over 400 characters are never
  kept.
- `rememberFromText(journal, text, { who, day })` saves the fact word for word
  through the existing append-only fact journal (`saveFact`), so a repeated
  preference writes nothing and a forgotten fact cannot return.
- `node scripts/ava-memory.mjs remember "…"` runs the same path by hand.
- `docs/ava-memory.md` documents the path and restates thread read-back by day
  or exact words.

## Tests

`scripts/test-ava-parity-1-thread-memory.mjs` — four properties: request vs
preference detection and question refusal; idempotent save and note list;
forget removes the fact from the next prompt block while a later turn's fact
stays; thread read-back by day and exact words plus fold idempotence.

## Speed

No speed target; no timing claim. The helper adds a regex check per turn and
writes only when a fact is kept.

## Rule 2

+135 / −2. The two deletions are the old CLI import line and usage string. This
is a new capability over existing code; it cannot be halved.

## Invariants

- A saved memory is still there on the next turn (`promptBlock` sees it).
- A forgotten fact is gone from the next turn's prompt block.
- The same words twice leave the fact journal byte-identical.
- The whole thread is kept word for word and read-back returns original turns
  even after a fold.
