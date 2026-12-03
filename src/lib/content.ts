import { articles as emptyArticles } from "@/data/empty";

/**
 * Content adapter.
 *
 * Every read the app performs goes through this module, and every read returns
 * **only** data that came from a verified upstream source (a CMS payload, a
 * scores provider) or from an extractor in `src/lib/esports`. There is no seeded
 * fallback: when a source is unconfigured or empty, the array is empty and the
 * layer above hides the section.
 *
 * Return types are unchanged from the seeded era, so pages keep compiling while
 * their content disappears honestly.
 */
import { brand, pillars, socials, values } from "@/data/brand";
import { titles, titleById } from "@/data/catalogue";
import { capabilities } from "@/data/studio";
import { hubs as hubStructure } from "@/data/hubs";
import { getProTeams } from "@/lib/esports/sync";
import {
  getAggregatedLeagues,
  getAggregatedMatches,
  getAggregatedStandings,
} from "@/lib/esports/snapshot";
import { getSourceArticles } from "@/lib/source";
import type {
  Article,
  ArticleCategory,
  Brand,
  BrandValue,
  Capability,
  CosplayEntry,
  EventFormat,
  EventItem,
  GameTitle,
  HubDefinition,
  League,
  Match,
  MatchStatus,
  Pillar,
  Player,
  RosterSnapshot,
  SocialLink,
  StandingRow,
  StudioProject,
  Team,
  TitleId,
  Transfer,
  TransferStatus,
} from "@/lib/types";

export const ALL = "all" as const;

/** No editorial record exists without an upstream source. */
const NO_ARTICLES: Article[] = emptyArticles;
const NO_MATCHES: Match[] = [];
const NO_LEAGUES: League[] = [];
const NO_TRANSFERS: Transfer[] = [];
const NO_COSPLAY: CosplayEntry[] = [];
const NO_EVENTS: EventItem[] = [];
const NO_PROJECTS: StudioProject[] = [];
const NO_TEAMS: Team[] = [];
const NO_TALENT: Player[] = [];

// ── Titles ─────────────────────────────────────────────────────────────────

/** Game taxonomy is structure, not data: these are real, current titles. */
export function getTitles(): GameTitle[] {
  return titles;
}

export function getTitle(id: TitleId): GameTitle | undefined {
  return titleById.get(id);
}

/**
 * Editorial team records. Live rosters are `ProTeam`s from `lib/esports/sync`;
 * this list stays empty until an editorial CMS supplies clubs.
 */
export function getTeams(): Team[] {
  return NO_TEAMS;
}

export function getTeam(id: string): Team | undefined {
  return NO_TEAMS.find((team) => team.id === id);
}

export function getTeamOrFallback(id: string): Team {
  return (
    getTeam(id) ?? {
      id,
      name: id,
      short: id.slice(0, 3).toUpperCase(),
      titleId: "league-of-legends",
      region: "Global",
      accent: "#6b7280",
    }
  );
}

export function getTalent(): Player[] {
  return NO_TALENT;
}

export function getCapabilities(): Capability[] {
  return capabilities;
}

// ── News ───────────────────────────────────────────────────────────────────

export type ArticleSort = "newest" | "trending";

export interface ArticleFilter {
  category?: ArticleCategory | typeof ALL;
  titleId?: TitleId | typeof ALL;
  tag?: string;
  q?: string;
  sort?: ArticleSort;
  limit?: number;
}

