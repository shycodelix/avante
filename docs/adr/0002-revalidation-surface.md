# ADR 0002 — Allowlisted, secret-gated revalidation

**Status:** accepted · 2026-12-03

## Context

A CMS webhook needs a way to flush cached pages without a redeploy. An open
revalidation endpoint is a denial-of-service lever: anyone can force the server to
regenerate every route.

## Decision

`POST /api/revalidate`:

1. Returns `503` unless `REVALIDATE_SECRET` is configured, so a fork or a preview
   branch cannot expose it by accident.
2. Compares the supplied secret against the configured one with
   `timingSafeEqual` over SHA-256 digests.
3. Accepts only allowlisted paths: the eight hubs plus `/news/<slug>`. Anything
   else is dropped; if nothing survives, the response is `400`.
4. Accepts optional tags (max 64 chars) for `revalidateTag`, with the `"max"`
   cache-life profile required by Next 16.

An empty body refreshes the hubs, which is the common "something changed"
webhook.

## Consequences

- The webhook cannot be used to flush arbitrary URLs or hammer unusual routes.
- Adding a new route family means updating `STATIC_PATHS` — a deliberate step,
  not an accident.
- The secret must be rotated through the host's environment settings; it is never
  written into the repository.
