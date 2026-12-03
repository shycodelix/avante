import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isSnapshotEnvelope } from "@/lib/validation";

/**
 * Outbound fetch + last-known-good snapshots.
 *
 * A slow or rate-limited source must never block a render, and a cold start must
 * never ship an empty page when a good payload was fetched ten minutes ago. Every
 * external read goes through {@link fetchJson} and {@link withSnapshot}.
 */

export const DEFAULT_TIMEOUT_MS = 6_000;

export class HttpError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(message: string, status: number, url: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.url = url;
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number;
  retries?: number;
  headers?: Record<string, string>;
  /** Runs before the value is returned; throwing marks the payload as bad. */
  validate?: (value: unknown) => void;
}

function isRetryable(error: unknown): boolean {
  if (error instanceof HttpError) return error.status >= 500 || error.status === 429;
  // Timeouts and DNS/socket failures surface as AbortError or TypeError.
  return error instanceof Error;
}

async function attempt<T>(url: string, options: FetchJsonOptions): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers } = options;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: "application/json", ...headers },
      signal: AbortSignal.timeout(timeoutMs),
      // Snapshots are our cache; the platform cache would hide staleness.
      cache: "no-store",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    throw new HttpError(`${reason} (timeout ${timeoutMs}ms)`, 0, url);
  }

  if (!response.ok) {
    throw new HttpError(`HTTP ${response.status}`, response.status, url);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new HttpError("response was not valid JSON", response.status, url);
  }

  options.validate?.(payload);
  return payload as T;
}

/** Fetch JSON with a hard timeout and bounded retries. Never hangs a render. */
export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const retries = Math.max(0, options.retries ?? 1);
  let lastError: unknown;

  for (let index = 0; index <= retries; index += 1) {
    try {
      return await attempt<T>(url, options);
    } catch (error) {
      lastError = error;
      if (index === retries || !isRetryable(error)) break;
      await new Promise((resolve) => setTimeout(resolve, 250 * (index + 1)));
    }
  }

  throw lastError instanceof Error ? lastError : new HttpError("request failed", 0, url);
}

export interface Snapshot<T> {
  data: T;
  fetchedAt: string;
  source: string;
  stale: boolean;
}

/** Serverless filesystems are read-only except `/tmp`, so default there. */
function cacheDir(): string {
  return process.env.CONTENT_CACHE_DIR ?? join(tmpdir(), "avante-content-cache");
}

function cacheFile(key: string): string {
  if (!/^[a-z0-9][a-z0-9-_]{0,63}$/i.test(key)) {
    throw new Error(`invalid snapshot key: ${key}`);
  }
  return join(cacheDir(), `${key}.json`);
}

/**
 * Reads the last known good payload. Returns null on a cold cache, an unreadable
 * file or a payload that no longer passes its guard — all are recoverable.
 */
export async function readSnapshot<T>(
  key: string,
  validate?: (value: unknown) => boolean,
): Promise<Snapshot<T> | null> {
  try {
    const raw = await readFile(cacheFile(key), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!isSnapshotEnvelope(parsed)) return null;
    if (validate && !validate(parsed.data)) return null;
    return {
      data: parsed.data as T,
      fetchedAt: String(parsed.fetchedAt),
      source: String(parsed.source),
      stale: true,
    };
  } catch {
    return null;
  }
}

/** Best-effort write. A read-only filesystem is a no-op, never an error. */
export async function writeSnapshot<T>(
  key: string,
  data: T,
  source: string,
): Promise<void> {
  try {
    const file = cacheFile(key);
    await mkdir(cacheDir(), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(
      temp,
      JSON.stringify({ data, fetchedAt: new Date().toISOString(), source }),
      "utf8",
    );
    await rename(temp, file);
  } catch {
    // Cache is an optimisation; rendering must not depend on it.
  }
}

export interface SnapshotOptions<T> {
  key: string;
  source: string;
  load: () => Promise<T>;
  validate?: (value: unknown) => boolean;
}

/**
 * Try the live source, then fall back to the last good snapshot.
 *
 * The returned `stale` flag is surfaced in the UI and `/api/health`, so a
 * degraded feed is visible instead of silently pretending to be fresh.
 */
export async function withSnapshot<T>({
  key,
  source,
  load,
  validate,
}: SnapshotOptions<T>): Promise<Snapshot<T>> {
  try {
    const data = await load();
    if (validate && !validate(data)) throw new Error("payload failed validation");
    await writeSnapshot(key, data, source);
    return {
      data,
      fetchedAt: new Date().toISOString(),
      source,
      stale: false,
    };
  } catch (error) {
    const cached = await readSnapshot<T>(key, validate);
    if (cached) return cached;
    throw error;
  }
}
