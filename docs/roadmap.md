# Roadmap

The desk's follow-up work, by category, with what has already shipped marked.
Open items distinguish evidence and engineering constraints from configuration
that only an operator can provide.

## Performance

- **Shipped — responsive editorial images.** Local pubmats carry their native
  dimensions (`src/lib/image-dimensions.ts`), so `Pubmat` serves sized variants
  through `next/image` instead of shipping a 3.7 MB PNG. Division portraits use
  the same path.
- **Shipped — no oversized remote through the optimizer.** Source CDNs for
  portraits are not in `images.remotePatterns`, so `PlayerPortrait` requests them
  `unoptimized` and a blocked or slow host cannot stall the optimizer.
- **Shipped — AVIF and WebP output**, with `poweredByHeader` off
  (`next.config.ts`).
- **Shipped — field Web Vitals samples.** `PerformanceMetrics` reports LCP, INP,
  CLS, FCP and TTFB to `/api/performance`; validated, query-free samples go to the
  deployment logs without a user identifier. The host controls log retention.
- **Open — measure before changing anything else.** Compare real route-level LCP
  and command-palette INP samples over time. The homepage remains unchanged until
  field data shows a specific bottleneck; no production p75 has been measured here.

## UX & motion

- **Shipped — mobile header reflow.** Phone widths use the brand mark and compact,
  44px touch targets; the menu panel respects the device's bottom safe area.
- **Shipped — unverified cosplay desk disabled.** Its seed-only page is removed from
  the homepage, hub grid, footer, mobile menu and sitemap until a verified source is
  connected.
- **Shipped — one motion vocabulary.** Grid entrances, skeleton pulses, the live
  badge and the ticker all read their timing from tokens in `globals.css`
  (`--motion-grid-*`, `--motion-enter-ease`, `--motion-skeleton-cycle`), and every
  loop is off under `prefers-reduced-motion`.
- **Shipped — route-specific skeletons** (`route-skeleton.tsx` plus each route's
  `loading.tsx`), so a slow provider shows the shape of the page it is filling.
- **Shipped — keyboard paths**: `Cmd/Ctrl + K` search, `Esc` dismiss, arrow
  navigation inside the palette, a skip link, and a `:focus-visible` ring on
  every interactive element.
- **Shipped — theme contrast guard.** `scripts/check-theme-contrast.mjs` checks
  solid text, muted text and accent tokens against dark and light surfaces in CI.
  Light-mode muted text has its own stronger alpha steps; the muted text on the
  dark-theme paper section is also lifted. The lightest muted token was darkened.
- **Open — visual QA.** Automated token checks do not replace browser sampling of
  all component states, or a screen-reader/accessibility audit.

## Automation

- **Shipped — CI** (`.github/workflows/ci.yml`): install, lint, typecheck and
  build on every push to `main` and every pull request.
- **Shipped — scheduled board sync** (`.github/workflows/sync.yml`): calls
  `GET /api/esports/sync` every six hours, which forces every provider read and
  the team extractors, and exits quietly when `CRON_SECRET` is not set.
- **Shipped — source health** at `/status` and in the sync response: each
  provider and each extracted page reports its own rows and failure note.
- **Shipped — failure and empty-roster alerts.** The sync endpoint returns 503
  for configured-provider errors, failed team pages, zero-row parses or stats
  errors; the scheduled workflow posts the report to Discord when configured.
- **Shipped — run summaries and retained reports.** Each scheduled run writes a
  GitHub Actions summary and archives its response for 30 days, including degraded
  and failed runs.
- **Shipped — Node 24 action runtimes.** CI uses `actions/checkout@v5` and
  `actions/setup-node@v5`; sync reports use `actions/upload-artifact@v6`, removing
  the Node 20 deprecation warning from the workflow actions.
- **Open — production observation.** Add `CRON_SECRET` and
  `DISCORD_SYNC_WEBHOOK` to GitHub Actions secrets, then review the scheduled run
  history over time. No week of production sync health is claimed yet.

## SEO & data

- **Shipped — per-route cards.** Articles, authors, teams and the division each
  render their own Open Graph and Twitter image from the brand mark
  (`src/lib/og.tsx`, `src/lib/editorial-social-image.tsx`), with alt text and a
  canonical URL on every route.
