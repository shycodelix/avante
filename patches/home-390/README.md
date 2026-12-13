# Home page at 390 — patches for `shycodelix/shycodelix-site`

The site commit is on `main` already. This is the same content as one patch.

- Base: `3d0e055e` (R-013 #23)
- Content of the head: `8ccb8fd3`
- Apply: `git am 0001-*.patch`

## The six defects, all measured at 390x844

1. All 8 `.reveal` rows were at computed opacity 0 and nothing ever showed
   them: the captured markup has no Reveal component, so no observer was ever
   made. The row is now visible at rest; HomeMotion hides it only when it has
   an observer and a 1.5s fallback.
2. Six sections painted 42% black over the light page (the grey wash). Each is
   now one opaque colour: the six dark sections at #111, the light ones at
   #f7f7f4.
3. The orange band is the height of its rows, heading and padding.
4. The statement chip is one line tall with a legible label inside it and
   covers no word.
5. `.rd-portrait` has a real box with the picture in it at both widths.
6. `.rd-motion-strip` was a canvas nothing drew; it goes.

Motion is never reduced. No `prefers-reduced-motion` anywhere.

## Gate

- `npm test` 450 tests, 449 pass, 0 fail, including 5 named properties.
- `scripts/home-reader-gate.mjs` measures the same things at 390 and 1440 and
  runs inside the accessibility job.
- eslint 0, `tsc` 0, `build:export` exit 0.
- Page height at 390: 20341px before, 20239px after.
