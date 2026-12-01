import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getLiveBoard, getOpenDotaStats, getTitles } from "@/lib/content";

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

  return NextResponse.json(
    {
      teams: openDota?.teams ?? [],
      players: openDota?.players ?? [],
      teamRecords,
      openDota,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      },
    },
  );
}