- **Shipped — structured data**: `Organization`, `NewsArticle` +
  `BreadcrumbList`, `SportsTeam` with athletes and coaches.
- **Shipped — sitemap and robots** driven by live state: the transfers entry
  disappears with the feed, the empty Gaming & tech desk is withheld until it has
  an article, and pages without a trustworthy timestamp omit `lastModified` rather
  than claiming a fresh edit on each regeneration. The division's timestamp follows
  scraper health rather than `now`.
- **Shipped — web app manifest** (`src/app/manifest.ts`) and an
  `apple-icon.tsx` rendered from the same mark, so a home-screen tile and a
  crawler both get the brand rather than a fallback.
- **Shipped — Search Console verification hook.** Set
  `GOOGLE_SITE_VERIFICATION` to publish Google's ownership meta tag; sitemap
  submission and index coverage still require an owner to use Search Console.
- **Shipped — provider tournament standings.** `/leagues` reads PandaScore's
  all-plans tournament standings endpoint, normalizes group/bracket rows, preserves
  tied ranks, caches results, and shows per-title filters and source attribution.
  It does not relabel event ranks as circuit points.
- **Open — circuit points and invite states.** PandaScore exposes event standings,
  not the VCT regional points, Dota invite states, Valve regional rankings, or
  cross-season MPL points described in `/stats`. Those still need an authorized
  source that publishes those exact values.

## Developer experience

- **Shipped — one extraction boundary.** Liquipedia, VLR.gg and HLTV all reduce
  to `TeamProfile` before anything above them sees a payload
  (`src/lib/esports/web-extractors/`), and one shared fetch path owns the
  User-Agent, per-host spacing, timeout and 429 handling.
- **Shipped — parser versioning.** Every cache key carries its parser version, so
  a fixed parser is not stuck behind a stale snapshot for its whole window.
- **Shipped — typography and tokens documented** in `DESIGN.md`; extraction and
  provider behaviour in `docs/content-pipeline.md`.
- **Shipped — parser fixtures.** `npm test` exercises HLTV, Liquipedia and VLR
  extraction against checked-in response fixtures without contacting those sites.
- **Open — lockfile-backed ESLint.** Lint still uses pinned `npm exec` tooling.
  Move ESLint and `eslint-config-next` into `devDependencies` only when npm can
  regenerate `package-lock.json`; editing that dependency graph by hand is unsafe.

## Waiting on an operator

These production checks and data sources need operator access or configuration:

- `TEAM_EXTRACTOR_TARGETS` — more team pages to read.
- `WORDPRESS_API_URL`, `WORDPRESS_WEBHOOK_SECRET` — the headless CMS.
- `PANDASCORE_TOKEN` — fixtures and tournament windows.
- An authorized source for circuit points/invite states — PandaScore event
  standings are now live, but do not contain the circuit-level values.
- `CRON_SECRET` and `DISCORD_SYNC_WEBHOOK` — GitHub Actions secrets for scheduled
  sync and Discord failure alerts.
- `GOOGLE_SITE_VERIFICATION` — a Search Console owner must provide the HTML
  verification token; sitemap submission and index coverage are still manual.
- A production social-preview debugger/account — required for real platform unfurl
  checks; metadata in source alone is not proof of a live unfurl.
- `TRANSFERS_FEED_URL` — a verified roster-change feed; until then the tab stays
  switched off by design.

## Recommended next sequence

The remaining work is gated by evidence or production access, not by another code
change. Suggested order:

1. **P0 — make reader accounts durable before promoting signup.** The production
   `/api/health` snapshot currently reports an in-memory session secret and a
   file-backed account store. Configure a stable `AUTH_SECRET` and shared Upstash
   storage, then verify signup, sign-in, preferences and bookmarks across a redeploy
   and separate instances. Until then, treat account data as best-effort.
2. **P0 — turn on and observe scheduled sync.** Production currently reports
   `CRON_SECRET` as absent. Add matching deployment and GitHub secrets, add the
   optional Discord webhook, manually dispatch the workflow, then review seven days
   of summaries and retained reports before calling it healthy.
3. **P1 — establish a field-performance baseline.** The public health snapshot
   showed one PandaScore read at about 4.3 seconds; this is a single observation,
   not a user-facing p75. Aggregate Web Vitals by route and coarse device class for
   at least 28 days before changing the homepage or setting budgets.
