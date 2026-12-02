/**
 * Reader-account configuration.
 *
 * Auth is deliberately dependency-free: the OAuth authorisation-code flow, the
 * PKCE verifier and the signed session cookie are built on `node:crypto` and
 * `fetch`, so the install stays at zero runtime auth packages. Credentials are
 * read at call time, never at module load, so a deployment can add them without
 * a rebuild.
 */

import type { AuthMethods, AuthProvider } from "@/lib/types";

import { sessionSecret, secretSource, type SecretSource } from "./secret";

export const AUTH_COOKIES = {
  session: "avante_session",
  oauth: "avante_oauth",
} as const;

/** Session lifetime. Long, because this is a reading account, not a bank. */
export const SESSION_DAYS = 30;

/** How long the OAuth state cookie stays valid while the reader is at Apple/Google. */
export const OAUTH_STATE_SECONDS = 600;

function trimmed(value: string | undefined): string | undefined {
  const next = value?.trim();
  return next ? next : undefined;
}

/** First non-empty value, so common alternative variable names also work. */
function first(...values: (string | undefined)[]): string | undefined {
  for (const value of values) {
    const next = trimmed(value);
    if (next) return next;
  }
  return undefined;
}

/** `AUTH_ACCOUNTS=0` switches every method off without removing credentials. */
function accountsDisabled(): boolean {
  return process.env.AUTH_ACCOUNTS?.trim() === "0";
}

export const authConfig = {
  google: {
    clientId: first(process.env.GOOGLE_CLIENT_ID, process.env.AUTH_GOOGLE_ID),
    clientSecret: first(process.env.GOOGLE_CLIENT_SECRET, process.env.AUTH_GOOGLE_SECRET),
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
  },
  apple: {
    clientId: first(process.env.APPLE_ID, process.env.APPLE_CLIENT_ID, process.env.AUTH_APPLE_ID),
    /** A pre-generated client secret JWT, when one is supplied directly. */
    clientSecret: first(process.env.APPLE_SECRET, process.env.AUTH_APPLE_SECRET),
    teamId: trimmed(process.env.APPLE_TEAM_ID),
    keyId: trimmed(process.env.APPLE_KEY_ID),
    /** Contents of the .p8 file; `\n` escapes are normalised by `applePrivateKey()`. */
    privateKey: trimmed(process.env.APPLE_PRIVATE_KEY),
    authorizeUrl: "https://appleid.apple.com/auth/authorize",
    tokenUrl: "https://appleid.apple.com/auth/token",
    issuer: "https://appleid.apple.com",
    scope: "name email",
  },
} as const;

export function applePrivateKey(): string | undefined {
  return authConfig.apple.privateKey?.replace(/\\n/g, "\n");
}

/**
 * Apple is parked: the flow stays in the code but is never offered or configured
 * until `AUTH_APPLE=1` is set alongside its credentials. It needs a paid Apple
 * Developer account, so it should not sit in the interface as dead weight.
 */
export function appleEnabled(): boolean {
  return process.env.AUTH_APPLE?.trim() === "1";
}

export function isProviderConfigured(provider: AuthProvider): boolean {
  if (provider === "google") {
    return Boolean(authConfig.google.clientId && authConfig.google.clientSecret);
  }
  if (!appleEnabled()) return false;

  const apple = authConfig.apple;
  const secret =
    apple.clientSecret ??
    (apple.teamId && apple.keyId && applePrivateKey() ? "signable" : undefined);
  return Boolean(apple.clientId && secret);
}

/**
 * Whether accounts can work at all.
 *
 * A signing secret is what stops a session cookie being forged, so without one
 * sign-in is switched off rather than degraded. `AUTH_SECRET` is preferred, but
 * one is generated and kept beside the profile store when it is absent, so email
 * accounts work on a fresh deployment with nothing configured.
 */
export function authEnabled(): boolean {
  return !accountsDisabled() && Boolean(sessionSecret());
}

/** Where the signing secret came from: the environment, a file, or memory. */
export function sessionSecretSource(): SecretSource {
  return secretSource();
}

export function providerAvailability(): { google: boolean; apple: boolean } {
  return {
    google: authEnabled() && isProviderConfigured("google"),
    apple: authEnabled() && isProviderConfigured("apple"),
  };
}

/**
 * Every way a reader can sign in.
 *
 * Email is the built-in method and needs no third party; Google and Apple are
 * extras that switch themselves off until their credentials exist.
 */
export function authMethods(): AuthMethods {
  return { email: authEnabled(), ...providerAvailability() };
}

/**
 * The variables still missing before a provider can work.
 *
 * Empty means configured. Shown on `/status` and in `/api/health` so a
 * half-finished setup names the exact variable instead of just saying "off".
 */
export function missingProviderConfig(provider: AuthProvider): string[] {
  const missing: string[] = [];
  if (accountsDisabled()) missing.push("AUTH_ACCOUNTS");

  if (provider === "google") {
    if (!authConfig.google.clientId) missing.push("GOOGLE_CLIENT_ID");
    if (!authConfig.google.clientSecret) missing.push("GOOGLE_CLIENT_SECRET");
    return missing;
  }

  if (!authConfig.apple.clientId) missing.push("APPLE_ID");
  if (!authConfig.apple.clientSecret) {
    if (!authConfig.apple.teamId) missing.push("APPLE_TEAM_ID");
    if (!authConfig.apple.keyId) missing.push("APPLE_KEY_ID");
    if (!applePrivateKey()) missing.push("APPLE_PRIVATE_KEY");
  }
  return missing;
}
