# SIDE A

A Next.js App Router showcase for a Chicago record label. The page is a sleeve-note in motion: an oversized statement, a pinned turntable that turns and flips from side A to side B, a scroll-scrubbed running order, three drawn sleeves, a run-out detail and a catalogue ledger.

Everything visible is drawn in CSS and SVG — the platter, groove rings, tonearm, waveform, sleeve marks and matrix etching. No images, video, or external assets are loaded, and no fonts beyond those loaded through `next/font/google` (IBM Plex Mono, IBM Plex Sans, Oswald).

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-record
npm run build -w @motion-commons/showcase-record
npm run typecheck -w @motion-commons/showcase-record
```

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the typed opening and headings, `PinnedSection` for the turntable chapter, `ScrollScrub` for the track timeline, `ImageReveal` for the sleeve plates, and `Parallax` for the oversized catalogue numeral. All effects honor `prefers-reduced-motion`.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase. The three sleeve marks (`app/components/sleeve-art.tsx`) and the run-out drawing (`app/components/matrix-band.tsx`) are drawn from scratch. No borrowed components, images or ideas are used, so no source links or attributions are needed.
