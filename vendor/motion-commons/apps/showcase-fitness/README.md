# REP / 01

A Next.js App Router showcase for a Brooklyn training gym. The page is a session in scroll form: an oversized statement over a drawn 45-minute strip, a rep counter that fills eight station tiles, a pinned clock that moves from warm-up to work to conditioning, three drawn plates from the floor, and a particulars table.

Type is loaded through `next/font/google`: Archivo Black for display, Barlow Condensed for text and Space Mono for labels. The palette is ink, chalk and rust. Body copy is at least 16px and labels are at least 11px. The pinned clock is inset so its leading digit never bleeds off the left edge at 390px.

Everything visible is drawn from scratch in inline SVG or CSS: eight distinct exercise pictograms sit inside the station tiles before they fill; the floor plates show an eight-bay plan with a clockwise route, a six-coach shift chart and a 45-tick stopwatch dial. Nothing was borrowed from another source, so no source links or attributions are needed. There are no external images, icons, video or assets.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-fitness
npm run build -w @motion-commons/showcase-fitness
npm run typecheck -w @motion-commons/showcase-fitness
```

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the typed opening and headings, `ScrollScrub` for the rep count, `PinnedSection` for the three-phase set sequence (one phase mounted at a time), `ImageReveal` for the floor plates, and `Parallax` for the oversized floor number. All effects honor `prefers-reduced-motion`.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase. No borrowed components or ideas are used, so no source links or attributions are needed.
