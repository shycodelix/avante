/**
 * Signed session cookies.
 *
 * The cookie carries only a user id and an expiry; everything else is read from
 * the store on demand. The value is HMAC-SHA256 signed with `AUTH_SECRET`, so a
 * reader cannot mint a session for someone else's id.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import type { SessionUser } from "@/lib/types";

import { AUTH_COOKIES, SESSION_DAYS, authConfig } from "./config";
import { getUser, toSessionUser } from "./store";

export interface SessionPayload {
  /** User id: `${provider}:${providerAccountId}`. */
  sub: string;
  iat: number;
  exp: number;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64url(value: string): Buffer {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

function signature(value: string, secret: string): string {
  return base64url(createHmac("sha256", secret).update(value).digest());
}

export function createSessionToken(userId: string): string | undefined {
  const secret = authConfig.secret;
  if (!secret) return undefined;

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: userId,
    iat: now,
    exp: now + SESSION_DAYS * 24 * 60 * 60,
  };
  const body = base64url(JSON.stringify(payload));
  return `${body}.${signature(body, secret)}`;
}

export function verifySessionToken(token: string): SessionPayload | undefined {
  const secret = authConfig.secret;
  if (!secret) return undefined;

  const [body, mac] = token.split(".");
  if (!body || !mac) return undefined;

  const expected = signature(body, secret);
  const given = Buffer.from(mac);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return undefined;

  try {
    const payload = JSON.parse(fromBase64url(body).toString("utf8")) as Partial<SessionPayload>;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") return undefined;
    if (payload.exp * 1000 <= Date.now()) return undefined;
    return { sub: payload.sub, iat: payload.iat ?? 0, exp: payload.exp };
  } catch {
    return undefined;
  }
}

export const sessionCookie = {
  name: AUTH_COOKIES.session,
  options(origin: string) {
    return {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    };
  },
};

/** Sign a reader in on any response that can carry a cookie. */
export function attachSession(response: NextResponse, userId: string, origin: string): NextResponse {
  const token = createSessionToken(userId);
  if (token) {
    response.cookies.set(sessionCookie.name, token, sessionCookie.options(origin));
  }
  return response;
}

/** The signed-in reader for the current request, if any. */
export async function getSessionUser(): Promise<SessionUser | undefined> {
  if (!authConfig.secret) return undefined;

  const jar = await cookies();
  const token = jar.get(AUTH_COOKIES.session)?.value;
  if (!token) return undefined;

  const payload = verifySessionToken(token);
  if (!payload) return undefined;

  const user = await getUser(payload.sub);
  return user ? toSessionUser(user) : undefined;
}
