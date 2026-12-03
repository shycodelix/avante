# ADR 0005 — Rust aggregation and a multi-tier snapshot cache

- Status: accepted
- Date: 2026-12-03

## Context

The match board and standings were reading upstream scores from inside a React
Server Component render. That has three costs:

1. **Latency is structural.** A visitor waits for PandaScore/OpenDota before any
   HTML exists, and a provider timeout is a page timeout.
2. **Parsing and merge work runs in the render path.** Normalising ~120 fixtures,
   deduplicating cross-provider duplicates, computing form/map differentials and
   power ratings is CPU work that a serverless Node function does not need to do
   on every request.
3. **The cache followed the page, not the data.** `revalidate = 60` on `/matches`
   refreshed everything at once, so a live ticker and a standings table shared the
   same staleness — and a cold instance had nothing to serve.

## Decision

Split the problem in two.

**Compute: a Rust function** (`api/esports-aggregator`) on Vercel's Rust runtime.
It fetches PandaScore and OpenDota concurrently (`tokio::join!` + `reqwest`, hard
5s timeout, polite UA, circuit breaker after three consecutive failures or a 429),
deserialises with `serde` structs that default every optional field so one upstream
shape change cannot panic, merges duplicates by `(title, clubs, 10-minute start
bucket)` preferring a `LIVE` row, and computes:

- match points (three per series win) and map differential;
- recent form (last five series);
- Elo power ratings (seed 1500, K 32);
- VALORANT tables grouped by broadcast region (Pacific, EMEA, China, Americas),
  Dota 2 into one pro circuit, other titles by league;
- a window-relative berth class (`direct_invite`, `clinched`, `contention`,
  `eliminated`) computed from points relative to the strongest team in the table.

Berth classes are **not** official circuit points. The league page prints that
sentence next to the table, and `prizePool` says "Not published" rather than
inventing a figure.

**Delivery: a three-tier snapshot cache** (`src/lib/esports/cache.ts`):

| Tier | Fresh | Stale-while-revalidate |
| --- | --- | --- |
| `live` | 20s | 5m |
| `fixtures` | 2m | 30m |
| `standings` | 5m | 2h |

Backends in order: Upstash/Vercel KV over REST (shared across instances), an
in-process map (same instance), and the `/tmp` snapshot store from `lib/http`
(survives a cold start). A Redis `SET NX EX 30` lock ensures one aggregation per
cache miss across instances; the in-process promise map does the same for a single
instance.

Read path: **fresh** → serve; **stale** → serve immediately and warm the cache in
the background; **miss** → aggregate, then serve. A stale snapshot is labelled in
the UI (`Synced 14m ago · refreshing`), never presented as current.

The Next tag `esports-data` is flushed by the sync route after the cache write, so
a revalidated page reads the new snapshot instead of re-rendering the old one.
`revalidateTag(tag, "max")` is Next 16's explicit cache-life form.

## TypeScript fallback

`src/lib/esports/fallback.ts` performs the same fetch, mapping and compute in Node
when `ESPORTS_AGGREGATOR_URL` is unset (local development, a fork without the Rust
toolchain) or when the Rust function returns an unusable payload. The compute
rules are mirrored in `src/lib/esports/compute.ts` and unit-tested against the same
fixtures as the Rust tests, so both runtimes agree on thresholds.

`ESPORTS_AGGREGATOR=off` disables aggregation entirely. Tests set it so a build
never depends on a provider being reachable.

## Consequences

- `/matches` and `/leagues` render from a snapshot, so their TTFB is a KV read in
  the common case.
- A provider outage degrades to a stale snapshot with a visible timestamp, not to
  an empty board.
- Two implementations of the compute exist. That is accepted deliberately: the
  Rust one is the performance path, the TypeScript one keeps the site buildable
  everywhere. New rules must land in both, with a test on each side.
