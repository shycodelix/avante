import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getLiveBoard, getTitles, getTournamentList } from "@/lib/content";

/** `GET /api/tournaments?title=mobile-legends&status=upcoming` */
export const revalidate = 300;

const STATUSES = ["active", "upcoming", "completed"] as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const status = allowedValue(searchParams.get("status") ?? undefined, STATUSES);

  const [tournaments, board] = await Promise.all([
    getTournamentList({ titleId: title ?? "all", status: status ?? "all" }),
    getLiveBoard(),
  ]);

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      count: tournaments.length,
      tournaments,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    },
  );
}
