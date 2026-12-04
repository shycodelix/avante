import { NextResponse } from "next/server";

import { getLiveBoard } from "@/lib/content";
import { boardEtag, hasEtag } from "@/lib/etag";

/**
 * The ticker feed.
 *
 * Deliberately small: eight live rows and eight upcoming, which is everything
 * the strip under the header can show. A client that polls this cannot make the
 * site expensive, and the response is served from the shared in-memory cache, so
 * a thousand readers still cost one upstream request per window.
 *
 * A poller that already holds the board sends its tag back and gets a 304, so a
 * window that has not moved costs no payload at all. Reading the request makes
 * the route dynamic; the `Cache-Control` header still lets the CDN answer for
 * anonymous readers inside the same window.
 */
export async function GET(request: Request) {
  const board = await getLiveBoard();
  const etag = boardEtag("ticker", board.generatedAt);

  const headers = {
    ETag: etag,
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=240",
  };

  if (hasEtag(request.headers, etag)) {
    return new Response(null, { status: 304, headers });
  }

  return NextResponse.json(
    {
      generatedAt: board.generatedAt,
      degraded: board.degraded,
      live: board.live,
      upcoming: board.upcoming.slice(0, 8),
    },
    { headers },
  );
}
