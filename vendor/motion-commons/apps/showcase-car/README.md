# VOLT / 01

A Next.js 16 App Router showcase for an electric car company, built on `@motion-commons/motion`.

All code and art direction in this app are original. The layout, copy, type system, and every illustration were written and drawn for this showcase. No components, images, icons, fonts, or design ideas were borrowed from anywhere, so no source links are needed. Type is self-hosted through `next/font/google` (Syne, Sora, IBM Plex Mono).

## What is here

- A character-split hero statement with `TextReveal` over a hand-drawn SVG side elevation, plus a full-bleed cropped drawing behind the type.
- A `ScrollScrub` section that turns scroll position into oversized speed, range and charge numerals, a telemetry strip and a driven marker.
- A pinned chapter sequence — motor, battery, night road — where `PinnedSection` drives a hard opacity swap between absolutely stacked SVG studies and copy layers. The outgoing layer reaches opacity 0 before the incoming layer appears.
- Product plates: three detailed SVG elevations uncovered with `ImageReveal`, with a `Parallax` technical plan drawing behind them.
- A specification table with the real numbers: 3.4s to 100 km/h, 620 km range, 18 min 10–80%, 480 hp.

No external images, fonts, video, or assets are used. Every visual is original SVG vector line art with measured dimensions, callouts and repeated-line texture.

## Run

```bash
npm run dev -w @motion-commons/showcase-car
```

Other scripts: `build`, `start`, `typecheck`.
