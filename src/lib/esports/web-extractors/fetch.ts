/**
 * The one outbound path the direct extractors share.
 *
 * These are public community and editorial sites with no published quota for
 * data use, so every request carries an identifying User-Agent with a contact
 * address, waits at least 1.5s behind the previous one to the same host, and
 * gives up after six seconds. A page that answers 429 is left alone for the
 * period it asks for instead of being retried into the same wall. Every failure
 * comes back as `undefined`: the caller keeps whatever it already had.
 */

export const EXTRACT_USER_AGENT =
  "AvanteEsportsSite/1.0 (+https://avanteesports.vercel.app; avanteesports@gmail.com)";

const TIMEOUT_MS = 6_000;
const HOST_SPACING_MS = 1_500;
const nextCallAt = new Map<string, number>();

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "unknown";
  }
}

async function pace(url: string): Promise<void> {
  const host = hostOf(url);
  const wait = (nextCallAt.get(host) ?? 0) - Date.now();
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  nextCallAt.set(host, Date.now() + HOST_SPACING_MS);
}

async function request(
  url: string,
  accept: string,
  revalidate: number,
  extraHeaders: Record<string, string> = {},
): Promise<Response | undefined> {
  await pace(url);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": EXTRACT_USER_AGENT,
        Accept: accept,
        "Accept-Language": "en-US,en;q=0.9",
        ...extraHeaders,
      },
      next: { revalidate, tags: ["extractors:teams"] },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // "Too many requests" says how long to wait; honour it.
    if (response.status === 429) {
      const after = Number(response.headers.get("retry-after"));
      if (Number.isFinite(after) && after > 0) {
        nextCallAt.set(hostOf(url), Date.now() + after * 1_000);
      }
      return undefined;
    }

    if (!response.ok) return undefined;
    return response;
  } catch {
    return undefined;
  }
}

/** A page as text, or `undefined` when it could not be had. */
export async function fetchText(url: string, revalidate = 3_600): Promise<string | undefined> {
  const response = await request(url, "text/html,application/xhtml+xml", revalidate);
  if (!response) return undefined;
  try {
    return await response.text();
  } catch {
    return undefined;
  }
}

/** A JSON document, or `undefined`. Used for the MediaWiki action API. */
export async function fetchJsonDocument(
  url: string,
  revalidate = 3_600,
  extraHeaders: Record<string, string> = {},
): Promise<unknown | undefined> {
  const response = await request(url, "application/json", revalidate, extraHeaders);
  if (!response) return undefined;
  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

// ── Text helpers ───────────────────────────────────────────────────────────

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
};

export function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&#(\d+);/g, (match, decimal: string) => {
      const code = Number.parseInt(decimal, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

export function stripTags(value: string): string {
  return value.replace(/<[^>]*>/g, " ");
}

/** Visible text of an HTML fragment, decoded and collapsed to one line. */
export function text(value: string): string {
  return decodeEntities(stripTags(value)).replace(/\s+/g, " ").trim();
}

export function firstMatch(source: string, pattern: RegExp): string | undefined {
  const match = pattern.exec(source);
  if (!match) return undefined;
  return text(match[1] ?? "") || undefined;
}

/** The raw (uncleaned) capture, for values that are URLs. */
export function firstRaw(source: string, pattern: RegExp): string | undefined {
  const match = pattern.exec(source);
  const raw = match?.[1]?.trim();
  return raw || undefined;
}

export function metaContent(html: string, property: string): string | undefined {
  const quoted = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const forward = new RegExp(
    `<meta[^>]+(?:property|name)=["']${quoted}["'][^>]*content=["']([^"']+)["']`,
    "i",
  );
  const reverse = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${quoted}["']`,
    "i",
  );
  return firstMatch(html, forward) ?? firstMatch(html, reverse);
}

/** Absolute HTTPS URL from an absolute, protocol-relative or root-relative value. */
export function absoluteUrl(value: string | undefined, base: string): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (!raw) return undefined;

  if (raw.startsWith("//")) return `https:${raw}`;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/")) {
    try {
      return new URL(raw, base).toString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "team"
  );
}

/** The trailing segment of a team URL: `/team/25782/avante-esports` → that slug. */
export function lastSegment(url: string): string | undefined {
  try {
    const segments = new URL(url).pathname.split("/").filter(Boolean);
    return segments.at(-1);
  } catch {
    return undefined;
  }
}
