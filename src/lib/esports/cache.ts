/**
 * In-memory TTL cache with stale-while-revalidate.
 *
 * Deliberately tiny and dependency-free. Two properties matter here:
 *
 * 1. **Stale reads never block a render.** Once a value has been produced it is
 *    served until `ttlMs + staleMs`, and a refresh runs behind the response.
 *    On a free API tier that is the difference between a fast page and a 429.
 * 2. **Concurrent readers share one request.** `inFlight` keys on the cache key,
 *    so ten simultaneous page requests still make one upstream call.
 *
 * Scope: this lives on a server instance. On Vercel that is per lambda and
 * per-cold-start, which is fine — a cold start is one request, and the quota
 * maths assumes a handful of warm instances, not one shared store. If a shared
 * cache is ever needed, swap `store` for Upstash/Redis behind this same API;
 * nothing else changes.
 */

interface CacheEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

/** Keeps a long-lived instance from accumulating dead keys indefinitely. */
const MAX_ENTRIES = 64;

function prune(now: number): void {
  if (store.size < MAX_ENTRIES) return;
  for (const [key, entry] of store) {
    if (entry.staleUntil <= now) store.delete(key);
  }
  // Still full of live entries: drop the oldest insertion order.
  while (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next();
    if (oldest.done) break;
    store.delete(oldest.value);
  }
}

async function refresh<T>(
  key: string,
  ttlMs: number,
  staleMs: number,
  load: () => Promise<T>,
): Promise<T> {
  const pending = inFlight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const promise = (async () => {
    try {
      const value = await load();
      const now = Date.now();
      prune(now);
      store.set(key, {
        value,
        freshUntil: now + ttlMs,
        staleUntil: now + ttlMs + staleMs,
      });
      return value;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/**
 * Read through the cache.
 *
 * @param key       Stable key for the collection.
 * @param ttlMs     How long a value is served without any refresh.
 * @param load      Produces a fresh value. Must handle its own errors if it can
 *                  recover; a rejection propagates to the caller.
 * @param staleMs   Extra window in which the previous value is still served
 *                  while a refresh runs in the background. Defaults to 4× TTL.
 */
export async function cached<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
  staleMs: number = ttlMs * 4,
): Promise<T> {
  const now = Date.now();
  const entry = store.get(key) as CacheEntry<T> | undefined;

  if (entry && now < entry.freshUntil) return entry.value;

  if (entry && now < entry.staleUntil) {
    // Serve the stale value; refresh behind it. A failed refresh must not
    // surface as an unhandled rejection — the stale value is still good.
    void refresh(key, ttlMs, staleMs, load).catch(() => undefined);
    return entry.value;
  }

  return refresh(key, ttlMs, staleMs, load);
}

/** Diagnostics for the health route. */
export function cacheSnapshot(): {
  key: string;
  fresh: boolean;
  expiresInMs: number;
}[] {
  const now = Date.now();
  return Array.from(store.entries()).map(([key, entry]) => ({
    key,
    fresh: now < entry.freshUntil,
    expiresInMs: Math.max(0, entry.staleUntil - now),
  }));
}


/** Refresh now while preserving the same in-flight deduplication and cache write. */
export async function refreshCached<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
  staleMs: number = ttlMs * 4,
): Promise<T> {
  return refresh(key, ttlMs, staleMs, load);
}
