/**
 * Runtime guards for everything that crosses an external boundary.
 *
 * TypeScript stops at the compile step; a CMS response, a webhook body or a
 * cached payload is still untyped JSON at runtime. These guards are the single
 * place that decides whether an unknown value is safe to render, so a malformed
 * record is dropped instead of crashing a page during a build.
 */

export type UnknownRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** A date that `Date.parse` accepts. Guards against "not-a-date" strings. */
export function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

const ARTICLE_CATEGORIES = [
  "news",
  "leaks",
  "interviews",
  "features",
  "guides",
  "gaming-tech",
] as const;

const ARTICLE_BLOCK_SHAPE = {
  heading: "string",
  paragraphs: "string[]",
} as const;

export interface ValidationIssue {
  index: number;
  reason: string;
}

export interface ValidationResult<T> {
  ok: T[];
  rejected: ValidationIssue[];
}

/**
 * A story payload is valid when every field the template reads is present and
 * of the right type. Optional fields are validated only if they appear, so a
 * CMS can omit `image` without invalidating the record.
 */
export function isArticle(value: unknown): boolean {
  if (!isRecord(value)) return false;

  if (!isNonEmptyString(value.id)) return false;
  if (!isNonEmptyString(value.slug)) return false;
  if (!isNonEmptyString(value.title)) return false;
  if (!isNonEmptyString(value.dek)) return false;
  if (!isOneOf(value.category, ARTICLE_CATEGORIES)) return false;
  if (!isStringArray(value.titleIds)) return false;
  if (!isStringArray(value.tags)) return false;
  if (!isIsoDate(value.publishedAt)) return false;
  if (typeof value.readMinutes !== "number" || value.readMinutes <= 0) return false;

  if (!isRecord(value.author)) return false;
  if (!isNonEmptyString(value.author.name)) return false;
  if (!isNonEmptyString(value.author.role)) return false;

  if (value.image !== undefined && typeof value.image !== "string") return false;
  if (value.imageAlt !== undefined && typeof value.imageAlt !== "string") return false;
  if (value.sourcing !== undefined) {
    if (!isOneOf(value.sourcing, ["confirmed", "sources", "rumour"] as const)) {
      return false;
    }
  }

  if (!Array.isArray(value.blocks)) return false;
  return value.blocks.every((block) => {
    if (!isRecord(block)) return false;
    if (block.heading !== undefined && typeof block.heading !== "string") return false;
    if (!isStringArray(block.paragraphs)) return false;
    if (block.quote !== undefined) {
      if (!isRecord(block.quote)) return false;
      if (!isNonEmptyString(block.quote.text)) return false;
      if (!isNonEmptyString(block.quote.attribution)) return false;
    }
    return true;
  });
}

/**
 * Filters an unknown payload down to the stories that are safe to render.
 * Rejections are reported rather than thrown: one bad record must not blank the
 * newsroom, and the reason is useful in `/api/health` and the build log.
 */
export function validateArticleList(value: unknown): ValidationResult<unknown> {
  const list = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.articles)
      ? value.articles
      : null;

  if (!list) {
    return { ok: [], rejected: [{ index: -1, reason: "payload is not an array" }] };
  }

  const ok: unknown[] = [];
  const rejected: ValidationIssue[] = [];

  list.forEach((entry, index) => {
    if (isArticle(entry)) ok.push(entry);
    else rejected.push({ index, reason: "failed article guard" });
  });

  return { ok, rejected };
}

/** Shape check for the point-in-time snapshot headers written by `http.ts`. */
export function isSnapshotEnvelope(value: unknown): value is UnknownRecord {
  return (
    isRecord(value) &&
    isIsoDate(value.fetchedAt) &&
    typeof value.source === "string" &&
    "data" in value
  );
}

export { ARTICLE_BLOCK_SHAPE, ARTICLE_CATEGORIES };
