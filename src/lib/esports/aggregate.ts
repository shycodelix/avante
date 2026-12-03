/**
 * Snapshot wire format.
 *
 * The Rust aggregator owns this shape (see `api/esports-aggregator/src/model.rs`)
 * and the TypeScript fallback produces the identical object, so the site has one
 * data contract regardless of which runtime computed it. Validation is explicit
 * because the payload crosses a process boundary: a malformed snapshot is
 * dropped, never partially rendered.
 */

import type { FormResult, League, Match, MatchMap, MatchStatus, Region, TitleId } from "@/lib/types";
import { isIsoDate, isNonEmptyString, isOneOf, isRecord, isStringArray } from "@/lib/validation";

const TITLE_IDS = [
  "league-of-legends",
  "valorant",
  "cs2",
  "rocket-league",
  "dota-2",
  "tekken-8",
] as const;

const STATUSES = ["live", "upcoming", "completed"] as const;
export const REGIONS = ["pacific", "emea", "china", "americas", "global"] as const;
export type CircuitRegion = (typeof REGIONS)[number];

export interface AggregateTeam {
  id: string;
  name: string;
  short: string;
  titleId: TitleId;
  region: string;
  accent: string;
}

export interface AggregateFixture {
  id: string;
  titleId: TitleId;
  leagueId: string;
  tournament: string;
  stage: string;
  status: MatchStatus;
  startsAt: string;
  bestOf: 1 | 3 | 5 | 7;
  home: { teamId: string; score: number | null };
  away: { teamId: string; score: number | null };
  stream?: string;
  venue?: string;
  region: string;
  maps?: MatchMap[];
  sources: string[];
}

export interface AggregateStandingRow {
  teamId: string;
  played: number;
  wins: number;
  losses: number;
  mapDiff: number;
  points: number;
  form: string[];
  power: number;
  berth: string;
}

export interface AggregateCircuit {
  id: string;
  name: string;
  region: string;
  titleId: TitleId;
  rows: AggregateStandingRow[];
}

export interface AggregateStat {
  teamId: string;
  teamName: string;
  titleId: TitleId;
  played: number;
  wins: number;
  losses: number;
  winRate: number;
  mapDiff: number;
  power: number;
  form: string[];
}

export interface ProviderReport {
  id: string;
  ok: boolean;
  latencyMs: number;
  items: number;
  error?: string;
  skipped?: boolean;
}

export interface AggregateSnapshot {
  generatedAt: string;
  providers: ProviderReport[];
  teams: AggregateTeam[];
  fixtures: AggregateFixture[];
  live: string[];
  standings: AggregateCircuit[];
  stats: AggregateStat[];
  complete: boolean;
}

/** Structured data only. Anything unrecognised is rejected, not coerced. */
export function parseAggregateSnapshot(value: unknown): AggregateSnapshot | null {
  if (!isRecord(value)) return null;
  if (!isIsoDate(value.generatedAt)) return null;
  if (!Array.isArray(value.teams) || !Array.isArray(value.fixtures)) return null;
  if (!Array.isArray(value.standings) || !Array.isArray(value.stats)) return null;

  const teams = value.teams.filter(isTeam);
  const fixtures = value.fixtures.filter(isFixture);
  const standings = value.standings.filter(isCircuit);
  const stats = value.stats.filter(isStat);

  if (fixtures.length === 0 && stats.length === 0) return null;

  return {
    generatedAt: value.generatedAt,
    providers: Array.isArray(value.providers) ? value.providers.filter(isProvider) : [],
    teams,
    fixtures,
    live: isStringArray(value.live) ? value.live : [],
    standings,
    stats,
    complete: value.complete === true,
  };
}

function isTeam(value: unknown): value is AggregateTeam {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isOneOf(value.titleId, TITLE_IDS)
  );
}

function isSide(value: unknown): value is { teamId: string; score: number | null } {
  return (
    isRecord(value) &&
    isNonEmptyString(value.teamId) &&
    (value.score === null || (typeof value.score === "number" && Number.isFinite(value.score)))
  );
}

