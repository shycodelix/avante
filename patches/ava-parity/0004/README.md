# 0004 — browser sign-in and shopping cards (part 4)

- Base: `b2d5be27ba8351ce94510b7327415dd755b1a628` (`b2d5be2`, interleaved
  docs-only ledger commit; this patch touches none of its files and applies
  cleanly after `0003` on the stack)
- Content head: `4e67c4bb8f709076cfb624b5def21ce751c91b93` (`4e67c4b`)
- Apply: `git apply patches/ava-parity/0004/0004-thread-cards.patch`
- Lines: **+369 / −1** (5 files)

## What it adds

- `packages/avante-engine-sdk/src/cards.js`: pure thread cards — `documentCard`,
  `pageCard` (http(s) only; query and hash stripped so a token never rides on a
  card), `pictureCard`, `chatCard`, `signInCard`, `approvalCard`,
  `shoppingApprovalCard`, `diffCard` and `renderCardText`.
- **Guided sign-in card.** `authCard(record)` in `browse-session.js` and
  `signInCard()` produce kind `signin`: site, address with credentials/query/
  hash removed, reason (`sign_in`, `2fa`, `captcha`), `asksForPassword: false`,
  `asksForCode: false`. `browseCommand('/browse …')` returns that card when the
  page stops at the gate; cookies still live only in the persistent profile
  `~/.avante/browser`.
- **Shopping approval card.** `shoppingApprovalCard(orderRequest)` shows store,
  every item at its page-text price, fees, total as text and the saved address;
  `needsYes: true`, `asksForCard: false`, `storesCard: false`, `pays: false`.
  Numeric prices/totals are refused; any Luhn-valid card-shaped number in any
  field throws the shop refusal; even `confirmed: true` never pays.
- Docs updated in `docs/ava-browse.md` and `docs/ava-shop.md`.

## Tests

`scripts/test-ava-parity-4-browse-shop.mjs` — three properties: sign-in signal,
record/card/profile/pending and `/browse` card without token or password
request; shopping card exactness, text-only money, hard stop before payment;
card-shaped number refused by both the card and the shop event store.

## Speed

No speed target; no timing claim. Persistent browser reuse numbers remain in
`docs/ava-browse.md` and are not changed here.

## Rule 2

+369 / −1. The single deletion is the old `browseCommand` return tuple, replaced
to carry the card. New pure module + docs/tests; cannot be halved.

## Invariants

- Sign-in stops for the person with a guided card; no password/code asked, no
  secret/cookie/token in the card.
- Shopping stops for approval; no card number is asked for, stored or passed;
  a card never pays.
