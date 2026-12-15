# 0008 — one order at a time

Item 8's missing `one order at a time` guard. Commit `c9c6fb2` on
`freebuff/ava-parity` (on top of 0007). Ledger row R-106.
Patch: `0008-shop-order.patch` (+130 / −22 over 5 files, including the
`docs/ava-gap.md` rewrite).

## Outcome

While one store has an open order request (unplaced, and its store's latest
cart still matches item for item, fee for fee and total for total), a second
store's checkout refuses with `one order at a time — <store> has open order
request <id>; place it or drop that cart first`. Placing the order closes the
request; changing or dropping its cart voids it; the same store may refresh its
own request.

No wallet and no card storage are added: the engine keeps its hard stop at the
payment form, and the difference from Buffy's wallet is written in
`docs/ava-safety.md` (engine wins because it protects the person's money).

## What changed

- `packages/avante-engine-sdk/src/shops.js`: `openOrderRequests()`, a guard in
  `checkoutRequest()`.
- `scripts/test-ava-shop-order.mjs`: the property (fails before, passes after),
  including place and drop freeing the other store.
- `docs/ava-shop.md` section, `docs/ava-gap.md` 14-item rewrite, test-parts
  wiring.

## Speed target

None. No speed target and no timing claim; prices and totals stay page text,
never floats.

## Invariants and tests

1. At most one store has an open order request; a second store cannot check out
   while one is open.
2. Placing the request closes it; a changed total or dropped item voids it.
3. The request line is never rewritten (placed copy is appended).

## What is next / decisions

Nothing required to use it: `node scripts/ava-shop.mjs --checkout` already
calls the guard. The person still pays at the payment form; no card or wallet
is stored.
