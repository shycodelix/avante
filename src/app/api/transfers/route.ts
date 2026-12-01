import { NextResponse } from "next/server";

import { allowedValue } from "@/lib/site";
import { getTitles, getTransferCounts, getTransfers } from "@/lib/content";

/**
 * `GET /api/transfers?title=league-of-legends&status=report&team=Avante`
 *
 * No transfer provider is connected, so the content boundary currently returns
 * an empty list rather than editorial placeholder entries.
 */
export const revalidate = 300;

const STATUSES = ["confirmed", "verbal", "report", "rumour", "free-agent"] as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = allowedValue(
    searchParams.get("title") ?? undefined,
    getTitles().map((entry) => entry.id),
  );
  const status = allowedValue(searchParams.get("status") ?? undefined, STATUSES);
  const team = searchParams.get("team") ?? undefined;
  const q = searchParams.get("q") ?? "";

  const [moves, counts] = await Promise.all([
    getTransfers({
      titleId: title ?? "all",
      status: status ?? "all",
      team: team ?? "all",
      q,
    }),
    getTransferCounts(),
  ]);

  return NextResponse.json(
    {
      count: moves.length,
      counts,
      transfers: moves,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
      },
    },
  );
}
