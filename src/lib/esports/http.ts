import { esportsConfig } from "./config";

/**
 * One outbound JSON GET, with the guards a third-party feed needs.
 *
 * A provider being slow or down must never be the reason a page 500s, so the
 * caller always gets either parsed JSON or a thrown `ProviderError` it can catch
 * per provider. Nothing here retries a 4xx: a bad token is not a transient
 * failure, and retrying it just burns quota.
 */

/** Next's data-cache window for a provider response, in seconds. */
const FETCH_REVALIDATE_SECONDS = 300;

export class ProviderError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
  }
}

export interface FetchJsonOptions {
  /** Per-request ceiling. Defaults to the configured 3.5s. */
  timeoutMs?: number;
  /** Extra headers, merged over the defaults. */
  headers?: Record<string, string>;
  /** Retries on 5xx and network errors only. Default 1. */
  retries?: number;
  accept?: string;
}

function isRetryable(status?: number): boolean {
  return status === undefined || status === 408 || status === 429 || status >= 500;
}

async function attempt(url: string, options: FetchJsonOptions): Promise<unknown> {
  const { timeoutMs = esportsConfig.timeoutMs, headers = {}, accept } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      // A revalidating fetch rather than `no-store`: `no-store` opts every ISR
      // page that reads a provider out of static rendering, which Next reports
      // as "Dynamic server usage" and answers by re-rendering on each request.
      // This costs no extra upstream call — `cache.ts` holds the value longer
      // than this window, so the response here is usually already stale.
      next: { revalidate: FETCH_REVALIDATE_SECONDS },
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": esportsConfig.userAgent,
        Accept: accept ?? "application/json",
        "Accept-Encoding": "gzip",
        ...headers,
      },
    });

    if (!response.ok) {
      throw new ProviderError(
        `${response.status} ${response.statusText || "request failed"}`,
        response.status,
      );
    }

    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new ProviderError(`timed out after ${timeoutMs}ms`);
    }
    throw new ProviderError(
      error instanceof Error ? error.message : "network error",
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(
  url: string,
  options: FetchJsonOptions = {},
): Promise<unknown> {
  const retries = options.retries ?? 1;
  let lastError: ProviderError | undefined;

  for (let index = 0; index <= retries; index += 1) {
    try {
      return await attempt(url, options);
    } catch (error) {
      lastError = error instanceof ProviderError ? error : new ProviderError("fetch failed");
      if (!isRetryable(lastError.status) || index === retries) break;
      // Small backoff; a burst of parallel pages must not hammer a free tier.
      await new Promise((resolve) => setTimeout(resolve, 250 * (index + 1)));
    }
  }

  throw lastError ?? new ProviderError("fetch failed");
}

/**
 * Liquipedia's API terms cap us at one request every two seconds. This gate is
 * module-level and serialises every call through it, in every caller.
 */
let lastLiquipediaCall = 0;
const LIQUIPEDIA_SPACING_MS = 2_000;

export async function liquipediaGate(): Promise<void> {
  const wait = Math.max(0, LIQUIPEDIA_SPACING_MS - (Date.now() - lastLiquipediaCall));
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastLiquipediaCall = Date.now();
}
