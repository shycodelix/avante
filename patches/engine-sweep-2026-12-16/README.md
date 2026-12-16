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
- Base: `f9bd9724`
- Commits:
  - `f372ddbf` — `chore(site): bump three.js from 0.180 to 0.187`
  - `d16561d2` — `perf(engine): stop deploying the bindings pair; no page requests /avante/pkg/`
- Apply from the site checkout on base `f9bd9724`:

```sh
git am --3way patches/engine-sweep-2026-12-16/site/*.patch
npm ci
npm run build:export
node scripts/check-avante.mjs
node scripts/smoke-avante.mjs
node --test scripts/test-avante-deploy.mjs
```

## Numbers

| Item | Before | After |
|---|---|---|
| Raw wasm | 88,971 B raw / 35,891 B gzip | 77,558 B raw / 34,470 B gzip (-12.83% / -3.96%) |
| Bindings wasm | 189,789 B raw / 63,333 B gzip | 131,156 B raw / 56,306 B gzip (-30.89% / -11.10%) |
| wasm budgets | 96/40 kB raw, 200/80 kB bindings | 79.6/35.4 kB raw, 134.5/57.8 kB bindings |
| Site out (three r187) | 82,635.2 KB raw / 53,185.8 KB gzip | 82,684.3 KB raw / 53,197.9 KB gzip |
| Site JS chunks (three r187) | 1,876.7 KB raw / 564.9 KB gzip | 1,925.8 KB raw / 576.6 KB gzip |
| Site out after removing pair | — | 82,471.9 KB raw / 53,130.2 KB gzip; JS 1,898.8 / 570.8 KB |

## Checks

- Avante: `node --test scripts/test-engine-sweep.mjs` 4/4;
  `node scripts/check-wasm-budget.mjs --wasm-opt` pass; `node scripts/check-avante.mjs`
  pass; `npm run smoke` pass; `npm run embedded:check` pass; `npm run typecheck`
  pass; docs/ledger updated; embedded rebuilt.
- Site: `npm run build:export` exit 0; `node scripts/check-export.mjs out`
  pass; `node scripts/check-avante.mjs` pass; `node scripts/smoke-avante.mjs`
  pass; `node --test scripts/test-avante-deploy.mjs` 1/1 pass.
- Browser: cloud-browser desk load had 0 console errors and 0 `/avante/`
  network entries; `/avante/pkg/avante_engine.js` returns 404. Local Playwright
  could not start in this sandbox because system GLib/X11 libraries are missing;
  the full `workbench-browser.mjs` flow suite runs in CI.

No speed target; size only. No new drawing or renderer code.
