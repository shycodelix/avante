import { matches as matchSeed } from "@/data/matches";
import { tournaments as tournamentSeed } from "@/data/tournaments";
import { SEED_NOW } from "@/lib/clock";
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
 * The esports data boundary.
 *
 * One board entry point (`getLiveBoard`) with per-provider caches, so every page
 * sees the same board at the same moment. Four free providers contribute in
 * parallel, each independently allowed to fail; whatever comes back is
 * normalised, de-duplicated and split by state. If nothing comes back — no keys,
 * rate-limited, upstream down — the curated fixture set is served instead and
 * the board reports itself degraded rather than rendering empty.
 *
 * Runtime feeds are enabled unless `ESPORTS_LIVE=0`; production builds stay
 * on seed data and never depend on a third party.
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

function seedMatches(): BoardMatch[] {
  return matchSeed.map((match) => ({ ...match, source: "seed" as const }));
}

function buildBoard(
  matches: BoardMatch[],
  tournaments: Tournament[],
  health: ProviderHealth[],
): LiveBoard {
  const unique = dedupe(matches);
  const degraded = unique.every((match) => match.source === "seed");

  return {
    // A seeded board is stamped with the seed clock, not the wall clock, so the
    // countdowns in the ticker agree with the fixtures they describe.
    generatedAt: degraded ? SEED_NOW.toISOString() : new Date().toISOString(),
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
    degraded,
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

function seedHealth(note: string): ProviderHealth[] {
  return [
    {
      id: "seed",
      configured: true,
      ok: true,
      note,
      items: matchSeed.length,
      latencyMs: 0,
    },
  ];
}

async function loadBoard(): Promise<LiveBoard> {
  if (!esportsConfig.live) {
    return buildBoard(
      seedMatches(),
      tournamentSeed,
      seedHealth("Live providers are disabled — serving the curated fixture set."),
    );
  }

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
  const live = [...panda.items, ...dota.items, ...vlr.items];
  const tournaments = mergeTournaments(
    [...liquipedia.items, ...pandaTournaments.items],
    tournamentSeed,
  );

  if (live.length === 0) {
    // Every match provider failed or returned nothing usable. The board still renders.
    return buildBoard(
      seedMatches(),
      tournaments,
      [...health, ...seedHealth("No provider returned fixtures — serving the curated fixture set.")],
    );
  }

  return buildBoard(live, tournaments, health);
}

/**
 * Seed tournaments carry editorial detail (bracket rounds, venue, our own
 * write-up) that a provider record cannot. Start from them and top up with
 * provider entries the desk has not covered yet.
 */
function mergeTournaments(live: Tournament[], seed: Tournament[]): Tournament[] {
  const known = new Set(seed.map((tournament) => tournament.name.toLowerCase()));
  const supplemental: Tournament[] = [];
  for (const tournament of live) {
    const key = tournament.name.toLowerCase();
    if (known.has(key)) continue;
    known.add(key);
    supplemental.push(tournament);
  }

  return [...seed, ...supplemental].sort((a, b) => {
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
