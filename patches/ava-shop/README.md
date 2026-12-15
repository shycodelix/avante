# ava-shop

Part 15 of the Ava port: shopping, with paying left to Andy. Also the browser
Linux install steps and the one-line skip reason for the real-browser test.

Base: `05b17aa` (master after Part 14). Code: `7b4ea17`. Ledger row: R-080.

```
git am 0001/0001-shop.patch
```

`git apply --check` passes on a clean `05b17aa`.

- `packages/avante-engine-sdk/src/shops.js` — append-only store, one cart per
  store, prices as text, card refusal, address once, checkout request, exact
  place match, `/shop` `/cart` `/place` commands.
- `scripts/ava-shop.mjs` — CLI and browser client for the shop operations.
- `scripts/ava-browse-worker.mjs` — `shopSearch`, `shopAdd`, `shopCheckout`,
  `shopPlace`; never fills a card field.
- `scripts/browser-setup.mjs` and `docs/ava-browse.md` — `browser:setup`, exact
  apt packages and `npx playwright install chromium`.
- `scripts/test-ava-browse.mjs` — real-browser test skips with one line naming
  what it would have proved.
- `registry/shops.json` — store adapter config (empty; add a store there).
- `docs/ava-shop.md` — store format, commands, measured numbers, limits.
- `scripts/test-ava-shop.mjs` — 18 tests, including the one-cent total move,
  no matching request, card paste into any command, and the 10 000-event
  speed test.
- `scripts/test-parts.mjs`, `package.json` — `guards-shop`, `cores`, `shop`,
  `browser:setup`, `check:guards`.
