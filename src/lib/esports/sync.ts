import { cache } from "react";

import { isRecord } from "@/lib/validation";
import { readSnapshot, withSnapshot } from "@/lib/http";
import { mergeExtracted } from "@/lib/esports/merge";
import { diffRoster, type RosterChange } from "@/lib/esports/roster-diff";
import { fetchHltvTeam } from "@/lib/esports/sources/hltv";
import { fetchLiquipediaTeam } from "@/lib/esports/sources/liquipedia";
import { fetchVlrTeam } from "@/lib/esports/sources/vlr";
import type {
  ExtractedTeam,
  ProPlayer,
  ProTeam,
  SourceId,
  TrackedTeam,
} from "@/lib/esports/types";

/**
 * Roster sync.
 *
 * One tracked team is one upstream identity. Extraction runs server-side with a
 * hard timeout, the parsed result (not the raw HTML) is written to a snapshot,
 * and a failed fetch falls back to that snapshot so a team page keeps its last
 * verified roster instead of going blank.
 *
 * `TRACKED_TEAMS` uses `source:id/slug`, comma separated:
 *   vllr:25782/avante-esports,vlr:1200/team-liquid
 */

const DEFAULT_TRACKED: TrackedTeam = {
  source: "vlr",
  id: "25782",
  slug: "avante-esports",
  name: "Avante Esports",
};

const SOURCE_PRIORITY: SourceId[] = ["vlr", "liquipedia", "hltv"];

const STATUS_ORDER: Record<ProPlayer["status"], number> = {
  active: 0,
  substitute: 1,
  inactive: 2,
  coach: 3,
  analyst: 4,
  manager: 5,
};

function parseTracked(entry: string): TrackedTeam | null {
  const match = entry.trim().match(/^(vlr|liquipedia|hltv):([^/]+)\/([a-z0-9-]+)$/i);
  if (!match) return null;
  return {
    source: match[1].toLowerCase() as SourceId,
    id: match[2],
    slug: match[3].toLowerCase(),
  };
}

export interface TrackedTeamsParse {
  teams: TrackedTeam[];
  /** Entries the parser could not read, verbatim, for the health surface. */
  rejected: string[];
}

/**
 * Parses `TRACKED_TEAMS`. A malformed entry is reported instead of silently
 * disappearing, and an entirely malformed list falls back to the default team so
 * the site keeps the roster it already had rather than going blank.
 */
export function parseTrackedTeams(raw: string | undefined): TrackedTeamsParse {
  const trimmed = raw?.trim();
  if (!trimmed) return { teams: [DEFAULT_TRACKED], rejected: [] };

  const entries = trimmed.split(",").map((entry) => entry.trim()).filter(Boolean);
  const rejected = entries.filter((entry) => parseTracked(entry) === null);
  const teams = entries
    .map(parseTracked)
    .filter((entry): entry is TrackedTeam => entry !== null);

  return { teams: teams.length > 0 ? teams : [DEFAULT_TRACKED], rejected };
}

export function getTrackedTeams(): TrackedTeam[] {
  return parseTrackedTeams(process.env.TRACKED_TEAMS).teams;
}

/** Diagnostics for `/api/teams` and `/api/health`, without leaking the raw env. */
export function getTrackedDiagnostics(): {
  tracked: { slug: string; source: SourceId; id: string }[];
  rejected: string[];
} {
  const { teams, rejected } = parseTrackedTeams(process.env.TRACKED_TEAMS);

  if (rejected.length > 0) {
    console.warn(`[teams] TRACKED_TEAMS dropped ${rejected.length} invalid entry(ies)`);
  }

  return {
    tracked: teams.map((team) => ({ slug: team.slug, source: team.source, id: team.id })),
    rejected,
  };
}

function sourceUrl(tracked: TrackedTeam): string {
  switch (tracked.source) {
    case "vlr":
      return `https://www.vlr.gg/team/${tracked.id}/${tracked.slug}`;
    case "liquipedia":
      return `https://liquipedia.net/valorant/${tracked.id}`;
    case "hltv":
      return `https://www.hltv.org/team/${tracked.id}/${tracked.slug}`;
  }
}

async function extract(tracked: TrackedTeam): Promise<ExtractedTeam | null> {
  switch (tracked.source) {
    case "vlr":
      return fetchVlrTeam(tracked.id, tracked.slug);
    case "liquipedia":
      return fetchLiquipediaTeam(tracked.id, tracked.slug);
    case "hltv": {
      const result = await fetchHltvTeam(tracked.id, tracked.slug);
      if (!result.team) throw new Error(result.failure ?? "HLTV extraction failed");
      return result.team;
    }
  }
}

