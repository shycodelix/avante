import { NextResponse } from "next/server";

import { cacheStats } from "@/lib/esports/cache";
import { aggregatorMode, getEsportsFreshness } from "@/lib/esports/snapshot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Aggregation health.
 *
 * Reports freshness, per-provider latency, cache behaviour and item counts so a
 * stale or empty board is visible before a visitor notices it. Never returns a
 * payload, a token or an upstream URL.
 */
export async function GET() {
  const freshness = await getEsportsFreshness();
  const cache = cacheStats();
  const mode = aggregatorMode();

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

  return NextResponse.json(
    {
      ok,
      service: "esports-aggregation",
      now: new Date().toISOString(),
      mode,
      cache: {
        backend: cache.backend,
        reads: cache.reads,
        fresh: cache.fresh,
        stale: cache.stale,
        misses: cache.misses,
        writes: cache.writes,
        errors: cache.errors,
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
