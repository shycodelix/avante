import { NextResponse } from "next/server";

import { refreshLiveBoard } from "@/lib/esports";
import { refreshOpenDotaStats } from "@/lib/esports/providers/opendota-stats";
import { refreshTeamProfiles } from "@/lib/esports/web-extractors";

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

  return NextResponse.json(
    {
      refreshedAt: board.generatedAt,
      matches: board.live.length + board.upcoming.length + board.results.length,
      tournaments: board.tournaments.length,
      statsUpdatedAt: stats.updatedAt || null,
      teamProfiles: teams?.profiles.length ?? 0,
      teamSources: teams?.health ?? [],
      providers: board.health,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
