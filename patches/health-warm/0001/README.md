# 0001 — the health check warms the circuit it reports on

Base: `shycodelix-site` at **`b7691ca`**.

## The fault

`/api/health` reads `llm.ready` from the circuit, and the circuit knows only the
lanes this isolate has asked. Vercel answers a health request in whatever isolate
is free, often one that no chat request has touched. There, every lane is
`unknown`, the count is honestly zero, and the monitor reads:

```json
"llm": {"lanes": 5, "ready": 0, "readyLanes": [], "cooling": [], "hops": []}
```

The lane-readiness patch (`patches/lane-readiness/0001`, landed at `b7691ca`) made
that count honest. It did not make it useful: a health check that says zero until
somebody else has warmed a lane will always say zero.

## The change

- `lib/llm/warm.js`: `warmIfCold` asks one lane when, and only when, nothing is
  known — no lane ready, none cooling. It runs once per isolate, and every
  request that arrives during the warm shares it. A failed warm is information
  too: the router cools that lane for the next caller.
- `sites-static/serve.js`: the health route calls it after the circuit restore
  and before it counts.
- `scripts/test-warm.mjs`: three tests — a cold circuit is warmed by the health
  request itself, a warm circuit is never asked twice, and a keyless deployment
  measures its one built-in lane. Added to `scripts/test.mjs`'s suite list.

## Checked here

- `git apply --check` on a fresh clone of `b7691ca` — **ok**.
- `node --test scripts/test-warm.mjs` — 3/3.
- `npm test` — **475/475**.
- 118 insertions, 1 deletion across four files.

## What to look for after deploy

`GET /api/health` should show `ready` above zero and name the lane in
`readyLanes`, on the **first** request after a deploy, with no chat before it.
That is the check I could not make from here: it needs the deploy, and I will read
the live URL after it lands.
