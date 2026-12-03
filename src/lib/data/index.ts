/**
 * Data facade.
 *
 * Pages and components should depend on this module rather than reaching into
 * `content`, `esports/sync` or `esports/snapshot` directly. It names the stable
 * read surface of the site — what data exists, and where the verified version of
 * it comes from — so the aggregation implementation can change underneath
 * without touching a single page.
 */

export {
  ALL,
  getArticleBySlug,
  getArticles,
  getArticleSlugs,
  getFeaturedArticle,
  getLeague,
  getLeagues,
  getLiveMatches,
  getMatches,
  getMatchesForTeam,
  getRecentResults,
  getRelatedArticles,
  getStandings,
  getTitles,
  getTitle,
  getTeamOrFallback,
  getUpcomingMatches,
} from "@/lib/content";

export type { MatchFilter, StandingEntry } from "@/lib/content";

export {
  aggregatorMode,
  getAggregatedLeagues,
  getAggregatedMatches,
  getAggregatedStandings,
  getEsportsFreshness,
} from "@/lib/esports/snapshot";

export { getRefreshHistory } from "@/lib/esports/history";
export type { RefreshRun } from "@/lib/esports/history";

export { providerBreaker, breakerSnapshot } from "@/lib/esports/breaker";
export type { BreakerReadout } from "@/lib/esports/breaker";

export {
  activeRoster,
  getProTeam,
  getProTeams,
  staff,
  substitutes,
} from "@/lib/esports/sync";