4. **P1 — finish responsive and accessibility QA.** Sample the documented 320, 375,
   768, 1024 and 1440 CSS-pixel widths, 200% text, both themes, reduced motion and
   keyboard paths; run VoiceOver on representative routes. The browser visual audit
   could not be completed in this pass, so these remain unverified.
5. **P1 — verify indexing and unfurls.** Provide `GOOGLE_SITE_VERIFICATION`, submit
   the sitemap in Search Console, review coverage/canonicals, and test live Open
   Graph cards with the platforms' debuggers.
6. **P1 — narrow public diagnostics.** `/api/health` currently exposes credential
   presence, auth-provider setup, account-store type/count and cache keys. Keep the
   public status summary useful, but move deployment-specific setup details behind
   operator access.
7. **P2 — connect authoritative competition data.** Obtain documented, licensed
   sources for circuit points, invite states and roster transfers; record attribution,
   update cadence and fallback behavior before enabling those desks.
8. **P2 — lock lint dependencies.** From an npm-capable checkout, add pinned
   `eslint` and `eslint-config-next` dev dependencies and let npm regenerate
   `package-lock.json`; replace temporary `npm exec` tooling only after CI passes.
9. **P2 — broaden deterministic coverage.** Add fixture-driven checks for health/sync
   response contracts and auth failure/recovery paths without hitting live providers.
10. **P3 — choose an editorial CMS only when editor workflow needs it.** Keep the
    current verified seed content until ownership, roles, preview and migration
    requirements are clear; then choose one option from `docs/content-pipeline.md`.

Items 1–7 require operator access, production evidence or an authorized source; item 8
requires an npm-capable checkout. The remaining checks and decisions are intentionally
not marked complete without that evidence or input.


## Next-step backlog — one pass with `go next`

_Status after this pass:_ `/api/stats` and `/api/tournaments` now carry the board's
`generatedAt`/`degraded` and answer `If-None-Match`; `/api/health` strips URLs
out of provider notes as well as cache keys; the root layout no longer reads
request headers for `metadataBase`, so the ISR windows declared on content pages
are no longer flattened into dynamic rendering; the sync job warms `/stats` and
`/leagues` and fails on a 5xx; the revalidate workflow writes its result to the
step summary; the palette names each option's group for screen readers; the
mobile menu shows its Esc affordance; and three more lint warnings are gone.
Still open, with what is actually blocking it: image re-encoding and the
landmark/`h1` DOM test need a machine that can run the build and a browser; the
lint lock needs npm; provider contract fixtures need route invocation; and the
remaining operator settings need credentials.

Every item below is scoped to be implementable without new operator credentials.
Anything that needs a secret, a licensed source or production evidence stays under
*Waiting on an operator* above.

### Performance

- **Route-level JS budgets.** Record the first-load JS per route from `next build`
  output into a checked-in `docs/js-budgets.md`, with a CI step that fails when a
  route grows more than 10% over its recorded figure.
- **Defer below-the-fold media.** Convert the landing hero's secondary cards and the
  `/about` portfolio grid to `loading="lazy"` + `fetchPriority="low"`, keeping only
  the LCP image eager, and add `sizes` to the two fixed-size crest images that still
  rely on intrinsic width.
- **Trim the client bundle.** Move `fuzzy-search.ts` scoring for the palette into the
  lazily loaded dialog chunk (it is imported by the eager trigger today), and check
  whether `gsap/ScrollTrigger` can be imported by `smooth-scroll.tsx` alone rather
  than arriving with the shared vendor chunk.
- **Prune oversized pubmats.** `public/images/*.png` includes several files above
  3 MB; re-encode them to WebP at 1600px wide (the article header renders at 1184px
  max) and keep the originals out of `public/`.

### UX & motion

- **Palette grouping semantics.** The palette already prints a heading per group;
  wrap each run of results in `role="group"` with `aria-labelledby` pointing at that
  heading, and announce the result count through a polite live region after a query
  settles.
- **Filter deep-link affordances.** Add a "Clear filters" control to `FilterBar` when
  any group or `q` is active, preserving the active tab and returning the reader to
  the unfiltered URL without a history entry.
