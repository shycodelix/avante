import { cache } from "react";

import { readSnapshot, writeSnapshot } from "@/lib/http";

/**
 * Multi-tier cache for the aggregation snapshot.
 *
 * The reasons this exists rather than a single `revalidate` value:
 *
 *   - a live ticker is worthless at a two-minute TTL, and a standings table does
 *     not need to be rebuilt every twenty seconds;
 *   - the aggregation function is expensive (upstream APIs + compute), so a cold
 *     cache must not mean a cold request;
 *   - every tier has a stale window, which is the contract the UI reads from.
 *
 * Backends, in order: Upstash/Vercel KV over REST when its env vars exist, an
 * in-process map, and the on-disk snapshot store from `lib/http` (which works on
 * a read-only serverless filesystem by writing to `/tmp`). The disk tier is what
 * survives a cold start; the Redis tier is what is shared across instances.
 */

export type CacheTier = "live" | "fixtures" | "standings";

export interface TtlProfile {
  /** Serve without refreshing. */
  freshMs: number;
  /** Serve while a refresh runs, then stop serving. */
  staleMs: number;
}

/** TTLs are product decisions and are documented in ADR 0005. */
export const TTL: Record<CacheTier, TtlProfile> = {
  live: { freshMs: 20_000, staleMs: 300_000 },
  fixtures: { freshMs: 120_000, staleMs: 1_800_000 },
  standings: { freshMs: 300_000, staleMs: 7_200_000 },
};

export interface CacheEntry<T> {
  data: T;
  fetchedAt: string;
  source: string;
}

export type CacheHit = "fresh" | "stale" | "miss";

export interface CacheRead<T> {
  data: T | null;
  fetchedAt: string;
  hit: CacheHit;
  ageMs: number;
  backend: CacheBackend;
}

export type CacheBackend = "redis" | "memory" | "disk";

const REST_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL ?? "";
const REST_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
const KEY_PREFIX = "avante:esports:";
const REDIS_TIMEOUT_MS = 2_000;

const memory = new Map<string, { entry: CacheEntry<unknown>; expiresAt: number }>();

interface TierCounters {
  reads: number;
  fresh: number;
  stale: number;
  misses: number;
  writes: number;
}

function emptyTier(): TierCounters {
  return { reads: 0, fresh: 0, stale: 0, misses: 0, writes: 0 };
}

export interface CacheStats {
  reads: number;
  fresh: number;
  stale: number;
  misses: number;
  writes: number;
  errors: number;
  latencyMs: number;
  hitRate: number;
  byTier: Record<CacheTier, TierCounters>;
  backend: CacheBackend;
}

const counters = {
  reads: 0,
  fresh: 0,
  stale: 0,
  misses: 0,
  writes: 0,
  errors: 0,
  latencyMs: 0,
  byTier: {
    live: emptyTier(),
    fixtures: emptyTier(),
    standings: emptyTier(),
  } as Record<CacheTier, TierCounters>,
};

export function cacheBackend(): CacheBackend {
  if (REST_URL && REST_TOKEN) return "redis";
  return "memory";
}

export function cacheStats(): CacheStats {
  const reads = counters.reads;
  const served = counters.fresh + counters.stale;
  return {
    ...counters,
    hitRate: reads > 0 ? Number((served / reads).toFixed(3)) : 0,
    byTier: {
      live: { ...counters.byTier.live },
      fixtures: { ...counters.byTier.fixtures },
      standings: { ...counters.byTier.standings },
    },
    backend: cacheBackend(),
  };
}

/** One Redis command over Upstash's REST protocol. Throws so callers can fall back. */
async function redis(command: (string | number)[]): Promise<unknown> {
  const response = await fetch(REST_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${REST_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`KV responded ${response.status}`);

  const payload: unknown = await response.json();
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const error = (payload as { error?: unknown }).error;
    if (error) throw new Error(String(error));
  }
  return typeof payload === "object" && payload !== null && "result" in payload
    ? (payload as { result: unknown }).result
    : null;
}

function keyFor(tier: CacheTier): string {
  return `${KEY_PREFIX}${tier}:v1`;
}

function snapshotKeyFor(tier: CacheTier): string {
  return `esports-${tier}`;
}

function isEnvelope(value: unknown): value is CacheEntry<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    typeof (value as CacheEntry<unknown>).fetchedAt === "string" &&
    Number.isFinite(Date.parse((value as CacheEntry<unknown>).fetchedAt))
  );
}

function ageOf(fetchedAt: string): number {
  const parsed = Date.parse(fetchedAt);
  return Number.isFinite(parsed) ? Math.max(0, Date.now() - parsed) : Number.POSITIVE_INFINITY;
}

function classify(ageMs: number, tier: CacheTier): CacheHit {
  const profile = TTL[tier];
  if (ageMs <= profile.freshMs) return "fresh";
  if (ageMs <= profile.staleMs) return "stale";
  return "miss";
}

function readMemory<T>(key: string): CacheEntry<T> | null {
  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return hit.entry as CacheEntry<T>;
}

function writeMemory<T>(key: string, entry: CacheEntry<T>, tier: CacheTier): void {
  memory.set(key, {
    entry: entry as CacheEntry<unknown>,
    expiresAt: Date.now() + TTL[tier].staleMs,
  });
}

