import { mapPandaScoreMatches } from "@/lib/adapters/pandascore";
import { isProviderOpen, recordProviderResult } from "@/lib/esports/breaker";
import { assembleSnapshot } from "@/lib/esports/compute";
import type {
  AggregateFixture,
  AggregateSnapshot,
  AggregateStat,
  AggregateTeam,
  ProviderReport,
} from "@/lib/esports/aggregate";
import { fetchJson } from "@/lib/http";
import { isRecord } from "@/lib/validation";
import type { Match, TitleId } from "@/lib/types";

/**
 * TypeScript aggregator.
 *
 * Used when `ESPORTS_AGGREGATOR_URL` is unset (local dev, a fork without Rust) or
 * when the Rust function answers with an unusable payload. It fetches the same
 * providers concurrently, maps them with the existing adapters, and applies the
 * same compute rules as `api/esports-aggregator/src/compute.rs`.
 *
 * It never invents a fixture: an unconfigured provider is reported as skipped and
 * contributes nothing.
 */

const TIMEOUT_MS = Number(process.env.ESPORTS_SYNC_TIMEOUT_MS ?? 5_000);
const PANDASCORE_TOKEN = process.env.PANDASCORE_TOKEN;
const PANDASCORE_BASE = process.env.PANDASCORE_BASE ?? "https://api.pandascore.co";
const OPENDOTA_BASE = process.env.OPENDOTA_BASE ?? "https://api.opendota.com";

const ACCENTS = ["#2f4bff", "#e4553d", "#f07a1a", "#35c48a", "#a463f2", "#4f9ad6"];

export type ProviderListener = (report: ProviderReport) => void;

/** Records the breaker and streams the report the moment the provider settles. */
function streamReport(report: ProviderReport, onProvider?: ProviderListener): ProviderReport {
  if (!report.skipped) recordProviderResult(report.id, report.ok, report.error);
  onProvider?.(report);
  return report;
}

