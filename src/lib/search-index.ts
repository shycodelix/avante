import {
  getArticles,
  getCosplay,
  getEvents,
  getHubs,
  getLeagues,
  getMatches,
  getTeam,
} from "@/lib/content";
import { formatDate } from "@/lib/format";
import type { ArticleCategory } from "@/lib/types";

/**
 * A flat, serialisable index for the command palette.
 *
 * Built on the server from the same content adapter the pages use, so search can
 * never drift from what is actually published. Kept small on purpose: the whole
 * index is a prop on a lazily loaded client component.
 */
export interface SearchEntry {
  id: string;
  href: string;
  title: string;
  kind: "Story" | "Section" | "Match" | "League" | "Event" | "Cosplay";
  meta: string;
  keywords: string;
}

const SECTION_LABEL: Record<ArticleCategory, string> = {
  news: "News",
  leaks: "Leak",
  interviews: "Interview",
  features: "Feature",
  guides: "Guide",
  "gaming-tech": "Gaming & tech",
};

export async function buildSearchIndex(): Promise<SearchEntry[]> {
  const [articles, hubs, matches, leagues, events, cosplay] = await Promise.all([
    getArticles(),
    getHubs(),
    getMatches({ limit: 24 }),
    getLeagues(),
    getEvents(),
    getCosplay(),
  ]);

  const entries: SearchEntry[] = [];

  for (const hub of hubs) {
    entries.push({
      id: `hub-${hub.id}`,
      href: hub.href,
      title: hub.name,
      kind: "Section",
      meta: hub.description,
      keywords: `desk hub ${hub.id}`,
    });
  }

  for (const article of articles) {
    entries.push({
      id: article.id,
      href: `/news/${article.slug}`,
      title: article.title,
      kind: "Story",
      meta: `${SECTION_LABEL[article.category]} · ${formatDate(article.publishedAt)}`,
      keywords: [
        article.dek,
        article.author.name,
        article.category,
        article.tags.join(" "),
      ].join(" "),
    });
  }

  for (const match of matches) {
    const home = getTeam(match.home.teamId);
    const away = getTeam(match.away.teamId);
    const title = `${home?.short ?? match.home.teamId} vs ${away?.short ?? match.away.teamId}`;
    entries.push({
      id: `match-${match.id}`,
      href: "/matches",
      title,
      kind: "Match",
      meta: `${match.tournament} · ${match.stage} · ${match.status}`,
      keywords: `${match.leagueId} ${match.status} ${match.titleId}`,
    });
  }

  for (const league of leagues) {
    entries.push({
      id: `league-${league.id}`,
      href: `/leagues?league=${league.id}`,
      title: league.name,
      kind: "League",
      meta: `${league.region} · ${league.season} · ${league.format}`,
      keywords: `${league.short} ${league.titleId} standings ${league.tier}`,
    });
  }

  for (const event of events) {
    entries.push({
      id: `event-${event.id}`,
      href: "/events",
      title: event.name,
      kind: "Event",
      meta: `${event.city} · ${event.format.toUpperCase()} · ${event.startDate}`,
      keywords: `${event.venue} ${event.status} ${event.blurb}`,
    });
  }

  for (const entry of cosplay) {
    entries.push({
      id: `cosplay-${entry.id}`,
      href: "/cosplay",
      title: `${entry.character} — ${entry.builder}`,
      kind: "Cosplay",
      meta: `${entry.franchise} · ${entry.location}`,
      keywords: `${entry.name} ${entry.tags.join(" ")} ${entry.photographer}`,
    });
  }

  return entries;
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
