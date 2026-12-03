import { describe, expect, it } from "vitest";

import { frequentOpponents } from "@/lib/esports/opponents";
import type { Match } from "@/lib/types";

function match(
  id: string,
  home: string,
  away: string,
  homeScore: number,
  awayScore: number,
  status: Match["status"] = "completed",
): Match {
  return {
    id,
    titleId: "valorant",
    leagueId: "league",
    tournament: "Circuit",
    stage: "Group",
    status,
    startsAt: "2026-11-01T10:00:00Z",
    bestOf: 3,
    home: { teamId: home, score: homeScore },
    away: { teamId: away, score: awayScore },
  };
}

const names: Record<string, string> = {
  alpha: "Alpha",
  beta: "Beta",
  gamma: "Gamma",
};

describe("opponent discovery", () => {
  it("counts only played series against this club", () => {
    const opponents = frequentOpponents(
      "Alpha",
      [
        match("1", "alpha", "beta", 2, 1),
        match("2", "beta", "alpha", 0, 2),
        match("3", "alpha", "gamma", 3, 1),
        match("4", "alpha", "delta", 1, 1, "upcoming"),
      ],
      (id) => names[id] ?? id,
    );

    expect(opponents).toHaveLength(2);
    expect(opponents[0]).toMatchObject({ teamId: "beta", played: 2, wins: 2, losses: 0 });
    expect(opponents[1]).toMatchObject({ teamId: "gamma", played: 1, wins: 1 });
  });

  it("returns nothing when the club has no fixtures", () => {
    expect(frequentOpponents("Alpha", [], (id) => id)).toEqual([]);
  });
});
