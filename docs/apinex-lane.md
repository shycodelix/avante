# APINEX free lane

## What it is

APINEX is an OpenAI-compatible gateway at `https://api.apinex.bond/v1` (it
also carries the OpenAI Responses and Anthropic Messages paths). Its free
category has model ids that start with `free/`. The live account's gateway
reported a limit of **5 requests per minute** (not 15). On the live check the
gateway also required a one-time $7 top-up before the free tokens unlock, so
the account could not run a turn. This lane has no top-up, balance or card
path; it only detects the payment/allowance block and falls back.

**Status: parked optional lane, off by default.** The default model lane is
FCC (OpenRouter routes through the local router). APINEX code, routes, free/
guard and 402 evidence stay in the tree, but `registry/fcc.json` sets
`"apinex": { "enabled": false, "enableEnv": "APINEX_ENABLED" }`. By default
`fccRouteCandidates` filters APINEX out, `ava-fcc status` prints
`apinex: parked (off by default)...`, the picker marks APINEX routes parked, and
a turn pinned to an APINEX model returns `apinex_disabled` with no request sent.
Enable the lane explicitly with `apinex.enabled: true` or `APINEX_ENABLED=1`;
the free/-only guard stays in force whenever it is enabled. The live 402
top-up gate below is why it is parked.

## The free-only rule

**APINEX accepts only `free/` model ids. Never a paid model id, never the paid
balance, never a card.**

- `registry/fcc.json` lists only `free/` ids under `apinex.models` and every
  APINEX route has `fccModel` and `policyModel` starting with `free/`.
- `validateFccConfig` refuses a config where an APINEX route or an
  `apinex.models` entry does not start with `free/`.
- `fccApinexGuard(config, model)` is called before any APINEX request is built.
  A non-`free/` id returns one plain line and no request is sent:
  `fcc: refused APINEX model <id>: APINEX accepts only free/ model ids; no request was sent`.
- There is no paid lane, balance lookup or card path in this feature.

The free-category ids known at the time of wiring are listed in
`registry/fcc.json` (`free/glm-5.3-flash`, `free/glm-5.3`,
`free/deepseek-v4.1-flash`, `free/deepseek-v4-flash-0731`,
`free/deepseek-v4-pro-0813`, `free/kimi-k3`, `free/qwen-3.8-max`,
`free/gpt-6-luna`, `free/gemini-3.8-flash`, `free/gemini-4-hydrogen`,
`free/minimax-m3.1-flash`, `free/mimo-v2.6-pro`, `free/hy4`, `free/hy4-flash`,
`free/muse-spark-1.3`).

## Pick order

The fallback order stays Shy's order and is data in `registry/fcc.json`:

- **coding:** GLM 5.3 Flash first, then DeepSeek V4.1 Flash, GPT 6 Luna as the
  fallback, Kimi K3 / DeepSeek V4 Pro for hard work, Muse Spark last.
- **quick:** DeepSeek V4.1 Flash first, then the same shared order.
- **hard:** Kimi K3, then DeepSeek V4 Pro, then the shared order.
- **default:** DeepSeek V4.1 Flash, then GPT 6 Luna, then the shared order.

When APINEX is enabled, APINEX and OpenRouter free lanes share that order: each
OpenRouter slot is followed by its APINEX twin (`glm-5.3-flash` →
`apinex-glm-5.3-flash`, `deepseek-v4.1-flash` → `apinex-deepseek-v4.1-flash`,
`gpt-6-luna` → `apinex-gpt-6-luna`), then the hard-work lanes and finally
`muse-ember` → `apinex-muse-spark`. By default only the FCC/OpenRouter routes
are candidates (`glm-5.3-flash`, `deepseek-v4.1-flash`, `gpt-6-luna`,
`muse-ember` in coding order). Local servers are never in the remote fallback
list and remain last in the picker.

The policy picker (`registry/models.json` and
`packages/avante-engine-sdk/src/policy.js`) lists the APINEX free lanes too,
with lower indices than their OpenRouter twins, so the balanced default pick
is unchanged and `/model` can pin them by id.

## Key and URL

- Key: `APINEX_API_KEY`, read from the environment or the existing secret
  store (`~/.avante/secrets/fcc.json`, 0600, outside the repo):
  `node scripts/ava-fcc.mjs key set apinex --stdin`.
- URL: `APINEX_BASE_URL` from the environment, or `apinex.baseUrl` in
  `registry/fcc.json` (`https://api.apinex.bond/v1`).
- Auth: `Authorization: Bearer <APINEX_API_KEY>` on the header only. The key
  is never written to a prompt, request body, URL, log line, result or error.
  It is not passed to the FCC child process (`fccEnv` strips it).
- A missing key gives one plain line with the connect step and the turn carries
  on with the next lane. An unreachable APINEX lane also moves on once and
  never blocks a turn.

## Rate limit, allowance and caching

The live gateway said `Rate limit exceeded. Max 5 requests per minute for this
account` and returned HTTP 402 with the top-up message on a turn. Treat HTTP
429, HTTP 402, or an allowance/quota/free-tier/top-up/billing error as an
APINEX block:

1. The lane is not retried (even when `maxAttemptsPerModel` is higher).
2. The block is cached for `apinex.allowanceCacheMs` (60 seconds by default)
   across every APINEX candidate, so one failed APINEX request cannot fan out
   into all six lanes and hit the 5 requests/minute limit.
