# TEMPO

A Next.js App Router showcase for a London running club. The page is a route in scroll form: an oversized 06:30 statement, a scroll-scrubbed pace panel and CSS route line, pinned mile markers at 01 / 05 / 10, three CSS-drawn plates, and a particulars table.

Type is Archivo Black (display), Barlow (text) and Space Mono (labels), all loaded through
`next/font/google`. No images, video, or other external assets are loaded. The hero route
plate, track, route map, mile medallions, elevation trace, bib, shoe, street grid and
twelve-week board are original inline SVG, CSS and markup.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-running
npm run build -w @motion-commons/showcase-running
npm run typecheck -w @motion-commons/showcase-running
```

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the typed statement and headings, `ScrollScrub` with a progress render prop for the pace and route line, `PinnedSection` for the three mile markers, `ImageReveal` for the plates, and `Parallax` for the oversized week count. All effects honor `prefers-reduced-motion`.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase.
No borrowed components or ideas are used, so no source links or attributions are needed. The
only external resource is the Google font files fetched by `next/font` at build time.
