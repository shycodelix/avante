# 0002 — every finding the six rules made, gone

Consumer: `shycodelix/shycodelix-site` at **`d424e57`**. Patch: `site-lint-fix.patch`.
Files: `app/work/CaseStudyList.js`, `components/Desktop.js`, `components/LiveMonitor.js`, `components/NightRun.js`, `components/RoomWalk.js`, `components/Tetris.js`, `components/ToolColor.js`, `components/ToolMediaLab.js`, `components/ToolStudio.js`, `components/ToolText.js`, `components/Tools.js`, `components/Wangan.js`, `components/creator-room/scene.js`, `components/desktop/Apps.js`, `components/desktop/Apps2.js`, `components/desktop/DesktopShell.js`, `components/openworld/PauseMenu.js`, `components/openworld/district3d.js`, `components/openworld/render3d.js`, `lib/color.js`, `lib/desktop/tools.js`, `lib/llm/router.js`, `lib/qr.js`, `packages/avante-engine/src/agent.js`, `packages/avante-engine/src/device.js`, `packages/avante-engine/src/engine.js`, `packages/avante-engine/src/physics.js`, `public/tools/tools.worker.js`, `scripts/caption-contrast.mjs`, `scripts/check-design.mjs`, `scripts/check-export.mjs`, `scripts/check-hud.mjs`, `scripts/check-lanes.mjs`, `scripts/contrast-audit.mjs`, `scripts/draw-cards.mjs`, `scripts/fetch-world-assets.mjs`, `scripts/patch-opennext-bundle.mjs`, `scripts/sync-openworld-assets.mjs`, `scripts/test-llm.mjs`, `scripts/test-openworld.mjs`, `scripts/test-telegram-webhook.mjs`, `scripts/test-worker.mjs`.

327 findings in the site's own source, fixed rather than silenced: no file
joins an ignore list, and no rule is turned down to `warn`.

The ones worth naming:

- **`components/Tetris.js` — a real bug.** The key handler called
  `isTopWindow(canvas)`, and `canvas` is declared inside the draw effect, so the
  first keypress threw a ReferenceError. It reads `canvasRef.current` now.
- **Dead code, removed.** `labelTexture` in `render3d.js`, `cityBackdrop` in
  `creator-room/scene.js`, `fromLinear` in `lib/color.js`, `GLUE_URL` in the
  engine's `engine.js`, an unused `wasm` cache in the tools worker, and a
  `statusRequests` counter no test read.
- **22 shadowed names renamed.** A loop's `key` under the gate list's `key`, a
  `size` vector under the module's own, a `query` media query under the search
  box's state, a `handoff` parameter under the component's `handoff` prop.
- **Eleven `!=` left alone on purpose.** Every one was `x != null`, which reads
  both `null` and `undefined`; `eqeqeq` runs with `{ null: "ignore" }` and says so
  in the config. No other comparison is loose.

Proof, run in this clone before the patch was cut: `eslint .` exit 0 with all six
rules on, `npm test` 475/475, `npm run build:export` green.

## How this was checked

- `git apply --check` on a clean tree of `d424e57` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
