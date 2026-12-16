# Engine sweep 2026-12-16 — patches

R-123: Binaryen 134 on the wasm artifacts, stop deploying the unused bindings
pair, and bump the site's three.js from 0.180 to r187.

## Avante base

- Repository: `shycodelix/avante`
- Base: `ebbe2e97`
- Feature commit: `4cf6572a`
- Patch: `0001-perf-engine-optimise-wasm-with-Binaryen-134-and-make.patch`
- Apply: `git am patches/engine-sweep-2026-12-16/0001-*.patch`

The patch carries the Binaryen 134 CI install, build-time wasm-opt pass,
measured+5% budget, wasm artifacts/stamp/manifest, opt-in bindings default,
embedded rebuild, tests and docs. No consumer import path changed.

## Site base

- Repository: `shycodelix/shycodelix-site`
- Base: `d7744f9b` (main moved past the original `f9bd9724` base by
  211 source files before the sweep landed; the refreshed set is cut
  against `d7744f9b` so it reproduces the deployed result)
- Commits (as deployed on `main`):
  - `1e0b3d64` — `chore(site): bump three.js from 0.180 to 0.187`
  - `874e6a28` — `perf(engine): stop deploying the bindings pair; no page requests /avante/pkg/`
- Deployed head: `350da4c3ec67de48b2d11f1a26debbe5e428a896`
  (`chore(engine): bump avante pin to 91392b6a and rebuild export`; the pin
  bump and generated `out/` are not part of this patch set)
- Apply from the site checkout on base `d7744f9b`:

```sh
git am --3way patches/engine-sweep-2026-12-16/site/*.patch
npm ci
npm run build:export
node scripts/check-avante.mjs
node scripts/smoke-avante.mjs
node --test scripts/test-avante-deploy.mjs
```

The refreshed `0002` patch carries the deployed profile loop in
`scripts/workbench-browser.mjs`: each profile opens the world on a fresh page
with `openWorld(p, { origin: base })` instead of navigating to the desk and
then using the hash route, which timed out on the new head.

## Numbers

| Item | Before | After |
|---|---|---|
| Raw wasm | 88,971 B raw / 35,891 B gzip | 77,558 B raw / 34,470 B gzip (-12.83% / -3.96%) |
| Bindings wasm | 189,789 B raw / 63,333 B gzip | 131,156 B raw / 56,306 B gzip (-30.89% / -11.10%) |
| wasm budgets | 96/40 kB raw, 200/80 kB bindings | 79.6/35.4 kB raw, 134.5/57.8 kB bindings |
| Site out, base `d7744f9b` (three 0.180) | 220,940.5 KB raw / 188,957.6 KB gzip | — |
| Site JS chunks, base `d7744f9b` (three 0.180) | 2,025.4 KB raw / 615.1 KB gzip | — |
| Site out, deployed `350da4c3` | — | 220,763.7 KB raw / 188,899.5 KB gzip (-176.8 / -58.1 KB) |
| Site JS chunks, deployed `350da4c3` | — | 2,047.4 KB raw / 621.0 KB gzip (r187 adds +49.1 / +11.7 KB before the shim trim) |
| Bindings pair removed | 27,733 + 189,789 B | 0 B (-217,522 B) |

## Checks

- Avante: `node --test scripts/test-engine-sweep.mjs` 4/4;
  `node scripts/check-wasm-budget.mjs --wasm-opt` pass; `node scripts/check-avante.mjs`
  pass; `npm run smoke` pass; `npm run embedded:check` pass; `npm run typecheck`
  pass; docs/ledger updated; embedded rebuilt.
- Site: `npm run build:export` exit 0; `node scripts/check-export.mjs out`
  pass; `node scripts/check-avante.mjs` pass; `node scripts/smoke-avante.mjs`
  pass; `node --test scripts/test-avante-deploy.mjs` 1/1 pass.
- Browser: full `scripts/workbench-browser.mjs` passed on the deployed build
  (desk and Room 07 flows, all four profiles with `avante network entries []`,
  no `/avante/pkg/` request). Live check: wasm 77,558 B, `/avante/pkg/*` 404.

No speed target; size only. No new drawing or renderer code.
