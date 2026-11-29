import { NextResponse } from "next/server";

import { getProviderHealth } from "@/lib/content";
import { cacheSnapshot } from "@/lib/esports/cache";
import { esportsConfig } from "@/lib/esports/config";

/**
 * `GET /api/health` — what the data layer is doing right now.
 *
 * Names the providers that answered, says why the ones that did not failed, and
 * reports whether the board is running on the curated fallback. Nothing here is
 * a secret: tokens are never read, only the switch that says one is present.
 */
export const revalidate = 60;

export async function GET() {
  const health = await getProviderHealth();

  return NextResponse.json(
    {
      live: esportsConfig.live,
      degraded: health.every((entry) => entry.id === "seed" || !entry.ok),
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
