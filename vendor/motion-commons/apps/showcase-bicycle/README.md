# SPOKE

A Next.js 16 App Router showcase for a bicycle brand, built on `@motion-commons/motion`.

All code, copy, and art direction in this app are original. The layout, type system, wording, and vector drawings were written for this showcase. No components, images, or design ideas were borrowed from anywhere. Type is self-hosted through `next/font/google` (Archivo Black, Barlow, Space Mono). Every bicycle drawing — side elevation, wheel, geometry sheet, chapter scenes and product plates — is hand-authored SVG with filled tubes, chainring, derailleur and dimension lines. A footer credit links back to the Motion Commons index, the GitHub repository and the sponsor page.

## What is here

- An oversized character-split hero statement with `TextReveal` over a filled SVG side-profile bicycle (frame, drivetrain, brakes).
- A `ScrollScrub` section that turns scroll position into 0–360° of wheel rotation, with a live degree readout and distance/cassette figures.
- A pinned frame / drive / trail chapter sequence where `PinnedSection` swaps three SVG scenes with non-overlapping copy.
- Product plates drawn as filled SVG (TIG joint, cockpit, tyre) and uncovered with `ImageReveal`, behind a `Parallax` ghost wordmark.
- A specification table with the real numbers: 6061 aluminium, 11 kg, 22 speeds, and 2026 geometry.

## Run

```bash
npm run dev -w @motion-commons/showcase-bicycle
```

Other scripts: `build`, `start`, `typecheck`.
