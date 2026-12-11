# esports-live-stats/0001 — the live stats block

Base: `shycodelix/avanteesports` at `1f08955`.

## What this adds

- `src/lib/esports/summary.ts` — `summariseBoard(board)`: counts of live rows,
  fixtures, results and tournaments, one entry per provider from `board.health`,
  and the best team records from **completed** matches only. Every figure is a
  count of a row a provider returned. Nothing is estimated.
- `src/components/live-stats.tsx` — the block: four counts, a feed row per
  provider (`n items · ms`, or `no answer`, or `not set up`), and the record
  table. A board with no data prints why it has none instead of zeros.
- `src/app/matches/page.tsx` — one `<LiveStats board={board} />` under the page
  header, so the block reads the same board the page already fetched.

## Apply

```bash
git clone https://github.com/shycodelix/avanteesports && cd avanteesports
git checkout 1f08955
git apply patches/esports-live-stats/0001/live-stats.patch
npm ci
npm run typecheck && npx eslint src/components/live-stats.tsx src/lib/esports/summary.ts
```

## Checked here

- `npm ci` clean at `1f08955`.
- `npm run typecheck` (`tsc --noEmit`) exit 0.
- `npx eslint` on both new files exit 0.

Not checked: `npm run build`, a browser render, and the Vercel deploy. The
block has not been seen on a page.
