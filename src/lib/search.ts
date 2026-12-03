/**
 * Pure search primitives: no server imports, so the palette can bundle them.
 *
 * The index *builder* lives in `search-index.ts` and is server-only; anything a
 * client component needs must stay in this file or the client bundle inherits
 * the content adapter (and its filesystem access).
 */
export interface SearchEntry {
  id: string;
  href: string;
  title: string;
  kind: "Story" | "Section" | "Match" | "League" | "Event" | "Cosplay" | "Team";
  meta: string;
  keywords: string;
}

/**
 * Cheap fuzzy match: every token must appear, and a title hit outranks a body
 * hit. Returned scores are only used for ordering.
 */
export function scoreEntry(entry: SearchEntry, tokens: string[]): number {
  if (tokens.length === 0) return 0;

  const title = entry.title.toLowerCase();
  const haystack = `${title} ${entry.meta} ${entry.keywords} ${entry.kind}`.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (title.startsWith(token)) score += 60;
    else if (title.includes(token)) score += 40;
    else if (haystack.includes(token)) score += 12;
    else return -1;
  }

  if (tokens.length === 1 && title === tokens[0]) score += 40;
  return score;
}

export function searchEntries(
  entries: SearchEntry[],
  query: string,
  limit = 8,
): SearchEntry[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return entries.slice(0, limit);

  return entries
    .map((entry) => ({ entry, score: scoreEntry(entry, tokens) }))
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map((item) => item.entry);
}
