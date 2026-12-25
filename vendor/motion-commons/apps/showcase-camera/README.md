# LENS / 35

A Next.js 16 App Router showcase for a full-frame camera, built on `@motion-commons/motion`.

All code, copy, and art direction in this app are original. Type is self-hosted through `next/font/google` (Syne, IBM Plex Sans, IBM Plex Mono). The magnesium body, eight-blade iris, sensor stack, primes and casting plates are hand-authored SVG — no photographs or borrowed assets. A footer credit links back to the Motion Commons index, the GitHub repository and the sponsor page.

## What is here

- A word-split hero with `TextReveal` over a measured rangefinder body drawing.
- A `ScrollScrub` aperture stage: eight iris blades close from f/1.4 to f/16 with a live stop readout.
- A pinned body / glass / grip chapter where `PinnedSection` drives a cutaway assembly and non-overlapping headlines.
- Three filled SVG bench plates (sensor stack, prime set, body casting) uncovered with `ImageReveal`.
- A specification table: 35 mm / 24 MP, five primes, 620 g magnesium.

## Run

```bash
npm run dev -w @motion-commons/showcase-camera
```

Other scripts: `build`, `start`, `typecheck`.
