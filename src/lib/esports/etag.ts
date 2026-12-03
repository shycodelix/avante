import { createHash } from "node:crypto";

/**
 * ETag response for public JSON.
 *
 * The aggregation snapshot is large and changes on a known cadence, so a
 * conditional GET is cheaper than re-sending it: the body is hashed, the digest
 * becomes a strong ETag, and a matching `If-None-Match` returns 304 with no body.
 * A short `s-maxage` plus a long stale window matches the cache tiers in ADR 0005.
 */

export interface EtagOptions {
  maxAge: number;
  staleWhileRevalidate: number;
  status?: number;
}

export function etagFor(body: unknown): string {
  const digest = createHash("sha256").update(JSON.stringify(body)).digest("base64url");
  // 27 base64url chars is 162 bits of the digest: collision-free in practice and
  // short enough to read in a header dump.
  return `"${digest.slice(0, 27)}"`;
}

export function jsonWithEtag(request: Request, body: unknown, options: EtagOptions): Response {
  const etag = etagFor(body);
  const headers = new Headers({
    "cache-control": `public, s-maxage=${options.maxAge}, stale-while-revalidate=${options.staleWhileRevalidate}`,
    etag,
    vary: "accept-encoding",
    "x-robots-tag": "noindex",
  });

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }

  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), {
    status: options.status ?? 200,
    headers,
  });
}
