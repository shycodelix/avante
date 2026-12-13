# Desk: About plate and keyboard — patches for `shycodelix/shycodelix-site`

The site commit is on `main` already. These patches hold the same content, so it
can be applied from any machine that cannot pull.

## Where they go

- Repo: `shycodelix/shycodelix-site`
- Base commit: `61366fac` (R-013 #20, the window menu)
- Content of the head commit: `b5fa48d7` (R-013 #21 and #22)
- Apply: `git am 0001-*.patch`, or read it as a diff

## What it does

- The clock was already correct and is recorded, not rebuilt: it ticks every
  second, reads the visitor's local time and holds no state. Its one fault is
  fixed: the accessible name now carries the time.
- The About menu row opens a real dialog: product, version and build id read
  from the build (`SITE_VERSION`, `SITE_BUILD` from `next.config.mjs`), the
  licence line naming `licenses.txt`, one link to the repository. Escape, the
  Close button and a pointer down outside all close it, and focus goes back to
  the element that opened it.
- One focus ring for every desk control that can take focus.
- The reduced-motion half of R-013 #22 is cancelled by Andy's rule (2026-12-13):
  motion is never reduced for anyone. Do not add `prefers-reduced-motion` here.

## Gate

`npm test` 437 tests, 436 pass, 0 fail. eslint 0, `tsc` 0, `build:export` exit 0.
Not viewed in a browser: the plate, the ring and the real Tab order.
