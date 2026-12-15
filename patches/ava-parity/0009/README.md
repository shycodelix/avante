# 0009 — shopping card refusal and page card path (parts 4 and 6)

- Base: `733c594` (merge commit after `bf2be36` + `origin/master`)
- Content head: `4f18888`
- Apply: `git apply patches/ava-parity/0009/0009-card-refusal-fix.patch`
- Lines: **+10 / −1** (2 files)

No ledger row of its own: the fixes belong to R-107 (part 4) and R-109
(part 6).

## What each fix is

- `cards.js`: the shopping card checked for a card-shaped number after
  `oneLine()` had already scrubbed it to `[redacted]`, so the refusal never
  fired. It now scans the raw request fields before scrubbing; a Luhn-valid
  card number throws the shop refusal.
- `test-ava-parity-6-voice.mjs`: expect a page card to keep its path with only
  the query and hash stripped (`https://shop.example/cart`), not the site root.

## Tests

`scripts/test-ava-parity-4-browse-shop.mjs` and
`scripts/test-ava-parity-6-voice.mjs`, run by `npm run parity` and the `parity`
part of `scripts/test-parts.mjs`.

## Speed

No speed target; no timing claim.

## Invariant restored

A card-shaped number in a shopping request is refused before any card is built
and is never silently scrubbed into acceptance.
