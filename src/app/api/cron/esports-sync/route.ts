import type { NextRequest } from "next/server";

import { noStore, runEsportsSync, secretMatches } from "@/lib/esports/refresh";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Scheduled aggregation.
 *
 * Vercel cron requests carry `Authorization: Bearer $CRON_SECRET` once that env
 * var exists. Without a secret the route refuses, so a fork cannot be made to
 * hammer the upstream providers through an unauthenticated URL.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return noStore(
      {
        ok: false,
        error: "cron disabled",
        hint: "Set CRON_SECRET to enable /api/cron/esports-sync.",
      },
      503,
    );
  }

  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    request.nextUrl.searchParams.get("secret");

  if (!secretMatches(provided, secret)) {
    return noStore({ ok: false, error: "unauthorised" }, 401);
  }

  const summary = await runEsportsSync();
  return noStore({ ...summary, cron: true }, summary.ok ? 200 : 502);
}
