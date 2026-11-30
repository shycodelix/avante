import { NextResponse } from "next/server";

import { AUTH_COOKIES } from "@/lib/auth/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** `POST /api/auth/signout` — clears the session cookie. */
export async function POST() {
  const response = NextResponse.json(
    { authenticated: false },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.delete(AUTH_COOKIES.session);
  return response;
}
