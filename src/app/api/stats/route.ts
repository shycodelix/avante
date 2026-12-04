import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getLiveBoard, getOpenDotaStats, getTitles } from "@/lib/content";
import { boardEtag, hasEtag } from "@/lib/etag";

/** `GET /api/stats?title=dota-2` */
export const revalidate = 1800;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const [openDota, board] = await Promise.all([
    title === undefined || title === "dota-2" ? getOpenDotaStats() : Promise.resolve(null),
    getLiveBoard(),
  ]);
  const teamRecords = board.teamRecords.filter(
    (record) => !title || record.titleId === title,
  );

  // Same board, same tag: a poller revalidates instead of re-downloading.
  const etag = boardEtag("stats", board.generatedAt, title);
  const headers = {
    ETag: etag,
    "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
  };

  if (hasEtag(request.headers, etag)) {
    return new Response(null, { status: 304, headers });
  }

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      teams: openDota?.teams ?? [],
      players: openDota?.players ?? [],
      teamRecords,
      openDota,
    },
    { headers },
  );
}