function isFixture(value: unknown): value is AggregateFixture {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.leagueId)) return false;
  if (!isOneOf(value.titleId, TITLE_IDS)) return false;
  if (!isOneOf(value.status, STATUSES)) return false;
  if (!isIsoDate(value.startsAt)) return false;
  if (![1, 3, 5, 7].includes(value.bestOf as number)) return false;
  return isSide(value.home) && isSide(value.away);
}

function isStandingRow(value: unknown): value is AggregateStandingRow {
  return (
    isRecord(value) &&
    isNonEmptyString(value.teamId) &&
    typeof value.played === "number" &&
    typeof value.wins === "number" &&
    typeof value.losses === "number"
  );
}

function isCircuit(value: unknown): value is AggregateCircuit {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isOneOf(value.titleId, TITLE_IDS) &&
    Array.isArray(value.rows) &&
    value.rows.length > 0 &&
    value.rows.every(isStandingRow)
  );
}

function isStat(value: unknown): value is AggregateStat {
  return (
    isRecord(value) &&
    isNonEmptyString(value.teamId) &&
    isNonEmptyString(value.teamName) &&
    typeof value.played === "number"
  );
}

function isProvider(value: unknown): value is ProviderReport {
  return isRecord(value) && isNonEmptyString(value.id) && typeof value.ok === "boolean";
}

export function isAggregateSnapshot(value: unknown): boolean {
  return parseAggregateSnapshot(value) !== null;
}

/** Snapshot fixture → the domain `Match` the existing components render. */
export function fixtureToMatch(fixture: AggregateFixture): Match {
  return {
    id: fixture.id,
    titleId: fixture.titleId,
    leagueId: fixture.leagueId,
    tournament: fixture.tournament || "Fixture",
    stage: fixture.stage ?? "",
    status: fixture.status,
    startsAt: fixture.startsAt,
    bestOf: fixture.bestOf,
    home: fixture.home,
    away: fixture.away,
    ...(fixture.stream ? { stream: fixture.stream } : {}),
    ...(fixture.venue ? { venue: fixture.venue } : {}),
    ...(fixture.maps && fixture.maps.length > 0 ? { maps: fixture.maps } : {}),
  };
}

const REGION_LABEL: Record<string, Region> = {
  pacific: "APAC",
  emea: "EMEA",
  china: "China",
  americas: "Americas",
  global: "Global",
};

export function regionLabel(region: string): Region {
  return REGION_LABEL[region] ?? "Global";
}

export function seasonOf(iso: string): string {
  const year = new Date(iso).getUTCFullYear();
  return Number.isFinite(year) ? `${year} season` : "Current season";
}

function formOf(row: AggregateStandingRow): FormResult[] {
  return row.form
    .filter((result): result is FormResult => result === "W" || result === "L")
    .slice(-5);
}

/**
 * A circuit → the `League` shape the league page renders.
 *
 * `tier`, `format` and `description` all say the same thing in different places:
 * this table is computed from the series currently in the window, not copied from
 * an official circuit stand. `prizePool` is "Not published" rather than a number
 * nobody supplied.
 */
export function circuitToLeague(circuit: AggregateCircuit, generatedAt: string): League {
  const series = circuit.rows.reduce((total, row) => total + row.played, 0) / 2;
  const short = circuit.name
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(/\s+/)
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 4)
    .toUpperCase();

  return {
    id: circuit.id,
    name: circuit.name,
    short: short || "CIRC",
    titleId: circuit.titleId,
    region: regionLabel(circuit.region),
    tier: "Derived",
    format: "Match points, three per series win, computed from completed series.",
    season: seasonOf(generatedAt),
    prizePool: "Not published",
    description: `Computed from ${Math.round(series)} completed series in the current sync window. This is not an official circuit table — official standings appear only when a source publishes them.`,
    standings: circuit.rows.map((row) => ({
      teamId: row.teamId,
      played: row.played,
      wins: row.wins,
      losses: row.losses,
      mapDiff: row.mapDiff,
      points: row.points,
      form: formOf(row),
    })),
  };
}

export function circuitTeamIds(circuit: AggregateCircuit): string[] {
  return circuit.rows.map((row) => row.teamId);
}
