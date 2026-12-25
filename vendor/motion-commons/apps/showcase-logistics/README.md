# ROUTE / 01

A Next.js 16 App Router showcase for a logistics company running one freight network across fourteen hubs. The page draws a live route map as you scroll, walks through the three hand-offs — hub, line, last mile — and shows the documents that move with every consignment.

All code, copy, and art direction in this app are original. No components, images, ideas, or assets were borrowed from another source, so no source links or attribution are needed. Every visual is drawn with CSS solids, hairline rules, and type; there are no external images, fonts, or video.

## Run

```bash
npm run dev -w @motion-commons/showcase-logistics
npm run typecheck -w @motion-commons/showcase-logistics
```

The page composes `TextReveal`, `Reveal`, `ScrollScrub`, `PinnedSection`, `ImageReveal`, and `Parallax` from `@motion-commons/motion`. All effects honor `prefers-reduced-motion`.
