# ava-apinex

Part 10 of the Ava port: the APINEX free model lane for Ava and the FCC router.

Base: `b70f854` (master after the artifacts work). Code: `e9790fd`. Ledger row:
R-098 in `1a3d8a8`.

```
git am --binary 0001/0001-apinex-lane.patch
```

`git apply --check` passes on a clean `b70f854`.

- `registry/fcc.json` — APINEX gateway config, the 15 `free/` model ids, free
  routes sharing the OpenRouter order, Muse Spark last, local providers last,
  and the `apinex` secret provider.
- `registry/models.json` and `packages/avante-engine-sdk/src/policy.js` — the
  APINEX free lanes in the Ava model picker, with lower indices so the balanced
  pick is unchanged; `modelListReply` accepts status lines.
- `packages/avante-engine-sdk/src/fcc.js` — `fccApinexGuard` refuses any
  non-`free/` id before a request, Bearer auth from `APINEX_API_KEY` /
  `APINEX_BASE_URL` or the secret store, 429/allowance fallback once with a
  60s cache, one-line fallback notices, `apinexStatus()` and picker status.
  The key is redacted and never sent to the FCC child.
- `scripts/ava-fcc.mjs` and `scripts/lib/fcc-runtime.mjs` — status line in
  `ava-fcc status`, env key wiring, APINEX stripped from FCC's env and fallback
  list.
- `scripts/passes/site-model-picker.mjs` and `site-model-pin.mjs` — `/model`
  appends the APINEX status line (consumer patches only; no consumer push).
- `scripts/test-apinex.mjs` — 12 proofs; `scripts/test-fcc.mjs` updated.
- `docs/apinex-lane.md` — how it works, the free-only rule, status, proofs.

Lines: 1,747 added, 72 removed (the removed lines are replaced blocks in the
router/client/type/test files and the regenerated embedded copies). No old
single-provider base-URL builder, duplicate fallback loop or hardcoded model
list was safe to delete. No speed target and no timing claim. No paid lane, no
balance lookup and no card path.

Live check: from this machine `APINEX_API_KEY` was absent and an anonymous
`GET https://api.apinex.bond/v1/models` returned HTTP 403, so the lane was not
reachable and no answering model could be verified here.
