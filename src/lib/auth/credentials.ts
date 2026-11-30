/**
 * Password handling for email accounts.
 *
 * scrypt from `node:crypto` — deliberately no dependency, and the parameters
 * are encoded into the stored string so they can be raised later without
 * invalidating existing passwords.
 */

import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

interface ScryptParams {
  N: number;
  r: number;
  p: number;
  maxmem: number;
}

const CURRENT: ScryptParams = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };

function derive(
  password: string,
  salt: Buffer,
  keyLength: number,
  params: ScryptParams,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, params, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

/** A password is normalised the same way when it is set and when it is checked. */
function normalisePassword(password: string): string {
  return password.normalize("NFKC");
}

export function normaliseEmail(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const email = value.trim().toLowerCase();
  return email.length > 0 && email.length <= 254 ? email : undefined;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/** Returns the problem with a proposed password, or undefined when it is fine. */
export function passwordProblem(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) return "Choose a password.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (value.length > 200) return "That password is too long.";
  return undefined;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = await derive(normalisePassword(password), salt, KEY_LENGTH, CURRENT);
  return [
    "scrypt",
    CURRENT.N,
    CURRENT.r,
    CURRENT.p,
    salt.toString("hex"),
    derived.toString("hex"),
  ].join("$");
}

/**
 * Constant-time check against a stored hash.
 *
 * A malformed or missing hash is a failed check, never a throw: a corrupt store
 * must not turn into a 500 that tells the caller the address exists.
 */
export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  if (!stored) return false;

  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4] ?? "", "hex");
  const expected = Buffer.from(parts[5] ?? "", "hex");

  if (!Number.isInteger(N) || N < 1024 || N > 1 << 20) return false;
  if (!Number.isInteger(r) || r < 1 || r > 32) return false;
  if (!Number.isInteger(p) || p < 1 || p > 16) return false;
  if (salt.length < 8 || expected.length < 16) return false;

  try {
    const derived = await derive(normalisePassword(password), salt, expected.length, {
      N,
      r,
      p,
      maxmem: CURRENT.maxmem,
    });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** A readable display name for an address that arrived without one. */
export function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "Reader";
  const spaced = local.replace(/[._-]+/g, " ").replace(/\s+/g, " ").trim();
  const titled = spaced.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  return (titled || "Reader").slice(0, 60);
}
