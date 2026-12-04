import { NextResponse, type NextRequest } from "next/server";

import { AUTH_COOKIES } from "@/lib/auth/config";
import { OAuthError, finishAuthorization, redirectOrigin, resolveOrigin } from "@/lib/auth/oauth";
import { createSessionToken, sessionCookie } from "@/lib/auth/session";
import { upsertUser } from "@/lib/auth/store";
import type { AuthProvider } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PROVIDERS: AuthProvider[] = ["google", "apple"];

function asProvider(value: string): AuthProvider | undefined {
  return PROVIDERS.includes(value as AuthProvider) ? (value as AuthProvider) : undefined;
}

function failure(request: NextRequest, code: string, message: string) {
  // The message belongs in the deployment's logs, not the redirect: the account
  // page's alert box must never print text an attacker can carry in the URL.
  console.warn("oauth-callback-failed", code, message.slice(0, 200));
  const url = new URL("/account", redirectOrigin(request));
  url.searchParams.set("error", code);
  const response = NextResponse.redirect(url);
  response.cookies.delete(AUTH_COOKIES.oauth);
  return response;
}

async function complete(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
  form?: URLSearchParams,
) {
  const { provider: raw } = await context.params;
  const provider = asProvider(raw);
  if (!provider) return failure(request, "unknown_provider", "Unknown sign-in provider");

  const code = form?.get("code") ?? request.nextUrl.searchParams.get("code");
  const state = form?.get("state") ?? request.nextUrl.searchParams.get("state");

  const providerError =
    form?.get("error") ?? request.nextUrl.searchParams.get("error");
  if (providerError) {
    return failure(request, "provider_error", `${provider} returned ${providerError}`);
  }
  if (!code || !state) {
    return failure(request, "missing_code", "The provider did not return an authorisation code");
  }

  try {
    const profile = await finishAuthorization(provider, {
      code,
      state,
      stateCookie: request.cookies.get(AUTH_COOKIES.oauth)?.value,
      appleUser: form?.get("user") ?? undefined,
    });

    const user = await upsertUser({
      provider,
      providerAccountId: profile.providerAccountId,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
    });

    const token = createSessionToken(user.id);
    if (!token) return failure(request, "not_configured", "Accounts are switched off");

    const origin = resolveOrigin(request);
    const response = NextResponse.redirect(new URL(profile.next, redirectOrigin(request)));
    response.cookies.set(sessionCookie.name, token, sessionCookie.options(origin));
    response.cookies.delete(AUTH_COOKIES.oauth);
    return response;
  } catch (error) {
    const code = error instanceof OAuthError ? error.code : "oauth_failed";
    const message = error instanceof Error ? error.message : "Sign-in failed";
    return failure(request, code, message);
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  return complete(request, context);
}

/** Apple answers with `response_mode=form_post`; the code arrives in the body. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const body = await request.text();
  return complete(request, context, new URLSearchParams(body));
}
