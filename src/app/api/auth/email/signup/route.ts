import { NextResponse, type NextRequest } from "next/server";

import { authEnabled } from "@/lib/auth/config";
import {
  hashPassword,
  isEmail,
  nameFromEmail,
  normaliseEmail,
  passwordProblem,
} from "@/lib/auth/credentials";
import { resolveOrigin } from "@/lib/auth/oauth";
import { attemptKeys, recordFailure, retryAfterSeconds } from "@/lib/auth/rate-limit";
import { attachSession } from "@/lib/auth/session";
import { createEmailUser, findUserByEmail, toSessionUser } from "@/lib/auth/store";
import { providerLabel } from "@/lib/account";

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
 * `POST /api/auth/email/signup` — create an account from an email and password.
 *
 * One address, one account: if the address is already registered, the route says
 * how it was registered instead of creating a second identity the reader cannot
 * reconcile.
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
  if (!email || !isEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const problem = passwordProblem(body.password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const keys = attemptKeys(request, email);
  const wait = retryAfterSeconds(keys);
  if (wait) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.` },
      { status: 429 },
    );
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    const method =
      existing.provider === "email"
        ? "your email and password"
        : providerLabel(existing.provider);
    recordFailure(keys);
    return NextResponse.json(
      { error: `That email already has an account. Sign in with ${method}.` },
      { status: 409 },
    );
  }

  const password = body.password as string;
  const name =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 60)
      : nameFromEmail(email);

  const user = await createEmailUser({
    email,
    name,
    passwordHash: await hashPassword(password),
  });

  const response = NextResponse.json(
    { user: toSessionUser(user) },
    { headers: { "Cache-Control": "no-store" } },
  );
  return attachSession(response, user.id, resolveOrigin(request));
}
