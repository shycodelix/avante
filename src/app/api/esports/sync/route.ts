import { NextResponse } from "next/server";

import { refreshLiveBoard } from "@/lib/esports";
import { refreshOpenDotaStats } from "@/lib/esports/providers/opendota-stats";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Authenticated cron target: GET /api/esports/sync with Authorization: Bearer <CRON_SECRET>. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Both reads are forced: a sync that served the previous cache window would
  // report an old timestamp and change nothing.
  const [board, stats] = await Promise.all([refreshLiveBoard(), refreshOpenDotaStats()]);
  return NextResponse.json(
    {
      refreshedAt: board.generatedAt,
      matches: board.live.length + board.upcoming.length + board.results.length,
      tournaments: board.tournaments.length,
      statsUpdatedAt: stats.updatedAt || null,
      providers: board.health,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
