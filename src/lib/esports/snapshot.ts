import { cache } from "react";

import {
  circuitToLeague,
  fixtureToMatch,
  isAggregateSnapshot,
  parseAggregateSnapshot,
  type AggregateSnapshot,
} from "@/lib/esports/aggregate";
import {
  cacheBackend,
  readCache,
  writeAllTiers,
  withRefreshLock,
  type CacheBackend,
  type CacheHit,
} from "@/lib/esports/cache";
import { buildFallbackSnapshot } from "@/lib/esports/fallback";
import { recordRefresh } from "@/lib/esports/history";
import { withSpan } from "@/lib/otel";
import type { StandingEntry } from "@/lib/content";
import { registerTeams } from "@/lib/teams";
import type { League, Match, Team } from "@/lib/types";

/**
 * Snapshot orchestration.
 *
 * Read path: KV/disk/memory cache → fresh? serve it → stale? serve it and warm
 *             in the background → missing? aggregate, then serve.
 * Write path: one aggregation call fills all three cache tiers at their own TTLs.
 *
 * `ESPORTS_AGGREGATOR_URL` points at the deployed Rust function; without it the
 * TypeScript fallback runs, which is what local development and forks use. Setting
 * `ESPORTS_AGGREGATOR=off` disables aggregation entirely, which is how tests keep
 * the network out of a build.
 */

const AGGREGATOR_URL = process.env.ESPORTS_AGGREGATOR_URL ?? "";
const AGGREGATOR_TOKEN = process.env.ESPORTS_AGGREGATOR_TOKEN ?? "";
const ENABLED = (process.env.ESPORTS_AGGREGATOR ?? "auto").toLowerCase() !== "off";
const CALL_TIMEOUT_MS = Number(process.env.ESPORTS_AGGREGATOR_TIMEOUT_MS ?? 6_000);

export interface AggregateView {
  snapshot: AggregateSnapshot | null;
  fetchedAt: string;
  hit: CacheHit;
  ageMs: number;
  backend: CacheBackend;
  /** True when the snapshot is older than its fresh window. */
  stale: boolean;
  /** `rust`, `fallback` or `cache`. */
  source: string;
  /** True when at least one configured provider failed. */
  degraded: boolean;
  /** Set when the last refresh attempt failed. */
  error?: string;
}

/** Partial data: something answered, but not everything that was configured. */
function degradedOf(snapshot: AggregateSnapshot): boolean {
  return snapshot.providers.some((provider) => !provider.ok && !provider.skipped);
}

export function aggregationEnabled(): boolean {
  return ENABLED;
}

export function aggregatorMode(): "rust" | "typescript" | "off" {
  if (!ENABLED) return "off";
  return AGGREGATOR_URL ? "rust" : "typescript";
}

