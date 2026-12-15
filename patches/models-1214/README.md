# models-1214 — DeepSeek V4.1 Flash 1214 in the quick slot

Base: `5e3a9ca4f2e0cd3977e6697440253579ebd8e503` (`shycodelix/avante`
`master`). Branch: `freebuff/models-1214`. Code: `8398453`; manifest
refresh: `d8f34a0`.

```sh
git am --binary 0001/0001-models-1214.patch
```

The patch is the clean `5e3a9ca..d8f34a0` tree diff (13 files); `git apply
--check` was not run on the phone (no shell here).

## Outcome

`deepseek/deepseek-v4.1-flash-1214` exists on OpenRouter, so it replaced
`deepseek/deepseek-v4.1-flash-1017` in the quick slot there. 1017 stays in the
rotation as a fallback. APINEX has no 1214 entry, so no APINEX `free/` id was
guessed or added; `free/deepseek-v4.1-flash` (1017) remains the APINEX twin.

## Where the model was checked

| list | result |
| --- | --- |
| `registry/models.json` (before) | `deepseek/deepseek-v4.1-flash-1017` (text, free, index 32) and `free/deepseek-v4.1-flash` (APINEX twin, index 31); no 1214. |
| `registry/fcc.json` (before) | route `deepseek-v4.1-flash` pointed at 1017 (`open_router/deepseek/deepseek-v4.1-flash-1017`); `apinex.models` had 15 `free/` ids including `free/deepseek-v4.1-flash`; no 1214. |
| OpenRouter `GET https://openrouter.ai/api/v1/models` | HTTP 200, 469 models; found **`deepseek/deepseek-v4.1-flash-1214`** ("DeepSeek: DeepSeek V4.1 Flash 1214"), pricing prompt `$0.15/M`, completion `$0.60/M` (plus `:batch`). 1017 is also present (`$0.036/M`, `$0.50/M`); neither has a `:free` variant. |
| APINEX `GET https://api.apinex.bond/v1/models` | HTTP 403 (Cloudflare block; browser check refused to pass a human check). No key available on the phone. |
| APINEX public catalogue `https://apinex.bond/models` and `/models/free-deepseek-v4-1-flash` | Lists `free/deepseek-v4.1-flash` as **DeepSeek V4.1 Flash 1017**, $0.00 free tier; no 1214 id anywhere in the catalogue. `/models/free-deepseek-v4-1-flash-1214` is 404. |
| Other registry/doc files | `registry/{integrations,intents,skills}.json` have no model ids; `scripts/lane-probe.mjs`, `docs/MODELS.md`, `docs/apinex-lane.md`, `docs/absorb-fcc.md` carried 1017 and were updated. `scripts/passes/site-model-pin.mjs` uses 1017 only as a pin example, which stays valid because 1017 is still in the table. |

## What changed

- `registry/models.json` and `packages/avante-engine-sdk/src/policy.js`
  (mirrored into `packages/avante-embedded/src/policy.js`): added
  `deepseek/deepseek-v4.1-flash-1214` at index 32 (1017's old slot, same
  `text` role, `free` tier, zero price class, `never_for: ["multi-file code"]`)
  and slid `deepseek/deepseek-v4.1-flash-1017` to index 30, under the APINEX
  twin (31), as the fallback. The 1214 entry's `probed` note records the
  OpenRouter catalogue check and that it was not key-probed; APINEX `/v1/models`
  returned HTTP 403.
- `registry/fcc.json`: the OpenRouter `deepseek-v4.1-flash` route now points at
  `deepseek/deepseek-v4.1-flash-1214` / `open_router/deepseek/deepseek-v4.1-flash-1214`.
  New `deepseek-v4.1-flash-1017` route follows the APINEX twin; it sits after
  `apinex-deepseek-v4.1-flash` in the coding, quick, default and hard orders.
  `apinex.models` stays at its 15 recorded `free/` ids (no guessed 1214 id).
- `scripts/lane-probe.mjs`: probes 1214 in 1017's place, with 1017 next.
- Docs: `docs/MODELS.md`, `docs/apinex-lane.md`, `docs/absorb-fcc.md`.
- Tests: added property/invariant proofs in `scripts/test-policy.mjs`,
  `scripts/test-fcc.mjs` and `scripts/test-apinex.mjs`; updated the expected
  FCC fallback list and retry bound for the extra OpenRouter fallback route.
