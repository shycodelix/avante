import { NextResponse, type NextRequest } from "next/server";

import { AUTH_COOKIES, OAUTH_STATE_SECONDS, isProviderConfigured } from "@/lib/auth/config";
import { OAuthError, beginAuthorization, resolveOrigin, safeNext } from "@/lib/auth/oauth";
import type { AuthProvider } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PROVIDERS: AuthProvider[] = ["google", "apple"];

function asProvider(value: string): AuthProvider | undefined {
  return PROVIDERS.includes(value as AuthProvider) ? (value as AuthProvider) : undefined;
}

/**
 * `GET /api/auth/signin/:provider?next=/news/...`
 *
 * Redirects to the provider with PKCE, and parks the verifier in a short-lived
 * httpOnly cookie so the callback can complete the exchange.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider: raw } = await context.params;
  const provider = asProvider(raw);
  if (!provider) {
    return NextResponse.json({ error: "Unknown sign-in provider" }, { status: 404 });
  }
  if (!isProviderConfigured(provider)) {
    return NextResponse.json(
      {
        error: `${provider} sign-in is not configured`,
        hint: "Set the credentials listed in .env.example, then redeploy.",
      },
      { status: 503 },
    );
  }

  const origin = resolveOrigin(request);
  let authorization: { url: string; stateCookie: string };
  try {
    authorization = beginAuthorization(provider, {
      origin,
      next: safeNext(request.nextUrl.searchParams.get("next")),
    });
  } catch (error) {
    const message = error instanceof OAuthError ? error.message : "Sign-in could not start";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  const response = NextResponse.redirect(authorization.url);
  const secure = origin.startsWith("https://");
  response.cookies.set(AUTH_COOKIES.oauth, authorization.stateCookie, {
    httpOnly: true,
    // Apple answers with a cross-site form POST (`response_mode=form_post`),
    // and a Lax cookie is not sent on one. The state cookie therefore has to be
    // SameSite=None wherever the site is served over https.
    sameSite: secure ? "none" : "lax",
    secure,
    path: "/",
    maxAge: OAUTH_STATE_SECONDS,
  });
  return response;
}
