import { describe, expect, it } from "vitest";

import {
  circuitToLeague,
  fixtureToMatch,
  isAggregateSnapshot,
  parseAggregateSnapshot,
  type AggregateCircuit,
  type AggregateFixture,
} from "@/lib/esports/aggregate";

const fixture: AggregateFixture = {
  id: "ps-match-1",
  titleId: "valorant",
  leagueId: "ps-league-vct-pacific",
  tournament: "VCT Pacific",
  stage: "Group",
  status: "upcoming",
  startsAt: "2026-12-04T10:00:00Z",
  bestOf: 3,
  home: { teamId: "ps-1", score: null },
  away: { teamId: "ps-2", score: null },
  region: "pacific",
  sources: ["pandascore"],
};

const circuit: AggregateCircuit = {
  id: "vct-pacific",
  name: "VCT Pacific",
  region: "pacific",
  titleId: "valorant",
  rows: [
    {
      teamId: "ps-1",
      played: 4,
      wins: 3,
      losses: 1,
      mapDiff: 3,
      points: 9,
      form: ["W", "L", "W", "W"],
      power: 1584,
      berth: "direct_invite",
    },
  ],
};

function snapshot() {
  return {
    generatedAt: "2026-12-03T00:00:00.000Z",
    providers: [{ id: "pandascore", ok: true, latencyMs: 90, items: 1 }],
    teams: [
      {
        id: "ps-1",
        name: "One",
        short: "ONE",
        titleId: "valorant",
        region: "pacific",
        accent: "#2f4bff",
      },
    ],
    fixtures: [fixture],
    live: [],
    standings: [circuit],
    stats: [],
    complete: true,
  };
}

describe("parseAggregateSnapshot", () => {
  it("accepts a well-formed payload", () => {
    const parsed = parseAggregateSnapshot(snapshot());
    expect(parsed?.fixtures).toHaveLength(1);
    expect(isAggregateSnapshot(parsed)).toBe(true);
  });

  it("rejects a payload with no fixtures and no stats", () => {
    expect(parseAggregateSnapshot({ ...snapshot(), fixtures: [] })).toBeNull();
  });

  it("rejects an unknown title, a bad status and an unparseable date", () => {
    expect(
      parseAggregateSnapshot({
        ...snapshot(),
        fixtures: [{ ...fixture, titleId: "chess" }],
      }),
    ).toBeNull();
    expect(
      parseAggregateSnapshot({
        ...snapshot(),
        fixtures: [{ ...fixture, status: "paused" }],
      }),
    ).toBeNull();
    expect(
      parseAggregateSnapshot({
        ...snapshot(),
        fixtures: [{ ...fixture, startsAt: "tomorrow" }],
      }),
    ).toBeNull();
  });

  it("drops a malformed fixture instead of the whole batch", () => {
    const parsed = parseAggregateSnapshot({
      ...snapshot(),
      fixtures: [fixture, { ...fixture, id: "" }],
    });

    expect(parsed?.fixtures).toHaveLength(1);
  });

  it("rejects a non-object entirely", () => {
    expect(parseAggregateSnapshot("nope")).toBeNull();
    expect(parseAggregateSnapshot(null)).toBeNull();
  });
});

describe("fixtureToMatch", () => {
  it("keeps an unstarted series scoreless", () => {
    const match = fixtureToMatch(fixture);
    expect(match.home.score).toBeNull();
    expect(match.status).toBe("upcoming");
    expect(match.bestOf).toBe(3);
  });
});

describe("circuitToLeague", () => {
  it("labels the table as derived rather than official", () => {
    const league = circuitToLeague(circuit, "2026-12-03T00:00:00.000Z");

    expect(league.id).toBe("vct-pacific");
    expect(league.region).toBe("APAC");
    expect(league.season).toBe("2026 season");
    expect(league.tier).toBe("Derived");
    expect(league.prizePool).toBe("Not published");
    expect(league.description).toContain("not an official circuit table");
    expect(league.standings[0].form).toEqual(["W", "L", "W", "W"]);
  });
});
