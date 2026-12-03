import { cache } from "react";

import { fetchPandaScoreMatches, type MappedMatches } from "@/lib/adapters/pandascore";
import { fetchJson, withSnapshot } from "@/lib/http";
import { registerTeams } from "@/lib/teams";
import type { Article, Match } from "@/lib/types";
import { isRecord, validateArticleList } from "@/lib/validation";

/**
 * Where live content comes from.
 *
 * There is no seed fallback any more. If a source is not configured, or answers
 * with nothing usable, the read returns an empty list and the section hides. That
 * is the whole point: the site never invents a story, a fixture or a table.
 */
export const CONTENT_SOURCE = process.env.CONTENT_SOURCE === "remote" ? "remote" : "none";
export const MATCHES_SOURCE =
  process.env.MATCHES_SOURCE === "pandascore" ? "pandascore" : "none";

const ENDPOINT = process.env.CONTENT_ENDPOINT;
const TIMEOUT_MS = Number(process.env.CONTENT_TIMEOUT_MS ?? 6_000);
const PANDASCORE_TOKEN = process.env.PANDASCORE_TOKEN;
const MATCHES_ENDPOINT =
  process.env.MATCHES_ENDPOINT ?? "https://api.pandascore.co/matches/upcoming";

const EMPTY_MATCHES: MappedMatches = { matches: [], teams: [] };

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
        throw new Error(`no valid stories in payload (${result.rejected.length} rejected)`);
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

/** Published stories, or an empty list. Never seeded. */
export const getSourceArticles = cache(async (): Promise<Article[]> => {
  if (CONTENT_SOURCE !== "remote") return [];

  try {
    return await loadRemoteArticles();
  } catch (error) {
    console.warn(
      "[content] remote source unavailable, publishing no stories:",
      error instanceof Error ? error.message : error,
    );
    return [];
  }
});

/** Fixtures from the scores provider, or an empty list. Never seeded. */
export const getSourceMatches = cache(async (): Promise<MappedMatches> => {
  if (MATCHES_SOURCE !== "pandascore") return EMPTY_MATCHES;

  try {
    const mapped = await loadRemoteMatches();
    registerTeams(mapped.teams);
    return mapped;
  } catch (error) {
    console.warn(
      "[matches] scores source unavailable, publishing no fixtures:",
      error instanceof Error ? error.message : error,
    );
    return EMPTY_MATCHES;
  }
});

/** Exposed for `/api/health` without leaking endpoints or tokens. */
export function getSourceStatus(): {
  articles: { mode: "none" | "remote"; configured: boolean; label: string };
  matches: { mode: "none" | "pandascore"; configured: boolean; label: string };
} {
  return {
    articles: {
      mode: CONTENT_SOURCE,
      configured: Boolean(ENDPOINT),
      label: ENDPOINT ?? "no CMS configured",
    },
    matches: {
      mode: MATCHES_SOURCE,
      configured: Boolean(PANDASCORE_TOKEN),
      label: PANDASCORE_TOKEN ? "PandaScore" : "no scores provider configured",
    },
  };
}

export type { Match };
