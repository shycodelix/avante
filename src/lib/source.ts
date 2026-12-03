import { cache } from "react";

import { articles as seedArticles } from "@/data/articles";
import { fetchJson, withSnapshot } from "@/lib/http";
import type { Article } from "@/lib/types";
import { validateArticleList } from "@/lib/validation";

/**
 * Where stories come from.
 *
 * The seed array is the default and keeps builds deterministic and offline.
 * Setting `CONTENT_SOURCE=remote` turns the same call into a validated fetch that
 * falls back to the last-good snapshot (and then to the seed) instead of
 * failing the build. No page or component knows which mode is active.
 */
export const CONTENT_SOURCE = process.env.CONTENT_SOURCE === "remote" ? "remote" : "seed";

const ENDPOINT = process.env.CONTENT_ENDPOINT;
const TIMEOUT_MS = Number(process.env.CONTENT_TIMEOUT_MS ?? 6_000);

async function loadRemote(): Promise<Article[]> {
  if (!ENDPOINT) throw new Error("CONTENT_ENDPOINT is not set");

  const snapshot = await withSnapshot<Article[]>({
    key: "articles",
    source: ENDPOINT,
    load: async () => {
      const payload = await fetchJson<unknown>(ENDPOINT, {
        timeoutMs: Number.isFinite(TIMEOUT_MS) ? TIMEOUT_MS : 6_000,
        retries: 1,
        headers: { accept: "application/json" },
      });

      const result = validateArticleList(payload);
      if (result.ok.length === 0) {
        throw new Error(
          `no valid stories in payload (${result.rejected.length} rejected)`,
        );
      }
      if (result.rejected.length > 0) {
        console.warn(
          `[content] dropped ${result.rejected.length} malformed stories:`,
          result.rejected.slice(0, 5),
        );
      }

      return result.ok as Article[];
    },
    validate: (value) => validateArticleList(value).ok.length > 0,
  });

  if (snapshot.stale) {
    console.warn(`[content] serving stale snapshot from ${snapshot.fetchedAt}`);
  }

  return snapshot.data;
}

/**
 * Per-request memoised story list. `cache()` keeps a page that reads articles
 * five times from fetching five times, without pinning data across requests.
 */
export const getSourceArticles = cache(async (): Promise<Article[]> => {
  if (CONTENT_SOURCE !== "remote") return seedArticles;

  try {
    return await loadRemote();
  } catch (error) {
    console.warn(
      "[content] remote source unavailable, using seed stories:",
      error instanceof Error ? error.message : error,
    );
    return seedArticles;
  }
});

/** Exposed for `/api/health` without leaking the endpoint itself. */
export function getSourceStatus(): { mode: "seed" | "remote"; configured: boolean } {
  return { mode: CONTENT_SOURCE, configured: Boolean(ENDPOINT) };
}