/**
 * Reads the newest usable entry for a tier. The returned `hit` is the contract:
 * `fresh` needs no refresh, `stale` may be served while refreshing, `miss` must
 * not be rendered as current data.
 */
export async function readCache<T>(
  tier: CacheTier,
  validate?: (value: unknown) => boolean,
): Promise<CacheRead<T>> {
  const started = Date.now();
  counters.reads += 1;
  counters.byTier[tier].reads += 1;
  const key = keyFor(tier);

  let entry: CacheEntry<T> | null = null;
  let backend: CacheBackend = cacheBackend();

  if (backend === "redis") {
    try {
      const raw = await redis(["GET", key]);
      if (typeof raw === "string") {
        const parsed: unknown = JSON.parse(raw);
        if (isEnvelope(parsed) && (!validate || validate(parsed.data))) {
          entry = parsed as CacheEntry<T>;
        }
      }
    } catch {
      counters.errors += 1;
    }
  }

  if (!entry) {
    const memoryHit = readMemory<T>(key);
    // The validator applies to every tier. A value that no longer passes its
    // guard is dropped here rather than rendered from the fastest cache.
    if (memoryHit && (!validate || validate(memoryHit.data))) {
      entry = memoryHit;
      if (backend === "redis") backend = "memory";
    } else if (memoryHit) {
      memory.delete(key);
    }
  }

  if (!entry) {
    const disk = await readSnapshot<T>(snapshotKeyFor(tier), validate);
    if (disk) {
      entry = { data: disk.data, fetchedAt: disk.fetchedAt, source: disk.source };
      backend = "disk";
    }
  }

  if (!entry) {
    counters.misses += 1;
    counters.byTier[tier].misses += 1;
    counters.latencyMs += Date.now() - started;
    return { data: null, fetchedAt: "", hit: "miss", ageMs: Number.POSITIVE_INFINITY, backend };
  }

  const ageMs = ageOf(entry.fetchedAt);
  const hit = classify(ageMs, tier);
  const bucket = hit === "miss" ? "misses" : hit;
  counters.byTier[tier][bucket] += 1;
  if (hit === "fresh") counters.fresh += 1;
  else if (hit === "stale") counters.stale += 1;
  else counters.misses += 1;
  counters.latencyMs += Date.now() - started;

  return { data: entry.data, fetchedAt: entry.fetchedAt, hit, ageMs, backend };
}

/** Writes one tier. Failures are counted, never thrown: a cache is optional. */
export async function writeCache<T>(
  tier: CacheTier,
  data: T,
  source: string,
): Promise<CacheEntry<T>> {
  counters.writes += 1;
  counters.byTier[tier].writes += 1;
  const entry: CacheEntry<T> = { data, fetchedAt: new Date().toISOString(), source };
  const key = keyFor(tier);

  writeMemory(key, entry, tier);
  await writeSnapshot(snapshotKeyFor(tier), data, source);

  if (cacheBackend() === "redis") {
    try {
      await redis([
        "SET",
        key,
        JSON.stringify(entry),
        "EX",
        Math.ceil(TTL[tier].staleMs / 1_000),
      ]);
    } catch {
      counters.errors += 1;
    }
  }

  return entry;
}

/** Writes the same snapshot into every tier with its own expiry. */
export async function writeAllTiers<T>(data: T, source: string): Promise<CacheEntry<T>[]> {
  const tiers: CacheTier[] = ["live", "fixtures", "standings"];
  return Promise.all(tiers.map((tier) => writeCache(tier, data, source)));
}

export async function deleteCache(): Promise<void> {
  const tiers: CacheTier[] = ["live", "fixtures", "standings"];
  for (const tier of tiers) {
    memory.delete(keyFor(tier));
  }
  if (cacheBackend() === "redis") {
    try {
      await redis(["DEL", ...tiers.map(keyFor)]);
    } catch {
      counters.errors += 1;
    }
  }
}

/**
 * Cross-instance refresh lock.
 *
 * Two visitors hitting a cold cache at the same moment should produce one
 * aggregation call, not two. Redis gives a real distributed lock; without it the
 * in-process promise map below is enough for a single instance.
 */
const inflight = new Map<string, Promise<unknown>>();

export async function withRefreshLock<T>(name: string, run: () => Promise<T>): Promise<T> {
  const existing = inflight.get(name);
  if (existing) return existing as Promise<T>;

  const task = (async () => {
    if (cacheBackend() === "redis") {
      const lockKey = `${KEY_PREFIX}lock:${name}`;
      try {
        const acquired = await redis(["SET", lockKey, "1", "NX", "EX", "30"]);
        if (acquired === null) {
          // Another instance holds the lock; let it finish and read its result.
          await new Promise((resolve) => setTimeout(resolve, 750));
          return null as T;
        }
      } catch {
        counters.errors += 1;
      }
    }

    try {
      return await run();
    } finally {
      inflight.delete(name);
      if (cacheBackend() === "redis") {
        try {
          await redis(["DEL", `${KEY_PREFIX}lock:${name}`]);
        } catch {
          counters.errors += 1;
        }
      }
    }
  })();

  inflight.set(name, task);
  return task;
}

/**
 * Per-request memo so one render does not read the same tier four times. The
 * cache itself is what crosses requests; this only dedupes within one.
 */
export const readCacheOnce = cache(readCache);
