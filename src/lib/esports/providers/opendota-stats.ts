import { cached, refreshCached } from "../cache";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, asHttpsImageUrl, asNumber, asRecord, asString } from "../normalize";

export interface OpenDotaTeamRow {
  id: number;
  name: string;
  tag: string;
  logoUrl?: string;
  rating: number;
  wins: number;
  losses: number;
  lastMatchTime: number;
}

export interface OpenDotaPlayerRow {
  accountId: number;
  handle: string;
  realName: string;
  country: string;
  team: string;
  games: number;
  wins: number;
  losses: number;
  kda: number | null;
  kd: number | null;
  gpm: number | null;
}

export interface OpenDotaStats {
  updatedAt: string;
  teams: OpenDotaTeamRow[];
  players: OpenDotaPlayerRow[];
  note?: string;
}

const API = `${esportsConfig.openDota.baseUrl}`;
const EMPTY_STATS: OpenDotaStats = { updatedAt: "", teams: [], players: [] };

function getTotal(payload: unknown, field: string): { n: number; sum: number } | undefined {
  const entry = asArray(payload)
    .map(asRecord)
    .find((record) => asString(record?.field) === field);
  const n = asNumber(entry?.n);
  const sum = asNumber(entry?.sum);
  return n !== undefined && sum !== undefined ? { n, sum } : undefined;
}

async function loadOpenDotaStats(): Promise<OpenDotaStats> {
  const [teamsResult, playersResult] = await Promise.allSettled([
    fetchJson(`${API}/teams?page=0`),
    fetchJson(`${API}/proPlayers`),
  ]);
  const notes: string[] = [];

  const teams = teamsResult.status === "fulfilled"
    ? asArray(teamsResult.value)
        .map(asRecord)
        .flatMap((row) => {
          if (!row) return [];
          const id = asNumber(row.team_id);
          const name = asString(row.name);
          const wins = asNumber(row.wins);
          const losses = asNumber(row.losses);
          const rating = asNumber(row.rating);
          if (id === undefined || !name || wins === undefined || losses === undefined || rating === undefined) {
            return [];
          }
          return [{
            id,
            name,
            tag: asString(row.tag) ?? name,
            logoUrl: asHttpsImageUrl(row.logo_url),
            rating,
            wins,
            losses,
            lastMatchTime: asNumber(row.last_match_time) ?? 0,
          }];
        })
        .filter((team) => team.wins + team.losses > 0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 10)
    : [];

  if (teamsResult.status === "rejected") {
    notes.push(
      `Team rankings unavailable: ${teamsResult.reason instanceof ProviderError ? teamsResult.reason.message : "request failed"}`,
    );
  }

  let players: OpenDotaPlayerRow[] = [];
  if (playersResult.status === "fulfilled") {
    const candidates = asArray(playersResult.value)
      .map(asRecord)
      .filter((row): row is Record<string, unknown> => Boolean(row && asNumber(row.account_id) !== undefined))
      .sort((a, b) => (asNumber(b.computed_mmr) ?? 0) - (asNumber(a.computed_mmr) ?? 0))
      .slice(0, 5);

    const playerResults = await Promise.allSettled(
      candidates.map(async (profile) => {
        const accountId = asNumber(profile.account_id);
        if (accountId === undefined) return null;
        const [totals, record] = await Promise.all([
          fetchJson(`${API}/players/${accountId}/totals`),
          fetchJson(`${API}/players/${accountId}/wl`),
        ]);
        const kills = getTotal(totals, "kills");
        const deaths = getTotal(totals, "deaths");
        const assists = getTotal(totals, "assists");
        const goldPerMinute = getTotal(totals, "gold_per_min");
        const wl = asRecord(record);
        const wins = asNumber(wl?.win) ?? 0;
        const losses = asNumber(wl?.lose) ?? 0;
        const deathSum = deaths?.sum ?? 0;
        const attackSum = (kills?.sum ?? 0) + (assists?.sum ?? 0);

        return {
          accountId,
          handle: asString(profile.name) ?? asString(profile.personaname) ?? `Player ${accountId}`,
          realName: asString(profile.personaname) ?? asString(profile.name) ?? "",
          country: asString(profile.country_code) ?? "",
          team: asString(profile.team_name) ?? "Free agent",
          games: kills?.n ?? 0,
          wins,
          losses,
          kda: kills && deaths && assists && deathSum > 0 ? attackSum / deathSum : null,
          kd: kills && deaths && deathSum > 0 ? kills.sum / deathSum : null,
          gpm: goldPerMinute && goldPerMinute.n > 0 ? goldPerMinute.sum / goldPerMinute.n : null,
        } satisfies OpenDotaPlayerRow;
      }),
    );

    players = playerResults.flatMap((result) =>
      result.status === "fulfilled" && result.value ? [result.value] : [],
    );
    if (players.length < candidates.length) notes.push("Some player aggregates were unavailable.");
  } else {
    notes.push(
      `Pro players unavailable: ${playersResult.reason instanceof ProviderError ? playersResult.reason.message : "request failed"}`,
    );
  }

  if (teams.length === 0 && players.length === 0 && notes.length === 0) {
    notes.push("OpenDota returned no ranked teams or pro-player stats.");
  }

  return {
    updatedAt: new Date().toISOString(),
    teams,
    players,
    note: notes.length > 0 ? notes.join(" ") : undefined,
  };
}

export async function getOpenDotaStats(): Promise<OpenDotaStats> {
  if (!esportsConfig.live) {
    return { ...EMPTY_STATS, note: "Live provider calls are disabled." };
  }

  try {
    return await cached("stats:opendota", esportsConfig.ttl.tournaments, loadOpenDotaStats);
  } catch {
    return { ...EMPTY_STATS, updatedAt: new Date().toISOString(), note: "OpenDota is temporarily unavailable." };
  }
}

/**
 * Force a fresh read for the authenticated scheduler.
 *
 * `getOpenDotaStats` is cached for an hour, so a sync run that only called it
 * would report the previous read's timestamp. This rewrites the same cache key
 * so the next page render sees the new numbers.
 */
export async function refreshOpenDotaStats(): Promise<OpenDotaStats> {
  if (!esportsConfig.live) {
    return { ...EMPTY_STATS, note: "Live provider calls are disabled." };
  }

  try {
    return await refreshCached("stats:opendota", esportsConfig.ttl.tournaments, loadOpenDotaStats);
  } catch {
    return { ...EMPTY_STATS, updatedAt: new Date().toISOString(), note: "OpenDota is temporarily unavailable." };
  }
}
