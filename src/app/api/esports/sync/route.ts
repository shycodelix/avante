import type { NextRequest } from "next/server";

import { noStore, runEsportsSync, secretMatches } from "@/lib/esports/refresh";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Manual aggregation refresh.
 *
 * Protected by `ESPORTS_SYNC_SECRET` (falling back to `REVALIDATE_SECRET`, which
 * the CMS webhook already uses). Refreshes the snapshot, writes every cache tier,
 * then flushes the `esports-data` tag and the pages that read it.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.ESPORTS_SYNC_SECRET ?? process.env.REVALIDATE_SECRET;

  if (!secret) {
    return noStore(
      {
        ok: false,
        error: "sync disabled",
        hint: "Set ESPORTS_SYNC_SECRET (or REVALIDATE_SECRET) to enable /api/esports/sync.",
      },
      503,
    );
  }

  const provided =
    request.headers.get("x-sync-secret") ??
    request.headers.get("x-revalidate-secret") ??
    (request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null);

  if (!secretMatches(provided, secret)) {
    return noStore({ ok: false, error: "unauthorised" }, 401);
  }

  const summary = await runEsportsSync();
  return noStore(summary, summary.ok ? 200 : 502);
}

export function GET() {
  return noStore({ ok: false, error: "method not allowed" }, 405);
}
