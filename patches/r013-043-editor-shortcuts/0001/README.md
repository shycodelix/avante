# R-013 #43 — editor keyboard shortcuts (patch set 0001)

Base: `3a3a1c214` (auto-build commit after the R-139 claim)
Claim: `171e5032f`
Content head: `879670ee4`

Patch: `0001-editor-shortcuts.patch` (git diff --binary, 25 files, +1733 / -13;
non-embedded 19 files, +1260 / -7). Lines cannot be halved without dropping
required shortcuts or tests: the new pure module is 409 lines, its types 118
lines and its tests 434 lines; the rest wires the Desktop Clip editor card,
hints, docs and embedded copy.

## Existing state found

- Avante Desktop OS and CLI had no editor key handling.
- The vendored Rust clipfarm app (`vendor/clipfarm/crates/clipfarm-app`) has
  `Cmd/Ctrl+E` render selected clip and `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z`
  undo/redo behind a `wants_keyboard_input()` guard; plus `K/R` keep/reject,
  `C`, arrows, `Alt+arrows`, `Cmd/Ctrl+1…4`, `Esc`, `Cmd/Ctrl+K/F/N/R` and
  `?`. It has **no** `J`, `L`, `I`, `O` or `Space` transport handling; `K` is
  keep, not pause; in/out are sliders and a frame strip; and it has no video
  playback. `cargo` is missing in this VM, so it was not built or run.

## What it adds

- `packages/avante-engine-sdk/src/editor-shortcuts.js` (`./editor-shortcuts`
  export, `types/editor-shortcuts.d.ts`):
  - `J` play reverse, repeated presses speed up `1x → 2x → 4x → 8x` (capped);
    `K` pause; `L` play forward, repeated presses speed up `1x → 2x → 4x → 8x`;
    `Space` play forward 1x or pause.
  - `I` / `O` set the current clip's in/out at the real playhead, clamped to a
    valid range, through `updateCutRange` in `edl.js` and the existing
    `createEdlHistory` (`in-point` / `out-point` edits, diff lines, no-op
    ignored).
  - `Cmd/Ctrl+Z`, `Shift+Cmd/Ctrl+Z` and `Ctrl+Y` undo/redo through the shared
    EDL history so existing plan edits keep working.
  - `Cmd/Ctrl+E` calls the injected `onExport` with the real plan, cut,
    playhead, in/out and range; no handler says
    `export: no export handler connected`.
  - `tick(atMs)` advances the playhead by rate × elapsed time and stops at the
    clip boundary. It owns editor state only and does not decode video frames.
  - Typing guard for input, textarea, select and contenteditable targets, plus
    repeat and IME composing events; `attachEditorKeys` calls `preventDefault`
    only on handled keys.
- Desktop preview **Clip editor** card (`#clip-editor`) shows the current cut,
  transport/playhead, in/out range, undo/redo state, diff lines, export line
  and the shortcut hint list (`#editor-shortcuts`). `desktopView().editorShortcuts`
  carries the same hints. CSS added for the card.

## Checks

- `node --test scripts/test-editor-shortcuts.mjs scripts/test-edl.mjs scripts/test-video-edit.mjs scripts/test-clipfarm-sunset.mjs scripts/test-ava-parity-7-desktop.mjs` — 57/57
- `npm run typecheck` — exit 0
- `node scripts/build-embedded.mjs --check` — pass
- `node scripts/api-types-doc.mjs --check` — pass
- `node scripts/check-clipfarm-sunset.mjs` — pass
- `node scripts/check-tracker.mjs` — 137 rows, 0 faults

## Apply

```sh
git apply --binary patches/r013-043-editor-shortcuts/0001/0001-editor-shortcuts.patch
```

## Invariants proved

- Shuttle rates are only 0, ±1, ±2, ±4, ±8 and repeated J/L presses speed up
  then cap.
- Ticks advance `playhead` by `rate × elapsed`, stay inside the current clip
  and stop at the boundary (80-round property test).
- I/O edit only the current clip at the real playhead, keep in < out, and go
  through EDL undo/redo with plain diff lines.
- Cmd/Ctrl+E passes the real plan/clip/playhead/range to the export handler,
  and missing/failing handlers report plainly.
- No shortcut fires in input, textarea, select or contenteditable, or on
  repeat/composing events; `preventDefault` runs only for handled keys.
- Shortcut hints are in the editor view, Desktop model and preview card.

No bug fix from an earlier pass, so no fail-before/pass-after bug test.

## Limits

No speed target and no speed claim. In this VM there is no clipfarm binary,
ffmpeg, ffprobe or media player, and `cargo` is absent. The key handler,
transport clock, in/out edits, EDL undo/redo, export callback and typing guard
ran for real in Node over real plan JSON; the preview HTML/JS/CSS wiring is
asserted at source level and was not opened in a browser. `Cmd/Ctrl+E` ran the
export callback; the preview handler records an export request and says it is
preview only. No real frames played and no render ran. No model preset change,
nothing pushed to the retired clipfarm repo, no `shycodelix-site` file touched.
