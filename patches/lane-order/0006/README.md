# 0006 — the strongest free lane, and paid lanes behind a funded balance

Base: `shycodelix-site` main **`d870ffd`**. Head: `4b6bf79`.
Files: 6. Insertions 413, deletions 8.

```sh
cd shycodelix-site
git apply patches/lane-order/0006/0006-paid.patch
```

## 1. The free lane that matters (Andy's item 6)

`scripts/check-lanes.mjs` asked OpenRouter's own catalogue, then each id, with a
real prompt:

| id | result | added |
|---|---|---|
| `meta/muse-ember-1.1:free` | 200, `"pong"` in **1359 ms** at 800 tokens; two-sentence answer in 2640 ms | **yes** |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | 429, free daily cap spent | no |
| `nvidia/nemotron-3.5-lightning:free` | 429, same | no |
| `perplexity/pplx-decider-v1.3:free` | 400, not a chat model | no |

`meta/muse-ember-1.1:free` is first in the pool and carries a per-lane budget of
800 tokens: at 300 its budget goes on reasoning and it sends no text at all.

`check-lanes.mjs --strict` after the change: **every pool id answered (4/4)**.

## 2. Balance-gated paid unlock (items 1 and 2)

`lib/llm/balance.js`, new:

- `readBalance(env)` — one `GET https://openrouter.ai/api/v1/key` per 60 s
  (`BALANCE_TTL_MS`), reading `limit_remaining`, `limit`, `limit_reset`,
  `effective_budget`, `usage_monthly`. A failed read is `ok: false`, never funded.
- `paidMode(env, balance)` — on only when `AVANTE_PAID_LANES_ENABLED=true` **and**
  `limit_remaining !== null` **and** above `AVANTE_MIN_CREDIT_RESERVE_USD`
  (default `0.25`). Reasons: `flag-off`, `no-limit`, `below-reserve`, `funded`,
  or the probe's own one word.
- `noteBudgetRefusal` — a 402 or 403 on a paid lane drops **every** paid lane for
  the isolate, keeps `{lane, status, reason}`, and clears the cached balance. No
  retry: asking again spends the money that was just refused.
- `moneyLabel` — `$X.XX left` or `Free $0 tier`. Nothing else.

Paid lanes, in Andy's order, added to the provider: `z-ai/glm-5.3-flash`,
`deepseek/deepseek-v4.1-flash-1017`, `minimax/minimax-m3.1-flash` (all three
present in the provider's catalogue, checked 2026-12-11). They are built after
the free lanes and are filtered out of every race unless `paidOn` is true.

Live read with the real key, 2026-12-11:

```
ok true  limit_remaining null  usage_monthly 0.03878792
label: Free $0 tier
gate (flag on): { on: false, reason: 'no-limit', reserve: 0.25 }
```

So this key does not report a remaining balance, and Paid Mode stays off. That is
the rule working: unknown is not funded.

## 3. The reply says what answered (items 3)

`POST /api/chat` now also returns `model` (the model id that answered), `lane`,
`lastMs`, `money`, `paidMode`. `GET /api/llm/health` adds `money`, `paidMode`
(`{on, reason, reserve}`), `paidBlocked`, and a `paid` mark per lane. Paid lanes
are hidden from health in Free Mode, so the page cannot advertise a lane it will
not use.

## Gate

- `npm test`: **470 tests, 470 pass, 0 fail**.
- `npm run check:llm`: 41 + **11** tests, all pass. The 11 are
  `scripts/test-balance.mjs`: TTL, flag, null limit, reserve floor, unreadable
  balance, money label, the 402 drop, health in Free Mode vs funded, lane order,
  and a free-lane failure that must not touch the paid tier.

## Not done here

Items 4 (`AVANTE_ADS_LIVE`) and 5 (`ENGINE_CONTRACT.md`, the three-part reply
shape) belong to the engine repo and the bots, not this pool.
