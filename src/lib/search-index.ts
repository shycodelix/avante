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
import type { SearchEntry } from "@/lib/search";
import type { ArticleCategory } from "@/lib/types";

/**
 * Server-side search index builder.
 *
 * Built from the same content adapter the pages use, so search can never drift
 * from what is actually published. Only the barrel in `search.ts` is safe to
 * import from a client component: importing this module from one pulls the
 * content adapter (and its filesystem access) into the browser bundle, which
 * Turbopack refuses to build.
 */
export type { SearchEntry } from "@/lib/search";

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
    entries.push({
      id: `match-${match.id}`,
      href: "/matches",
      title: `${home?.short ?? match.home.teamId} vs ${away?.short ?? match.away.teamId}`,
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
