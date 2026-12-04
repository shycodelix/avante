/**
 * OAuth 2.0 / OpenID Connect for Google and Apple.
 *
 * Written directly against the providers instead of a framework: the flow is an
 * authorisation-code exchange with PKCE, which is a redirect, one form POST and
 * one JSON read. Keeping it here means no auth package in the lockfile, and the
 * session layer can stay a signed cookie (see `session.ts`).
 *
 * Two provider quirks are handled explicitly:
 * - Apple only returns the reader's name on the very first authorisation, in a
 *   `user` form field, and requires `response_mode=form_post` to ask for a scope.
 * - Apple's client secret is a short-lived ES256 JWT, signed here from the .p8
 *   key unless a pre-generated `APPLE_SECRET` is supplied.
 */

import { createHash, randomBytes, sign as signPayload, timingSafeEqual } from "node:crypto";

import type { AuthProvider } from "@/lib/types";

import { requestOrigin } from "@/lib/site";

import { applePrivateKey, authConfig, isProviderConfigured } from "./config";

const OAUTH_TIMEOUT_MS = 10_000;

export class OAuthError extends Error {
  readonly code: string;

  constructor(message: string, code = "oauth_failed") {
    super(message);
    this.name = "OAuthError";
    this.code = code;
  }
}

export interface OAuthProfile {
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

/**
 * The origin OAuth redirect URIs are built from.
 *
 * A configured `AUTH_URL` wins: behind a proxy the request host is often the
 * internal one, and the redirect URI must match what is registered with the
 * provider byte for byte.
 */
export function originFromHeaders(headers: { get(name: string): string | null }): string {
  const configured = process.env.AUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return requestOrigin(headers);
}

export function resolveOrigin(request: Request): string {
  return originFromHeaders(request.headers);
}

export function redirectOrigin(request: Request): string {
  return requestOrigin(request.headers);
}

/** Only same-site paths are accepted as a post-login destination. */
export function safeNext(value: string | null | undefined, fallback = "/account"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

// ── State cookie ───────────────────────────────────────────────────────────

interface OAuthState {
  provider: AuthProvider;
  state: string;
  verifier: string;
  redirectUri: string;
  next: string;
  exp: number;
}

function encodeState(value: OAuthState): string {
  return base64url(JSON.stringify(value));
}

function decodeState(raw: string): OAuthState | undefined {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"),
    ) as Partial<OAuthState>;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.verifier !== "string" ||
      typeof parsed.redirectUri !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp * 1000 <= Date.now()
    ) {
      return undefined;
    }
    return {
      provider: parsed.provider === "apple" ? "apple" : "google",
      state: parsed.state,
      verifier: parsed.verifier,
      redirectUri: parsed.redirectUri,
      next: safeNext(parsed.next),
      exp: parsed.exp,
    };
  } catch {
    return undefined;
  }
}

/** Constant-time comparison, so the state cannot be probed byte by byte. */
function statesMatch(given: string, expected: string): boolean {
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

// ── Authorisation ──────────────────────────────────────────────────────────

export interface BeginResult {
  url: string;
  stateCookie: string;
}

export function beginAuthorization(
  provider: AuthProvider,
  input: { origin: string; next?: string | null },
): BeginResult {
  if (!isProviderConfigured(provider)) {
    throw new OAuthError(`${provider} sign-in is not configured`, "not_configured");
  }

  const redirectUri = `${input.origin}/api/auth/callback/${provider}`;
  const state = base64url(randomBytes(16));
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());

  const params = new URLSearchParams({
    client_id: provider === "google" ? authConfig.google.clientId! : authConfig.apple.clientId!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: provider === "google" ? authConfig.google.scope : authConfig.apple.scope,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  if (provider === "google") {
    params.set("access_type", "online");
    params.set("prompt", "select_account");
  } else {
    // Apple needs a form POST to return a scope-bearing authorisation.
    params.set("response_mode", "form_post");
  }

  const authorizeUrl =
    provider === "google" ? authConfig.google.authorizeUrl : authConfig.apple.authorizeUrl;

  return {
    url: `${authorizeUrl}?${params.toString()}`,
    stateCookie: encodeState({
      provider,
      state,
      verifier,
      redirectUri,
      next: safeNext(input.next),
      exp: Math.floor(Date.now() / 1000) + 600,
    }),
  };
}

// ── Token exchange ─────────────────────────────────────────────────────────

function appleClientSecret(): string {
  const apple = authConfig.apple;
  if (apple.clientSecret) return apple.clientSecret;

  const privateKey = applePrivateKey();
  if (!apple.clientId || !apple.teamId || !apple.keyId || !privateKey) {
    throw new OAuthError("Apple sign-in is not configured", "not_configured");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "ES256", kid: apple.keyId }));
  const claims = base64url(
    JSON.stringify({
      iss: apple.teamId,
      iat: now,
      exp: now + 60 * 60 * 24 * 30,
      aud: apple.issuer,
      sub: apple.clientId,
    }),
  );
  const signingInput = `${header}.${claims}`;

  let signature: Buffer;
  try {
    signature = signPayload("sha256", Buffer.from(signingInput), {
      key: privateKey,
      format: "pem",
      type: "pkcs8",
      dsaEncoding: "ieee-p1363",
    });
  } catch {
    throw new OAuthError("APPLE_PRIVATE_KEY could not be read as a PKCS#8 PEM key", "bad_key");
  }

  return `${signingInput}.${base64url(signature)}`;
}

