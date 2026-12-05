/**
 * Entity tags for the board-backed JSON routes.
 *
 * Same board read and same filters mean the same rows, so a poller that sends
 * the tag back gets a 304 instead of the payload again. Only values the route
 * already accepted reach here — a filter is validated with `allowedValue` first —
 * so a tag can never echo a hand-typed query string.
 */

export function boardEtag(
  kind: string,
  generatedAt: string,
  ...filters: (string | undefined)[]
): string {
  // A route passes its filters in a fixed order, and an absent one keeps its
  // place as `all`, so "no filter" is one tag rather than a shorter one and a
  // tag can never be mistaken for a different set of filters.
  const values = filters.length > 0 ? filters.map((filter) => filter ?? "all") : ["all"];
  const parts = [kind, generatedAt, ...values];
  return `"${parts.join("-")}"`;
}

/**
 * Whether the request already holds this tag.
 *
 * A client may send a weak tag (`W/"…"`) or several in a comma-separated list;
 * both compare the same as the strong tag the route produced. A stale tag simply
 * misses, so the body is sent again rather than nothing.
 */
export function hasEtag(
  headers: { get(name: string): string | null },
  etag: string,
): boolean {
  const sent = headers.get("if-none-match");
  if (!sent) return false;

  // A hand-written poller may send the tag without its quotes.
  const bare = etag.replace(/^"|"$/g, "");

  return sent.split(",").some((candidate) => {
    const value = candidate.trim().replace(/^W\//, "");
    return value === etag || value === bare;
  });
}
