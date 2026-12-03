import {
  getArticles,
  getCosplay,
  getEvents,
  getLeagues,
  getMatches,
  getStudioProjects,
  getTransfers,
} from "@/lib/content";
import { getProTeams } from "@/lib/esports/sync";

/**
 * Which sections have verified data right now.
 *
 * Every route and navigation entry is gated on this. A section with no verified
 * upstream data is hidden from navigation and renders an empty-state notice if
 * reached directly — never a headed section full of nothing, and never seeded
 * filler standing in for a source that has not answered.
 */
export interface Availability {
  news: boolean;
  matches: boolean;
  leagues: boolean;
  transfers: boolean;
  cosplay: boolean;
  events: boolean;
  gamingTech: boolean;
  teams: boolean;
  studio: boolean;
  /** True when at least one section has data, used for the hub grid. */
  anyHub: boolean;
}

export async function getAvailability(): Promise<Availability> {
  const [articles, matches, leagues, transfers, cosplay, events, projects, teams] =
    await Promise.all([
      getArticles(),
      getMatches(),
      getLeagues(),
      getTransfers(),
      getCosplay(),
      getEvents(),
      getStudioProjects(),
      getProTeams(),
    ]);

  const gamingTech = articles.some((article) => article.category === "gaming-tech");

  const availability: Availability = {
    news: articles.length > 0,
    matches: matches.length > 0,
    leagues: leagues.length > 0,
    transfers: transfers.length > 0,
    cosplay: cosplay.length > 0,
    events: events.length > 0,
    gamingTech,
    teams: teams.length > 0,
    studio: projects.length > 0,
    anyHub: false,
  };

  availability.anyHub =
    availability.news ||
    availability.matches ||
    availability.leagues ||
    availability.transfers ||
    availability.cosplay ||
    availability.events;

  return availability;
}
