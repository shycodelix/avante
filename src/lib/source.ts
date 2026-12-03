import { cache } from "react";

import { articles as seedArticles } from "@/data/articles";
import { matches as seedMatches } from "@/data/matches";
import { fetchPandaScoreMatches, type MappedMatches } from "@/lib/adapters/pandascore";
import { fetchJson, withSnapshot } from "@/lib/http";
import { registerTeams } from "@/lib/teams";
import type { Article, Match } from "@/lib/types";
import { isRecord, validateArticleList } from "@/lib/validation";

/**
 * Where content comes from.
 *
 * The seed arrays are the default and keep builds deterministic and offline.
 * `CONTENT_SOURCE=remote` switches stories to a validated fetch, and
 * `MATCHES_SOURCE=pandascore` switches fixtures to a scores provider. Both fall
 * back to the last-good snapshot and then to the seed, so no page or component
 * knows which mode is active.
 */
export const CONTENT_SOURCE = process.env.CONTENT_SOURCE === "remote" ? "remote" : "seed";
export const MATCHES_SOURCE =
  process.env.MATCHES_SOURCE === "pandascore" ? "pandascore" : "seed";

const ENDPOINT = process.env.CONTENT_ENDPOINT;
const TIMEOUT_MS = Number(process.env.CONTENT_TIMEOUT_MS ?? 6_000);
const PANDASCORE_TOKEN = process.env.PANDASCORE_TOKEN;
const MATCHES_ENDPOINT =
  process.env.MATCHES_ENDPOINT ?? "https://api.pandascore.co/matches/upcoming";

async function loadRemoteArticles(): Promise<Article[]> {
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

async function loadRemoteMatches(): Promise<MappedMatches> {
  if (!PANDASCORE_TOKEN) throw new Error("PANDASCORE_TOKEN is not set");

  const snapshot = await withSnapshot<MappedMatches>({
    key: "matches",
    source: MATCHES_ENDPOINT,
    load: () =>
      fetchPandaScoreMatches({
        token: PANDASCORE_TOKEN,
        endpoint: MATCHES_ENDPOINT,
        timeoutMs: Number.isFinite(TIMEOUT_MS) ? TIMEOUT_MS : 6_000,
      }),
    validate: (value) => isRecord(value) && Array.isArray(value.matches),
  });

  if (snapshot.stale) {
    console.warn(`[matches] serving stale snapshot from ${snapshot.fetchedAt}`);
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
    return await loadRemoteArticles();
  } catch (error) {
    console.warn(
      "[content] remote source unavailable, using seed stories:",
      error instanceof Error ? error.message : error,
    );
    return seedArticles;
  }
});

/**
 * Matches plus any clubs the provider introduced.
 *
 * Teams are registered before the list is returned, so a component that renders
 * a `TeamBadge` after awaiting matches always finds them.
 */
export const getSourceMatches = cache(async (): Promise<MappedMatches> => {
  if (MATCHES_SOURCE !== "pandascore") {
    return { matches: seedMatches, teams: [] };
  }

  try {
    const mapped = await loadRemoteMatches();
    registerTeams(mapped.teams);
    return mapped;
  } catch (error) {
    console.warn(
      "[matches] remote source unavailable, using seed fixtures:",
      error instanceof Error ? error.message : error,
    );
    return { matches: seedMatches, teams: [] };
  }
});

/** Exposed for `/api/health` without leaking the endpoint or token itself. */
export function getSourceStatus(): {
  articles: { mode: "seed" | "remote"; configured: boolean };
  matches: { mode: "seed" | "pandascore"; configured: boolean };
} {
  return {
    articles: { mode: CONTENT_SOURCE, configured: Boolean(ENDPOINT) },
    matches: { mode: MATCHES_SOURCE, configured: Boolean(PANDASCORE_TOKEN) },
  };
}

export function getSeedMatchCount(): number {
  return seedMatches.length;
}

export type { Match };