- **Skeletons that match.** Replace the generic `route-skeleton.tsx` variants for
  `/matches`, `/stats` and `/status` with row shapes matching their real cards, so the
  fallback does not reflow when data lands.
- **Focus return audit.** After closing the account drawer, the palette and the mobile
  menu, assert focus returns to the trigger element for keyboard readers; add a
  `useReturnFocus` hook beside `dismiss-stack.ts` rather than repeating the logic.

### Data & automation

- **Provider contract fixtures.** Add recorded-response fixtures for `/api/health`,
  `/api/matches` and `/api/esports/sync`, then assert in `npm test` that each payload
  keeps the keys the UI reads, so a provider rename fails a test instead of a page.
- **Cache observability.** Extend `/api/health` `cache` entries with the key's TTL
  window and whether the shared Redis copy answered, so a stale-snapshot incident can
  be diagnosed from one response.
- **Revalidation drill.** Add a CI job (manual dispatch) that POSTs to
  `/api/revalidate` with a repository secret against a preview deployment to prove
  the path, tag and refusal paths end to end.
- **Snapshot timestamps in the UI.** Surface the board's last successful read on
  `/matches`, `/leagues` and `/stats` with `DataFreshness`, so a stale snapshot is
  visible rather than inferred.

### SEO & accessibility

- **Per-route OG cards for leagues and events.** Only articles, teams and authors have
  generated cards today; add `/leagues` and `/events` variants using the shared
  `og.tsx` primitives.
- **JSON-LD coverage.** Add `SportsEvent` nodes to the events calendar and
  `BreadcrumbList` to `/matches`, `/leagues` and `/stats`, matching what articles
  already emit.
- **Contrast regression guard.** Extend `scripts/check-theme-contrast.mjs` to parse
  the opacity-modified utility classes used for body copy (`text-bone/60`,
  `text-bone/40`) and fail when a pair drops under 4.5:1 in either theme.
- **Landmark and heading audit.** Assert one `h1` per route and a labelled `<nav>` per
  landmark in a DOM-level test, since the current checks are visual only.

### Developer experience

- **Shipped — authenticated revalidation.** `POST /api/revalidate` with a pure,
  unit-tested validation layer (`src/lib/revalidate.ts`), health reporting and docs.
- **Local verification script.** A `verify` npm script chaining `test`, the contrast
  check, `typecheck` and `build` so the same order runs locally and in CI.
- **Lint dependency lock.** Same blocker as above: needs an npm-capable checkout to
  regenerate `package-lock.json`.
- **Route inventory doc.** Generate `docs/routes.md` from the `app/` tree (path,
  rendering mode, revalidate window, data source) so SEO and caching behaviour can be
  reviewed without reading each page.


## Shipped — latest pass

- **One entity tag for the board routes.** `src/lib/etag.ts` builds the tag and
  matches `If-None-Match` (weak tags and comma-separated lists included) for
  `/api/matches`, `/api/stats`, `/api/tournaments` and `/api/ticker`; the ticker
  client sends the tag it already holds, so an unchanged window costs no payload.
  Those routes answer `304` instead of a body, so they lose the file-level
  prerender and keep their cache window in `Cache-Control`.
- **Validated filters on every hub.** `/tournaments` now uses the same
  `allowedValue` guard as its metadata, so a hand-typed `?title=` or `?status=`
  falls back to the unfiltered circuit instead of an empty list.
- **Calendar date presets.** `/events` accepts `?when=month|30d`, measured from
  the desk's reference instant in `src/lib/event-window.ts`, so a preset link
  shows the same window on any device; a hand-typed value falls back.
- **Public-status assertion in CI.** The scheduled sync fails when
  `/api/health` answers anything but `detail: "public"`, or includes a `setup`
  block, to a caller without the revalidation secret.
- **Newsroom sitemap timestamp.** `/news` carries `lastModified` from its newest
  story. `/authors` still has none: a byline has no source timestamp.
- **Final lint warnings cleared.** The division page's brand mark and the pubmat's
  unknown-size fallback both go through `next/image`, so no `no-img-element`
  warning is left.


## Shipped — one day, warmth and the strip's contract

- **A day is its own calendar view.** `/events?day=YYYY-MM-DD` (validated in
  `src/lib/event-window.ts`, `Date` roll-over refused) wins over a preset, is in
  the canonical URL, states that the rest of the calendar is hidden, and has its
  own empty state.
