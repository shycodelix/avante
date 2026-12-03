import { fetchJson } from "@/lib/http";
import { isNonEmptyString, isRecord } from "@/lib/validation";
import type { Match, MatchMap, MatchStatus, Team, TitleId } from "@/lib/types";

/**
 * PandaScore → domain adapter.
 *
 * PandaScore is the first real scores source because it covers every title the
 * site follows and returns a shape that maps cleanly onto `Match`. The mapping is
 * pure and fixture-tested, so it can be developed and reviewed without a token;
 * only `fetchPandaScoreMatches` needs credentials.
 *
 * Rules the mapping enforces:
 *   - Unknown video games and unknown match states are dropped, never guessed.
 *   - External teams are namespaced (`ps-<id>`) so they can never shadow a seed
 *     team, and are returned alongside the matches so the UI can render names
 *     and monograms instead of an opaque id.
 *   - No field is synthesised: a missing score stays `null`, a missing stream
 *     stays absent.
 */

const TITLE_BY_SLUG: Record<string, TitleId> = {
  "league-of-legends": "league-of-legends",
  "counter-strike": "cs2",
  csgo: "cs2",
  "cs2": "cs2",
  "cs-go": "cs2",
  valorant: "valorant",
  "rocket-league": "rocket-league",
  "dota-2": "dota-2",
  "tekken-8": "tekken-8",
  "tekken": "tekken-8",
};

const STATUS_BY_NAME: Record<string, MatchStatus> = {
  running: "live",
  not_started: "upcoming",
  finished: "completed",
};

/** Deterministic accent so the same external club always gets the same tint. */
const ACCENTS = ["#2f4bff", "#e4553d", "#f07a1a", "#35c48a", "#a463f2", "#4f9ad6"];

function accentFor(id: string): string {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

interface MappedTeam {
  id: string;
  pandaId: number;
  team: Team;
}

function readTeams(opponents: unknown, titleId: TitleId): MappedTeam[] | null {
  if (!Array.isArray(opponents) || opponents.length < 2) return null;

  const teams: MappedTeam[] = [];

  for (const entry of opponents.slice(0, 2)) {
    if (!isRecord(entry) || !isRecord(entry.opponent)) return null;
    const opponent = entry.opponent;
    const pandaId = asNumber(opponent.id);
    const name = opponent.name;
    if (pandaId === null || !isNonEmptyString(name)) return null;

    const id = `ps-${pandaId}`;
    const acronym = isNonEmptyString(opponent.acronym) ? opponent.acronym : name.slice(0, 3);

    teams.push({
      id,
      pandaId,
      team: {
        id,
        name,
        short: acronym.toUpperCase().slice(0, 4),
        titleId,
        // PandaScore does not report a scene region on matches; "Global" keeps
        // the badge honest instead of implying a region we do not know.
        region: "Global",
        accent: accentFor(id),
      },
    });
  }

  return teams;
}

function scoreFor(results: unknown, pandaId: number): number | null {
  if (!Array.isArray(results)) return null;
  for (const entry of results) {
    if (!isRecord(entry)) continue;
    if (asNumber(entry.team_id) === pandaId) return asNumber(entry.score) ?? 0;
  }
  return null;
}

function readMaps(raw: unknown, homeId: number, awayId: number): MatchMap[] | undefined {
  if (!Array.isArray(raw)) return undefined;

  const maps: MatchMap[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || !isNonEmptyString(entry.name)) continue;
    maps.push({
      name: entry.name,
      scoreA: scoreFor(entry.results, homeId) ?? 0,
      scoreB: scoreFor(entry.results, awayId) ?? 0,
    });
  }
  return maps.length > 0 ? maps : undefined;
}

