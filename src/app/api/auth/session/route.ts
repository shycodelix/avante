import { NextResponse } from "next/server";

import { providerAvailability } from "@/lib/auth/config";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * `GET /api/auth/session`
 *
 * The header and the bookmark control read their state from here instead of a
 * cookie on the server, which keeps every editorial route statically cacheable.
 */
export async function GET() {
  const user = await getSessionUser();

  return NextResponse.json(
    {
      authenticated: Boolean(user),
      user: user ?? null,
      providers: providerAvailability(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
