# MERIDIAN / 01

A Next.js 16 App Router showcase for a mechanical watch brand, built on `@motion-commons/motion`.

All code and art direction in this app are original. The layout, copy, type system, and CSS-only visuals were written for this showcase. No components, images, fonts, or design ideas were borrowed from anywhere, so no source links are needed.

## What is here

- A character-split hero statement with `TextReveal` and hard-ruled `Reveal` blocks.
- A pinned movement chapter: `PinnedSection` passes scroll progress to a render function that crossfades three assembly layers (escapement, barrel, case) and drives a live progress counter.
- A product story: `ImageReveal` uncovers three CSS watch plates while `Parallax` drifts a ghost wordmark behind them.
- A specification table with the real numbers: 39mm case, 72h reserve, 28,800 vph, 100m water resistance.

No external images, fonts, video, or assets are used. Every visual is built from flat CSS solids, rules, and shapes.

## Run

```bash
npm run dev -w @motion-commons/showcase-watch
```

Other scripts: `build`, `start`, `typecheck`.
