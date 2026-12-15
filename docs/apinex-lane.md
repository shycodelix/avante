# APINEX free lane

## What it is

APINEX is an OpenAI-compatible gateway at `https://api.apinex.bond/v1` (it
also carries the OpenAI Responses and Anthropic Messages paths). Its free
category has model ids that start with `free/` and a free tier of 15 requests
per minute plus a daily weighted token allowance. The free category draws the
free allowance, not the paid wallet.

APINEX is one more free lane in the engines's FCC router order. It sits beside
the OpenRouter free lane for the same model slots; the local model servers
stay last in the picker.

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

- **coding:** GLM 5.3 Flash first, then DeepSeek V4.1 Flash 1214, GPT 6 Luna as the
  fallback, Kimi K3 / DeepSeek V4 Pro for hard work, Muse Spark last.
- **quick:** DeepSeek V4.1 Flash 1214 first, then the same shared order.
- **hard:** Kimi K3, then DeepSeek V4 Pro, then the shared order.
- **default:** DeepSeek V4.1 Flash 1214, then GPT 6 Luna, then the shared order.

APINEX and OpenRouter free lanes share that order: each OpenRouter slot is
followed by its APINEX twin (`glm-5.3-flash` → `apinex-glm-5.3-flash`,
`deepseek-v4.1-flash` → `apinex-deepseek-v4.1-flash`, `gpt-6-luna` →
`apinex-gpt-6-luna`), then the hard-work lanes and finally `muse-ember` →
`apinex-muse-spark`. The OpenRouter DeepSeek slot now carries
`deepseek/deepseek-v4.1-flash-1214`; its APINEX twin
`apinex-deepseek-v4.1-flash` is `free/deepseek-v4.1-flash` (DeepSeek V4.1 Flash
1017), and `deepseek-v4.1-flash-1017` follows as the OpenRouter fallback.
Local servers are never in the remote fallback list and remain last in the
picker.

APINEX's public catalogue lists `free/deepseek-v4.1-flash` as DeepSeek V4.1
Flash 1017 and has no 1214 entry; `GET /v1/models` returned HTTP 403 from the
wiring machine. No guessed `free/` 1214 id was added to `apinex.models`.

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
- Auth: `Authorization: Bearer sk-apx...` on the header only. The key is never
  written to a prompt, request body, URL, log line, result or error. It is not
  passed to the FCC child process (`fccEnv` strips it).
- A missing key gives one plain line with the connect step and the turn carries
  on with the next lane. An unreachable APINEX lane also moves on once and
  never blocks a turn.

## Rate limit, allowance and caching

APINEX free tier is 15 requests per minute and draws a daily weighted token
allowance. When APINEX returns HTTP 429 or an allowance/quota/free-tier error:

1. The lane is not retried (even when `maxAttemptsPerModel` is higher).
2. The allowance state is cached for `apinex.allowanceCacheMs` (60 seconds by
   default) so a spent allowance does not cause a retry storm.
3. The router moves to the next lane in the set order once, never loops, and
   the report carries one plain line naming the lane used instead, for example
   `APINEX rate limit/allowance hit; used deepseek-v4.1-flash (openrouter) instead`.

The cache is in memory per client; after the short window the lane is tried
again.

## Status and picker

`node scripts/ava-fcc.mjs status` prints the FCC line and the APINEX status
line:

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
never invented.

`/model` lists the APINEX free lanes from `registry/models.json` and appends
the APINEX status line; the site picker passes also render it from
`APINEX_API_KEY` / `APINEX_BASE_URL` on the `/model` command.
`node scripts/ava-fcc.mjs picker` shows the APINEX status line, the key state
and all APINEX free models before the local servers.

## Proof

`scripts/test-apinex.mjs` holds the properties:

- a non-`free/` APINEX id is refused before any request is sent;
- no key value appears in a log, prompt, body, result or error;
- a 429 or allowance error moves to the next lane once, never loops, and is
  cached briefly (after the cache expires it is tried again);
- a missing APINEX key or unreachable APINEX lane does not block a turn;
- the model the report names is the model that answered;
- the paid wallet is never used (no paid route, no card, no balance path);
- the APINEX key never leaves the store / never reaches the FCC child;
- the pick order is unchanged and local stays last.

`npm run check:guards` and `npm test` include the APINEX suite.

## Speed

There is no speed target for this piece and no before/after timing claim is
made. No lane-pick timing was run.

## Lines deleted

No old single-provider base-URL builder, duplicate fallback loop or hardcoded
model list was safe to delete in this pass. APINEX requests reuse
`fccEndpointRequest`, and the FCC child fallback list is filtered to keep
APINEX lanes out of FCC's own loop. See the patch report for the exact lines
removed against lines added.
