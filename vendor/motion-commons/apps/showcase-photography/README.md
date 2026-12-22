# STILL / HERE

A photography portfolio showcase built with Next.js 16 App Router and `@motion-commons/motion`.

All code and art direction in this app are original. No components, layouts, images, fonts, or ideas were borrowed from another source, so no source links are needed. The gallery plates are CSS-drawn frames made of type, rules and flat solids — they are not photographs or simulated images. There are no external images, fonts, video, or other assets.

## Run

```bash
npm run dev -w @motion-commons/showcase-photography
npm run typecheck -w @motion-commons/showcase-photography
npm run build -w @motion-commons/showcase-photography
```

## What is here

- `app/page.tsx` — server-rendered page: masthead, statement hero, CSS print plates with captions, edition details and a commission call to action.
- `app/components/series-walk.tsx` — client component. A `PinnedSection` render prop walks series 01/02/03 and drives a progress readout.
- `app/components/gallery-rail.tsx` — client component. Uses `useScrollProgress` to count plates seen and fill a reading rule.
- `app/globals.css` — the complete original visual system: white canvas, black type, one red accent, flat solids and hard rules.

Scroll motion comes from the shared motion package. All effects respect `prefers-reduced-motion`.
