# 0001 — Pollinations leaves the pool, and "we ball." leaves the words

Base: `shycodelix-site` at **`1bafea8`**. Andy's words: *"remove pollinations from
model list, make use of other stronger models to improve responses"*.

## The lane goes

- `lib/llm/router.js`: the keyless `pollinations` lane and its endpoint are
  deleted, with the reason written where it stood. Four lanes stay:
  `meta/muse-ember-1.1:free`, `recursive/flint-v1.1:free`, `z-ai/glm-5.4`,
  `amazon/ergo-1.0`. With no key the pool is now **empty** — the persona's own
  answer is the answer, and nothing weak is asked in its place.
- `sites-static/serve.js`: `FALLBACK` and `FALLBACK_MODEL` are deleted, and with
  them the hardcoded endpoint lane. A fallback that bypasses the router is how a
  dead lane answers. The two "no lane answered" strings no longer mention a
  keyless lane that does not exist.

## No stronger free lane was added

The pool's free open-weight list carries only ids that answered 200 with usable
text on the live site; everything else was measured out as a 404 and removed from
the source on purpose. `deepseek/deepseek-v4.1-flash-1017` is in the paid-unlock
list and is excluded by Andy's instruction. **No free lane in the record beats
`meta/muse-ember-1.1:free`**, and adding an unverified id would put back exactly
the dead lane this table was cleaned of. So the pick stands, and
`scripts/check-lanes.mjs` is the way to prove a new one before it is added.

## "we ball." goes

`packages/avante-engine/src/agent.js` and its source in the avante repo
(`packages/avante-engine-sdk/src/ai-cli.js`): `BITS.none` is now empty and
`quipFor` returns `""` for it. A reply with nothing to say says nothing. The
`weak` bit that named the deleted lane goes with it.

## Checked here

- `git apply --check` on a fresh clone of `1bafea8` — **ok**.
- `node --test scripts/test-llm.mjs` — 43/43.
- `node --test scripts/test-worker.mjs` — 26/26.
- `node --test scripts/test-warm.mjs` — 3/3.
- `npm test` — **475/475**.
- 7 files, 67 insertions, 87 deletions.

## What to look for after deploy

`GET /api/health` should report `lanes: 4` and a `ready` count above zero, and no
`pollinations` id anywhere in `providers`.
