/** Lower scores are better; -1 means the query is not present in order. */
export function fuzzyScore(value: string, rawQuery: string): number {
  const text = value.toLowerCase();
  const query = rawQuery.trim().toLowerCase();
  if (!query || text === query) return 0;
  if (text.startsWith(query)) return 1;
  if (text.includes(query)) return 2;

  let cursor = 0;
  let first = -1;
  let skipped = 0;
  for (const character of query) {
    const index = text.indexOf(character, cursor);
    if (index < 0) return -1;
    if (first < 0) first = index;
    skipped += index - cursor;
    cursor = index + 1;
  }

  return 3 + Math.min(15, first + skipped);
}
