# Pass 52 text-cut audit outside `packages/avante-engine-sdk`

Date: 2026-12-24. Scope: `apps/**`, `packages/**` except `packages/avante-engine-sdk/**` and the generated copy `packages/avante-embedded/**`, and runtime code under `scripts/**` except `scripts/test-*`, `scripts/fixture-*`, `scripts/**/test*` and `scripts/**/fixtures/**`.

## Counts

- Candidate uses found before the change: **344** `.slice(`, `.substring(`, `.substr(`, `.padEnd(` and `.padStart(` uses on **319** matching lines in **107** files. `apps/` has no matching JS/TS text cut. The generated `packages/avante-embedded` mirror is rebuilt from the SDK and was not edited directly.
- Converted: **15 sites on 14 lines in 11 files**, all onto `cutTextAt` with the original caps: feed summaries 280 (2 sites, `packages/feed/index.js`); team codes 3 and 4 (2 sites, `packages/esports/index.js`); design and motion findings 120 (2 sites, `packages/avante-engine/src/design/lint.js` and `motion-gate.js`); artifact yes phrase 160 and by 80 (2 sites, `scripts/lib/artifact-store.mjs:497`); fcc voice reason 200 (1, `scripts/lib/fcc-voice.mjs`); bot order title 77 plus `...` (1, `scripts/bot-order.mjs:118`); browse proof note 2000 (1, `scripts/ava-browse-proof.mjs:65`); whisper ffmpeg and whisper detail 400 (2, `scripts/whisper-worker.mjs:200,217`); ava-fcc reply 120 (1, `scripts/ava-fcc.mjs:204`); avante-sync API detail 200 (1, `scripts/avante-sync.mjs:99`).
- Skipped: **329 uses on 305 lines in 103 files**: protected file **13 uses on 12 lines in 3 files**; ASCII-only check **92 uses on 77 lines in 31 files**; not user-visible text **224 uses on 216 lines in 89 files** (a file with mixed reasons appears in each reason list). Secret-token skips: 0. Binary-data skips: 0.

## Converted sites and tests

`scripts/test-text-cut-outside-sdk.mjs` checks, for every converted site, the exact prefix at the cap and at a boundary, with both an emoji (`😀`, U+1F600) and a supplementary character (`𝄞`, U+1D11E), and checks there is no lone surrogate. The test failed 11 tests before the change and passed 14 tests after it.

## Skipped sites

### Protected files

- `scripts/dispatch-consumers.mjs`: 75,89,294 — protected file (R-425).
- `scripts/lib/video-runner.mjs`: 71,119,167,183,196,213,305 — protected file (R-411).
- `scripts/ava-video.mjs`: 378,384 — protected file (R-410).

### ASCII-only check (hashes, timestamps, IDs, numeric padding, ASCII slugs and labels)

- `packages/avante-editorial/src/primitives.js`: 31.
- `packages/avante-engine/src/kanda-seeds.js`: 31,71,117.
- `packages/editorial/index.js`: 44,46,58,62.
- `scripts/api-types-doc.mjs`: 26.
- `scripts/ava-apps.mjs`: 199.
- `scripts/ava-artifacts.mjs`: 194,238.
- `scripts/ava-browse-proof.mjs`: 61.
- `scripts/ava-fcc.mjs`: 92.
- `scripts/ava-history.mjs`: 64.
- `scripts/ava-remind.mjs`: 119,120.
- `scripts/ava-sources.mjs`: 83,115.
- `scripts/ava-telegram-bot.mjs`: 58,64,70,214.
- `scripts/ava-watch.mjs`: 100,107.
- `scripts/avante-sync.mjs`: 65,73,107,128,140.
- `scripts/bot-jobs.mjs`: 52,103.
- `scripts/bot-order.mjs`: 48,95.
- `scripts/bot-task.mjs`: 345.
- `scripts/changelog.mjs`: 50.
- `scripts/check-tracker.mjs`: 35.
- `scripts/check-wasm-budget.mjs`: 51.
- `scripts/consumer-convergence.mjs`: 136,151.
- `scripts/heartbeat.mjs`: 269.
- `scripts/lib/artifact-store.mjs`: 191,200,201,214,380,382,442,529,536,559,598.
- `scripts/lib/ava-entry.mjs`: 71.
- `scripts/lib/night-store.mjs`: 188.
- `scripts/passes/engine-pin.mjs`: 42,44,86.
- `scripts/procgen-report.mjs`: 243,244,245,269,271,272.
- `scripts/quay/bench.mjs`: 46.
- `scripts/sources.mjs`: 188.
- `scripts/sync-avante.mjs`: 147,164,257,526,630,644,645,646,703,912,940.
- `scripts/vendor-clipfarm.mjs`: 133.

### Not user-visible text (arrays, argv, parser slices, DOM/IPC payloads, diagnostic logs)

