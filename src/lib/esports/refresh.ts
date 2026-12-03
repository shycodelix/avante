import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { notifyEsportsFailure } from "@/lib/esports/alert";
import { refreshAggregate, type RefreshResult } from "@/lib/esports/snapshot";
import { withSpan } from "@/lib/otel";

/**
 * Shared sync routine for the cron job and the manual endpoint.
 *
 * The order matters: aggregation writes the cache first, then the Next cache tags
 * and paths are flushed, so a revalidated page reads the new snapshot instead of
 * re-rendering the old one.
 */
export const ESPORTS_CACHE_TAG = "esports-data";

const PATHS = ["/", "/matches", "/leagues", "/teams"] as const;

export interface SyncSummary {
  ok: boolean;
  /** True when a provider failed but another still returned data. */
  degraded: boolean;
  source: string;
  fetchedAt: string;
  counts: { fixtures: number; live: number; stats: number; circuits: number };
  providers: {
    id: string;
    ok: boolean;
    skipped?: boolean;
    latencyMs: number;
    items: number;
    error?: string;
  }[];
  revalidated: { tag: string; paths: string[] };
  error?: string;
}

export async function runEsportsSync(): Promise<SyncSummary> {
  const result: RefreshResult = await withSpan("esports.sync", () => refreshAggregate());
  const snapshot = result.snapshot;
  const failed = (snapshot?.providers ?? []).filter(
    (provider) => !provider.ok && !provider.skipped,
  );

  const summary: SyncSummary = {
    ok: snapshot !== null,
    degraded: snapshot !== null && failed.length > 0,
    source: result.source,
    fetchedAt: result.fetchedAt,
    counts: {
      fixtures: snapshot?.fixtures.length ?? 0,
      live: snapshot?.live.length ?? 0,
      stats: snapshot?.stats.length ?? 0,
      circuits: snapshot?.standings.length ?? 0,
    },
    providers: (snapshot?.providers ?? []).map((provider) => ({
      id: provider.id,
      ok: provider.ok,
      ...(provider.skipped ? { skipped: true } : {}),
      latencyMs: provider.latencyMs,
      items: provider.items,
      ...(provider.error ? { error: provider.error } : {}),
    })),
    revalidated: { tag: ESPORTS_CACHE_TAG, paths: [] },
    ...(result.error ? { error: result.error } : {}),
  };

  if (snapshot) {
    revalidateTag(ESPORTS_CACHE_TAG, "max");
    for (const path of PATHS) {
      revalidatePath(path);
      summary.revalidated.paths.push(path);
    }
  }

  if (!summary.ok || summary.degraded) {
    void notifyEsportsFailure({
      source: summary.source,
      ...(summary.error ? { error: summary.error } : {}),
      counts: summary.counts,
      failedProviders: failed.map((provider) => provider.id),
    });
  }

  return summary;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** Constant-time secret comparison; an empty secret never authorises. */
export function secretMatches(provided: string | null, secret: string | undefined): boolean {
  if (!secret || !provided) return false;
  const a = digest(provided);
  const b = digest(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function noStore(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store, max-age=0",
      "x-robots-tag": "noindex",
    },
  });
}
