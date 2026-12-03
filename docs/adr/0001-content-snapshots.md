# ADR 0001 — Serve last-known-good snapshots instead of failing

**Status:** accepted · 2026-12-03

## Context

The site reads from a seed dataset today and is designed to read from a CMS and a
stats provider next. Those sources are remote, occasionally slow, and rate
limited. A render that awaits them directly turns a provider wobble into a 500 on
a page that had perfectly good content ten minutes earlier.

## Decision

Every outbound read goes through `src/lib/http.ts`:

- `fetchJson` enforces a hard timeout (`AbortSignal.timeout`, 6 s default), a
  small retry budget, and an optional validator.
- `withSnapshot` writes the validated payload to a snapshot file and returns it
  on the next successful call; if the source fails, it returns the last snapshot
  with `stale: true`.
- Snapshots live in `CONTENT_CACHE_DIR`, defaulting to the OS temp directory
  because serverless filesystems are read-only elsewhere. Writes are best effort
  and never throw.

Freshness is surfaced, not hidden: `/api/health` reports the snapshot timestamp
and `content.source`, and a stale read logs a warning.

## Consequences

- A provider outage degrades the freshness label, not the page.
- A cold cache with a dead provider still fails — and then `src/lib/source.ts`
  falls back to the seed stories rather than shipping an empty newsroom.
- Snapshots are per-instance on platforms without a shared disk. That is
  acceptable for cache-shaped data; authoritative state must live in a database.
