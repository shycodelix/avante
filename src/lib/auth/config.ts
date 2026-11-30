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

export const authConfig = {
  secret: trimmed(process.env.AUTH_SECRET),
  google: {
    clientId: trimmed(process.env.GOOGLE_CLIENT_ID),
    clientSecret: trimmed(process.env.GOOGLE_CLIENT_SECRET),
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
  },
  apple: {
    clientId: trimmed(process.env.APPLE_ID),
    /** A pre-generated client secret JWT, when one is supplied directly. */
    clientSecret: trimmed(process.env.APPLE_SECRET),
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

export function isProviderConfigured(provider: AuthProvider): boolean {
  if (provider === "google") {
    return Boolean(authConfig.google.clientId && authConfig.google.clientSecret);
  }
  const apple = authConfig.apple;
  const secret =
    apple.clientSecret ??
    (apple.teamId && apple.keyId && applePrivateKey() ? "signable" : undefined);
  return Boolean(apple.clientId && secret);
}

/**
 * Whether accounts can work at all.
 *
 * Without a signing secret a session cookie could be forged, so sign-in is
 * switched off rather than degraded.
 */
export function authEnabled(): boolean {
  return Boolean(authConfig.secret);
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
 * Email is the built-in method and needs nothing but `AUTH_SECRET`; Google and
 * Apple are extras that switch themselves off until their credentials exist.
 */
export function authMethods(): AuthMethods {
  return { email: authEnabled(), ...providerAvailability() };
}
