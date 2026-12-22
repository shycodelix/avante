# FRAME / 02

A Next.js 16 App Router showcase for an eyewear maker, built on `@motion-commons/motion`.

All code and art direction in this app are original. Every illustration — front elevation, three-quarter and profile views, acetate / lens / fit studies, and the three temple plates — is drawn from scratch in SVG with dimension lines, hatching, hinges and leader labels. Nothing was borrowed from another source; there are no external images, icons or assets. Type is self-hosted through `next/font/google` (DM Serif Display, Manrope, Space Mono).

## What is here

- A word-split hero with `TextReveal` and a measured front-elevation SVG.
- A scroll-scrubbed angle stage: `ScrollScrub` hard-swaps three distinct drawings (front / three-quarter / profile) with a live degree readout.
- A pinned acetate / lens / fit chapter: `PinnedSection` drives study drawings and copy with non-overlapping opacity windows.
- A temple story: `ImageReveal` uncovers three SVG plates while `Parallax` drifts an outlined collection numeral behind them.
- A specification table with the real numbers: 9 mm acetate, 42 mm lens, 22 g, collection 02.

## Run

```bash
npm run dev -w @motion-commons/showcase-eyewear
```

Other scripts: `build`, `start`, `typecheck`.