- **The ticker payload is a contract, not route code.** `tickerPayload` in
  `src/lib/board-payload.ts` caps upcoming rows at eight and passes live rows
  through, so the shape a poller depends on is asserted in `npm test`.
- **Warmth is reportable.** `/api/health` returns `warmerAt`, the last read this
  instance completed, computed from the cache entries; the scheduled sync prints
  it beside the board's `degraded` state and the sync's own `ok`.
- **No false alarms for instance variance.** A `degraded` health report with a
  healthy sync warns instead of failing: the two requests can land on different
  instances, so a mismatch is not proof of a fault. The hard gates stay the ones
  that depend on configuration alone (`detail: "public"`, no `setup`).
- **One tag shape.** `boardEtag` always carries a placeholder per filter, so an
  unfiltered read has one tag (`"matches-<read>-all"`) instead of a shorter one.
- **The palette announces the group.** Keyboard moves that cross a group boundary
  are announced, not only the option's own label.


## Shipped — the search pass

- **The search fields actually search.** `/matches`, `/events` and
  `/tournaments` parse the FilterBar's `q` against the rows they print — team
  names, tournament and title on the board; name, venue, city and blurb on the
  calendar; name, summary and title on the circuit — and the result count names
  the query, as `/news`, `/stats` and `/leagues` already did.
- **A day is a chip.** `?day=` on `/events` joins the removable filter chips
  (`FilterBar`'s `extraFilters`), so the chip and "Clear filters" both remove
  the day view alongside every other filter.
- **Calendar rows link to their day.** `eventDayHref` in
  `src/lib/event-window.ts` builds the `/events?day=` link each homepage
  calendar row points at; an unparseable date falls back to the whole calendar.
- **The schema stops claiming every event.** `eventsJsonLd` emits `organizer`
  only when an event's own record names one: the three Avante-hosted dates
  carry it, and third-party tournaments on the calendar do not.
- **BreadcrumbList on `/gaming-tech`**, matching the other hubs.
- **Health reports the shared cache.** `/api/health` adds `cacheShared`,
  whether the Redis-backed shared layer is active, beside `warmerAt`.
- **The sync reports ticker rows.** `matches` still counts the whole board; the
  new `ticker` figure counts only what the strip would show (live plus the
  eight-row upcoming cap), and the scheduled workflow fetches `/api/ticker` to
  assert its payload shape — a row mismatch warns instead of failing, because
  the two reads can land on different instances.
- **One verify command.** `npm run verify` now includes lint, and CI runs it as
  a single step ahead of the JS budget.
- **Route inventory states declared windows.** Pages that read `searchParams`
  are labelled `Dynamic (params)`, with the page's declared revalidation window
  beside it, and `docs/routes.md` says the index is read from page source.


## Shipped — the media and contract pass

- **Below-fold media stays out of the way.** `Pubmat` carries `fetchPriority`,
  and the standard card grid requests its image at low priority, so the lead
  image keeps its place as the LCP candidate. The header's two fixed-size crest
  images gained `sizes`, so the wordmark's srcset is no longer sized for a
  1920px viewport. The `/about` portfolio grid the backlog described no longer
  exists — the page was rebuilt without an image grid — so that half of the
  item retired.
- **The palette's scorer is not in the eager chunk.** `fuzzy-search.ts` is
  dynamically imported on the first open of the palette; until it lands, a
  plain substring match ranks results, and the list re-ranks the moment it
  arrives.
- **The gsap audit is closed.** `smooth-scroll.tsx` is the only static importer
  of gsap/ScrollTrigger left; `reveal.tsx` and `parallax-media.tsx` already
  dynamically import both, so gsap ships with the smooth-scroll chunk alone.
- **Route payload contracts are asserted.** `npm test` invokes `/api/matches`,
  `/api/stats`, `/api/tournaments`, `/api/ticker`, `/api/health` and
  `/api/esports/sync` with every provider read stubbed to fail, and asserts the
  keys the UI reads, the 401 for an anonymous sync caller, and that the public
  health snapshot stays public. The fixture is the failure shape itself: empty
  rails, a `generatedAt`, and consistent counts.
- **`eventDayHref` is asserted** in the calendar preset test, alongside the
  window and day-validation checks.
