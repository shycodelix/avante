# 0003 — throttle the lanes that hang, drop the dead ids, never return half a reply

Base: `shycodelix-site` main `6a4ddaa`. Head: `4806137`.
Files: 4. Insertions 420, deletions 46.

```sh
cd shycodelix-site
git apply patches/lane-order/0003/0003-lane.patch
```

## 1. The throttle Andy asked for

| what happens | what the lane gets |
|---|---|
| no answer in **8 s** (`LANE_DEADLINE_MS`) | out 10 min; an hour if the next try also times out |
| 401 / 403 | out 6 h (`bad-key`) |
| 404 / 410 | out 24 h (`missing-model`) |
| 429 | out 60 s |
| 5xx or network error | out 60 s; two in a row, an hour |
| **three failures in one day** | **removed for 24 h**; it comes back for one probe, and a failed probe takes it out again |

The deadline is ours, not the transport's: the fetch is raced against a timer
that rejects, so a socket that never closes still ends the lane. Before this
patch, a hung lane held the request until the transport gave up.

A lane that answers but is slower than **2× the median** of the lanes that
answered in the last hour is **dropped from the race** (`status: "slow"` in the
trace, `slow` in health), not ranked last.

Health, per lane: `state`, `retryInMs`, `ms`, `streak`, `lastAt`. The state is one
word: `ok`, `slow`, `timeout`, `bad-key`, `missing-model`, `rate-limit`, `error`,
`removed`. No key is ever printed.

## 2. The pool is cleaned, not cooled

Deleted from the source, each measured on the live site on 2026-12-11:

| id | what it did |
|---|---|
| meta-llama/llama-3.3-70b-instruct:free | 404 in 25 ms |
| qwen/qwen-2.5-coder-32b-instruct:free | 404 in 28 ms |
| deepseek/deepseek-r1-distill-llama-70b:free | 404 in 23 ms |
| mistralai/mistral-small-3.1-24b-instruct:free | 404 in 25 ms |
| ~moonshotai/kimi-pro-latest | no answer in 6001 ms |

Kept, because each answered 200 on the live site: `recursive/flint-v1.1:free`,
`z-ai/glm-5.4`, `amazon/ergo-1.0`. `scripts/check-lanes.mjs` asks the provider's
own catalogue for the free ids, sends each the tiny prompt, and prints the table;
`--strict` fails when an id in the pool no longer answers. It needs
`OPENROUTER_API_KEY`, which I do not have here, so **that script is not run** and
the kept list rests on the live probes, not on a fresh catalogue read.

## 3. The truncated reply

Cause: `max_tokens: 400` with `finish_reason: "length"`. The provider stopped
mid-sentence and the router returned the fragment as if it were the answer.
Second cause: `replyFrom` cut at 1400 characters with `.slice()`, which cuts
mid-word.

Fix: `finish_reason` is read. A reply that hit the cap is cut back to its last
whole sentence and returned with `cut: true`; if no sentence ended, it is not an
answer and the next lane is asked. The 1400-character cap now cuts on a sentence
too. The response carries `cut` so the page can mark it.

## Gate

`npm test` with the patch applied: **469 tests, 469 pass, 0 fail.**

New tests: a transport that never resolves ends at the deadline plus one hedge
and the lane is `timeout` next time; two 500s cost an hour and three in a day
remove the lane; a removed lane returns after its window and a failed probe takes
it out again; a lane at 2× the median is dropped; a reply cut at the token cap
comes back whole; a reply cut before any sentence ended is not an answer.

## Not covered

- `scripts/check-lanes.mjs` was not run: no `OPENROUTER_API_KEY` here. Run it on
  a machine that has the key, with `--strict`.
- Not deployed yet; the live site still runs `6a4ddaa`.
