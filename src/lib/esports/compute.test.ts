import { describe, expect, it } from "vitest";

import type { AggregateFixture, AggregateTeam } from "@/lib/esports/aggregate";
import {
  assembleSnapshot,
  buildCircuits,
  buildStats,
  dedupeFixtures,
  powerRatings,
} from "@/lib/esports/compute";

function fixture(overrides: Partial<AggregateFixture> = {}): AggregateFixture {
  return {
    id: "a",
    titleId: "valorant",
    leagueId: "ps-league-vct-pacific",
    tournament: "VCT Pacific",
    stage: "Group",
    status: "completed",
    startsAt: "2026-12-01T10:00:00Z",
    bestOf: 3,
    home: { teamId: "ps-1", score: 2 },
    away: { teamId: "ps-2", score: 0 },
    region: "pacific",
    sources: ["pandascore"],
    ...overrides,
  };
}

function team(id: string, name: string, region = "pacific"): AggregateTeam {
  return {
    id,
    name,
    short: name.slice(0, 3).toUpperCase(),
    titleId: "valorant",
    region,
    accent: "#2f4bff",
  };
}

describe("dedupeFixtures", () => {
  it("merges the same series from two providers and keeps both credited", () => {
    const merged = dedupeFixtures([
      fixture({ id: "a" }),
      fixture({
        id: "b",
        status: "live",
        startsAt: "2026-12-01T10:04:00Z",
        sources: ["opendota"],
      }),
    ]);

    expect(merged).toHaveLength(1);
    expect(merged[0].status).toBe("live");
    expect([...merged[0].sources].sort()).toEqual(["opendota", "pandascore"]);
  });

  it("keeps fixtures that are genuinely different series apart", () => {
    const merged = dedupeFixtures([
      fixture({ id: "a" }),
      fixture({ id: "b", startsAt: "2026-12-02T10:00:00Z" }),
    ]);

    expect(merged).toHaveLength(2);
  });
});

describe("powerRatings", () => {
  it("moves the winner up and the loser down from the 1500 seed", () => {
    const ratings = powerRatings([fixture()]);

    expect(ratings.get("ps-1")).toBeGreaterThan(1500);
    expect(ratings.get("ps-2")).toBeLessThan(1500);
    // A symmetric result leaves the pair's total rating unchanged.
    expect((ratings.get("ps-1") ?? 0) + (ratings.get("ps-2") ?? 0)).toBe(3000);
  });

  it("ignores series without a decided score", () => {
    const ratings = powerRatings([
      fixture({ home: { teamId: "ps-1", score: null }, away: { teamId: "ps-2", score: null } }),
    ]);

    expect(ratings.size).toBe(0);
  });
});

describe("buildCircuits", () => {
  it("groups VALORANT by broadcast region and ranks by match points", () => {
    const fixtures = [
      fixture({ id: "a" }),
      fixture({ id: "b", away: { teamId: "ps-3", score: 1 }, home: { teamId: "ps-1", score: 2 } }),
    ];
    const circuits = buildCircuits(
      fixtures,
      [team("ps-1", "One"), team("ps-2", "Two"), team("ps-3", "Three")],
      powerRatings(fixtures),
    );

    expect(circuits).toHaveLength(1);
    expect(circuits[0].id).toBe("vct-pacific");
    expect(circuits[0].rows[0].teamId).toBe("ps-1");
    expect(circuits[0].rows[0].points).toBe(6);
    expect(circuits[0].rows[0].form).toEqual(["W", "W"]);
    expect(circuits[0].rows[0].berth).toBe("direct_invite");
    expect(circuits[0].rows.at(-1)?.berth).toBe("eliminated");
  });

  it("keeps Dota 2 in one pro circuit even across leagues", () => {
    const fixtures = [
      fixture({ id: "a", titleId: "dota-2", leagueId: "od-1" }),
      fixture({
        id: "b",
        titleId: "dota-2",
        leagueId: "od-2",
        startsAt: "2026-12-02T10:00:00Z",
        home: { teamId: "ps-3", score: 1 },
        away: { teamId: "ps-4", score: 2 },
      }),
    ];
    const circuits = buildCircuits(fixtures, [], new Map());

    expect(circuits).toHaveLength(1);
    expect(circuits[0].id).toBe("dota-pro-circuit");
  });
});

describe("buildStats", () => {
  it("counts every series and derives a win rate", () => {
    const stats = buildStats(
      [
        fixture({ id: "a" }),
        fixture({
          id: "b",
          startsAt: "2026-12-02T10:00:00Z",
          home: { teamId: "ps-2", score: 2 },
          away: { teamId: "ps-1", score: 1 },
        }),
      ],
      [team("ps-1", "One"), team("ps-2", "Two")],
      new Map(),
    );

    const one = stats.find((row) => row.teamId === "ps-1");
    expect(one?.played).toBe(2);
    expect(one?.wins).toBe(1);
    expect(one?.winRate).toBe(0.5);
  });
});

describe("assembleSnapshot", () => {
  it("deduplicates clubs and records whether every provider answered", () => {
    const snapshot = assembleSnapshot({
      teams: [team("ps-1", "One"), team("ps-1", "One")],
      fixtures: [fixture()],
      providers: [
        { id: "pandascore", ok: true, latencyMs: 12, items: 1 },
        { id: "opendota", ok: false, latencyMs: 0, items: 0, error: "HTTP 500" },
      ],
    });

    expect(snapshot.teams).toHaveLength(1);
    expect(snapshot.complete).toBe(false);
    expect(snapshot.live).toEqual([]);
    expect(snapshot.standings.length).toBeGreaterThan(0);
  });
});
