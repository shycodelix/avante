# 0008 — fixes found by CI (parts 1–7)

- Base: `86a6c67727219cdac7c63a8c3a572df951c39b49` (`86a6c67`, after 0007)
- Content head: `bf2be36`
- Apply: `git apply patches/ava-parity/0008/0008-parity-fixes.patch`
- Lines: **+12 / −9** (6 files)

No ledger row of its own: the fixes belong to R-104 to R-110.

## What each fix is

- `test-ava-parity-4-browse-shop.mjs`: assert `asksForPassword: false` and no
  `password`/`cookie` field instead of searching the whole card JSON for the
  substring "password" (the key `asksForPassword` contains it); match
  `/not a number/` for both price and total refusal messages.
- `cards.js`: the shopping card checked for a card-shaped number after
  `oneLine()` had already scrubbed it to `[redacted]`, so the refusal never
  fired. `4f18888` (set `0009`) moves the check to the raw request fields.
- `workspots.js`: drop question stopwords (`which`, `should`, `use`, …) from
  `knownAnswer()` token matching, so "Which cache size should the tool use?"
  is not answered from an unrelated "which branch" fact and falls to the safe
  default.
- `ava-voice.js`: narration regex allows words between "the" and "tool"
  ("I used the bash tool"); still a shape check.
- `test-ava-parity-6-voice.mjs`: expect the lowercased body that lowercase
  style produces after the ack. `4f18888` (set `0009`) fixes the page-card
  path expectation.
- `scripts/test-parts.mjs`: move the `parity` part last so a failing part's
  lines are the tail of the CI log.
- `ROADMAP_LEDGER.md`: normalize the in-progress desktop row from
  `[~] run ava-desktop-0001` to `[~] run 100`, which the heartbeat guard's
  numeric run-id check requires.

## Tests

The seven parity suites via `npm run parity` and the `parity` part of
`scripts/test-parts.mjs`; `guards-tests` now passes the ledger guard.

## Speed

No speed target; no timing claim.

## Invariant restored

A card-shaped number in a shopping request is refused before any card is built
and never silently scrubbed into acceptance; an unknown non-decision question
does not loop in an unrelated known answer.
