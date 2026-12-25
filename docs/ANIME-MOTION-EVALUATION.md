# Anime.js scoped motion lifecycle — reference-only evaluation (R-481)

Date: 2026-12-25 (Manila). Decision: **reference only; do not install, vendor or
copy Anime.js, and do not add a third animation runtime or duplicate helper.**
No Shy, Esports or Kanda source changed in this pass, and no site/esports pins
moved. This evaluation is not a browser reproduction or a fix claim.

## Verified upstream (2026-12-25 UTC)

- Repository: `juliangarnier/anime`, release `v5.1.0`, published
  `2026-12-16T11:14:29Z`; tag commit
  `271ec6787976305647d63cb4d406a8b3ca4fe447` (commit message `5.1.0`,
  `2026-12-16T08:51:44Z`).
- `LICENSE.md` blob
  `f999fa58ebdda6d8d0f3ae581ebdfe821f09603a`: MIT License, Copyright (c) 2025
  Julian Garnier.
- `package.json` at that commit: version `5.1.0`, `dependencies: {}`, optional
  peer dependencies `three >=0.150.0` and `@types/three >=0.150.0` (no direct
  package dependencies; this is not a measured consumer bundle size).
- Documentation cited by the row: `scope` and `scope.revert()` for scoped media
  queries and batch destruction; `animation.revert()` for removing stale
  styles/observers; `timeline` and `engine.update()` for orchestration and an
  externally driven timeline. These are useful reference patterns, not a reason
  to replace the existing primitives below.

## Existing motion ownership

- Engine SDK has dependency-free motion primitives in
  `packages/avante-engine-sdk/src/ui-rune.js` (`springFor`, `resolveMotion`,
  `createSpring`, `springStep`, `createFocusStack`); the embedded copy is
  `packages/avante-embedded/src/ui-rune.js`.
- Shy open-world uses `lib/openworld/motion.js` `createSurfaceSpring()` on top
  of `ui-rune` `springFor(resolveMotion(reduced))`. It is DOM-free: the caller
  owns the single `requestAnimationFrame` loop and the element; retargeting an
  open/close spring does not duplicate a runtime.
- Shy already carries GSAP/Lenis/Three (`gsap ^3.15.1`, `three ^0.187.0` in
  `package.json` at site `ae7bbd7`), and Esports already carries GSAP/Framer
  Motion (row R-481, commits `bda88ad9` and `82147575`). A third runtime is not
  justified by this evaluation.

## Source inspection — Shy legacy open-world pause/settings

Source: `shycodelix/shycodelix-site` commit
`ae7bbd778746b4140eb982d838e8181cfea0cfe6`:

- `components/openworld/PauseMenu.js` blob
  `727f16c49f95afc0f65967c5e894ff446c0bc07a`
- `lib/openworld/motion.js` blob
  `b91cd012c012ce233fc2c3d1029e8ff382f24d4d`
- `package.json` blob `c18d5f2e27fa8d07c813665fd3b0307feb58d8eb`

Observed code:

- `useSurfaceStyle(active)` (PauseMenu lines 108–132) creates one
  `createSurfaceSpring()`, calls `open()`, and schedules one rAF loop only when
  the spring is not settled. The effect cleanup cancels that frame (line 129);
  the only dependency is `[active]` (line 130). A remount creates a fresh
  spring; no shared timeline, global observer or duplicate helper exists.
- The hook is called at line 153 above the early `if (!open) return null;` at
  line 216, so it is not behind a conditional return.
- `active` is `settingsOpen` (line 153), not `open && settingsOpen`.
  `settingsOpen` is initialised false (line 151) and set false on Escape/close
  (line 156) or the window close button (line 297), but there is no effect that
  resets it when the parent `open` becomes false. A source-level hypothesis is
  therefore that closing the pause menu while settings is open leaves
  `settingsOpen` true and the settings spring/rAF active while the component
  returns `null`; reopening would show the settings window state again.
- This hypothesis is **not confirmed by a browser** and no fix is made here.
  There is no observed stale listener, focus leak, duplicate timeline or wrong
  final frame in a real 390/1440 browser in this environment (no Chromium
  available). No claim is made that the lifecycle gap is fixed.
- Existing static gate `node --test scripts/test-pause-prefs.mjs` passes 3/3
  (control completeness/default reads); it does not exercise lifecycle timing.

## Follow-up rule

If the lifecycle hypothesis is taken up later, first reproduce it on the actual
owning legacy open-world pause/settings route at 390 and 1440 (rapid
close/open/unmount/remount and preference changes), then make the smallest
caller/primitive fix with fail-before/pass-after proof. Keep current motion
tokens and reduced-motion policy, and do not add Anime.js, a duplicate helper,
a CDN, paid service or global loop reassignment. Kanda's fixed simulation stays
independent of any visual timeline.
