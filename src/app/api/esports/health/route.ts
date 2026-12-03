import { NextResponse } from "next/server";

import { alertingConfigured } from "@/lib/esports/alert";
import { breakerSnapshot } from "@/lib/esports/breaker";
import { cacheStats } from "@/lib/esports/cache";
import { getRefreshHistory } from "@/lib/esports/history";
import { aggregatorMode, getEsportsFreshness } from "@/lib/esports/snapshot";
import { spanStats } from "@/lib/otel";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Aggregation health.
 *
 * Reports freshness, per-provider latency and breaker state, per-tier cache
 * behaviour, recent refresh runs and span timings so a stale, partial or empty
 * board is visible before a visitor notices it. Never returns a payload, a token
 * or an upstream URL.
 */
export async function GET() {
  const freshness = await getEsportsFreshness();
  const cache = cacheStats();
  const mode = aggregatorMode();
  const history = await getRefreshHistory();
  const breakers = breakerSnapshot(freshness.providers.map((provider) => provider.id));
  const openBreakers = breakers.filter((breaker) => breaker.status === "open");

  const checks: { name: string; ok: boolean; detail: string; optional?: boolean }[] = [
    {
      name: "esports.mode",
      ok: mode !== "off",
      detail:
        mode === "off"
          ? "aggregation disabled (ESPORTS_AGGREGATOR=off)"
          : mode === "rust"
            ? "Rust aggregator configured"
            : "TypeScript fallback (no ESPORTS_AGGREGATOR_URL)",
      optional: true,
    },
    {
      name: "esports.snapshot",
      ok: freshness.counts.fixtures > 0,
      detail:
        freshness.counts.fixtures > 0
          ? `${freshness.counts.fixtures} fixtures, ${freshness.counts.live} live, ${freshness.counts.stats} stat rows, ${freshness.counts.circuits} circuits`
          : "no fixtures in the snapshot — the match board and standings stay hidden",
      optional: mode === "off",
    },
    {
      name: "esports.freshness",
      ok: !freshness.stale,
      detail: freshness.fetchedAt
        ? `${freshness.stale ? "stale" : "fresh"} · synced ${freshness.fetchedAt}`
        : "nothing cached yet",
      optional: !freshness.fetchedAt,
    },
    {
      name: "esports.completeness",
      ok: !freshness.degraded,
      detail: freshness.degraded
        ? "partial data: at least one configured provider failed"
        : "every configured provider answered",
      optional: !freshness.fetchedAt,
    },
    {
      name: "esports.breaker",
      ok: openBreakers.length === 0,
      detail:
        breakers.length === 0
          ? "no provider has reported yet"
          : breakers
              .map(
                (breaker) =>
                  `${breaker.id} ${breaker.status}${breaker.retryInMs > 0 ? ` retry in ${Math.ceil(breaker.retryInMs / 1_000)}s` : ""}`,
              )
              .join(" · "),
      optional: true,
    },
  ];

  const providersOk = freshness.providers.every(
    (provider) => provider.ok || provider.skipped,
  );

  checks.push({
    name: "esports.providers",
    ok: providersOk,
    detail:
      freshness.providers.length > 0
        ? freshness.providers
            .map(
              (provider) =>
                `${provider.id} ${provider.ok ? "ok" : "failed"} ${provider.latencyMs}ms ${provider.items} items`,
            )
            .join(" · ")
        : "no provider reported yet",
    optional: true,
  });

  const ok = checks.every((check) => check.ok || check.optional);
  const spans = spanStats();

  return NextResponse.json(
    {
      ok,
      service: "esports-aggregation",
      now: new Date().toISOString(),
      mode,
      degraded: freshness.degraded,
      cache: {
        backend: cache.backend,
        hitRate: cache.hitRate,
        reads: cache.reads,
        fresh: cache.fresh,
        stale: cache.stale,
        misses: cache.misses,
        writes: cache.writes,
        errors: cache.errors,
        meanReadMs: cache.reads > 0 ? Math.round(cache.latencyMs / cache.reads) : 0,
        byTier: cache.byTier,
      },
      freshness: {
        fetchedAt: freshness.fetchedAt,
        generatedAt: freshness.generatedAt,
        stale: freshness.stale,
        ageMs: freshness.ageMs,
        hit: freshness.hit,
        source: freshness.source,
        counts: freshness.counts,
      },
      providers: freshness.providers,
      breakers,
      spans,
      history: {
        count: history.length,
        latest: history.slice(0, 5),
      },
      alerting: { configured: alertingConfigured() },
      checks,
    },
    {
      status: ok ? 200 : 503,
      headers: { "cache-control": "no-store, max-age=0", "x-robots-tag": "noindex" },
    },
  );
}

export function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: { "cache-control": "no-store, max-age=0", "x-robots-tag": "noindex" },
  });
}
