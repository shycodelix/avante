import type { BracketMatch, TeamRecord, Tournament } from "@/lib/types";

import { cached, refreshCached } from "./cache";
import { esportsConfig } from "./config";
import { fetchLiquipediaTournaments } from "./providers/liquipedia";
import { fetchOpenDotaMatches } from "./providers/opendota";
import { fetchPandaScoreTournaments } from "./providers/pandascore-tournaments";
import { fetchPandaScoreMatches } from "./providers/pandascore";
import { fetchVlrMatches } from "./providers/vlr";
import type { BoardMatch, LiveBoard, ProviderHealth } from "./types";

/**
 * The esports data boundary. Provider data is cached, normalised and
 * de-duplicated here. If a provider is unavailable, its rows are simply absent;
 * the board never substitutes invented fixtures or results.
 */

/** A board is a summary, not an archive: cap each rail. */
const LIMITS = { live: 8, upcoming: 12, results: 100 } as const;

function byStartAsc(a: { startsAt: string }, b: { startsAt: string }): number {
  return Date.parse(a.startsAt) - Date.parse(b.startsAt);
}

function byStartDesc(a: { startsAt: string }, b: { startsAt: string }): number {
  return Date.parse(b.startsAt) - Date.parse(a.startsAt);
}

/** Two providers can legitimately describe one fixture; keep the first. */
function dedupe(matches: BoardMatch[]): BoardMatch[] {
  const seen = new Map<string, BoardMatch>();
  for (const match of matches) {
    if (!seen.has(match.id)) seen.set(match.id, match);
  }
  return Array.from(seen.values());
}

function buildTeamRecords(matches: BoardMatch[]): TeamRecord[] {
  const records = new Map<string, TeamRecord>();
  for (const match of matches) {
    if (
      match.status !== "completed" ||
      match.home.score === null ||
      match.away.score === null ||
      match.home.score === match.away.score
    ) continue;

    for (const [side, opponent] of [[match.home, match.away], [match.away, match.home]]) {
      const key = `${match.titleId}:${side.teamId}`;
      const record = records.get(key) ?? {
        titleId: match.titleId,
        teamId: side.teamId,
        name: side.name ?? side.short ?? side.teamId,
        logoUrl: side.logoUrl,
        wins: 0,
        losses: 0,
        played: 0,
      };
      record.played += 1;
      if ((side.score ?? 0) > (opponent.score ?? 0)) record.wins += 1;
      else record.losses += 1;
      records.set(key, record);
    }
  }

  return Array.from(records.values()).sort(
    (a, b) =>
      a.titleId.localeCompare(b.titleId) ||
      b.played - a.played ||
      b.wins / b.played - a.wins / a.played,
  );
}

function addMatchSchedules(tournaments: Tournament[], matches: BoardMatch[]): Tournament[] {
  const byTournament = new Map<string, BoardMatch[]>();
  for (const match of matches) {
    if (!match.tournamentId) continue;
    const list = byTournament.get(match.tournamentId) ?? [];
    list.push(match);
    byTournament.set(match.tournamentId, list);
  }

  return tournaments.map((tournament) => {
    if (tournament.rounds.length > 0) return tournament;
    const scheduled = byTournament.get(tournament.id);
    if (!scheduled?.length) return tournament;

    const rounds = new Map<string, BracketMatch[]>();
    for (const match of scheduled.sort(byStartAsc)) {
      const name = match.stage || "Provider fixtures";
      const rows = rounds.get(name) ?? [];
      rows.push({
        id: match.id,
        label: "Series",
        home: match.home.teamId,
        away: match.away.teamId,
        homeName: match.home.name,
        awayName: match.away.name,
        homeShort: match.home.short,
        awayShort: match.away.short,
        homeLogoUrl: match.home.logoUrl,
        awayLogoUrl: match.away.logoUrl,
        homeScore: match.home.score,
        awayScore: match.away.score,
        status: match.status,
        startsAt: match.startsAt,
        bestOf: match.bestOf,
        note: match.note,
      });
      rounds.set(name, rows);
    }

    return {
      ...tournament,
      rounds: Array.from(rounds, ([name, roundMatches]) => ({
        name,
        matches: roundMatches,
      })),
    };
  });
}

