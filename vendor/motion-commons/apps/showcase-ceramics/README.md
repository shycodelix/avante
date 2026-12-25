# CLAY / 09

A single-page editorial showcase for a fictional ceramics studio. The canvas is off-white, the type is black, and terracotta is the only accent. The page is made from type, hairline rules and flat solids — no images, video or external assets. Type is loaded through `next/font/google` (Cormorant Garamond, Source Sans 3, IBM Plex Mono).

## Motion

- `TextReveal` splits the wordmark into characters; `Reveal` draws the statement up behind a clip edge.
- `PinnedSection` holds the throwing wheel in place while a CSS vessel is centred, pulled and trimmed, with progress on each stage.
- `ImageReveal` uncovers the three vessel plates; `Parallax` drifts the large plate numerals.

## Copy

Stoneware, nine numbered forms, a two-week kiln cycle and small batches are the facts the page is built around. Form names, firing counts and dimensions are invented for this studio.

## Originality

All code, copy and art direction are original. No borrowed components or ideas are used, so no source links are needed.

## Run

From the repository root:

```bash
npm run dev -w @motion-commons/showcase-ceramics
```
