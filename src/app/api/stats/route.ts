import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getOpenDotaStats, getPlayerStats, getTeamStats, getTitles } from "@/lib/content";

/** `GET /api/stats?title=cs2&team=avante-cs` */
export const revalidate = 600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const team = searchParams.get("team") ?? "all";
  const q = searchParams.get("q") ?? "";

  const [teams, players, openDota] = await Promise.all([
    getTeamStats({ titleId: title ?? "all", teamId: team, q }),
    getPlayerStats({ titleId: title ?? "all", teamId: team, q }),
    title === undefined || title === "dota-2" ? getOpenDotaStats() : Promise.resolve(null),
  ]);

  return NextResponse.json(
    { teams, players, openDota },
    {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      },
    },
  );
}
