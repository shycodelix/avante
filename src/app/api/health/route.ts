import { NextResponse } from "next/server";

import { getLiveBoard } from "@/lib/content";
import { cacheSnapshot } from "@/lib/esports/cache";
import { esportsConfig } from "@/lib/esports/config";

/**
 * `GET /api/health` — what the data layer is doing right now.
 *
 * Names the providers that answered, says why the ones that did not failed, and
 * reports whether any connected provider returned usable data. Nothing here is
 * a secret: tokens are never read, only the switch that says one is present.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const board = await getLiveBoard();
  const health = board.health;

  return NextResponse.json(
    {
      live: esportsConfig.live,
      degraded: board.degraded,
      providers: health,
      cache: cacheSnapshot(),
      checkedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    },
  );
}