- `packages/avante-engine/src/design/motion-gate.js`: 197,211,225.
- `packages/avante-engine/src/licences.js`: 61,69.
- `scripts/absorb-ledger.mjs`: 66.
- `scripts/ava-agent.mjs`: 63,94,188,190,204.
- `scripts/ava-apps.mjs`: 288.
- `scripts/ava-artifacts.mjs`: 375.
- `scripts/ava-ask.mjs`: 49,101,125.
- `scripts/ava-audio.mjs`: 43.
- `scripts/ava-browse-proof.mjs`: 44.
- `scripts/ava-browse-worker.mjs`: 64,78,112,166,167,255,256.
- `scripts/ava-browse.mjs`: 94,122,126,133,153,171,290.
- `scripts/ava-cdp-worker.mjs`: 182,183,244,245,265,266,317.
- `scripts/ava-creators.mjs`: 38.
- `scripts/ava-fcc.mjs`: 293.
- `scripts/ava-feed.mjs`: 52,70,87,94,97,145.
- `scripts/ava-handoff.mjs`: 87,199.
- `scripts/ava-image.mjs`: 92,105.
- `scripts/ava-knowledge.mjs`: 48.
- `scripts/ava-learn.mjs`: 117,128,134,181,190,203,217,231,248,255,267,276,278.
- `scripts/ava-local.mjs`: 68.
- `scripts/ava-memory.mjs`: 48,59,84,103,112,125.
- `scripts/ava-night-worker.mjs`: 126,238,245,255,265,304,305,340,385.
- `scripts/ava-night.mjs`: 110,131,134,160,167,168.
- `scripts/ava-pipeline.mjs`: 38.
- `scripts/ava-projects.mjs`: 62.
- `scripts/ava-proposal.mjs`: 41.
- `scripts/ava-python-browser.mjs`: 56,78,133.
- `scripts/ava-remind.mjs`: 83,101,102,108,109,110.
- `scripts/ava-self-improve.mjs`: 60,83,87,152.
- `scripts/ava-settings.mjs`: 85,105.
- `scripts/ava-shop.mjs`: 80,103,105,157,180,211.
- `scripts/ava-sources.mjs`: 124.
- `scripts/ava-telegram-bot.mjs`: 89,90,104.
- `scripts/ava-watch.mjs`: 58.
- `scripts/ava-webdesign.mjs`: 47.
- `scripts/ava-worker.mjs`: 65,164.
- `scripts/ava-workspot.mjs`: 56.
- `scripts/bot-jobs.mjs`: 227.
- `scripts/bot-order.mjs`: 162,245.
- `scripts/bot-status.mjs`: 24,66,156,209.
- `scripts/bot-task.mjs`: 294,327,330.
- `scripts/build-embedded.mjs`: 111.
- `scripts/capture-sandbox.mjs`: 55,56,65.
- `scripts/changelog.mjs`: 23,73.
- `scripts/check-clipfarm-sunset.mjs`: 169.
- `scripts/check-ledger-append.mjs`: 26,64.
- `scripts/check-licences.mjs`: 26.
- `scripts/check-motion.mjs`: 39.
- `scripts/check-tracker.mjs`: 55,117.
- `scripts/check-vendor-provenance.mjs`: 71.
- `scripts/check-wasm-budget.mjs`: 88,90.
- `scripts/consumer-build.mjs`: 29.
- `scripts/consumer-import-gate.mjs`: 64.
- `scripts/demos/avante-motion.mjs`: 5.
- `scripts/design-lint.mjs`: 18.
- `scripts/godot-ci-check.mjs`: 61,108,131.
- `scripts/heartbeat.mjs`: 188,429.
- `scripts/lane-probe.mjs`: 54,58.
- `scripts/lantern-asphalt-qa.mjs`: 28,66.
- `scripts/lib/fcc-runtime.mjs`: 39,286.
- `scripts/lib/night-sources.mjs`: 101,116,119,120,122,123,126.
- `scripts/lib/night-store.mjs`: 32.
- `scripts/lib/self-improve-runner.mjs`: 58.
- `scripts/notices.mjs`: 45.
- `scripts/og-card.mjs`: 30.
- `scripts/optimize-wasm.mjs`: 68,74.
- `scripts/passes/R-010.mjs`: 57,75,110.
- `scripts/passes/R-012.mjs`: 64.
- `scripts/passes/R-019.mjs`: 83.
- `scripts/passes/data/caption-contrast.mjs`: 30,33,76,83,125,131,165.
- `scripts/passes/data/site-lint-fix.patch`: 943,990,1011.
- `scripts/passes/esports-colourway.mjs`: 98.
- `scripts/passes/esports-logo-files.mjs`: 34.
- `scripts/passes/site-improve-scan.mjs`: 202.
- `scripts/passes/site-model-picker.mjs`: 102.
- `scripts/passes/site-model-pin.mjs`: 121,129,178,201.
- `scripts/passes/site-split-deploys.mjs`: 127.
- `scripts/publish-site-rebuild.mjs`: 19,20.
- `scripts/quay/bench.mjs`: 63.
- `scripts/skill-route.mjs`: 47,60.
- `scripts/skills-doc.mjs`: 76.
- `scripts/sources.mjs`: 163,164.
- `scripts/sync-avante.mjs`: 93,183,334,718.
- `scripts/sync-skills.mjs`: 41.
- `scripts/tauri-window.mjs`: 274.
- `scripts/vendor-agents.mjs`: 259.
- `scripts/vendor-clipfarm.mjs`: 123.
- `scripts/verify-live-deploy.mjs`: 231.
- `scripts/whisper-worker.mjs`: 243.
