# ADR 0003 — A brand card, never a borrowed photo

**Status:** accepted · 2026-11-22

## Context

Eleven of the sixteen seed stories ship without photography. A story with no
`og:image` is shared as a bare link, and its `NewsArticle` schema has no `image`,
which is a rich-results eligibility problem. The tempting fix — reuse an event
photo — misrepresents the story and breaks the editorial rule that an image shows
what it claims to show.

## Decision

`src/lib/images.ts` exposes `articleImage()`, which returns the story's own photo
when it has one and `public/images/brand-card.jpg` otherwise. Both
`generateMetadata` and `newsArticleJsonLd()` read from it, so `og:image`,
`twitter:image`, `image` and `thumbnailUrl` can never disagree.

The card is composed from approved brand assets: the white wordmark over the
ink-flow key visual, with a cobalt accent rule. It is brand furniture, not
reportage, and it is metadata-only — the article hero still renders only a real
photograph.

`scripts/check-images.mjs` warns on every card fallback at build time (never
fails the build) so missing photography stays visible.

## Consequences

- Every story is shareable and schema-complete from day one.
- Adding a photograph is a one-line data change; the card disappears on its own.
- The card must be regenerated if the brand key visual changes.
- A per-story typographic card was rejected: the approved typeface is not in the
  repository, so generated headlines would drift from the brand.
