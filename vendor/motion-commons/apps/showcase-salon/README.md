# CUT / 11

A single-page editorial showcase for a fictional hair salon. The palette is black canvas, ivory type and one copper accent. Type is Bodoni Moda (display), Inter (text) and IBM Plex Mono (labels), all loaded through `next/font/google`. Every visual is original inline SVG — the shears and comb, the chair and tiled wall, the three pinned cut diagrams, and the three drawn hair silhouettes — with flat solids and rules. No images, video or other external assets are loaded.

## Motion

- `TextReveal` splits the oversized CUT / 11 wordmark into characters; `Reveal` clips in the hero statement.
- `PinnedSection` walks the fringe / layers / finish running order, crossfading three CSS cut diagrams and advancing chapter progress.
- `ImageReveal` uncovers the crop, shag and long-line style plates; `Parallax` drifts their background numerals.
- `Reveal` brings in the salon numbers, price list and booking details.

## Originality

All code, copy and art direction are original. No borrowed components or ideas are used, so no source links or attribution credits are needed. The only external resource is the Google font files fetched by `next/font` at build time.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-salon
```
