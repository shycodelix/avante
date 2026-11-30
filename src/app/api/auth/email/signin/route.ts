import { NextResponse, type NextRequest } from "next/server";

import { authEnabled } from "@/lib/auth/config";
import { hashPassword, normaliseEmail, verifyPassword } from "@/lib/auth/credentials";
import { resolveOrigin } from "@/lib/auth/oauth";
import {
  attemptKeys,
  clearFailures,
  recordFailure,
  retryAfterSeconds,
} from "@/lib/auth/rate-limit";
import { attachSession } from "@/lib/auth/session";
import { findLocalUserByEmail, toSessionUser } from "@/lib/auth/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function readJson(request: NextRequest): Promise<Record<string, unknown> | undefined> {
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null) return undefined;
    return parsed as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

/**
 * `POST /api/auth/email/signin` — email and password.
 *
 * Every failure answers the same way, and a missing account still pays for a
 * scrypt derivation, so the response neither confirms nor denies that an address
 * is registered.
 */
export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "Accounts are not switched on for this deployment." },
      { status: 503 },
    );
  }

  const body = await readJson(request);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const email = normaliseEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const keys = attemptKeys(request, email);
  const wait = retryAfterSeconds(keys);
  if (wait) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.` },
      { status: 429 },
    );
  }

  const user = await findLocalUserByEmail(email);

  if (!user) {
    // Same work, same answer: nothing here reveals whether the address exists.
    await hashPassword(password);
    recordFailure(keys);
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    recordFailure(keys);
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  clearFailures(keys);

  const response = NextResponse.json(
    { user: toSessionUser(user) },
    { headers: { "Cache-Control": "no-store" } },
  );
  return attachSession(response, user.id, resolveOrigin(request));
}
