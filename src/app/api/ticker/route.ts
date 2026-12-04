import { NextResponse } from "next/server";

import { getLiveBoard } from "@/lib/content";

/**
 * The ticker feed.
 *
 * Deliberately small: eight live rows and eight upcoming, which is everything
 * the strip under the header can show. A client that polls this cannot make the
 * site expensive, and the response is served from the shared in-memory cache, so
 * a thousand readers still cost one upstream request per window.
 *
 * It stays a prerendered route with `revalidate`: reading the request would make
 * it dynamic for the sake of an entity tag the poller does not send yet.
 */
export const revalidate = 60;

export async function GET() {
  const board = await getLiveBoard();

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      live: board.live,
      upcoming: board.upcoming.slice(0, 8),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=240",
      },
    },
  );
}
