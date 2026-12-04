/**
 * On-demand revalidation for operators.
 *
 * `POST /api/revalidate` refreshes chosen paths and cache tags without a
 * redeploy: a CMS webhook that is not WordPress, a deploy step, or an operator's
 * curl. The secret is `REVALIDATE_SECRET`, falling back to
 * `WORDPRESS_WEBHOOK_SECRET` so an install that already runs the WordPress hook
 * needs no second variable.
 *
 * This module holds no `next/cache` import on purpose: the route applies the
 * plan, and everything that decides *whether* and *what* to apply stays a pure
 * function with tests around it.
 */

import { timingSafeEqual } from "node:crypto";

/** A single request may refresh this many paths / tags. */
export const MAX_REVALIDATE_PATHS = 20;
export const MAX_REVALIDATE_TAGS = 20;

const MAX_PATH_LENGTH = 200;

/**
 * Same-site path, optionally with a query string.
 *
 * `//host` and anything carrying a scheme are refused: revalidation takes a
 * Next.js route path, and a value that looks like a URL is a typo or an attempt
 * to point the call somewhere else.
 */
const PATH_PATTERN = /^\/(?!\/)[A-Za-z0-9\-._~%/?#=&+:]*$/;

/** Cache tags as `next: { tags: [...] }` writes them. */
const TAG_PATTERN = /^[A-Za-z0-9:_-]{1,64}$/;

export function isValidRevalidatePath(value: string): boolean {
  return value.length <= MAX_PATH_LENGTH && PATH_PATTERN.test(value);
}

export function isValidRevalidateTag(value: string): boolean {
  return TAG_PATTERN.test(value);
}

/** The configured secret, or `undefined` when the route is switched off. */
export function revalidateSecret(): string | undefined {
  const secret =
    process.env.REVALIDATE_SECRET?.trim() || process.env.WORDPRESS_WEBHOOK_SECRET?.trim();
  return secret || undefined;
}

export function revalidateConfigured(): boolean {
  return revalidateSecret() !== undefined;
}

function sameSecret(given: string, secret: string): boolean {
  const left = Buffer.from(given, "utf8");
  const right = Buffer.from(secret, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Header, bearer token or `?token=`, compared in constant time.
 *
 * A deployment with no secret configured authorises nothing, so the route can
 * answer 503 instead of exposing a hook anyone could fire.
 */
export function revalidateAuthorised(
  headers: { get(name: string): string | null },
  params: { get(name: string): string | null },
): boolean {
  const secret = revalidateSecret();
  if (!secret) return false;

  const bearer = headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const candidates = [
    headers.get("x-revalidate-secret")?.trim(),
    bearer,
    params.get("token")?.trim(),
  ];

  return candidates.some(
    (given) => typeof given === "string" && given.length > 0 && sameSecret(given, secret),
  );
}

export type RevalidatePlan =
  | { ok: true; paths: string[]; tags: string[] }
  | { ok: false; error: string };

type Collected = { ok: true; values: string[] } | { ok: false; error: string };

function collect(
  raw: unknown,
  single: unknown,
  label: "path" | "tag",
  max: number,
): Collected {
  const values: unknown[] = [];

  if (raw !== undefined) {
    if (!Array.isArray(raw)) return { ok: false, error: `${label}s must be an array of strings` };
    values.push(...raw);
  }
  if (single !== undefined) values.push(single);

  const seen = new Set<string>();

  for (const value of values) {
    if (typeof value !== "string") {
      return { ok: false, error: `${label}s must be an array of strings` };
    }

    const trimmed = value.trim();
    if (!trimmed) return { ok: false, error: `${label}s must not be empty` };

    const valid = label === "path" ? isValidRevalidatePath(trimmed) : isValidRevalidateTag(trimmed);
    if (!valid) {
      return { ok: false, error: `Invalid ${label}: ${trimmed.slice(0, 80)}` };
    }

    seen.add(trimmed);
    if (seen.size > max) return { ok: false, error: `At most ${max} ${label}s per request` };
  }

  return { ok: true, values: Array.from(seen) };
}

/**
 * Read a request body into what the route should revalidate.
 *
 * `{ paths, tags }` is the documented shape; `path` and `tag` are accepted for a
 * one-line webhook. Anything else — a bare string, a nested object, a URL in
 * place of a path — is refused with the reason, so a misconfigured caller gets
 * an answer rather than a silent no-op.
 */
export function parseRevalidate(input: unknown): RevalidatePlan {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Body must be a JSON object with paths and/or tags" };
  }

  const body = input as Record<string, unknown>;

  const paths = collect(body.paths, body.path, "path", MAX_REVALIDATE_PATHS);
  if (!paths.ok) return paths;

  const tags = collect(body.tags, body.tag, "tag", MAX_REVALIDATE_TAGS);
  if (!tags.ok) return tags;

  if (paths.values.length === 0 && tags.values.length === 0) {
    return { ok: false, error: "Provide paths, tags, or both" };
  }

  return { ok: true, paths: paths.values, tags: tags.values };
}