- Derived: `avante.manifest.json` (SDK digest, stamped by CI at base
  `5e3a9ca4f2e0`) and `packages/avante-embedded/embedded.manifest.json`.

## Guards kept

The APINEX `free/`-only guard, key redaction, 429/allowance fallback once with
the 60 s cache, one-line fallback notices, and the status/report line naming
the model that actually answered are unchanged and still exercised by
`scripts/test-apinex.mjs` and `scripts/test-fcc.mjs`. No new paid path was
added.

## Invariants and proofs

- **Every registry model id exists in its lane's list or is marked unverified.**
  `test-apinex.mjs` checks every `registry/models.json` id against the recorded
  OpenRouter catalogue ids read on 2026-12-16 (aliases mapped for the three
  short names) or the `registry/fcc.json` `apinex.models` free list, with an
  `unverified` marker escape hatch. The new 1214 entry is in the OpenRouter set
  and its `probed` note marks it not key-probed and APINEX-unverified.
- **The balanced preset and its coding/deep default picks are unchanged.**
  `test-policy.mjs` and `test-fcc.mjs` keep the modes/efforts/steps table and
  coding pick `z-ai/glm-5.4` and deep pick `kimi-k3.1-pro` unchanged. The
  quick/text default pick intentionally moves from 1017 to 1214 per the
  request ("replace ... in the free-model rotation"); the quick lane still
  means DeepSeek V4.1 Flash. If Shy meant the exact quick id must stay 1017,
  that conflicts with replacing it and is the one thing to confirm.
- **1017 is still reachable as a fallback.** `test-policy.mjs` checks the text
  ranking `[1214, free/deepseek-v4.1-flash, 1017]` and `nextLane`;
  `test-fcc.mjs` and `test-apinex.mjs` simulate 1214 down and have 1017 answer
  (`route deepseek-v4.1-flash-1017`, model `open_router/deepseek/deepseek-v4.1-flash-1017`).
- **Budget/free-first order still holds.** 1214 is in the `free` tier with the
  same zero price class as 1017, before any paid lane; the FCC order keeps GLM
  first for coding and Muse Spark last.

Tests that would fail before the change and pass after: the 1214 slot/fallback
assertions in all three suites reference ids and order entries that did not
exist before.

## Tests and checks run

Temporary CI job `152741412266` on `2864460` (same code as the code commit;
only the derived-manifest and patch-set commits follow), and the passing
`Build and test` engine job on the same push:

- `scripts/test-policy.mjs` — 13/13 pass.
- `scripts/test-fcc.mjs` — 24/24 pass.
- `scripts/test-apinex.mjs` — 14/14 pass.
- `scripts/test-model.mjs` — 5/5 pass.
- `npm run check` — passed (check-avante, wasm budget, orders, licences,
  media, sync-skills, node suites, motion).
- `npm run check:policy` — 116/116 pass.
- `node scripts/ava-fcc.mjs check` — passed (20 routes, 3 local servers, AGPL
  vendor intact, secrets outside repo).
- `npm test` / engine `Build and test` job — passed.

## Speed

There is no speed target for this pass and no timing claim or before/after
speed numbers are made. This is a model-lane swap, not a speed pass.

## Lines removed against added

Net source/doc/manifest change from `5e3a9ca` to `d8f34a0`: **227 added,
37 removed**. The 37 removed lines are replaced model ids, order entries,
assertions and manifest hashes, not dead code; no duplicate router, base-URL
builder or dead model lane was safe to delete in this pass.

## Model used for this pass

The chat session did not expose its model id to the agent, so it is not
guessed here.

## Decisions for Shy

1. APINEX has no 1214 id in its public catalogue (and `/v1/models` returned
   HTTP 403 from the phone), so the APINEX free list stays at
   `free/deepseek-v4.1-flash` (1017). Say if you want a new APINEX id checked
   with a key before it is wired.
2. OpenRouter bills 1214 at `$0.15/M` input and `$0.60/M` output (1017 was
   `$0.036/M` and `$0.50/M`), and neither is a `:free` model. The registry
   keeps 1214 in the same `free`/0 price class as 1017 per the request; say if
   it should instead move behind the paid gate.
3. Confirm the quick default id is meant to become 1214; the balanced preset
   itself, coding lead and deep-read lane are untouched.
