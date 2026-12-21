# Engine sweep 2026-12-21 — item 3: bindings pair on the deploy

Date: 2026-12-21. Checked site main `9820359` static export (`out/`) at
`http://127.0.0.1:3001` with headless Chromium (Playwright).

## Browser flows: requests under `/avante/`

Site `scripts/workbench-browser.mjs` profile loop, run against the static export:

```
profile low (null): avante network entries []
profile balanced (null): avante network entries []
profile high (null): avante network entries []
profile ultra (null): avante network entries []
```

Actual wasm game route, `/play/?app=clash`, profile `ultra`: only
`GET /avante/avante_engine.wasm`; no `/avante/pkg/` request. `/play/?app=studio`
made no `/avante/` request. The `/play/?app=arena` page crashed the bundled
headless-shell in this VM (SkFontMgr fatal, same browser crash as the later
lab/library section of `workbench-browser.mjs`), so it produced no profile
rows here; the SDK default path is the same for all games and is covered by
`scripts/test-engine-sweep.mjs` and `scripts/test-wasm-simd.mjs` across all four
tiers.

## Deploy state

- `public/avante/pkg/` is absent on site main; `out/avante/pkg/` is absent in the
  static export. `scripts/build-avante.sh` on the site removes it before stamp.
- Site `scripts/test-avante-deploy.mjs` (`no page requests /avante/pkg/`) 1/1
  pass on site main.
- The deletion happened in R-123 (site `874e6a28`). No further site code was
  removed in this item.

## Size kept off the deploy

Current upstream bindings pair (measured 2026-12-21):

| File | Raw | gzip -9 | brotli q11 |
|---|---:|---:|---:|
| `public/avante/pkg/avante_engine.js` | 27,733 B | 5,950 B | 5,204 B |
| `public/avante/pkg/avante_engine_bg.wasm` | 131,156 B | 56,306 B | 47,655 B |
| **Pair total** | **158,889 B (155.2 kB)** | **62,256 B** | **52,859 B** |

R-123 removed 217,522 B (27,733 + 189,789 B) before Binaryen 134 shrank the
bindings module; the pair would cost 158.9 kB raw / 52.9 kB brotli to deploy
today. The source feature stays: Rust `bindings` feature, SDK `BindingsBackend`
and `loadBindings`, and consumer import shims are unchanged.

## Invariants

- Boot works in every profile: site workbench profile loop opens Room 07 for
  low/balanced/high/ultra; avante `scripts/test-wasm-simd.mjs` boots
  `createEngine` in all four SDK tiers.
- No consumer import changed: `scripts/test-engine-sweep.mjs` shim check and
  `scripts/test-wasm-simd.mjs` pass.
- Wasm budget green: `node scripts/check-wasm-budget.mjs --wasm-opt` pass.
- Mobile fallback still renders: site workbench Room 07 390x844 DPR 2 flow ran
  (5 draw calls, 6,208 triangles, controls 44x44) before the later lab crash.
