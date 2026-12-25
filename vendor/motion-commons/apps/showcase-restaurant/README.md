# TABLE / NINE

A Next.js App Router showcase for a nine-course tasting room. The page follows one service: an overhead table hero, a pinned sequence through nine course plates, four menu movements, and a short service ledger.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-restaurant
npm run build -w @motion-commons/showcase-restaurant
npm run typecheck -w @motion-commons/showcase-restaurant
```

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the opening, `PinnedSection` for the nine-course service, `ImageReveal` for the menu cards, `Parallax` for the card numbers, and `useScrollProgress` for the service rail. Typography loads via `next/font` (Cormorant Garamond + Outfit + IBM Plex Mono). Every plate is original SVG in `app/components/art.tsx`.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase. No borrowed components or ideas are used, so no source links or attributions are needed.
