import { NextResponse } from "next/server";

import { authMethods, missingProviderConfig, sessionSecretSource } from "@/lib/auth/config";
import { accountStoreHealth } from "@/lib/auth/store";
import { getLiveBoard } from "@/lib/content";
import { cacheSnapshot } from "@/lib/esports/cache";
import { esportsConfig } from "@/lib/esports/config";
import { revalidateConfigured } from "@/lib/revalidate";
import { wordpressEnabled } from "@/lib/wordpress/config";

/**
 * `GET /api/health` — what the data layer is doing right now, and what is not
 * switched on yet.
 *
 * Names the providers that answered, says why the ones that did not failed, and
 * reports which credentials are present. No secret is ever read here: only the
 * switch that says one exists.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const [board, store] = await Promise.all([getLiveBoard(), accountStoreHealth()]);

  const setup = {
    competition: {
      live: esportsConfig.live,
      pandascore: esportsConfig.pandascore.token ? "configured" : "missing",
      pandascoreTokenSource: process.env.PANDASCORE_TOKEN?.trim()
        ? "PANDASCORE_TOKEN"
        : process.env.PandaScore?.trim()
          ? "PandaScore"
          : null,
      liquipedia: esportsConfig.liquipedia.key ? "configured" : "missing",
      vlr: esportsConfig.vlr.baseUrl ? "configured" : "missing",
    },
    accounts: {
      methods: authMethods(),
      secret: sessionSecretSource(),
      missing: {
        google: missingProviderConfig("google"),
        apple: missingProviderConfig("apple"),
      },
      store: { backend: store.backend, persistent: store.persistent, profiles: store.users },
    },
    cms: { wordpress: wordpressEnabled() },
    sync: {
      cronSecret: Boolean(process.env.CRON_SECRET?.trim()),
      // `POST /api/revalidate` answers 503 until one of the two secrets exists.
      revalidate: revalidateConfigured(),
    },
  };

  return NextResponse.json(
    {
      live: esportsConfig.live,
      degraded: board.degraded,
      providers: board.health,
      counts: {
        live: board.live.length,
        upcoming: board.upcoming.length,
        results: board.results.length,
        tournaments: board.tournaments.length,
        teamRecords: board.teamRecords.length,
      },
      setup,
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
