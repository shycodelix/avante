/**
 * Optional shared key/value store, over Redis's REST API.
 *
 * A Kafka-free, connection-free choice on purpose: two `fetch` calls, so the
 * project stays at zero runtime dependencies. Both variable spellings work —
 * Upstash's own and the ones Vercel's integration writes.
 *
 * Every call returns `undefined` on failure rather than throwing: a store outage
 * must degrade to "could not save", never to a 500 on sign-in or a page render.
 */

const TIMEOUT_MS = 3_000;

function first(...values: (string | undefined)[]): string | undefined {
  for (const value of values) {
    const next = value?.trim();
    if (next) return next;
  }
  return undefined;
}

const url = first(
  process.env.UPSTASH_REDIS_REST_URL,
  process.env.KV_REST_API_URL,
)?.replace(/\/+$/, "");
const token = first(process.env.UPSTASH_REDIS_REST_TOKEN, process.env.KV_REST_API_TOKEN);

export function kvEnabled(): boolean {
  return Boolean(url && token);
}

async function call(path: string, init: RequestInit): Promise<unknown> {
  if (!url || !token) return undefined;

  try {
    const response = await fetch(`${url}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return undefined;
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

/** Upstash answers `{ result: … }`; null means "key absent", undefined "failed". */
function result(value: unknown): string | null | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const entry = (value as { result?: unknown }).result;
  if (entry === null) return null;
  return typeof entry === "string" ? entry : undefined;
}

export async function kvGet(key: string): Promise<string | null | undefined> {
  return result(await call(`/get/${encodeURIComponent(key)}`, { method: "GET" }));
}

export async function kvSet(
  key: string,
  value: string,
  exSeconds?: number,
): Promise<boolean> {
  const expiry = exSeconds && exSeconds > 0 ? `?EX=${Math.ceil(exSeconds)}` : "";
  const payload = await call(`/set/${encodeURIComponent(key)}${expiry}`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: value,
  });
  return result(payload) === "OK";
}
