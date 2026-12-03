import type {
  AggregateCircuit,
  AggregateFixture,
  AggregateSnapshot,
  AggregateStandingRow,
  AggregateStat,
  AggregateTeam,
} from "@/lib/esports/aggregate";
import type { FormResult, MatchStatus, TitleId } from "@/lib/types";

/**
 * TypeScript twin of the Rust compute module.
 *
 * It exists for the case the brief calls out: local development, a fork without a
 * Rust toolchain, or a Vercel project where the aggregator function has not been
 * built. The site must still work, and it must not silently fall back to seeded
 * data — so the same fixtures are fetched and the same rules applied in Node.
 *
 * The Rust implementation is authoritative for standings; these functions are
 * kept in the same order and with the same thresholds so both runtimes agree.
 */

const ELO_SEED = 1500;
const ELO_K = 32;

function mergeKey(fixture: AggregateFixture): string {
  const sides = [fixture.home.teamId, fixture.away.teamId].sort();
  return `${fixture.titleId}|${sides[0]}|${sides[1]}|${fixture.startsAt.slice(0, 15)}`;
}

/** Merges provider duplicates, preferring the live row and unioning provenance. */
export function dedupeFixtures(fixtures: AggregateFixture[]): AggregateFixture[] {
  const merged = new Map<string, AggregateFixture>();

  for (const fixture of fixtures) {
    const key = mergeKey(fixture);
    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, { ...fixture, sources: [...new Set(fixture.sources)] });
      continue;
    }

    const sources = [...new Set([...existing.sources, ...fixture.sources])];

    if (existing.status !== "live" && fixture.status === "live") {
      merged.set(key, { ...fixture, sources });
      continue;
    }

    if (existing.home.score === null && fixture.home.score !== null) {
      merged.set(key, {
        ...existing,
        home: fixture.home,
        away: fixture.away,
        sources,
      });
      continue;
    }

    merged.set(key, { ...existing, sources });
  }

  return [...merged.values()];
}