function accentFor(id: string): string {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

function shortName(name: string, acronym?: string): string {
  if (acronym?.trim()) return acronym.trim().toUpperCase().slice(0, 4);
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();
}

function regionOf(text: string): string {
  const value = text.toLowerCase();
  if (value.includes("pacific") || value.includes("apac") || value.includes("sea")) return "pacific";
  if (value.includes("emea") || value.includes("europe")) return "emea";
  if (value.includes("china")) return "china";
  if (value.includes("americas") || value.includes("north america") || value.includes("brazil")) {
    return "americas";
  }
  if (value.includes("korea") || value.includes("japan")) return "pacific";
  return "global";
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Domain `Match` → snapshot fixture, keeping the adapter's decisions intact. */
function matchToFixture(match: Match): AggregateFixture {
  return {
    id: match.id,
    titleId: match.titleId,
    leagueId: match.leagueId,
    tournament: match.tournament,
    stage: match.stage,
    status: match.status,
    startsAt: match.startsAt,
    bestOf: match.bestOf,
    home: match.home,
    away: match.away,
    ...(match.stream ? { stream: match.stream } : {}),
    ...(match.venue ? { venue: match.venue } : {}),
    ...(match.maps ? { maps: match.maps } : {}),
    region: regionOf(`${match.tournament} ${match.stage}`),
    sources: ["pandascore"],
  };
}

const TITLE_BY_SLUG: Record<string, TitleId> = {
  "league-of-legends": "league-of-legends",
  "counter-strike": "cs2",
  csgo: "cs2",
  "rocket-league": "rocket-league",
  "dota-2": "dota-2",
  "tekken-8": "tekken-8",
};

async function fetchPandaScore(onProvider?: ProviderListener): Promise<{
  fixtures: AggregateFixture[];
  teams: AggregateTeam[];
  report: ProviderReport;
}> {
  if (isProviderOpen("pandascore")) {
    return {
      fixtures: [],
      teams: [],
      report: streamReport(
        {
          id: "pandascore",
          ok: true,
          latencyMs: 0,
          items: 0,
          error: "circuit breaker open after repeated failures",
          skipped: true,
        },
        onProvider,
      ),
    };
  }

  if (!PANDASCORE_TOKEN) {
    return {
      fixtures: [],
      teams: [],
      report: {
        id: "pandascore",
        ok: true,
        latencyMs: 0,
        items: 0,
        error: "PANDASCORE_TOKEN not set",
        skipped: true,
      },
    };
  }

  const started = Date.now();
  const endpoints = [
    `${PANDASCORE_BASE}/matches/running`,
    `${PANDASCORE_BASE}/matches/upcoming?per_page=100`,
  ];

  const settled = await Promise.allSettled(
    endpoints.map((endpoint) =>
      fetchJson<unknown>(endpoint, {
        timeoutMs: TIMEOUT_MS,
        retries: 0,
        headers: { authorization: `Bearer ${PANDASCORE_TOKEN}` },
      }),
    ),
  );

  const fixtures: AggregateFixture[] = [];
  const teams = new Map<string, AggregateTeam>();
  const errors: string[] = [];

  for (const result of settled) {
    if (result.status === "rejected") {
      errors.push(result.reason instanceof Error ? result.reason.message : "request failed");
      continue;
    }

    const mapped = mapPandaScoreMatches(result.value);
    for (const match of mapped.matches) fixtures.push(matchToFixture(match));
    for (const team of mapped.teams) {
      teams.set(team.id, {
        id: team.id,
        name: team.name,
        short: team.short,
        titleId: team.titleId,
        region: "global",
        accent: team.accent,
      });
    }
  }

  return {
    fixtures,
    teams: [...teams.values()],
    report: streamReport(
      {
        id: "pandascore",
        ok: errors.length === 0,
        latencyMs: Date.now() - started,
        items: fixtures.length,
        ...(errors.length > 0 ? { error: errors.join("; ") } : {}),
      },
      onProvider,
    ),
  };
}

interface OpenDotaMatch {
  match_id?: number;
  start_time?: number;
  radiant_name?: string | null;
  dire_name?: string | null;
  league_name?: string | null;
  leagueid?: number | null;
  radiant_win?: boolean | null;
  radiant_score?: number | null;
  dire_score?: number | null;
}

interface OpenDotaTeam {
  team_id?: number;
  name?: string | null;
  tag?: string | null;
  rating?: number | null;
  wins?: number | null;
  losses?: number | null;
}

async function fetchOpenDota(onProvider?: ProviderListener): Promise<{
  fixtures: AggregateFixture[];
  teams: AggregateTeam[];
  stats: AggregateStat[];
  report: ProviderReport;
}> {
  if (isProviderOpen("opendota")) {
    return {
      fixtures: [],
      teams: [],
      stats: [],
      report: streamReport(
        {
          id: "opendota",
          ok: true,
          latencyMs: 0,
          items: 0,
          error: "circuit breaker open after repeated failures",
          skipped: true,
        },
        onProvider,
      ),
    };
  }

  const started = Date.now();
  const endpoints = ["proMatches", "teams"].map((path) => `${OPENDOTA_BASE}/api/${path}`);

  const settled = await Promise.allSettled(
    endpoints.map((endpoint) =>
      fetchJson<unknown>(endpoint, { timeoutMs: TIMEOUT_MS, retries: 0 }),
    ),
  );

  const fixtures: AggregateFixture[] = [];
  const teams = new Map<string, AggregateTeam>();
  const stats: AggregateStat[] = [];
  const errors: string[] = [];

  const [matchResult, teamResult] = settled;

  if (matchResult?.status === "fulfilled") {
    const list = Array.isArray(matchResult.value) ? matchResult.value : [];
    for (const raw of list) {
      if (!isRecord(raw)) continue;
      const entry = raw as OpenDotaMatch;
      const id = entry.match_id;
      const startsAt = entry.start_time ? new Date(entry.start_time * 1_000) : null;
      const radiant = entry.radiant_name?.trim();
      const dire = entry.dire_name?.trim();

      if (!id || !startsAt || !radiant || !dire) continue;

      const league = entry.league_name?.trim() || "Dota 2 pro circuit";
      const radiantId = `od-team-${slug(radiant)}`;
      const direId = `od-team-${slug(dire)}`;

      for (const [teamId, name] of [
        [radiantId, radiant],
        [direId, dire],
      ] as const) {
        if (!teams.has(teamId)) {
          teams.set(teamId, {
            id: teamId,
            name,
            short: shortName(name),
            titleId: "dota-2",
            region: "global",
            accent: accentFor(teamId),
          });
        }
      }

      fixtures.push({
        id: `od-match-${id}`,
        titleId: "dota-2",
        leagueId: entry.leagueid ? `od-league-${entry.leagueid}` : `od-league-${slug(league)}`,
        tournament: league,
        stage: "",
        status: entry.radiant_win === null || entry.radiant_win === undefined ? "live" : "completed",
        startsAt: startsAt.toISOString(),
        // `/proMatches` returns individual games, so a game-level 1–0 is the real
        // result and the series length is 1. It is never a fabricated series score.
        bestOf: 1,
        home: {
          teamId: radiantId,
          score:
            entry.radiant_win === null || entry.radiant_win === undefined
              ? null
              : entry.radiant_win
                ? 1
                : 0,
        },
        away: {
          teamId: direId,
          score:
            entry.radiant_win === null || entry.radiant_win === undefined
              ? null
              : entry.radiant_win
                ? 0
                : 1,
        },
        region: regionOf(league),
        maps: [
          {
            name: "Game 1",
            scoreA: entry.radiant_score ?? 0,
            scoreB: entry.dire_score ?? 0,
          },
        ],
        sources: ["opendota"],
      });
    }
  } else if (matchResult?.status === "rejected") {
    errors.push("proMatches: request failed");
  }

  if (teamResult?.status === "fulfilled") {
    const list = Array.isArray(teamResult.value) ? teamResult.value : [];
    for (const raw of list) {
      if (!isRecord(raw)) continue;
      const entry = raw as OpenDotaTeam;
      if (!entry.team_id || !entry.name?.trim()) continue;

      const teamId = `od-team-${entry.team_id}`;
      const name = entry.name.trim();
      const wins = Math.max(0, entry.wins ?? 0);
      const losses = Math.max(0, entry.losses ?? 0);

      teams.set(teamId, {
        id: teamId,
        name,
        short: shortName(name, entry.tag ?? undefined),
        titleId: "dota-2",
        region: "global",
        accent: accentFor(teamId),
      });

      if (wins + losses === 0) continue;

      stats.push({
        teamId,
        teamName: name,
        titleId: "dota-2",
        played: wins + losses,
        wins,
        losses,
        winRate: wins / (wins + losses),
        mapDiff: 0,
        power: Math.round(entry.rating ?? 1500),
        form: [],
      });
    }
  } else if (teamResult?.status === "rejected") {
    errors.push("teams: request failed");
  }

  return {
    fixtures,
    teams: [...teams.values()],
    stats,
    report: streamReport(
      {
        id: "opendota",
        ok: errors.length === 0,
        latencyMs: Date.now() - started,
        items: fixtures.length + stats.length,
        ...(errors.length > 0 ? { error: errors.join("; ") } : {}),
      },
      onProvider,
    ),
  };
}

/**
 * Concurrent provider fetch → one assembled snapshot, or null with no data.
 *
 * `onProvider` fires when each provider settles rather than after all of them, so
 * the caller can record progress and per-provider latency while the slower call is
 * still in flight. Fetching itself stays concurrent.
 */
export async function buildFallbackSnapshot(
  onProvider?: ProviderListener,
): Promise<AggregateSnapshot | null> {
  const [pandascore, opendota] = await Promise.all([
    fetchPandaScore(onProvider),
    fetchOpenDota(onProvider),
  ]);

  if (pandascore.fixtures.length === 0 && opendota.fixtures.length === 0) {
    return null;
  }

  const snapshot = assembleSnapshot({
    teams: [...pandascore.teams, ...opendota.teams],
    fixtures: [...pandascore.fixtures, ...opendota.fixtures],
    // Provider rating rows only fill teams that the fixtures did not cover.
    stats: opendota.stats,
    providers: [pandascore.report, opendota.report],
  });

  return snapshot;
}

export { TITLE_BY_SLUG };
