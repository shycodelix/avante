# 0001 — Hold native resolution and shed effects instead of pixels

Consumer: `shycodelix/shycodelix-site` at **`61a0cbb`**. Patch: `graphics-hold-native-resolution.patch`.
Files: `components/RoomWalk.js`, `components/creator-room/scene.js`, `components/openworld/render3d.js`, `packages/avante-engine/src/device.js`, `scripts/check-fidelity.mjs`, `scripts/test-openworld.mjs`.

The frame governor no longer lowers the render scale. It keeps the picture at
the display's own resolution and takes cost off in one order: half-resolution
shadows, then the post effects (light pools, glows, vignette), then a thicker
fog that reads as a shorter draw distance. Restoring walks the same list
backwards after three clean windows.

The 0.5 render-scale exception in `scripts/check-fidelity.mjs` is deleted, and
`components/creator-room/scene.js` loses a `Math.min(devicePixelRatio, 2)`
ceiling that contradicted its own comment. `check:fidelity` now passes on 266
source files with one exemption left (the reader's decorative field).

Not proven here: the picture. There is no browser on this machine, so no
capture at 390 or 1440 was taken. The proof is `check:fidelity`, eslint on the
six files, and the governor assertions in the gate; the visual check is a
screenshot review after it lands.

## How this was checked

- `git apply --check` on a clean tree of `61a0cbb` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
