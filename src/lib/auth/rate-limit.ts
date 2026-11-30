/**
 * Failed-attempt limiter for the email sign-in endpoint.
 *
 * In memory, per server instance — the same trade as the provider cache. It is
 * not a shared store, but it removes the trivial case: a script guessing
 * passwords against one address, or one host spraying many addresses.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000;

const LIMITS: Record<string, number> = {
  email: 6,
  ip: 24,
};

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5_000;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Stable keys for one attempt: the address and the caller. */
export function attemptKeys(request: Request, email: string): string[] {
  return [`email:${email}`, `ip:${clientIp(request)}`];
}

/** Seconds to wait when a limit has been hit, otherwise undefined. */
export function retryAfterSeconds(keys: string[]): number | undefined {
  const now = Date.now();
  let wait = 0;

  for (const key of keys) {
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) continue;
    const limit = LIMITS[key.split(":")[0] ?? ""] ?? 10;
    if (bucket.count >= limit) {
      wait = Math.max(wait, Math.ceil((bucket.resetAt - now) / 1000));
    }
  }

  return wait > 0 ? wait : undefined;
}

export function recordFailure(keys: string[]): void {
  const now = Date.now();

  if (buckets.size > MAX_KEYS) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }

  for (const key of keys) {
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      bucket.count += 1;
    }
  }
}

export function clearFailures(keys: string[]): void {
  for (const key of keys) buckets.delete(key);
}
