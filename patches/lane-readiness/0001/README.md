# lane-readiness/0001 — a lane that answered is ready

Base: `shycodelix-site` at **`db6f5cd`** (rebased 2026-12-11 after the bot fix landed).

## What this fixes

`GET /api/health` counted ready lanes with `lane.state === "ready"`. The router
never uses that word: a lane's state is `ok`, `slow`, `unknown`, or the reason it
is out (`rate-limit`, `timeout`, `bad-key`, `error`). The filter always matched
nothing, so health said `lanes: 5, ready: 0` while all five lanes answered 200 in
the same payload.

- `lib/llm/router.js` — new `readyLanes(providers)`: a lane is ready when it
  answered on this circuit (`ok > 0`) and is not cooling (`retryInMs === 0`).
  `healthSnapshot` now carries `ready` from that one function.
- `sites-static/serve.js` — `/api/health` reports `ready: llm.ready.length` and
  names them in `readyLanes`.
- `scripts/test-llm.mjs` — a lane that answered is ready; an untried lane is not;
  a 429 lane is out while it cools and back when the cooldown ends.

## Proof it is not just health

A real hop, locally, with the real key from the environment:

```
route: openrouter:meta/muse-ember-1.1:free | model: meta/muse-ember-1.1:free
hops: 1 | mode: auto-rotate | ms: 4220
reply: The capital of France is Paris.
health ready: 1 of 5 -> openrouter:meta/muse-ember-1.1:free
```

## Checked here

- `git apply --check` on a fresh clone of `db6f5cd` — **ok** (the first cut failed
  on `lib/llm/router.js:738` and `scripts/test-llm.mjs:564` because it was made
  before the bot fix landed; this one is cut against `db6f5cd`).
- `node --test scripts/test-llm.mjs` — 43/43.
- `npm test` — 472/472.
- 50 insertions, 1 deletion across the three files.

Not checked: the deployed `/api/health` body. That needs this patch on `main`.