function buildBoard(
  matches: BoardMatch[],
  tournaments: Tournament[],
  health: ProviderHealth[],
): LiveBoard {
  const unique = dedupe(matches);

  return {
    generatedAt: new Date().toISOString(),
    live: unique
      .filter((match) => match.status === "live")
      .sort(byStartAsc)
      .slice(0, LIMITS.live),
    upcoming: unique
      .filter((match) => match.status === "upcoming")
      .sort(byStartAsc)
      .slice(0, LIMITS.upcoming),
    results: unique
      .filter((match) => match.status === "completed")
      .sort(byStartDesc)
      .slice(0, LIMITS.results),
    tournaments: addMatchSchedules(tournaments, unique),
    teamRecords: buildTeamRecords(unique),
    health,
    degraded: unique.length === 0 && tournaments.length === 0,
  };
}

function combineHealth(a: ProviderHealth, b: ProviderHealth): ProviderHealth {
  const notes = [a.note, b.note].filter((note): note is string => Boolean(note));
  return {
    ...a,
    configured: a.configured || b.configured,
    ok: a.ok || b.ok,
    note: notes.length > 0 ? notes.join(" · ") : undefined,
    items: a.items + b.items,
    latencyMs: Math.max(a.latencyMs, b.latencyMs),
  };
}

async function loadBoard(forceRefresh = false): Promise<LiveBoard> {
  if (!esportsConfig.live) return buildBoard([], [], []);

  const read = forceRefresh ? refreshCached : cached;
  const [panda, dota, vlr, liquipedia, pandaTournaments] = await Promise.all([
    read("provider:pandascore:matches", esportsConfig.ttl.live, fetchPandaScoreMatches),
    read("provider:opendota:matches", esportsConfig.ttl.live, fetchOpenDotaMatches),
    read("provider:vlr:matches", esportsConfig.ttl.live, fetchVlrMatches),
    read(
      "provider:liquipedia:tournaments",
      esportsConfig.ttl.tournaments,
      fetchLiquipediaTournaments,
    ),
    read(
      "provider:pandascore:tournaments",
      esportsConfig.ttl.tournaments,
      fetchPandaScoreTournaments,
    ),
  ]);

  const health: ProviderHealth[] = [
    combineHealth(panda.health, pandaTournaments.health),
    dota.health,
    vlr.health,
    liquipedia.health,
  ];
  const matches = [...panda.items, ...dota.items, ...vlr.items];
  const tournaments = mergeTournaments([...liquipedia.items, ...pandaTournaments.items]);

  return buildBoard(matches, tournaments, health);
}

function mergeTournaments(tournaments: Tournament[]): Tournament[] {
  const seen = new Set<string>();
  return tournaments
    .filter((tournament) => {
      const key = `${tournament.titleId}:${tournament.name.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => {
      const weight =
        (a.status === "active" ? 0 : a.status === "upcoming" ? 1 : 2) -
        (b.status === "active" ? 0 : b.status === "upcoming" ? 1 : 2);
      if (weight !== 0) return weight;
      return byStartDesc(a, b);
    });
}

/** Live scores, next fixtures, results, tournaments and per-provider health. */
export async function getLiveBoard(): Promise<LiveBoard> {
  return cached("board:live", esportsConfig.ttl.live, loadBoard);
}

/** Tournaments only — the tournaments route does not need the match rails. */
export async function getTournaments(): Promise<Tournament[]> {
  return (await getLiveBoard()).tournaments;
}

/** Per-provider status, for the freshness stamp and the health route. */
export async function getProviderHealth(): Promise<ProviderHealth[]> {
  return (await getLiveBoard()).health;
}


/** Force a fresh provider read for an authenticated scheduler; concurrent calls coalesce. */
export async function refreshLiveBoard(): Promise<LiveBoard> {
  return refreshCached("board:live", esportsConfig.ttl.live, () => loadBoard(true));
}
