import {
  getArticles,
  getCosplay,
  getEvents,
  getHubs,
  getLeagues,
  getMatches,
  getTeamOrFallback,
} from "@/lib/content";
import { getProTeams } from "@/lib/esports/sync";
import { formatDate } from "@/lib/format";
import type { SearchEntry } from "@/lib/search";
import type { ArticleCategory } from "@/lib/types";

/**
 * Server-side search index builder.
 *
 * Built from the same reads the pages use, so search can never offer a section
 * the site has hidden. With no verified upstream data the index is empty and the
 * palette is not mounted at all.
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
  const [articles, hubs, matches, leagues, events, cosplay, teams] = await Promise.all([
    getArticles(),
    getHubs(),
    getMatches({ limit: 24 }),
    getLeagues(),
    getEvents(),
    getCosplay(),
    getProTeams(),
  ]);

  const entries: SearchEntry[] = [];

  // Only sections that actually have items are searchable.
  for (const hub of hubs) {
    if (hub.count.startsWith("0 ")) continue;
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
      keywords: [article.dek, article.author.name, article.category, article.tags.join(" ")].join(
        " ",
      ),
    });
  }

  for (const match of matches) {
    entries.push({
      id: `match-${match.id}`,
      href: "/matches",
      // Resolved through the registry: an external id is not a readable name.
      title: `${getTeamOrFallback(match.home.teamId).name} vs ${getTeamOrFallback(match.away.teamId).name}`,
      kind: "Match",
      meta: `${match.tournament} · ${match.stage || match.status} · ${match.status}`,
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

  for (const team of teams) {
    entries.push({
      id: `team-${team.slug}`,
      href: `/teams/${team.slug}`,
      title: team.name,
      kind: "Team",
      meta: `${team.roster.length} listed · ${team.game ?? "esports"}`,
      keywords: [
        team.slug,
        ...team.roster.map((player) => `${player.ign} ${player.realName ?? ""}`),
      ].join(" "),
    });
  }

  return entries;
}
