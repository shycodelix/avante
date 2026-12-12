# 0001 — A lane's budget covers its reasoning and its reply

Consumer: `shycodelix/shycodelix-site` at **`d97795f`**. Patch: `lane-token-budget.patch`.
Files: `lib/llm/router.js`.

Every lane in `lib/llm/router.js` now asks for 2000 tokens instead of 400 (and
the keyless lane's 180). The measurement that decided it is in the ledger: at
800 the same lanes answered `finish_reason: length` with empty `content`; at
2000 they answered in about a second with 272 and 395 reasoning tokens. An
empty reply from those lanes is the budget, not the lane.

The gate builds the pool from a fake environment and fails if any lane asks
for less than 2000.

## How this was checked

- `git apply --check` on a clean tree of `d97795f` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
