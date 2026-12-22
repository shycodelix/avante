# AURAL / 9

A Next.js 16 App Router showcase for a headphones company, built on `@motion-commons/motion`.

All code and art direction in this app are original. The layout, copy, type system, and CSS-only visuals were written for this showcase. No components, images, fonts, or design ideas were borrowed from anywhere, so no source links are needed.

## What is here

- A word-split hero statement with `TextReveal` and hard-ruled `Reveal` blocks, plus a CSS headphone silhouette.
- A scroll-scrubbed measurement: `ScrollScrub` draws ten frequency bars and a live dB readout from 00 to -32 while an ANC state switches on.
- A pinned chamber chapter: `PinnedSection` steps through shell, damper, and pad with a progress rail and the active layer copy.
- A driver story: `ImageReveal` uncovers three CSS plates while `Parallax` drifts an outlined series numeral behind them.
- A specification table with the real numbers: 9 mm driver, 40 h battery, 250 g, ANC at -32 dB.

No external images, fonts, video, or assets are used. Every visual is built from flat CSS solids, rules, and shapes; the only accent is copper orange, with no glow or shadow effects.

## Run

```bash
npm run dev -w @motion-commons/showcase-headphones
```

Other scripts: `build`, `start`, `typecheck`.
