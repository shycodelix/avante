import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getLiveBoard, getTitles } from "@/lib/content";

/** `GET /api/matches?title=valorant&status=live` */
export const revalidate = 60;

const STATUSES = ["live", "upcoming", "completed"] as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const status = allowedValue(searchParams.get("status") ?? undefined, STATUSES);

  const board = await getLiveBoard();
  const matches = [...board.live, ...board.upcoming, ...board.results].filter(
    (match) =>
      (!title || match.titleId === title) && (!status || match.status === status),
  );

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      count: matches.length,
      matches,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=240",
      },
    },
  );
}