function completed(fixtures: AggregateFixture[]): AggregateFixture[] {
  return fixtures
    .filter((fixture) => fixture.status === "completed")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

function expected(rating: number, opponent: number): number {
  return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

/** Elo power ratings, K = 32, seed 1500 — identical to the Rust implementation. */
export function powerRatings(fixtures: AggregateFixture[]): Map<string, number> {
  const ratings = new Map<string, number>();

  for (const fixture of completed(fixtures)) {
    const homeScore = fixture.home.score;
    const awayScore = fixture.away.score;
    if (homeScore === null || awayScore === null || homeScore === awayScore) continue;

    const home = ratings.get(fixture.home.teamId) ?? ELO_SEED;
    const away = ratings.get(fixture.away.teamId) ?? ELO_SEED;
    const delta = ELO_K * ((homeScore > awayScore ? 1 : 0) - expected(home, away));

    ratings.set(
      fixture.home.teamId,
      Math.min(3000, Math.max(100, home + delta)),
    );
    ratings.set(
      fixture.away.teamId,
      Math.min(3000, Math.max(100, away - delta)),
    );
  }

  return new Map([...ratings].map(([id, rating]) => [id, Math.round(rating)]));
}

interface Tally {
  played: number;
  wins: number;
  losses: number;
  mapDiff: number;
  form: FormResult[];
}

function berthFor(points: number, best: number): string {
  if (best === 0) return "unrated";
  const ratio = points / best;
  if (ratio >= 0.75) return "direct_invite";
  if (ratio >= 0.5) return "clinched";
  if (ratio >= 0.25) return "contention";
  return "eliminated";
}

const REGION_NAME: Record<string, string> = {
  pacific: "Pacific",
  emea: "EMEA",
  china: "China",
  americas: "Americas",
  global: "International",
};

/** One table per circuit. VALORANT groups by broadcast region, Dota 2 into one. */
export function buildCircuits(
  fixtures: AggregateFixture[],
  teams: AggregateTeam[],
  power: Map<string, number>,
): AggregateCircuit[] {
  const teamRegion = new Map(teams.map((team) => [team.id, team.region]));
  const meta = new Map<string, { name: string; region: string; titleId: TitleId }>();
  const groupings = new Map<string, Map<string, Tally>>();

  for (const fixture of completed(fixtures)) {
    const region = teamRegion.get(fixture.home.teamId) ?? fixture.region ?? "global";

    const { key, name, circuitRegion } =
      fixture.titleId === "valorant"
        ? {
            key: `vct-${region}`,
            name: `VCT ${REGION_NAME[region] ?? "International"}`,
            circuitRegion: region,
          }
        : fixture.titleId === "dota-2"
          ? { key: "dota-pro-circuit", name: "Dota 2 pro circuit", circuitRegion: "global" }
          : { key: fixture.leagueId, name: fixture.tournament, circuitRegion: region };

    if (!meta.has(key)) {
      meta.set(key, { name, region: circuitRegion, titleId: fixture.titleId });
    }

    const rows = groupings.get(key) ?? new Map<string, Tally>();
    groupings.set(key, rows);

    const homeScore = fixture.home.score;
    const awayScore = fixture.away.score;
    if (homeScore === null || awayScore === null) continue;

    const entries: [string, boolean, number][] = [
      [fixture.home.teamId, homeScore > awayScore, homeScore - awayScore],
      [fixture.away.teamId, awayScore > homeScore, awayScore - homeScore],
    ];

    for (const [teamId, won, diff] of entries) {
      const tally = rows.get(teamId) ?? {
        played: 0,
        wins: 0,
        losses: 0,
        mapDiff: 0,
        form: [],
      };

      tally.played += 1;
      if (won) tally.wins += 1;
      else tally.losses += 1;
      tally.mapDiff += diff;
      const result: FormResult = won ? "W" : "L";
      tally.form = [...tally.form, result].slice(-5);
      rows.set(teamId, tally);
    }
  }

  const circuits: AggregateCircuit[] = [];

  for (const [id, info] of meta) {
    const rows = groupings.get(id);
    if (!rows || rows.size === 0) continue;

    const best = Math.max(...[...rows.values()].map((tally) => tally.wins * 3));
    const table: AggregateStandingRow[] = [...rows].map(([teamId, tally]) => ({
      teamId,
      played: tally.played,
      wins: tally.wins,
      losses: tally.losses,
      mapDiff: tally.mapDiff,
      points: tally.wins * 3,
      form: tally.form,
      power: power.get(teamId) ?? ELO_SEED,
      berth: berthFor(tally.wins * 3, best),
    }));

    table.sort(
      (a, b) =>
        b.points - a.points ||
        b.mapDiff - a.mapDiff ||
        b.wins - a.wins ||
        a.teamId.localeCompare(b.teamId),
    );

    circuits.push({ id, name: info.name, region: info.region, titleId: info.titleId, rows: table });
  }

  return circuits.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildStats(
  fixtures: AggregateFixture[],
  teams: AggregateTeam[],
  power: Map<string, number>,
): AggregateStat[] {
  const names = new Map(teams.map((team) => [team.id, team.name]));
  const rows = new Map<string, AggregateStat>();

  for (const fixture of completed(fixtures)) {
    const homeScore = fixture.home.score;
    const awayScore = fixture.away.score;
    if (homeScore === null || awayScore === null) continue;

    for (const [teamId, won, diff] of [
      [fixture.home.teamId, homeScore > awayScore, homeScore - awayScore],
      [fixture.away.teamId, awayScore > homeScore, awayScore - homeScore],
    ] as [string, boolean, number][]) {
      const row = rows.get(teamId) ?? {
        teamId,
        teamName: names.get(teamId) ?? teamId,
        titleId: fixture.titleId,
        played: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        mapDiff: 0,
        power: power.get(teamId) ?? ELO_SEED,
        form: [],
      };

      row.played += 1;
      if (won) row.wins += 1;
      else row.losses += 1;
      row.mapDiff += diff;
      row.form = [...row.form, won ? "W" : "L"].slice(-5);
      rows.set(teamId, row);
    }
  }

  return [...rows.values()]
    .map((row) => ({
      ...row,
      winRate: row.played === 0 ? 0 : row.wins / row.played,
    }))
    .sort((a, b) => b.power - a.power || b.wins - a.wins);
}

/** Assembles a validated-looking snapshot from normalised fixtures. */
export function assembleSnapshot(input: {
  teams: AggregateTeam[];
  fixtures: AggregateFixture[];
  standings?: AggregateCircuit[];
  stats?: AggregateStat[];
  providers: AggregateSnapshot["providers"];
  generatedAt?: string;
}): AggregateSnapshot {
  const fixtures = dedupeFixtures(input.fixtures);
  const power = powerRatings(fixtures);
  const teams = [...new Map(input.teams.map((team) => [team.id, team])).values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    providers: input.providers,
    teams,
    fixtures,
    live: fixtures.filter((fixture) => fixture.status === "live").map((fixture) => fixture.id),
    standings: input.standings ?? buildCircuits(fixtures, teams, power),
    stats: input.stats?.length ? input.stats : buildStats(fixtures, teams, power),
    complete: input.providers.every((provider) => provider.ok || provider.skipped),
  };
}

export function isLive(status: MatchStatus): boolean {
  return status === "live";
}
