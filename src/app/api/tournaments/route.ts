import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getLiveBoard, getTitles, getTournamentList } from "@/lib/content";
import { boardEtag, hasEtag } from "@/lib/etag";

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

  // Same board, same tag: a poller revalidates instead of re-downloading rows.
  const etag = boardEtag("tournaments", board.generatedAt, title, status);
  const headers = {
    ETag: etag,
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
  };

  if (hasEtag(request.headers, etag)) {
    return new Response(null, { status: 304, headers });
  }

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      count: tournaments.length,
      tournaments,
    },
    { headers },
  );
}