3. The router moves to the next lane in the set order once, never loops, and
   the report carries one plain line naming the lane used instead, for example
   `APINEX rate limit/allowance hit; used deepseek-v4.1-flash (openrouter) instead`.
4. A cached `status` call keeps the real HTTP status (402 or 429), not a
   hardcoded 429.

The cache is in memory per client; after the short window the lane is tried
again.

## Status and picker

`node scripts/ava-fcc.mjs status` prints the FCC line and the APINEX status
line. With the default `apinex.enabled: false` the second line is:

```text
apinex: parked (off by default); would use free/glm-5.3-flash when enabled; set apinex.enabled or APINEX_ENABLED=1; the turn uses FCC by default
```

When the lane is explicitly enabled (`APINEX_ENABLED=1` or `apinex.enabled:
true`), the lines are:

```text
apinex: up · would use free/glm-5.3-flash · allowance left: 42
apinex: down (no APINEX key); would use free/glm-5.3-flash; add one with: ...; the turn continues on the next lane
apinex: up · would use free/glm-5.3-flash · allowance left: not reported
```

The status probe is a `GET` to the configured APINEX base URL plus `/models`
with the Bearer header. Allowance left is shown only when the gateway reports
it in a response header (for example `x-ratelimit-remaining`,
`x-ratelimit-remaining-tokens`) or a JSON field (`allowance.remaining`,
`allowance.left`, `free_allowance.remaining`, `allowance_remaining`). It is
never invented. A 200 from `/models` only shows the key works and the gateway
lists models: in the live check `status` said up with allowance left 59 while
the turn returned HTTP 402. Status does not prove a chat turn will run.

`/model` lists the APINEX free lanes from `registry/models.json` and appends
the APINEX status line; the site picker passes also render it from
`APINEX_API_KEY` / `APINEX_BASE_URL` on the `/model` command.
`node scripts/ava-fcc.mjs picker` shows the APINEX status line, the key state
and all APINEX free models before the local servers.

## Proof

`scripts/test-apinex.mjs` holds 14 properties (plus the default-off checks in the
27-property FCC suite, 41 total):

- a non-`free/` APINEX id is refused before any request is sent;
- no key value appears in a log, prompt, body, result or error;
- no secret, key prefix or key-shaped `sk-` token reaches `status.json`, the
  roadmap ledger or this doc;
- a 429, 402 top-up gate or allowance error moves to the next lane once,
  never fans out across APINEX lanes, keeps the real HTTP status, and is
  cached for 60 seconds (after the cache expires it is tried again);
- a missing APINEX key or unreachable APINEX lane does not block a turn;
- the model the report names is the model that answered;
- the paid wallet is never used (no paid route, no card, no balance path);
- the APINEX key never leaves the store / never reaches the FCC child;
- the pick order is unchanged and local stays last;
- APINEX is off by default (`apinex.enabled === false`, parked status, filtered
  candidates, `apinex_disabled` pin refusal) and turns on only with an explicit
  flag/env, while the free/-only guard still holds.

`npm run check:guards` and `npm test` include the APINEX suite.

## Live check (2026-12-15, GitHub Actions)

The two repo secrets `APINEX_API_KEY` and `APINEX_BASE_URL` were mapped into
the job env as `secrets.*`; GitHub masked both as `***` in every log line. No
key value or key prefix was printed. Workflow run `49613717840`
(job `152789756987`, trigger `workflow_dispatch`) ran:

```sh
node scripts/ava-fcc.mjs status
node scripts/ava-fcc.mjs turn "fix src/app.js" --task coding
```

- `status`: `fcc: down at http://127.0.0.1:8082; start it with: node scripts/ava-fcc.mjs start`
  and `apinex: up · would use free/glm-5.3-flash · allowance left: 59`.
- `turn`: **no model answered.** Exit code 1. The single request to
  `POST https://api.apinex.bond/v1/messages` for `free/glm-5.3-flash` returned
  **HTTP 402** in **1,074 ms** with no usage tokens. Line:
  `fcc: all 1 attempt failed; last: Top up at least $7 in total to unlock 25M free tokens daily for life. Top up at https://apinex.bond/billing; the turn continues without a model`.
- Cache check in the same run: `attempts: 1`, `skippedCached: 5`, cached
  `apinexStatus()` returned HTTP **402** with line
  `apinex: up · would use free/glm-5.3-flash · allowance left: not reported · rate/allowance limited (cached 60s); next lane used`.
- The earlier run before the 402 fix made 6 APINEX attempts (the coding order
  has 6 APINEX lanes) and hit HTTP 429 with
  `Rate limit exceeded. Max 5 requests per minute for this account. Retry in 51s.`;
  after the fix one request is made and the cache stops the fan-out.

The live result means the lane is connected and authenticates, but the account
cannot run a model turn until a one-time $7 top-up is paid. This repo pays no
top-up and adds no paid path. APINEX is therefore **parked off by default**
while FCC is the default lane; Shy can decide later whether to fund the account
and turn the optional lane on.

## Speed

There is no speed target for this piece and no before/after timing claim is
made. No lane-pick timing was run. The live 1,074 ms is the time of one failed
402 reply, not a speed claim.

## Lines deleted

No old single-provider base-URL builder, duplicate fallback loop or hardcoded
model list was safe to delete in this pass. APINEX requests reuse
`fccEndpointRequest`, and the FCC child fallback list is filtered to keep
APINEX lanes out of FCC's own loop. See the patch report for the exact lines
removed against lines added.