- The snapshot is stored under all three tier keys (the same payload, three
  expiries). Storage cost is a few hundred kB; the alternative — one key plus a
  metadata key — adds a second read to every request for no user-visible gain.
- Vercel Hobby allows one cron run per day, so the hourly schedule in `vercel.json`
  is a Pro-plan default. Without cron the cache still refreshes on read.
- Series length is not published by OpenDota; those fixtures carry the site's
  documented Bo3 default rather than a guessed series score. Their per-map kill
  counts are shown as a map score and their series score stays `null`.

## Addendum — observability, parity and partial data (2026-12-03)

The original decision stands: one Rust compute, one TypeScript mirror, three
cache tiers and a snapshot-first render. This addendum records the surfaces added
on top of it.

### Provider breakers

`src/lib/esports/breaker.ts` (and `breaker_allows`/`breaker_record` in
`providers.rs`) opens a provider after three consecutive failures for a 60-second
cooling-off window. An open breaker reports a `skipped` provider instead of an
empty dataset with no explanation. The state is process-local: it sheds load for
one instance and resets on a cold start, which is the intended scope. The health
endpoint publishes each breaker's status, failure count and retry window.

### Degraded, never silently partial

A snapshot with one failed provider is still served, but `degraded: true` travels
from the aggregation view through `FreshnessBadge` ("· partial") and
`/api/esports/health`. The live tier is never relabelled as complete, and the cron
summary distinguishes `ok` from `degraded`.

### Refresh history and spans

Every refresh appends a run — source, duration, counts, per-provider outcome and
error — to the disk tier under `esports-refresh-history` (last 20). Four spans
(`esports.refresh`, `esports.sync`) are recorded in a bounded in-process ring and
summarised as p50/p95/max in health. This is deliberately not an OpenTelemetry
SDK: the record shape is what an exporter needs, and swapping one in means reading
`spanStats()` rather than touching call sites.

### Conditional snapshot feed

`GET /api/esports/snapshot` serves the snapshot with a strong ETag derived from the
body, `Cache-Control: public, s-maxage=30, stale-while-revalidate=300` and a 304
for a matching `If-None-Match`. It is the public, machine-readable twin of the
page and uses the same live tier. An unavailable snapshot answers 503, not an
empty 200.

### Cross-language parity

`tests/fixtures/golden-input.json` is run through both computes and compared with
`tests/fixtures/golden-expected.json`: `src/lib/esports/golden.test.ts` on the
TypeScript side and `compute::golden` in Rust. Normalisation sorts rows and uses
integer basis points for win rate so JSON number formatting cannot cause a false
failure. The first run of this test caught a real Rust bug — the map differential
was credited to both sides — which is exactly why the fixture exists. CI has a
dedicated `parity` job beside the normal web and Rust jobs.

### Roster extraction surfaces

VLR team parsing now includes the separate staff module, and the new
`vlr-matches.ts` parser reads team match cards (event, stage, clubs, scores,
printed date/time) without inventing a timestamp. `merge.ts` groups tracked entries
by slug, gives the higher-priority source every field it supplied, fills gaps from
the others and credits all of them in `sources`. `roster-diff.ts` compares only
starters, substitutes and inactive players, so a staff title change does not raise
a "roster update" banner. `opponents.ts` derives frequent opponents from synced
fixtures only.

### Costs and limits

- Breakout state and span rings are per instance; they are diagnostics, not
  billing-grade metrics.
- History reads and writes the disk tier; on a read-only filesystem the write is a
  no-op and history is empty, which the health endpoint reports honestly.
- The parity fixture is intentionally small. It proves the rules agree, not that
  every upstream payload is mapped identically; provider mapping is covered by the
  per-adapter tests.
- `cargo clippy -D warnings` and `cargo fmt --check` are enforced in CI and the
  pre-push hook. The pre-push hook skips Rust lint when the components are not
  installed so a JavaScript contributor is never blocked.
