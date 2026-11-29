import { NextResponse } from "next/server";

import { refreshLiveBoard } from "@/lib/esports";
import { getOpenDotaStats } from "@/lib/esports/providers/opendota-stats";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Authenticated cron target: GET /api/esports/sync with Authorization: Bearer <CRON_SECRET>. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [board, stats] = await Promise.all([refreshLiveBoard(), getOpenDotaStats()]);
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
