import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getOpenDotaStats, getTitles } from "@/lib/content";

/** `GET /api/stats?title=dota-2` */
export const revalidate = 600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const openDota =
    title === undefined || title === "dota-2" ? await getOpenDotaStats() : null;

  return NextResponse.json(
    { teams: [], players: [], openDota },
    {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      },
    },
  );
}
