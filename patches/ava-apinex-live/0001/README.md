# ava-apinex-live/0001 — APINEX live proof and workflow mapping

Base SHA: `77d11fc360e5f5d482b74fda3102d17700953e46` (master after the temporary
workflow was removed).

This patch set contains **only the workflow files**. The token cannot push
workflow files, so the code, docs, tests and ledger row are already on master in
`b8b66a1` and `07a92c5`, and the live run used a temporary workflow that was
removed in `77d11fc`. Apply this patch from a clean checkout at the base SHA:

```sh
git apply 0001/0001-workflows.patch
```

`git apply --check` passes on `77d11fc`. The patch adds 63 lines and removes
0 lines.

## What the workflow patch changes

- `.github/workflows/ava-worker.yml`: maps `APINEX_API_KEY` and
  `APINEX_BASE_URL` from repo secrets into the `work` job env, where the worker
  passes (`scripts/passes/site-model-pin.mjs`, `site-model-picker.mjs`) read
  them. GitHub masks both values as `***` in logs.
- `.github/workflows/apinex-live.yml`: a `workflow_dispatch` live probe that
  maps the same two secrets into the job env, runs:
  - `node scripts/ava-fcc.mjs status`
  - `node scripts/ava-fcc.mjs turn "fix src/app.js" --task coding`
  - one redacted numbers step that prints the requested model, route, HTTP
    status, attempt and cache counts, usage, latency and cached status. It
    passes the key through `fccSecretValues` and `redactText` and never prints
    the key, a header or a key prefix.

No other workflow reads APINEX env vars: `ava-worker.yml` is the only existing
workflow that runs an APINEX-reading pass. The heartbeat does not read APINEX
directly; it dispatches `ava-worker.yml`.

## Live result

GitHub Actions run `49613717840` (job `152789756987`, trigger
`workflow_dispatch`, head `996a0d97` with code `b8b66a1`):

- Job env showed `APINEX_API_KEY: ***` and `APINEX_BASE_URL: ***`. No key value
  or key prefix appeared in the log.
- `node scripts/ava-fcc.mjs status`:
  - `fcc: down at http://127.0.0.1:8082; start it with: node scripts/ava-fcc.mjs start`
  - `apinex: up · would use free/glm-5.3-flash · allowance left: 59`
- `node scripts/ava-fcc.mjs turn "fix src/app.js" --task coding`: **no model
  answered**, exit code 1. The single request to
  `POST https://api.apinex.bond/v1/messages` for `free/glm-5.3-flash` returned
  **HTTP 402** in **1,074 ms**, no usage tokens:
  `fcc: all 1 attempt failed; last: Top up at least $7 in total to unlock 25M free tokens daily for life. Top up at https://apinex.bond/billing; the turn continues without a model`
- Redacted numbers step in the same run: `attempts: 1`, `skippedCached: 5`,
  `usage: null`, `latencyMs: 1074`, `cachedStatus: 402`, cached status line
  `apinex: up · would use free/glm-5.3-flash · allowance left: not reported · rate/allowance limited (cached 60s); next lane used`.
- Before the fix, an earlier run (`49608009750`) made 6 APINEX attempts (one per
  APINEX lane in the coding order) and ended on HTTP 429:
  `Rate limit exceeded. Max 5 requests per minute for this account. Retry in 51s.`
  The live account limit is 5 requests per minute, not the 15 the docs claimed.

The lane connects and authenticates, but the account cannot run a model turn
until a one-time $7 top-up is paid. The repo adds no top-up, balance or card
path; it detects the 402 block and falls back.

## What changed on master

- `packages/avante-engine-sdk/src/fcc.js` (and the embedded copy):
  - HTTP 402 and top-up/payment/billing text now count as an APINEX block,
    alongside HTTP 429 and quota/allowance errors.
  - A block sends one request, caches the block for 60 seconds across every
    APINEX candidate, and keeps the real HTTP status (`402` or `429`) in the
    cached status instead of hardcoding `429`.
- `registry/fcc.json`: `requestsPerMinute` is `5` to match the live gateway
  message.
- `docs/apinex-lane.md`: live result, 5 RPM limit, 402 top-up gate, status
  caveat, auth example with a placeholder (no key prefix), updated proof list.
- `scripts/test-apinex.mjs`: new 402 top-up property and secret-redaction scan;
  config test expects 5.
- `ROADMAP_LEDGER.md` and embedded copy: R-099 records the live result.
- `avante.manifest.json`: stamped SDK digest.

## Invariants proved

`node --test scripts/test-apinex.mjs scripts/test-fcc.mjs`: **37/37 pass**
(14 APINEX + 23 FCC).

- **No secret, key prefix or key-shaped token reaches a log line,
  `status.json`, the ledger or the docs.** The new test scans `status.json`,
  `ROADMAP_LEDGER.md` and `docs/apinex-lane.md` for the test key, its prefix and
  a key-shaped token; the live log shows only `***` for both secrets. The
  workflow's numbers step prints only `redactText` output.
- **The lane stays `free/`-only.** Every APINEX route and model id is still
  `free/`, the pre-request guard still refuses non-free ids, and the new 402
  path adds no paid model, balance or card path.
- **One fallback per request with the 60 s cache.** The new 402 test fails
  before the fix (6 attempts across 6 lane candidates) and passes after:
  1 attempt, 5 APINEX lanes skipped as `allowance_cached`, a second turn within
  60 s makes no request, and the cached status returns the real `402` without a
  probe. The live run matches: `attempts: 1`, `skippedCached: 5`,
  `cachedStatus: 402`. The 429 property still passes.

The new 402 test and the strict config/redaction assertions were run against
the old code before the fix: 3 failures (6 attempts instead of 1; 15 RPM instead
of 5; the old docs key prefix). They pass after the fix.

Checks run: `node scripts/check-avante.mjs`, `node scripts/ava-fcc.mjs check`,
`node scripts/build-embedded.mjs`, `npm run manifest`.

## Speed and lines

There is **no speed target** in this pass and no speed claim. The 1,074 ms is
one failed HTTP 402 reply, not a benchmark.

Lines in landed commits (`b8b66a1` and `07a92c5`): **130 added / 39 removed**
including generated embedded copies and manifests. Excluding generated files:
**115 added / 26 removed** across source, tests, docs and ledger. Workflow
patch: **63 added / 0 removed**. No old builder, loop or model list was safe to
delete; the deletion is the replaced validation/cache lines.

## Decisions for Shy

- APINEX returns HTTP 402 and asks for a one-time $7 top-up before free tokens
  unlock. Decide whether to fund that account or leave APINEX as a cached
  fallback lane that cannot answer yet.
- Apply `0001/0001-workflows.patch` to add the APINEX env mapping to
  `ava-worker.yml` and the repeatable live workflow. The workflow part is not on
  master because the token cannot push workflow files.
- Confirm the 5 requests/minute limit is account-wide for this account and keep
  `requestsPerMinute: 5` in `registry/fcc.json` if so.

## Model

Built by Buffy (Freebuff coding agent). The session does not expose an
underlying model identifier.
