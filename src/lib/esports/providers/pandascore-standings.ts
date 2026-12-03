import type { TitleId, Tournament } from "@/lib/types";

import { cached, refreshCached } from "../cache";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { mapPandaScoreStanding, type TournamentStanding } from "../standings";

const TTL_MS = 30 * 60 * 1000;
const ALL_TITLES = "all" as const;
const MAX_EVENTS = 5;
const MAX_EVENTS_PER_TITLE = 3;

export type StandingsTitleFilter = TitleId | typeof ALL_TITLES;

export interface PandaScoreTournamentStandings {
  tournamentId: string;
  tournamentName: string;
  titleId: TitleId;
  startsAt: string;
  endsAt: string;
  rows: TournamentStanding[];
}

export interface PandaScoreStandingsResult {
  configured: boolean;
  fetchedAt?: string;
  tables: PandaScoreTournamentStandings[];
  issues: string[];
  note?: string;
}

function empty(note: string, configured = false): PandaScoreStandingsResult {
  return { configured, tables: [], issues: [], note };
}

function eligibleEvents(
  tournaments: Tournament[],
  titleFilter: StandingsTitleFilter,
): Tournament[] {
  const sorted = tournaments
    .filter(
      (tournament) =>
        Boolean(tournament.externalId) &&
        tournament.status !== "upcoming" &&
        (titleFilter === ALL_TITLES || tournament.titleId === titleFilter),
    )
    .sort((a, b) => {
      const activeFirst = Number(b.status === "active") - Number(a.status === "active");
      return activeFirst || Date.parse(b.endsAt) - Date.parse(a.endsAt);
    });

  if (titleFilter !== ALL_TITLES) return sorted.slice(0, MAX_EVENTS_PER_TITLE);

  const selected: Tournament[] = [];
  const seenTitles = new Set<TitleId>();

  for (const tournament of sorted) {
    if (seenTitles.has(tournament.titleId)) continue;
    selected.push(tournament);
    seenTitles.add(tournament.titleId);
    if (selected.length === MAX_EVENTS) break;
  }

  return selected;
}

async function readTournamentStandings(
  tournament: Tournament,
  token: string,
): Promise<{ table?: PandaScoreTournamentStandings; issue?: string }> {
  const externalId = tournament.externalId;
  if (!externalId) return {};

  const url = new URL(
    `/tournaments/${encodeURIComponent(externalId)}/standings`,
    esportsConfig.pandascore.baseUrl,
  );
  url.searchParams.set("per_page", "100");

  try {
    const payload = await fetchJson(url.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      retries: 0,
    });

    if (!Array.isArray(payload)) {
      return { issue: `${tournament.name}: PandaScore returned an invalid standings payload.` };
    }

    const rows = payload
      .map(mapPandaScoreStanding)
      .filter((row): row is TournamentStanding => row !== null);

    if (payload.length > rows.length) {
      return {
        table: rows.length
          ? {
              tournamentId: tournament.id,
              tournamentName: tournament.name,
              titleId: tournament.titleId,
              startsAt: tournament.startsAt,
              endsAt: tournament.endsAt,
              rows,
            }
          : undefined,
        issue: `${tournament.name}: some standings rows could not be normalized.`,
      };
    }

    return rows.length
      ? {
          table: {
            tournamentId: tournament.id,
            tournamentName: tournament.name,
            titleId: tournament.titleId,
            startsAt: tournament.startsAt,
            endsAt: tournament.endsAt,
            rows,
          },
        }
      : {};
  } catch (error) {
    if (error instanceof ProviderError && error.status === 404) return {};
    const reason = error instanceof ProviderError ? error.message : "request failed";
    return { issue: `${tournament.name}: ${reason}` };
  }
}

async function loadStandings(
  tournaments: Tournament[],
  titleFilter: StandingsTitleFilter,
): Promise<PandaScoreStandingsResult> {
  const token = esportsConfig.pandascore.token;
  if (!esportsConfig.live) return empty("Live provider reads are disabled.", Boolean(token));
  if (!token) return empty("PandaScore standings require PANDASCORE_TOKEN.");

  const candidates = eligibleEvents(tournaments, titleFilter);
  if (candidates.length === 0) {
    return {
      configured: true,
      tables: [],
      issues: [],
      note: "No active or recently completed PandaScore events are available for standings.",
    };
  }

  const results = await Promise.all(
    candidates.map((tournament) => readTournamentStandings(tournament, token)),
  );
  const tables = results.flatMap((result) => (result.table ? [result.table] : []));
  const issues = results.flatMap((result) => (result.issue ? [result.issue] : []));

  return {
    configured: true,
    fetchedAt: new Date().toISOString(),
    tables,
    issues,
    note:
      issues.length > 0
        ? tables.length > 0
          ? "Some tournament standings could not be loaded or normalized."
          : "Tournament standings could not be loaded from PandaScore."
        : tables.length === 0
          ? "PandaScore has not published standings for the available events."
          : undefined,
  };
}

function cacheKey(titleFilter: StandingsTitleFilter): string {
  return `provider:pandascore:standings:v1:${titleFilter}`;
}

export async function getPandaScoreTournamentStandings(
  tournaments: Tournament[],
  titleFilter: StandingsTitleFilter = ALL_TITLES,
): Promise<PandaScoreStandingsResult> {
  return cached(cacheKey(titleFilter), TTL_MS, () => loadStandings(tournaments, titleFilter));
}

/** Force standings refresh as part of the authenticated scheduled sync. */
export async function refreshPandaScoreTournamentStandings(
  tournaments: Tournament[],
  titleFilter: StandingsTitleFilter = ALL_TITLES,
): Promise<PandaScoreStandingsResult> {
  return refreshCached(cacheKey(titleFilter), TTL_MS, () => loadStandings(tournaments, titleFilter));
}
