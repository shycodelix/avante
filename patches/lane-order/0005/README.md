# 0005 — the lane check, run for real

Base: `2f95e70` (so `0004` must be applied first). Head: `c6b43f4`.
Files: 1 (`scripts/check-lanes.mjs`). +63 / −21.

```sh
cd shycodelix-site
git apply patches/lane-order/0004/0004-lane.patch
git apply patches/lane-order/0005/0005-lanes.patch
```

## What changed and why

`0004` added the check to CI, but the check itself was wrong in two ways that a
real run found:

1. It compared the pool only against OpenRouter's **free** catalogue. `z-ai/glm-5.4`
   and `amazon/ergo-1.0` answer for free but are not priced at zero in that
   catalogue, so the check called two live lanes dead. It now asks every pool id
   directly, whatever the catalogue says.
2. It counted a 429 as a dead lane. A free model that says "too many requests"
   is alive; I rate-limited `recursive/flint-v1.1:free` myself with repeated runs
   and the check called it dead. A 429 now prints `rate-limited, not dead` and
   passes. 404, 400, 401, 5xx and no answer still fail.

It now uses `max_tokens: 300` and reads `reasoning_content` as well as `content`:
a reasoning model spends a 64-token budget on reasoning and then sends no text,
which read as dead.

## The real run

`OPENROUTER_API_KEY` was present in this environment, so the check ran against
the live provider:

```
openrouter: 14 free ids in the catalogue, 3 in the pool, 15 asked
200  3030ms  free  ~recursive/flint-latest:free   reports recursive/flint-v1.1:free
200  3022ms  pool  recursive/flint-v1.1:free      reports recursive/flint-v1.1:free
200  1024ms  pool  z-ai/glm-5.4                   reports z-ai/glm-5.4
200   798ms  pool  amazon/ergo-1.0                reports amazon/ergo-1.0
429    78ms  free  google/gemma-4-31b-it:free     (rate-limited, not dead)
400    87ms  free  scaledown/toolcall:free        (no chat endpoint)
check-lanes — every pool id answered (3/3)
```

Exit code 0. Three pool ids, three answers. The 400 and the 429s are catalogue
ids that are not in the pool, so they do not fail the step.

## Gate

`npm test`: 470 tests, 470 pass, 0 fail.