async function callRustAggregator(): Promise<{ snapshot: AggregateSnapshot; source: string } | null> {
  if (!AGGREGATOR_URL) return null;

  try {
    const response = await fetch(AGGREGATOR_URL, {
      method: "GET",
      headers: {
        accept: "application/json",
        ...(AGGREGATOR_TOKEN ? { authorization: `Bearer ${AGGREGATOR_TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) throw new Error(`aggregator responded ${response.status}`);

    const payload: unknown = await response.json();
    const candidate =
      typeof payload === "object" && payload !== null && "snapshot" in payload
        ? (payload as { snapshot: unknown }).snapshot
        : payload;

    const snapshot = parseAggregateSnapshot(candidate);
    return snapshot ? { snapshot, source: "rust" } : null;
  } catch (error) {
    console.warn(
      "[esports] Rust aggregator unavailable, using the TypeScript fallback:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

export interface RefreshResult {
  snapshot: AggregateSnapshot | null;
  source: string;
  fetchedAt: string;
  error?: string;
}

/** Force one aggregation, write every tier, return the result. */
export async function refreshAggregate(): Promise<RefreshResult> {
  if (!ENABLED) {
    return { snapshot: null, source: "off", fetchedAt: "", error: "aggregation disabled" };
  }

  const started = Date.now();

  const result = await withSpan("esports.refresh", () =>
    withRefreshLock("snapshot", async (): Promise<RefreshResult> => {
      const remote = await callRustAggregator();

      if (remote) {
        await writeAllTiers(remote.snapshot, remote.source);
        return {
          snapshot: remote.snapshot,
          source: remote.source,
          fetchedAt: new Date().toISOString(),
        };
      }

      try {
        const snapshot = await buildFallbackSnapshot();
        if (!snapshot) {
          return {
            snapshot: null,
            source: "none",
            fetchedAt: "",
            error: "no provider returned a usable fixture",
          };
        }

        await writeAllTiers(snapshot, "fallback");
        return { snapshot, source: "fallback", fetchedAt: new Date().toISOString() };
      } catch (error) {
        console.warn(
          "[esports] aggregation failed:",
          error instanceof Error ? error.message : error,
        );
        return {
          snapshot: null,
          source: "none",
          fetchedAt: "",
          error: error instanceof Error ? error.message : "aggregation failed",
        };
      }
    }),
  );

  await recordRefresh({
    at: result.fetchedAt || new Date().toISOString(),
    ok: result.snapshot !== null,
    source: result.source,
    durationMs: Date.now() - started,
    degraded: result.snapshot ? degradedOf(result.snapshot) : true,
    counts: {
      fixtures: result.snapshot?.fixtures.length ?? 0,
      live: result.snapshot?.live.length ?? 0,
      stats: result.snapshot?.stats.length ?? 0,
      circuits: result.snapshot?.standings.length ?? 0,
    },
    providers: (result.snapshot?.providers ?? []).map((provider) => ({
      id: provider.id,
      ok: provider.ok,
      skipped: provider.skipped === true,
      latencyMs: provider.latencyMs,
      items: provider.items,
    })),
    ...(result.error ? { error: result.error } : {}),
  });

  return result;
}

/**
 * One view per request. React's `cache` keeps a page render from reading and
 * refreshing the same tiers several times.
 */
export const getAggregateView = cache(async (): Promise<AggregateView> => {
  if (!ENABLED) {
    return {
      snapshot: null,
      fetchedAt: "",
      hit: "miss",
      ageMs: Number.POSITIVE_INFINITY,
      backend: cacheBackend(),
      stale: false,
      source: "off",
      degraded: false,
      error: "aggregation disabled",
    };
  }

  const cached = await readCache<AggregateSnapshot>("fixtures", isAggregateSnapshot);

  if (cached.data && cached.hit === "fresh") {
    return {
      snapshot: cached.data,
      fetchedAt: cached.fetchedAt,
      hit: cached.hit,
      ageMs: cached.ageMs,
      backend: cached.backend,
      stale: false,
      source: "cache",
      degraded: degradedOf(cached.data),
    };
  }

  if (cached.data && cached.hit === "stale") {
    // Serve the snapshot immediately, then warm the cache for the next request.
    // A serverless instance may end before it finishes; the next read retries,
    // and nothing stale is ever presented as fresh in the UI.
    void refreshAggregate().catch(() => undefined);

    return {
      snapshot: cached.data,
      fetchedAt: cached.fetchedAt,
      hit: cached.hit,
      ageMs: cached.ageMs,
      backend: cached.backend,
      stale: true,
      source: "cache",
      degraded: degradedOf(cached.data),
    };
  }

  const refreshed = await refreshAggregate();

  if (!refreshed.snapshot) {
    return {
      snapshot: null,
      fetchedAt: "",
      hit: "miss",
      ageMs: Number.POSITIVE_INFINITY,
      backend: cacheBackend(),
      stale: false,
      source: refreshed.source,
      degraded: true,
      ...(refreshed.error ? { error: refreshed.error } : {}),
    };
  }

  return {
    snapshot: refreshed.snapshot,
    fetchedAt: refreshed.fetchedAt,
    hit: "miss",
    ageMs: 0,
    backend: cacheBackend(),
    stale: false,
    source: refreshed.source,
    degraded: degradedOf(refreshed.snapshot),
  };
});

function toTeam(team: { id: string; name: string; short: string; titleId: string; region: string; accent: string }): Team {
  const regions = ["EMEA", "Americas", "APAC", "Korea", "China", "Global"] as const;
  const region = regions.find((entry) => entry === team.region) ?? "Global";

  return {
    id: team.id,
    name: team.name,
    short: team.short,
    titleId: team.titleId as Team["titleId"],
    region,
    accent: team.accent,
  };
}

/** Registers snapshot clubs so `getTeamOrFallback` can name them. */
export function registerSnapshotTeams(snapshot: AggregateSnapshot): void {
  registerTeams(snapshot.teams.map(toTeam));
}

/** Aggregated fixtures as domain matches, or an empty list. */
export async function getAggregatedMatches(): Promise<Match[]> {
  const { snapshot } = await getAggregateView();
  if (!snapshot) return [];

  registerSnapshotTeams(snapshot);
  return snapshot.fixtures.map(fixtureToMatch);
}

/** Computed circuits as `League` records, so the league page can render them. */
export async function getAggregatedLeagues(): Promise<League[]> {
  const { snapshot } = await getAggregateView();
  if (!snapshot) return [];

  registerSnapshotTeams(snapshot);
  return snapshot.standings.map((circuit) => circuitToLeague(circuit, snapshot.generatedAt));
}

export async function getAggregatedStandings(leagueId: string): Promise<StandingEntry[]> {
  const { snapshot } = await getAggregateView();
  if (!snapshot) return [];

  const circuit = snapshot.standings.find((entry) => entry.id === leagueId);
  if (!circuit) return [];

  registerSnapshotTeams(snapshot);
  const names = new Map(snapshot.teams.map((team) => [team.id, team]));

  return circuit.rows.map((row, index) => {
    const team = names.get(row.teamId);
    return {
      teamId: row.teamId,
      played: row.played,
      wins: row.wins,
      losses: row.losses,
      mapDiff: row.mapDiff,
      points: row.points,
      form: row.form.filter((result): result is "W" | "L" => result === "W" || result === "L"),
      rank: index + 1,
      team: team
        ? {
            id: team.id,
            name: team.name,
            short: team.short,
            titleId: team.titleId,
            region: "Global" as const,
            accent: team.accent,
          }
        : {
            id: row.teamId,
            name: row.teamId,
            short: row.teamId.slice(0, 3).toUpperCase(),
            titleId: circuit.titleId,
            region: "Global" as const,
            accent: "#6b7280",
          },
    };
  });
}

/** Freshness surface used by `FreshnessBadge` and `/api/esports/health`. */
export async function getEsportsFreshness(): Promise<{
  fetchedAt: string;
  stale: boolean;
  degraded: boolean;
  ageMs: number;
  hit: CacheHit;
  backend: CacheBackend;
  source: string;
  counts: { fixtures: number; live: number; stats: number; circuits: number };
  providers: AggregateSnapshot["providers"];
  generatedAt: string;
}> {
  const view = await getAggregateView();
  const snapshot = view.snapshot;

  return {
    fetchedAt: view.fetchedAt,
    stale: view.stale,
    degraded: view.degraded,
    ageMs: view.ageMs,
    hit: view.hit,
    backend: view.backend,
    source: view.source,
    counts: {
      fixtures: snapshot?.fixtures.length ?? 0,
      live: snapshot?.live.length ?? 0,
      stats: snapshot?.stats.length ?? 0,
      circuits: snapshot?.standings.length ?? 0,
    },
    providers: snapshot?.providers ?? [],
    generatedAt: snapshot?.generatedAt ?? "",
  };
}
