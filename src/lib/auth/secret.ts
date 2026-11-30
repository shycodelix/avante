/**
 * The session signing secret.
 *
 * `AUTH_SECRET` is what a deployment is meant to set. When it is absent a
 * secret is generated once and kept beside the profile store, so email accounts
 * work on a fresh deployment with nothing configured — the alternative was a
 * sign-in that answers 503 until someone finds the environment panel.
 *
 * The generated file lives on the container's filesystem. It survives requests,
 * but a redeploy that replaces that filesystem issues a new secret and signs
 * everyone out, and two instances would each generate their own. Set
 * `AUTH_SECRET` as soon as sessions have to outlive either.
 */

import { randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

const STORE_DIR = process.env.AUTH_STORE_PATH?.trim() || path.join(process.cwd(), ".data");
const SECRET_FILE = path.join(STORE_DIR, "auth-secret");

/** Where the secret in use came from, for `/status` and `/api/health`. */
export type SecretSource = "environment" | "file" | "memory";

interface SecretSlot {
  secret: string;
  source: SecretSource;
}

/**
 * Kept on `globalThis` rather than in a module binding: Next bundles every route
 * and server component separately, so a module-level cache would let two of them
 * hold different secrets — and a session signed by one would not verify in the
 * other.
 */
const scope = globalThis as unknown as { __avanteSessionSecret?: SecretSlot };

function fromFile(): string | undefined {
  try {
    const value = readFileSync(SECRET_FILE, "utf8").trim();
    // A truncated or hand-edited file must not become a weak secret.
    return value.length >= 32 ? value : undefined;
  } catch {
    return undefined;
  }
}

function toFile(secret: string): boolean {
  try {
    mkdirSync(STORE_DIR, { recursive: true });
    const temp = `${SECRET_FILE}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    writeFileSync(temp, secret, { encoding: "utf8", mode: 0o600 });
    renameSync(temp, SECRET_FILE);
    chmodSync(SECRET_FILE, 0o600);
    return true;
  } catch {
    // A read-only filesystem: the secret still works, for as long as the
    // process lives, and `/status` says so.
    return false;
  }
}

/**
 * The secret to sign with, resolved once per process.
 *
 * Synchronous on purpose: `authEnabled()` is called from render code that cannot
 * await, and this touches a few dozen bytes at most once. Being synchronous is
 * also what keeps two bundles from generating competing secrets at the same
 * moment — the whole read, generate and write happens in one turn.
 */
export function resolveSecret(): SecretSlot {
  if (scope.__avanteSessionSecret) return scope.__avanteSessionSecret;

  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) {
    scope.__avanteSessionSecret = { secret: configured, source: "environment" };
    return scope.__avanteSessionSecret;
  }

  const stored = fromFile();
  if (stored) {
    scope.__avanteSessionSecret = { secret: stored, source: "file" };
    return scope.__avanteSessionSecret;
  }

  const generated = randomBytes(32).toString("base64url");
  scope.__avanteSessionSecret = {
    secret: generated,
    source: toFile(generated) ? "file" : "memory",
  };
  return scope.__avanteSessionSecret;
}

export function sessionSecret(): string {
  return resolveSecret().secret;
}

export function secretSource(): SecretSource {
  return resolveSecret().source;
}
