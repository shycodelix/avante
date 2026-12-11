# 0004 — a key nobody proved is not a lane, and an untried lane is not `ok`

Base: `shycodelix-site` main `2e874c8`. Head: `2f95e70`. Files: 4. +90 / −14.

```sh
cd shycodelix-site
git apply patches/lane-order/0004/0004-lane.patch
```

## 1. `openai:gpt-4o-mini` is no longer in the pool

Live health right before this patch, on a warm site:

```
openai:gpt-4o-mini                     ok  0 ms
openrouter:recursive/flint-v1.1:free   ok  0 ms
openrouter:z-ai/glm-5.4                ok  0 ms
openrouter:amazon/ergo-1.0             ok  0 ms
pollinations                           ok  0 ms
```

The lane answered 401 every time it was tried, and it was listed `ok` on a fresh
instance, so the next instance tried it again.

Now a provider can carry `verifyEnv`. The OpenAI lane carries
`verifyEnv: "OPENAI_LANE_VERIFIED"`, so it exists only when the key is present
**and** an operator has set `OPENAI_LANE_VERIFIED=1` after
`node scripts/check-lanes.mjs` proved the key answers. Without the flag the lane
is not built: it cannot be tried, cooled or listed. It stays `demoted: true`, so
when it does come back it goes last.

## 2. Durable health: the no-cost path

I chose **`unknown`**, not a durable store. A store that survives instances is
Vercel KV or Upstash, and both need an account and a paid plan; I cannot add one.
The code now says `unknown` for a lane this isolate has not asked, `ms: null` and
`tried: false` for it. `ok` is only said by a lane that answered on this circuit.
One lane answering does not make the other lanes look healthy.

The page shows `(not tried)` for such a lane and the one-word reason for a lane
that is out, instead of the old `(cooling)` label that no longer matched.

## 3. The real model check is in CI

`.github/workflows/ci.yml`, job **Build the export**, after `check:llm`:

```yaml
      - name: Ask every model in the pool, for real
        env:
          OPENROUTER_API_KEY: ${{ secrets.OPENROUTER_API_KEY }}
        run: |
          if [ -z "$OPENROUTER_API_KEY" ]; then ... exit 0; fi
          node scripts/check-lanes.mjs --strict
```

**Secret name: `OPENROUTER_API_KEY`** (repository secret of `shycodelix-site`).
When the secret is absent the step writes one line to the job summary and
passes, because a missing secret is not a broken model list. When it is present,
the step reads OpenRouter's own free catalogue, asks each id, and fails if a pool
id stops answering.

## Gate

`npm test`: **470 tests, 470 pass, 0 fail.** New: a lane this instance has not
asked says `unknown` with `ms: null`; an unproven key is not in the pool.

## Not covered

- The new health shape is not live until this patch lands; the live site still
  answers the old `ok, 0 ms` body.
- The CI step has not run with the secret yet.