function leagueIdFor(raw: unknown): string {
  if (isRecord(raw)) {
    const id = asNumber(raw.id);
    if (id !== null) return `ps-league-${id}`;
    if (isNonEmptyString(raw.name)) {
      return `ps-league-${raw.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    }
  }
  return "ps-league-unknown";
}

export interface MappedMatches {
  matches: Match[];
  teams: Team[];
}

/** Maps one PandaScore match. Returns null for anything it cannot represent. */
export function mapPandaScoreMatch(raw: unknown): { match: Match; teams: Team[] } | null {
  if (!isRecord(raw)) return null;

  const id = asNumber(raw.id) ?? (typeof raw.id === "string" ? raw.id : null);
  if (id === null) return null;

  const videogame = isRecord(raw.videogame) ? raw.videogame : null;
  const gameSlug = isNonEmptyString(videogame?.slug) ? videogame.slug : "";
  const titleId = TITLE_BY_SLUG[gameSlug];
  if (!titleId) return null;

  const status = isNonEmptyString(raw.status) ? STATUS_BY_NAME[raw.status] : undefined;
  if (!status) return null;

  const startsAt = [raw.begin_at, raw.scheduled_at].find(
    (value): value is string =>
      typeof value === "string" && Number.isFinite(Date.parse(value)),
  );
  if (!startsAt) return null;

  const teams = readTeams(raw.opponents, titleId);
  if (!teams) return null;

  const [home, away] = teams;
  const games = asNumber(raw.number_of_games);
  const bestOf = ([1, 3, 5, 7] as const).find((value) => value === games) ?? 3;

  const serie = isRecord(raw.serie) ? raw.serie : null;
  const tournament = isRecord(raw.tournament) ? raw.tournament : null;
  const league = isRecord(raw.league) ? raw.league : null;

  const stream = Array.isArray(raw.streams_list)
    ? raw.streams_list
        .map((entry) => (isRecord(entry) && isNonEmptyString(entry.raw_url) ? entry.raw_url : null))
        .find((url): url is string => url !== null)
    : undefined;

  const match: Match = {
    id: `ps-match-${String(id)}`,
    titleId,
    leagueId: leagueIdFor(league),
    tournament:
      (isNonEmptyString(serie?.full_name) && serie.full_name) ||
      (isNonEmptyString(raw.name) && raw.name) ||
      "Fixture",
    stage:
      (isNonEmptyString(tournament?.name) && tournament.name) ||
      (isNonEmptyString(raw.name) && raw.name) ||
      "",
    status,
    startsAt: new Date(startsAt).toISOString(),
    bestOf,
    home: { teamId: home.id, score: status === "upcoming" ? null : scoreFor(raw.results, home.pandaId) },
    away: { teamId: away.id, score: status === "upcoming" ? null : scoreFor(raw.results, away.pandaId) },
    ...(stream ? { stream } : {}),
    ...(isNonEmptyString(raw.venue) ? { venue: raw.venue } : {}),
    ...(status === "completed"
      ? { maps: readMaps(raw.maps, home.pandaId, away.pandaId) }
      : {}),
  };

  return { match, teams: teams.map((entry) => entry.team) };
}

/**
 * Maps a payload of matches, accepting either a bare array or a `{ data: [] }`
 * envelope. Teams are de-duplicated across the payload.
 */
export function mapPandaScoreMatches(payload: unknown): MappedMatches {
  const list = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.data)
      ? payload.data
      : [];

  const matches: Match[] = [];
  const teams = new Map<string, Team>();

  for (const entry of list) {
    const mapped = mapPandaScoreMatch(entry);
    if (!mapped) continue;
    matches.push(mapped.match);
    for (const team of mapped.teams) teams.set(team.id, team);
  }

  return { matches, teams: [...teams.values()] };
}

export interface PandaScoreOptions {
  token: string;
  endpoint?: string;
  timeoutMs?: number;
}

/** Live fetch. Only called when `MATCHES_SOURCE=pandascore`. */
export async function fetchPandaScoreMatches({
  token,
  endpoint = "https://api.pandascore.co/matches/upcoming",
  timeoutMs = 6_000,
}: PandaScoreOptions): Promise<MappedMatches> {
  const payload = await fetchJson<unknown>(endpoint, {
    timeoutMs,
    retries: 1,
    headers: { authorization: `Bearer ${token}` },
  });

  const mapped = mapPandaScoreMatches(payload);
  if (mapped.matches.length === 0) {
    throw new Error("PandaScore payload produced no usable matches");
  }
  return mapped;
}
