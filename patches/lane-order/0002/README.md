# 0002 — the lane that cannot answer is never the first try, and the parity list is current

Base: `shycodelix-site` `main` = `d833a4d` (after 0001 landed). Head: `63c17f7`.
Files: 4. Insertions 54, deletions 16.

```sh
cd shycodelix-site
git apply patches/lane-order/0002/0002-lane.patch
```

## What it fixes

1. **Red CI, cause found.** `scripts/test-agent.mjs` holds a written list of the
   exports the vendored `packages/avante-engine/src/agent.js` must carry. The
   engine added `greetingFor` and `thanksFor` (patch 0004), the site's copy has
   both, and the list did not name them, so the parity test failed. The list now
   names them; nothing is skipped and no test is deleted.
2. **A second stale assertion.** `scripts/test-worker.mjs` asserted that the
   availability answer contains `@` — the address Andy banned. That claim is no
   longer true. It now asserts the answer names work and breaks no policy rule.
3. **`openai:gpt-4o-mini` is demoted.** It answers 401 on the live site every
   time (2166 ms, 48 ms, 976 ms). It now sits behind every other lane in every
   order, at every cursor, and the 6 h bad-key mark still applies.

## Lane table, from the deployed site (real requests, 2026-12-11 00:25 UTC)

`GET /api/llm/health` after the probes above:

| lane | state | last ms |
|---|---|---|
| openai:gpt-4o-mini | bad-key (6 h) | 48 |
| openrouter:z-ai/glm-5.4 | ready | 1732 |
| openrouter:recursive/flint-v1.1:free | ready | 3025 |
| openrouter:amazon/ergo-1.0 | ready | 3042 |
| openrouter:~moonshotai/kimi-pro-latest | cooling (69 s) | 6001 (timeout) |
| openrouter:meta-llama/llama-3.3-70b-instruct:free | dead (24 h) | 25 (404) |
| openrouter:qwen/qwen-2.5-coder-32b-instruct:free | dead (24 h) | 28 (404) |
| openrouter:deepseek/deepseek-r1-distill-llama-70b:free | dead (24 h) | 23 (404) |
| openrouter:mistralai/mistral-small-3.1-24b-instruct:free | dead (24 h) | 25 (404) |
| pollinations | ready | not tried |

Four of the nine OpenRouter slugs answer 404: they are dead model names, not
busy hosts. The circuit marks each one dead for a day instead of retrying it.

## Gate

`npm test` in a clean clone with node_modules installed and 0002 applied:
**463 tests, 463 pass, 0 fail.**

## Not covered

- The other free OpenRouter slugs were never asked by the router (two lanes
  answered first), so their status is unknown, not good. The table shows only
  what the live site recorded.
- This patch is not live yet. It must be applied and deployed before the first
  attempt stops being the 401 lane on a cold isolate.
