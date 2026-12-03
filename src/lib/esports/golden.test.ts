import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { AggregateFixture, AggregateTeam } from "@/lib/esports/aggregate";
import { assembleSnapshot } from "@/lib/esports/compute";

/**
 * Cross-language golden test.
 *
 * The same input fixtures go through this TypeScript compute and through
 * `cargo test` in `api/esports-aggregator/src/compute.rs`, and both compare
 * against one expected JSON file. A rule change made in only one runtime fails a
 * test on that side, which is the parity contract the roadmap asked for.
 *
 * Regenerate deliberately with `UPDATE_GOLDEN=1 npm test -- golden`.
 */

const root = process.cwd();
const FIXTURES = join(root, "tests", "fixtures");
const input = JSON.parse(
  readFileSync(join(FIXTURES, "golden-input.json"), "utf8"),
) as AggregateFixture[];
const expectedPath = join(FIXTURES, "golden-expected.json");

const teams: AggregateTeam[] = [
  ["g-alpha", "Alpha", "ALP", "valorant", "pacific"],
  ["g-beta", "Beta", "BET", "valorant", "pacific"],
  ["g-gamma", "Gamma", "GAM", "valorant", "pacific"],
  ["g-delta", "Delta", "DEL", "valorant", "pacific"],
  ["g-dota-x", "Dota X", "DX", "dota-2", "global"],
  ["g-dota-y", "Dota Y", "DY", "dota-2", "global"],
].map(([id, name, short, titleId, region]) => ({
  id,
  name,
  short,
  titleId: titleId as AggregateTeam["titleId"],
  region,
  accent: "#2f4bff",
}));

function normalise() {
  const snapshot = assembleSnapshot({
    teams,
    fixtures: input,
    providers: [
      { id: "pandascore", ok: true, latencyMs: 10, items: 4 },
      { id: "opendota", ok: true, latencyMs: 12, items: 1 },
    ],
    generatedAt: "2026-11-05T00:00:00.000Z",
  });

  const by = <T extends { id?: string; teamId?: string }>(list: T[]) =>
    [...list].sort((a, b) => (a.id ?? a.teamId ?? "").localeCompare(b.id ?? b.teamId ?? ""));

  return {
    fixtures: by(snapshot.fixtures)
      .map((fixture) => ({
        id: fixture.id,
        status: fixture.status,
        home: fixture.home.score,
        away: fixture.away.score,
        sources: [...fixture.sources].sort(),
      })),
    circuits: by(snapshot.standings).map((circuit) => ({
      id: circuit.id,
      rows: by(circuit.rows).map((row) => ({
        teamId: row.teamId,
        played: row.played,
        wins: row.wins,
        losses: row.losses,
        mapDiff: row.mapDiff,
        points: row.points,
        power: row.power,
        form: row.form,
        berth: row.berth,
      })),
    })),
    stats: by(snapshot.stats).map((row) => ({
      teamId: row.teamId,
      played: row.played,
      wins: row.wins,
      losses: row.losses,
      mapDiff: row.mapDiff,
      power: row.power,
      // Basis points keep the value integral, so JSON number formatting cannot differ
      // between Rust and JavaScript (1 vs 1.0) for the same ratio.
      winRate: Math.round(row.winRate * 1000),
      form: row.form,
    })),
  };
}

describe("cross-language golden snapshot", () => {
  it("matches the shared expected output", () => {
    const actual = normalise();

    if (process.env.UPDATE_GOLDEN === "1") {
      writeFileSync(expectedPath, `${JSON.stringify(actual, null, 2)}\n`, "utf8");
    }

    const expected: unknown = JSON.parse(readFileSync(expectedPath, "utf8"));
    expect(actual).toEqual(expected);
  });

  it("promotes the live duplicate and keeps both providers credited", () => {
    const snapshot = assembleSnapshot({
      teams,
      fixtures: input,
      providers: [{ id: "parity", ok: true, latencyMs: 0, items: input.length }],
    });

    const merged = snapshot.fixtures.find((fixture) =>
      fixture.id === "g2" || fixture.id === "g2-live",
    );

    expect(merged?.status).toBe("live");
    expect([...(merged?.sources ?? [])].sort()).toEqual(["opendota", "pandascore"]);
    expect(snapshot.live).toContain("g2-live");
  });
});
