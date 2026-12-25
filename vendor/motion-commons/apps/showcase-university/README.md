# INSTITUTE

A Next.js App Router showcase for a fictional independent design school in Copenhagen. The page reads like a prospectus in motion: a typed opening with a drafting-compass plate, a pinned walk through three curriculum stages, a scroll-scrubbed term counter, three work sheets with filled SVG specimens, and a practical application ledger.

Typography uses Space Grotesk (display) with IBM Plex Sans and Mono via `next/font`. Illustrations are original SVG: compass study, studio plan, week ribbon, grid marks, brief stamp, thesis seal.

## Run

From the workspace root:

```sh
npm run dev -w @motion-commons/showcase-university
npm run build -w @motion-commons/showcase-university
npm run typecheck -w @motion-commons/showcase-university
```

## Motion

Built with `@motion-commons/motion`: `TextReveal` and `Reveal` for the statements, `PinnedSection` for the foundations / studio / thesis stages, `ScrollScrub` for the term and week counter, `ImageReveal` for the work sheets, and `Parallax` for the oversized year. Stage titles hard-swap so outgoing copy is fully hidden before the next appears. All effects honour `prefers-reduced-motion`.

## Originality

All code, copy, and art direction in this app are original and were written for this showcase. No borrowed components or ideas are used, so no source links or attributions are needed.
