import { NextResponse } from "next/server";

import {
  getArticles,
  getContentUpdatedAt,
  getCosplay,
  getEvents,
  getLeagues,
  getMatches,
  getTransfers,
} from "@/lib/content";
import { syncTeams } from "@/lib/esports/sync";
import { readSnapshot } from "@/lib/http";
import { SITE_URL } from "@/lib/site";
import { getSourceStatus } from "@/lib/source";
import { validateArticleList } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Operational readout for uptime checks and post-deploy smoke tests.
 *
 * Reports shape and freshness, never content or credentials. Anything that can
 * fail is caught per-check so one bad dependency cannot turn the endpoint into a
 * 500 — a green build with a stale snapshot should be visible, not fatal.
 */
export async function GET() {
  const checks: {
    name: string;
    ok: boolean;
    detail: string;
    /** A warning is reported but does not make the endpoint fail. */
    optional?: boolean;
  }[] = [];

  let content: Record<string, unknown> = {};

  try {
    const [articles, matches, leagues, transfers, cosplay, events] = await Promise.all([
      getArticles(),
      getMatches(),
      getLeagues(),
      getTransfers(),
      getCosplay(),
      getEvents(),
    ]);

    const validation = validateArticleList(articles);
    // An empty newsroom is a valid published state now (no source configured),
    // so only malformed records fail this check.
    checks.push({
      name: "content.articles",
      ok: validation.rejected.length === 0,
      detail: `${validation.ok.length} valid, ${validation.rejected.length} rejected`,
    });

    const updatedAt = await getContentUpdatedAt();
    checks.push({
      name: "content.freshness",
      ok: updatedAt ? Number.isFinite(Date.parse(updatedAt)) : true,
      detail: updatedAt ? `latest story ${updatedAt}` : "no stories published",
    });

    const snapshot = await readSnapshot("articles", (value) => {
      const result = validateArticleList(value);
      return result.ok.length > 0;
    });
    checks.push({
      name: "content.snapshot",
      ok: snapshot !== null,
      detail: snapshot
        ? `cached ${snapshot.fetchedAt} from ${snapshot.source}`
        : "no cached payload yet — nothing published",
      // A cold cache is a normal state for a file-backed content source.
      optional: true,
    });

    content = {
      updatedAt,
      source: getSourceStatus(),
      counts: {
        articles: articles.length,
        matches: matches.length,
        live: matches.filter((match) => match.status === "live").length,
        leagues: leagues.length,
        transfers: transfers.length,
        cosplay: cosplay.length,
        events: events.length,
      },
    };
  } catch (error) {
    checks.push({
      name: "content.read",
      ok: false,
      detail: error instanceof Error ? error.message : "unknown content error",
    });
  }

  const sources = getSourceStatus();
  checks.push({
    name: "content.matches_source",
    ok: sources.matches.mode === "none" || sources.matches.configured,
    detail:
      sources.matches.configured
        ? "pandascore configured"
        : "no scores provider configured — match board hidden",
    optional: sources.matches.mode === "none",
  });

  checks.push({
    name: "content.articles_source",
    ok: sources.articles.mode === "none" || sources.articles.configured,
    detail:
      sources.articles.configured
        ? "remote CMS configured"
        : "no CMS configured — editorial desks hidden",
    optional: sources.articles.mode === "none",
  });

  try {
    const teams = await syncTeams();
    checks.push({
      name: "teams.sync",
      ok: teams.teams.length > 0,
      detail:
        teams.teams.length > 0
          ? `${teams.teams.length} team(s), ${teams.failures.length} source failure(s)`
          : `no team synced${teams.failures[0] ? ` — ${teams.failures[0].reason}` : ""}`,
    });
  } catch (error) {
    checks.push({
      name: "teams.sync",
      ok: false,
      detail: error instanceof Error ? error.message : "roster sync failed",
    });
  }

  checks.push({
    name: "config.draft",
    ok: Boolean(process.env.DRAFT_SECRET),
    detail: process.env.DRAFT_SECRET
      ? "draft preview enabled"
      : "DRAFT_SECRET not set — /api/draft disabled",
    optional: true,
  });

  checks.push({
    name: "routes.revalidate",
    ok: Boolean(process.env.REVALIDATE_SECRET),
    detail: process.env.REVALIDATE_SECRET
      ? "secret configured"
      : "REVALIDATE_SECRET not set — endpoint disabled",
    optional: true,
  });

  checks.push({
    name: "config.site_url",
    ok: true,
    detail: SITE_URL,
  });

  const ok = checks.every((check) => check.ok || check.optional);

  return NextResponse.json(
    {
      ok,
      service: "avante-esports",
      runtime: process.env.NEXT_RUNTIME ?? "nodejs",
      commit:
        process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
        process.env.GIT_COMMIT?.slice(0, 7) ??
        "local",
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
      now: new Date().toISOString(),
      content,
      checks,
    },
    {
      status: ok ? 200 : 503,
      headers: {
        "cache-control": "no-store, max-age=0",
        "x-robots-tag": "noindex",
      },
    },
  );
}

export function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: { "cache-control": "no-store, max-age=0", "x-robots-tag": "noindex" },
  });
}
