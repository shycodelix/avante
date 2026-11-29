import type { Tournament } from "@/lib/types";

import { cached } from "./cache";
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
const LIMITS = { live: 8, upcoming: 12, results: 12 } as const;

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
    tournaments,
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

async function loadBoard(): Promise<LiveBoard> {
  if (!esportsConfig.live) return buildBoard([], [], []);

  const [panda, dota, vlr, liquipedia, pandaTournaments] = await Promise.all([
    cached("provider:pandascore:matches", esportsConfig.ttl.live, fetchPandaScoreMatches),
    cached("provider:opendota:matches", esportsConfig.ttl.live, fetchOpenDotaMatches),
    cached("provider:vlr:matches", esportsConfig.ttl.live, fetchVlrMatches),
    cached(
      "provider:liquipedia:tournaments",
      esportsConfig.ttl.tournaments,
      fetchLiquipediaTournaments,
    ),
    cached(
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
