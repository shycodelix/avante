# NIB / 01

A Next.js App Router showcase for a numbered fountain pen: a 14k gold nib, a cast-acrylic body and a hand-tuned ebonite feed.

All code, copy and art direction in this app are original. Every illustration — the hero pen, the three pinned measurement studies and the three technical plates — is drawn from scratch in SVG with dimension lines, rulers and registration marks. Nothing was borrowed from another source, so no attribution links are needed; there are no external images, icons or assets. Type is loaded through `next/font/google` (Bodoni Moda, Inter, IBM Plex Mono).

## Motion

- `PinnedSection` holds the hero while the cap lifts and the nib turns with the scroll.
- `TextReveal` and `Reveal` open the hero and the specification.
- A second `PinnedSection` stacks three distinct measurement studies; the outgoing layer reaches opacity zero before the next one appears.
- `ImageReveal` uncovers the dark technical plates and `Parallax` moves the faint ghost numeral behind them.

## Commands

From the repository root:

- `npm run dev -w @motion-commons/showcase-pen`
- `npm run typecheck -w @motion-commons/showcase-pen`
- `npm run build -w @motion-commons/showcase-pen`