function toProTeam(extracted: ExtractedTeam, tracked: TrackedTeam, fetchedAt: string): ProTeam {
  const roster = [...extracted.players]
    .map((player) => ({ ...player, source: extracted.source }))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.ign.localeCompare(b.ign));

  return {
    slug: tracked.slug,
    name: tracked.name ?? extracted.name,
    countryIso2: extracted.countryIso2,
    logoUrl: extracted.logoUrl,
    game: extracted.game,
    roster,
    sources: extracted.sources?.length
      ? extracted.sources
      : [{ id: extracted.source, url: extracted.sourceUrl, fetchedAt }],
    updatedAt: fetchedAt,
  };
}

export interface TeamFailure {
  slug: string;
  source: SourceId;
  reason: string;
}

export interface TeamRosterChange extends RosterChange {
  slug: string;
  name: string;
}

export interface TeamSyncResult {
  teams: ProTeam[];
  failures: TeamFailure[];
  /** Teams whose starters or bench changed since the previous sync. */
  changes: TeamRosterChange[];
  fetchedAt: string;
}

/**
 * Syncs every tracked team. Individual failures never fail the batch.
 *
 * Tracked entries are grouped by slug, so the same club tracked on VLR and
 * Liquipedia produces one merged roster instead of two competing records. The
 * previous snapshot is read before extraction purely to diff it afterwards.
 */
export const syncTeams = cache(async (): Promise<TeamSyncResult> => {
  const tracked = getTrackedTeams();
  const groups = new Map<string, TrackedTeam[]>();

  for (const entry of tracked) {
    groups.set(entry.slug, [...(groups.get(entry.slug) ?? []), entry]);
  }

  const settled = await Promise.all(
    [...groups.entries()].map(async ([slug, entries]) => {
      const primary = entries[0];
      const failures: TeamFailure[] = [];
      const previous = await readSnapshot<ProTeam>(`team-${slug}`, (value) =>
        isRecord(value) && Array.isArray(value.roster),
      );

      try {
        const snapshot = await withSnapshot<ProTeam>({
          key: `team-${slug}`,
          source: sourceUrl(primary),
          load: async () => {
            const extracted = await Promise.all(
              entries.map(async (entry) => {
                try {
                  return await extract(entry);
                } catch (error) {
                  failures.push({
                    slug,
                    source: entry.source,
                    reason: error instanceof Error ? error.message : "extraction failed",
                  });
                  return null;
                }
              }),
            );

            const merged = mergeExtracted(slug, extracted);
            if (!merged) throw new Error("no roster found in any tracked source");
            return toProTeam(merged, primary, new Date().toISOString());
          },
          validate: (value) => isRecord(value) && Array.isArray(value.roster),
        });

        if (snapshot.stale) {
          console.warn(`[teams] serving snapshot for ${slug} from ${snapshot.fetchedAt}`);
        }

        const change = diffRoster(previous?.data.roster, snapshot.data.roster);

        return {
          team: snapshot.data,
          failures,
          change: change.changed ? { slug, name: snapshot.data.name, ...change } : null,
        };
      } catch (error) {
        const reason =
          error instanceof Error ? error.message : "unknown extraction error";
        console.warn(`[teams] could not sync ${slug}:`, reason);

        return {
          team: null,
          failures:
            failures.length > 0
              ? failures
              : [{ slug, source: primary.source, reason }],
          change: null,
        };
      }
    }),
  );

  return {
    teams: settled
      .map((entry) => entry.team)
      .filter((team): team is ProTeam => team !== null)
      .sort((a, b) => a.name.localeCompare(b.name)),
    failures: settled.flatMap((entry) => entry.failures),
    changes: settled
      .map((entry) => entry.change)
      .filter((change): change is TeamRosterChange => change !== null),
    fetchedAt: new Date().toISOString(),
  };
});

/** Roster movement recorded by the latest sync. */
export async function getRosterChanges(): Promise<TeamRosterChange[]> {
  return (await syncTeams()).changes;
}

export async function getRosterChange(slug: string): Promise<TeamRosterChange | undefined> {
  return (await getRosterChanges()).find((change) => change.slug === slug);
}

export async function getProTeams(): Promise<ProTeam[]> {
  return (await syncTeams()).teams;
}

export async function getProTeam(slug: string): Promise<ProTeam | undefined> {
  const teams = await getProTeams();
  return teams.find((team) => team.slug === slug);
}

/** Active starters only, in source order. */
export function activeRoster(team: ProTeam): ProPlayer[] {
  return team.roster.filter((player) => player.status === "active");
}

export function substitutes(team: ProTeam): ProPlayer[] {
  return team.roster.filter(
    (player) => player.status === "substitute" || player.status === "inactive",
  );
}

export function staff(team: ProTeam): ProPlayer[] {
  return team.roster.filter(
    (player) =>
      player.status === "coach" || player.status === "analyst" || player.status === "manager",
  );
}

export function allActivePlayers(teams: ProTeam[]): { player: ProPlayer; team: ProTeam }[] {
  return teams.flatMap((team) =>
    activeRoster(team).map((player) => ({ player, team })),
  );
}

export { SOURCE_PRIORITY };
