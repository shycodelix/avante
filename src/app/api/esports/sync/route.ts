import { NextResponse } from "next/server";

import { refreshLiveBoard } from "@/lib/esports";
import { refreshOpenDotaStats } from "@/lib/esports/providers/opendota-stats";
import { refreshPandaScoreTournamentStandings } from "@/lib/esports/providers/pandascore-standings";
import { refreshTeamProfiles } from "@/lib/esports/web-extractors";
import { tickerPayload } from "@/lib/board-payload";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Authenticated cron target: GET /api/esports/sync with Authorization: Bearer <CRON_SECRET>. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Every read is forced: a sync that served the previous cache window would
  // report an old timestamp and change nothing. The team extractors are direct
  // page reads, so one blocked host must not fail the whole sync.
  const [board, stats, teams] = await Promise.all([
    refreshLiveBoard(),
    refreshOpenDotaStats(),
    refreshTeamProfiles().catch(() => undefined),
  ]);
  const standings = await refreshPandaScoreTournamentStandings(board.tournaments);
  // `matches` counts the whole board; `ticker` counts only what the strip under
  // the header would show, live rows plus the capped upcoming ones, so the
  // scheduled run can compare against the ticker endpoint itself.
  const ticker = tickerPayload(board);

  const teamSources = teams?.health ?? [];
  const issues = [
    ...board.health
      .filter((provider) => provider.configured && !provider.ok)
      .map((provider) => ({
        source: provider.id,
        message: provider.note ?? "configured provider did not return a healthy read",
      })),
    ...teamSources
      .filter((source) => !source.ok || source.rows === 0)
      .map((source) => ({
        source: `${source.source}: ${source.url}`,
        message: source.note ?? "source returned zero roster rows",
      })),
    ...(teams ? [] : [{ source: "team-extractors", message: "team profile sync failed" }]),
    // Disabled providers return an explanatory note without a read timestamp; do
    // not page the operator for an intentional `ESPORTS_LIVE=0` configuration.
    ...(stats.note && stats.updatedAt
      ? [{ source: "opendota-stats", message: stats.note }]
      : []),
    ...standings.issues.map((message) => ({ source: "pandascore-standings", message })),
  ];

  return NextResponse.json(
    {
      ok: issues.length === 0,
      issues,
      refreshedAt: board.generatedAt,
      matches: board.live.length + board.upcoming.length + board.results.length,
      ticker: ticker.live.length + ticker.upcoming.length,
      tournaments: board.tournaments.length,
      tournamentStandings: standings.tables.length,
      standingsUpdatedAt: standings.fetchedAt ?? null,
      statsUpdatedAt: stats.updatedAt || null,
      teamProfiles: teams?.profiles.length ?? 0,
      teamSources,
      providers: board.health,
    },
    {
      status: issues.length === 0 ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
