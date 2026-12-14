# ava-browse

Part 14 of the Ava port: the browser in its own worker, and the sign-in gate.

Base: `4029cfc` (projects). Code: `f1efce8`. Ledger row: R-079.

```
git am 0001/0001-browse.patch
```

`git apply --check` passes on a clean `4029cfc`.

- `packages/avante-engine-sdk/src/browse-session.js` — the sign-in gate, the
  stale rule, the one-line replies and the secret shapes.
- `scripts/ava-browse-worker.mjs` — one Chromium, one page, one profile, the
  newline-delimited protocol.
- `scripts/ava-browse.mjs` — the parent: start on demand, reuse, cap, check.
- `scripts/test-ava-browse.mjs` — the gate and the protocol against a stub worker;
  the Chromium case skips with its reason when the binary cannot start.
- `docs/ava-browse.md` — the design, the numbers and the real limits.
