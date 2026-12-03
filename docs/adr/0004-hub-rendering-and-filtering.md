# ADR 0004 — Hub rendering and filtering

- Status: proposed, decision pending
- Date: 2026-12-03

## Context

The five filterable hubs (`/news`, `/matches`, `/leagues`, `/transfers`,
`/events`) read `searchParams`. Next therefore marks them **dynamic** (`ƒ`) in
the build output: every request runs the server render, even for the clean hub
URL, and the filtered view is rendered per request rather than served from the
CDN.

That is the price of a deliberate earlier decision (ADR-adjacent, in
`src/lib/site.ts`): a filtered view canonicalises to **itself**
(`/news?category=leaks`), not to the hub root, so search engines index the
filtered page. Both `generateMetadata` and the page body need the resolved
filters, which is exactly what `searchParams` provides.

Moving filtering to a client component would make the page static, but a static
route cannot read request `searchParams`, so:

- the canonical link, `og:url` and titles could no longer describe the filtered
  view, and
- the first HTML response would always contain every item, with the filtered
  view arriving after hydration.

## Options

**A. Keep the current dynamic hubs.** Correct canonicals, no hydration gap,
one render path. Cost: function invocations on every hub request and no CDN hit
for the clean URL.

**B. Static shell + client filtering, canonical collapses to the hub root.**
Cheapest delivery, but filtered views must become `noindex, follow` and the
earlier canonical work is reversed. This is the standard faceted-navigation
posture; it is a product decision, not a bug fix.

**C. Static shell per filter combination.** Generate `/news/category/leaks`-style
routes with `generateStaticParams`. Fast and indexable, but every filter value
becomes a permanent URL and a rebuild when a value is added.

**D. Partial Prerendering / `cacheComponents`.** Keep the server render but let
the shell be served from cache with the filtered region streamed. Semantically
the best fit; needs the app migrated to `use cache` boundaries and a full
visual QA pass, which cannot be validated without a browser in CI.

## Decision

No change in this pass. The current behaviour is documented here so the trade
off is explicit: **per-filter canonicals are being paid for with dynamic
rendering**. Options B and D are the candidates for a dedicated pass; B needs an
explicit decision to give up per-filter indexing, and D needs the cache-components
migration plus visual verification.

## Consequences

- Hub TTFB depends on a function, not the edge cache.
- Filtered URLs are indexable and self-canonical, which is what the metadata
  audit asserts.
- Any move to B must also update: `generateMetadata` in five hubs, the metadata
  audit (which currently requires a canonical on every route), the sitemap, and
  this ADR.
