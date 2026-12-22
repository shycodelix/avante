# ROOM / 07

A Next.js 16 App Router showcase for an interior studio that takes on seven rooms a year. Each project moves from a four-week concept to a room assembled from a wall, a floor, and fitted joinery made with local makers. The studio publishes its finished work once a year in the 2026 portfolio.

All code, copy, and art direction in this app are original. No components, images, ideas, or assets were borrowed from another source, so no source links or attribution are needed. Every visual is drawn with CSS solids, hairline rules, and type; there are no external images or video. Type is loaded through `next/font/google` (Archivo, Source Sans 3, IBM Plex Mono).

## Run

```bash
npm run dev -w @motion-commons/showcase-interior
npm run typecheck -w @motion-commons/showcase-interior
```

The page composes `TextReveal`, `Reveal`, `PinnedSection`, `ImageReveal`, and `Parallax` from `@motion-commons/motion`. All effects honor `prefers-reduced-motion`.
