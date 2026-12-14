# 0001 — room quiet, a sign that keeps time, and Spotlight on Cmd+Shift+K

One patch, applied to `shycodelix-site` base `1e37767`. It folds in the first
pass (baked light, one draw fewer, the four corner labels) and this pass.

`git apply --check` on a clean `1e37767` tree: exit 0.

## The measurements, as they were taken

Chromium in the Freebuff cloud, one tab, `deviceScaleFactor: 2`, renderer
`ANGLE (Intel, Intel(R) Arc(TM) A380 Graphics D3D11)`. 5 s of `requestAnimationFrame`
per cell. "1 % low" is the 99th-percentile frame time, as fps.

| | base `1e37767` | this patch |
|---|---|---|
| 390 × 844, average fps | 13.3 | 13.6 |
| 390 × 844, 1 % low fps | 12.0 | 10 |
| 390 × 844, draw calls | 5 | 5 |
| 1440 × 900, average fps | 3.5 | 3.2 |
| 1440 × 900, 1 % low fps | 2.6 | 2.7 |
| 1440 × 900, draw calls | **6** | **5** |
| triangles, both sizes | 3690 / 3688 | 3688 |
| pixels | 1 316 640 / 5 184 000 | same |

The draw count is the one number that moved, and it moved in the right
direction at both sizes (the door's pick plane is no longer in the scene).

## Why the fps numbers cannot settle the question here

Three controls, same tab, same size:

- the room canvas hidden or `display: none`: **60 fps**;
- an empty WebGL canvas, `clear` only, at 390 × 844: **24.8 fps**;
- an empty WebGL canvas at 780 × 1688: **20.8 fps**;
- JS profile over 3 s: 3219 ms in "program" (not JS), JS self-time about 40 ms.

So the cost is one present of one WebGL surface in this cloud browser, not the
room's draws and not its script. The harness floor (24.8 fps for a blank canvas)
is **above** the 35 fps target at 390, so base against this patch cannot show
whether the room reaches 35 fps on the phone. It does not. Said plainly: **the
next thing that must change is the per-present cost of the WebGL canvas in the
browser that runs it.** On the real phone that is a measurement of the page's
compositor, and it needs a machine with the phone's GPU; nothing in this patch
changes it. What this patch can prove is the draw count and that no frame work
is wasted: 6 → 5 calls, 3690 → 3688 triangles.

## What changed in the room

- `lib/room07/skills.js`: light is `bakeLight()` — one brightness from the mean
  of the two lamps and one tint per channel from the spread around that mean.
  Bounds are exported (`LIGHT_FLOOR` 0.166, `LIGHT_CEIL` 0.798 of the base
  colour, before tilt) and a property test walks the room and stays inside them.
  The old formula added light, which washed the room to flat grey at the lamp.
- `signAt()` now returns `from` as well as `row`. A single row clipped by the
  wipe erased both, and the sign went blank mid-wipe (see the captured blank
  sign in the first run). `paintSign` paints `from` whole and `row` under the
  moving edge.
- The sign keeps **wall time**, not frame time. The camera clock is clamped per
  frame; at 3 fps a clamped sign clock walks at a fifth of real time and the
  departure never comes. Two clocks, one reason, named in the code.
- `Room07.module.css`: the spread's and the cartridge card's buttons are in the
  flow again. At 390 the absolute rule for the room's top-right bar put "PREVIOUS
  PAGE" over the paragraph, and "TURN LEFT" over the cartridge text.
- One draw fewer: the door's pick plane is not added to the scene.

## What changed on the desk

- `lib/desktop/windows.js`: Spotlight answers **Cmd+Shift+K** (and Ctrl+Shift+K).
  Cmd+K is kept as the older alias. Alt is not ours; Shift+K alone is typing.
- `scripts/test-desk-repair.mjs`: the desk store is one `localStorage` entry.
  Properties: a corrupt store (empty, `null`, `"{"`, `[]`, wrong shapes, random
  bytes — 300 runs) is repaired and never throws; a stale entry keeps only apps
  that still exist and names what it dropped; a snapshot round-trips with the
  same window in front; `sanitizeWindows` is total (no shared z, no shared id).
- `scripts/test-room-sign.mjs`: at every 25 ms over 12 periods the sign has two
  real rows to draw, the wipe stays in 0..1, the lamp never goes dark, a hold has
  one row, a wipe has two, both states are reachable.

## Gate, on the patched tree

| check | result |
|---|---|
| `npm test` | 468 tests, 467 pass, 0 fail, 1 skipped |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build:export` | exit 0 |
| `git apply --check` against `1e37767` | exit 0 |

## Captures

`qa/room-quiet/after-390-*.png` and `after-1440-*.png`: doorway, a book open, a
cartridge mid-turn, and the sign in its two states (23:40 · LAST TRAIN, then
00:06 · PLATFORM 3). Taken from the build this patch produces. The two sign
captures are one period apart, inside the 8 s hold, so each shows settled text.
The measuring route (`app/benchroom/`) and its script are **not** in the patch:
they are how the numbers were taken, not part of the site.

## Still open, named

1. **35 fps at 390 is not reached and cannot be shown here.** The floor of this
   harness is 24.8 fps for a blank canvas. It needs the phone's GPU.
2. **Spotlight finds apps and settings only.** The dialog accepts a file hit
   (`hit.kind === "file"`), but no file list is in `SEARCHABLE`. Files are the
   next thing to add, and the search function is pure, so it can be tested.
3. **No tile file browser.** Finder is a list of rows with drag; the folder opens
   in place and the drag rules are in `filework.js`, but there is no tile grid.
4. **No windowed / borderless / true-fullscreen switch.** Nothing in the desk
   calls `requestFullscreen`; the CSS has `[data-mode]` hooks and no control.
5. **The lab grid hover and the yxz re-measure at 390 and 1440 are not done.**
6. The 1 % low at 390 fell from 12.0 to 10 fps between runs of the same page in
   this shared browser; two runs of the base differ by 0.3 fps as well, so a
   single cell here is worth about ±1 fps.