async function postForm(url: string, body: Record<string, string>): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams(body).toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(OAUTH_TIMEOUT_MS),
  });
  const text = await response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }

  if (!response.ok) {
    const record = (parsed ?? {}) as Record<string, unknown>;
    const detail =
      typeof record.error_description === "string"
        ? record.error_description
        : typeof record.error === "string"
          ? record.error
          : `HTTP ${response.status}`;
    throw new OAuthError(`Token exchange failed: ${detail}`, "token_exchange_failed");
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new OAuthError("Token endpoint returned a non-JSON body", "token_exchange_failed");
  }
  return parsed as Record<string, unknown>;
}

function decodeIdToken(token: string): Record<string, unknown> {
  const parts = token.split(".");
  if (parts.length < 2) throw new OAuthError("Malformed identity token", "bad_id_token");
  try {
    const json = Buffer.from(
      parts[1].replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    ).toString("utf8");
    const claims = JSON.parse(json);
    if (typeof claims !== "object" || claims === null) throw new Error("not an object");
    return claims as Record<string, unknown>;
  } catch {
    throw new OAuthError("Could not read the identity token", "bad_id_token");
  }
}

/**
 * Exchange the authorisation code and read the profile.
 *
 * The ID token arrives directly from the provider's token endpoint over TLS,
 * which is the case OIDC treats as already authenticated; issuer, audience and
 * expiry are still checked so a token minted for another app is refused.
 */
export async function finishAuthorization(
  provider: AuthProvider,
  input: { code: string; state: string; stateCookie?: string; appleUser?: string },
): Promise<OAuthProfile & { next: string }> {
  const stored = input.stateCookie ? decodeState(input.stateCookie) : undefined;
  if (!stored) throw new OAuthError("Sign-in session expired. Try again.", "state_missing");
  if (stored.provider !== provider) throw new OAuthError("Provider mismatch", "state_mismatch");
  if (!statesMatch(input.state, stored.state)) {
    throw new OAuthError("State mismatch", "state_mismatch");
  }

  if (provider === "google") {
    const tokens = await postForm(authConfig.google.tokenUrl, {
      grant_type: "authorization_code",
      code: input.code,
      client_id: authConfig.google.clientId!,
      client_secret: authConfig.google.clientSecret!,
      redirect_uri: stored.redirectUri,
      code_verifier: stored.verifier,
    });

    const accessToken = typeof tokens.access_token === "string" ? tokens.access_token : undefined;
    if (!accessToken) throw new OAuthError("Google returned no access token", "no_token");

    const response = await fetch(authConfig.google.userInfoUrl, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(OAUTH_TIMEOUT_MS),
    });
    if (!response.ok) throw new OAuthError("Google profile request failed", "profile_failed");

    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      throw new OAuthError("Google returned an invalid profile", "profile_failed");
    }
    const profile = payload as Record<string, unknown>;
    const sub = typeof profile.sub === "string" ? profile.sub : undefined;
    const email = typeof profile.email === "string" ? profile.email : undefined;
    if (!sub || !email) throw new OAuthError("Google returned no email address", "no_email");

    return {
      providerAccountId: sub,
      email,
      name:
        (typeof profile.name === "string" && profile.name) ||
        (typeof profile.given_name === "string" && profile.given_name) ||
        email.split("@")[0],
      avatarUrl: typeof profile.picture === "string" ? profile.picture : undefined,
      next: stored.next,
    };
  }

  const tokens = await postForm(authConfig.apple.tokenUrl, {
    grant_type: "authorization_code",
    code: input.code,
    client_id: authConfig.apple.clientId!,
    client_secret: appleClientSecret(),
    redirect_uri: stored.redirectUri,
    code_verifier: stored.verifier,
  });

  const idToken = typeof tokens.id_token === "string" ? tokens.id_token : undefined;
  if (!idToken) throw new OAuthError("Apple returned no identity token", "no_token");

  const claims = decodeIdToken(idToken);
  if (claims.iss !== authConfig.apple.issuer) {
    throw new OAuthError("Unexpected identity token issuer", "bad_issuer");
  }
  if (claims.aud !== authConfig.apple.clientId) {
    throw new OAuthError("Identity token was issued for another app", "bad_audience");
  }
  if (typeof claims.exp === "number" && claims.exp * 1000 <= Date.now()) {
    throw new OAuthError("Identity token has expired", "expired_token");
  }

  const sub = typeof claims.sub === "string" ? claims.sub : undefined;
  const email = typeof claims.email === "string" ? claims.email : undefined;
  if (!sub || !email) throw new OAuthError("Apple returned no email address", "no_email");

  let name: string | undefined;
  if (input.appleUser) {
    try {
      const parsed = JSON.parse(input.appleUser) as { name?: { firstName?: string; lastName?: string } };
      const joined = [parsed.name?.firstName, parsed.name?.lastName].filter(Boolean).join(" ");
      if (joined) name = joined;
    } catch {
      // The field is optional and only sent on first authorisation.
    }
  }

  return {
    providerAccountId: sub,
    email,
    name: name ?? email.split("@")[0],
    next: stored.next,
  };
}