function matchesQuery(article: Article, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [article.title, article.dek, article.tags.join(" "), article.author.name]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

function sortArticles(list: Article[], sort: ArticleSort): Article[] {
  return [...list].sort((a, b) => {
    if (sort === "trending") {
      const score = (article: Article) =>
        (article.trending ? 2 : 0) + (article.featured ? 1 : 0);
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
    }
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });
}

export async function getArticles(filter: ArticleFilter = {}): Promise<Article[]> {
  const { category = ALL, titleId = ALL, tag, q = "", sort = "newest", limit } = filter;

  const source = await getSourceArticles();

  const filtered = source.filter((article) => {
    if (category !== ALL && article.category !== category) return false;
    if (titleId !== ALL && !article.titleIds.includes(titleId)) return false;
    if (tag && !article.tags.some((entry) => entry.toLowerCase() === tag.toLowerCase())) {
      return false;
    }
    return matchesQuery(article, q);
  });

  const sorted = sortArticles(filtered, sort);
  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getFeaturedArticle(): Promise<Article | undefined> {
  const list = await getArticles({ sort: "newest" });
  return list.find((article) => article.featured) ?? list[0];
}

export async function getArticleBySlug(slug: string): Promise<Article | undefined> {
  const source = await getSourceArticles();
  return source.find((article) => article.slug === slug);
}

export async function getArticleSlugs(): Promise<string[]> {
  const source = await getSourceArticles();
  return source.map((article) => article.slug);
}

export async function getRelatedArticles(article: Article, limit = 3): Promise<Article[]> {
  const source = await getSourceArticles();
  return source
    .filter((entry) => entry.id !== article.id)
    .map((entry) => {
      const sharedTitles = entry.titleIds.filter((id) =>
        article.titleIds.includes(id),
      ).length;
      const sharedTags = entry.tags.filter((tag) => article.tags.includes(tag)).length;
      return {
        entry,
        score: sharedTitles * 2 + sharedTags + (entry.category === article.category ? 1 : 0),
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        Date.parse(b.entry.publishedAt) - Date.parse(a.entry.publishedAt),
    )
    .slice(0, limit)
    .map((item) => item.entry);
}

export function getArticleCategories(): {
  value: ArticleCategory | typeof ALL;
  label: string;
}[] {
  return [
    { value: ALL, label: "Everything" },
    { value: "news", label: "News" },
    { value: "leaks", label: "Leaks" },
    { value: "interviews", label: "Interviews" },
    { value: "features", label: "Features" },
    { value: "guides", label: "Guides" },
    { value: "gaming-tech", label: "Gaming & tech" },
  ];
}

// ── Matches ────────────────────────────────────────────────────────────────

export interface MatchFilter {
  titleId?: TitleId | typeof ALL;
  leagueId?: string | typeof ALL;
  status?: MatchStatus | typeof ALL;
  limit?: number;
}

const STATUS_WEIGHT: Record<MatchStatus, number> = {
  live: 0,
  upcoming: 1,
  completed: 2,
};

export async function getMatches(filter: MatchFilter = {}): Promise<Match[]> {
  const { titleId = ALL, leagueId = ALL, status = ALL, limit } = filter;

  // Aggregated fixtures (Rust or the TypeScript fallback) win when present: they
  // are merged across providers and deduplicated. The scores adapter remains the
  // path for a project that only configured PandaScore directly.
  const aggregated = await getAggregatedMatches();
  const source = aggregated.length > 0 ? aggregated : await getLiveMatchSource();

  const filtered = source.filter((match) => {
    if (titleId !== ALL && match.titleId !== titleId) return false;
    if (leagueId !== ALL && match.leagueId !== leagueId) return false;
    if (status !== ALL && match.status !== status) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const weight = STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status];
    if (weight !== 0) return weight;
    const aTime = Date.parse(a.startsAt);
    const bTime = Date.parse(b.startsAt);
    return a.status === "completed" ? bTime - aTime : aTime - bTime;
  });

  return limit ? sorted.slice(0, limit) : sorted;
}

export async function getLiveMatches(): Promise<Match[]> {
  return getMatches({ status: "live" });
}

export async function getUpcomingMatches(limit = 6): Promise<Match[]> {
  return getMatches({ status: "upcoming", limit });
}

export async function getRecentResults(limit = 6): Promise<Match[]> {
  return getMatches({ status: "completed", limit });
}

export async function getMatchesForTeam(teamId: string, limit = 4): Promise<Match[]> {
  const list = await getMatches();
  return list
    .filter((match) => match.home.teamId === teamId || match.away.teamId === teamId)
    .slice(0, limit);
}

// ── Leagues & standings ────────────────────────────────────────────────────

export async function getLeagues(titleId: TitleId | typeof ALL = ALL): Promise<League[]> {
  const aggregated = await getAggregatedLeagues();
  const base = aggregated.length > 0 ? aggregated : NO_LEAGUES;
  if (titleId === ALL) return base;
  return base.filter((league) => league.titleId === titleId);
}

export async function getLeague(id: string): Promise<League | undefined> {
  const leagues = await getLeagues();
  return leagues.find((league) => league.id === id);
}

export interface StandingEntry extends StandingRow {
  rank: number;
  team: Team;
}

export async function getStandings(leagueId: string): Promise<StandingEntry[]> {
  const aggregated = await getAggregatedStandings(leagueId);
  if (aggregated.length > 0) return aggregated;

  const league = await getLeague(leagueId);
  if (!league) return [];
  return league.standings.map((row, index) => ({
    ...row,
    rank: index + 1,
    team: getTeamOrFallback(row.teamId),
  }));
}

// ── Transfers ──────────────────────────────────────────────────────────────

export interface TransferFilter {
  titleId?: TitleId | typeof ALL;
  status?: TransferStatus | typeof ALL;
  league?: string | typeof ALL;
  limit?: number;
}

export async function getTransfers(filter: TransferFilter = {}): Promise<Transfer[]> {
  const { titleId = ALL, status = ALL, league = ALL } = filter;

  return NO_TRANSFERS.filter((transfer) => {
    if (titleId !== ALL && transfer.titleId !== titleId) return false;
    if (status !== ALL && transfer.status !== status) return false;
    if (league !== ALL && transfer.league !== league) return false;
    return true;
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export async function getRosterSnapshots(): Promise<RosterSnapshot[]> {
  return [];
}

export async function getTransferCounts(): Promise<Record<TransferStatus, number>> {
  return NO_TRANSFERS.reduce<Record<TransferStatus, number>>(
    (acc, transfer) => {
      acc[transfer.status] += 1;
      return acc;
    },
    { confirmed: 0, report: 0, rumour: 0 },
  );
}

// ── Cosplay ────────────────────────────────────────────────────────────────

export async function getCosplay(
  franchise: string | typeof ALL = ALL,
): Promise<CosplayEntry[]> {
  if (franchise === ALL) return NO_COSPLAY;
  return NO_COSPLAY.filter((entry) => entry.franchise === franchise);
}

export async function getCosplayFranchises(): Promise<string[]> {
  return Array.from(new Set(NO_COSPLAY.map((entry) => entry.franchise)));
}

// ── Events ─────────────────────────────────────────────────────────────────

export interface EventFilter {
  format?: EventFormat | typeof ALL;
  titleId?: TitleId | typeof ALL;
  upcomingOnly?: boolean;
}

export async function getEvents(filter: EventFilter = {}): Promise<EventItem[]> {
  const { format = ALL, titleId = ALL } = filter;

  return NO_EVENTS.filter((event) => {
    if (format !== ALL && event.format !== format) return false;
    if (titleId !== ALL && event.titleId !== titleId) return false;
    return true;
  });
}

export async function getUpcomingEvents(limit = 3): Promise<EventItem[]> {
  return NO_EVENTS.slice(0, limit);
}

// ── Studio ─────────────────────────────────────────────────────────────────

export async function getStudioProjects(): Promise<StudioProject[]> {
  return NO_PROJECTS;
}

// ── Brand ──────────────────────────────────────────────────────────────────

export function getBrand(): Brand {
  return brand;
}

export function getPillars(): Pillar[] {
  return pillars;
}

export function getValues(): BrandValue[] {
  return values;
}

export function getSocials(): SocialLink[] {
  return socials;
}

// ── Hubs ───────────────────────────────────────────────────────────────────

/** Hub definitions with live counts; a hub with zero items is still returned so
 * the availability layer decides whether to show it. */
export async function getHubs(): Promise<HubDefinition[]> {
  const [news, matchList, leagueList, transferList, cosplay, eventList] =
    await Promise.all([
      getArticles(),
      getMatches(),
      getLeagues(),
      getTransfers(),
      getCosplay(),
      getEvents(),
    ]);

  const counts: Record<string, number> = {
    news: news.length,
    matches: matchList.length,
    leagues: leagueList.length,
    transfers: transferList.length,
    cosplay: cosplay.length,
    events: eventList.length,
    "gaming-tech": news.filter((article) => article.category === "gaming-tech").length,
  };

  return hubStructure.map((hub) => ({
    id: hub.id,
    href: hub.href,
    name: hub.name,
    description: hub.description,
    count: `${counts[hub.id] ?? 0} ${hub.unit}`,
  }));
}

export function getHubNav(): { href: string; name: string }[] {
  return hubStructure.map((hub) => ({ href: hub.href, name: hub.name }));
}

/** Newest published story, or an empty string when nothing is published. */
export async function getContentUpdatedAt(): Promise<string> {
  const source = await getSourceArticles();
  return source.reduce<string>((latest, article) => {
    if (!latest) return article.publishedAt;
    return Date.parse(article.publishedAt) > Date.parse(latest)
      ? article.publishedAt
      : latest;
  }, "");
}

export function getContentStats(): Record<string, number> {
  return {
    articles: NO_ARTICLES.length,
    featured: NO_ARTICLES.filter((article) => article.featured).length,
    withPhoto: NO_ARTICLES.filter((article) => Boolean(article.image)).length,
  };
}

/**
 * Fixtures, from the configured scores source only.
 *
 * Kept separate from the editorial getters above because it is the one path that
 * can be live without a CMS.
 */
async function getLiveMatchSource(): Promise<Match[]> {
  const { getSourceMatches } = await import("@/lib/source");
  const { matches } = await getSourceMatches();
  return matches.length > 0 ? matches : NO_MATCHES;
}

export { getProTeams } from "@/lib/esports/sync";
