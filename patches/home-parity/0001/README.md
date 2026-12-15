# home-parity 0001 — reveal fix and measured home

Base: `shycodelix-site` main `f9bd9724`. Dispatch
`apply-set.yml` with `set=home-parity/0001`.

## What changed

- **FAULT A (reveal / wheel):** `Reveal` now adds `in` once on mount and
  restores it on `pageshow`/`popstate`; it never removes it when a section
  leaves the viewport. Home renders `<HomeView />` directly with native scroll;
  Lenis/ScrollTrigger/GSAP are no longer mounted. `Cursor` no longer runs a
  GSAP ticker; its rAF self-stops at rest. Motion stays on; no reduced-motion
  branch.
- **FAULT B (design parity):** hero collage, intro statement with italic words,
  inline media and orange pill, play band, 13 work rows, orange what-i-do band,
  black clients band and 21-logo wall, closing CTA, footer wall/stamp. Only
  Andy's real works/clients/photos/videos; no reference links or hotlinks.
  Palette: white, black, ink, `#FE3C01`, and the measured field
  `rgb(255, 98, 0)`.
- **Corners:** `shy*` tl, `work` tr, `about` bl, `play` br; labels turn white
  over the orange and black bands.
- **Pre-existing room07 failures on main:** shooter waves start with side
  margins so they do not edge-bounce and lose in under half a second, and the
  doorway-to-desk camera route is restored in `Room07.js`. Both existing tests
  pass; this is required for `apply-set.yml`'s `npm test` gate.

## Numbers (local Chromium, 1440×900 and 390×844)

| Check | Before (live main) | After |
|---|---:|---:|
| page height | 10434 | 8572 |
| section heading | 118px h1 | 129px Outfit 600 |
| images / videos | 16 / 0 | 65 / 12 (reference 34 / 6) |
| featured work* | — | y 1819 h 2072, white |
| what i do* | — | y 3891 h 1217, rgb(255, 98, 0) |
| clients* | — | y 5108 h 2471, black |
| reveal opacities (7 sections) | could hide | all 1 at load, jumps, wheel to 6200, reload, back |
| horizontal overflow | — | 0px at both widths |

Screen proof was taken from the local build: `qa/home-1440.png`,
`qa/home-390.png`, `qa/home-1440-fold.png`, `qa/home-390-fold.png` and
`qa/reveal-{1440,390}-*.png` (screenshots are not in this patch).

## Standing rules

1. **Speed:** not a primitive-speed section. CDP probe live-old vs local-new:
   idle 3s ScriptDuration 21ms -> 3ms, TaskDuration 119ms -> 80ms; 5 wheel
   events 962ms -> 887ms, scrollY 5974 -> 6000; long tasks `[63,145]` ->
   `[51,52,94]`. Live-vs-local is not apples-to-apples, and the reported live
   10s wheel timeout was not reproduced locally or in headless live checks.
2. **Lines:** 2673 added / 757 deleted across 21 files (15 existing files:
   2401 / 757; 6 new files: 272). The removed count cannot be halved honestly:
   356 removed lines are the old `app/home.css` replaced by the measured file.
3. **Bug fixes as property tests:** `scripts/test-home-reveal.mjs` was written
   first and failed before the fix; it now proves reveal monotonicity over 500
   event sequences and guards no toggling, `pageshow`/`popstate`, 7 Reveal
   sections, no reduced-motion branch, and no Lenis/GSAP on home.
4. **Invariants:** monotone reveal (property test); all 7 sections opacity 1 at
   390/1440 in real browser (measure script); exact stack/page 8572 and 129px
   heads (measure + section test); corner mapping/inversion (corner test +
   runtime); 21 clients equal brand wall (section test); statement wraps at 390
   with 0 overflow (measure); motion never reduced (source tests +
   `check-motion`).

## Gates

- `npm test`: 519 pass, 1 skipped, 0 fail.
- `npm run typecheck`: 0.
- `npm run check:avante`: 0.
- `node scripts/check-motion.mjs app components lib`: clean.
- `npm run build:export`: 0.
- `node scripts/measure-home-sections.mjs`: pass at 1440 and 390.
- `git apply --check`: 0 on clean `f9bd9724`.

Full notes: `docs/home-parity.md` inside the patch.
