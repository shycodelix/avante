# Home page at 390 — patches for `shycodelix/shycodelix-site`

The site commits are on `main` already. This is the same content as seven patches.

- Base: `3d0e055e` (R-013 #23)
- Head: `df747292`
- Apply in order: `git am 0001-*.patch … 0007-*.patch`

## What changed, and why

1. `8ccb8fd3` — the six defects Andy measured at 390x844:
   - all 8 `.reveal` rows were at opacity 0 and nothing ever showed them (the
     captured markup has no Reveal component), so the orange band and the work
     rows were empty. The row is now visible at rest; HomeMotion hides it only
     when it holds an observer and a 1.5s fallback.
   - six sections painted 42% black over the light page. Each is one opaque
     colour now: the six dark ones at #111, the light ones at #f7f7f4.
   - the orange band is the height of its rows, heading and padding.
   - the statement chip is one line tall with a legible label inside it.
   - `.rd-portrait` has a real box with the picture in it at both widths.
   - `.rd-motion-strip` was a canvas nothing drew; it goes.
   - the five named tests and the measured gate at 390 and 1440.
2. `0001`–`0004` (`e8f7997c`, `fef7026a`, `6743f914`, `0bedf0b5`) — the gate itself: composite the real
   background down the ancestors, measure words not spaces, decode pictures
   before judging a plate.
3. `0005`–`0007` (`0bedf0b5`, `6c732961`, `df747292`) — the chip's clear space, measured until
   no word's box touched it at either width.

## Gate

- CI `49158244179` at `df747292`: all 8 jobs success, including Accessibility
  (the home gate prints its numbers there) and Contrast sweeps.
- `npm test` 450 tests, 449 pass, 0 fail. eslint 0, `tsc` 0, `build:export` 0.
- Motion is never reduced. No `prefers-reduced-motion` anywhere.
