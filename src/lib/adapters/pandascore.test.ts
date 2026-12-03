import { describe, expect, it } from "vitest";

import { mapPandaScoreMatch, mapPandaScoreMatches } from "@/lib/adapters/pandascore";

const runningMatch = {
  id: 9001,
  name: "Avante vs Cebu Kings",
  status: "running",
  begin_at: "2026-12-03T10:00:00Z",
  number_of_games: 3,
  videogame: { id: 1, slug: "league-of-legends" },
  league: { id: 4197, name: "LCP" },
  serie: { full_name: "LCP 2027 Spring" },
  tournament: { name: "Playoffs" },
  opponents: [
    { opponent: { id: 11, name: "Avante", acronym: "AVT" } },
    { opponent: { id: 12, name: "Cebu Kings", acronym: null } },
  ],
  results: [
    { team_id: 11, score: 2 },
    { team_id: 12, score: 1 },
  ],
  streams_list: [{ raw_url: "https://example.com/live" }],
};

const finishedMatch = {
  id: 9002,
  status: "finished",
  begin_at: "2026-12-01T08:00:00Z",
  number_of_games: 5,
  videogame: { slug: "valorant" },
  league: { name: "VCT Pacific" },
  name: "Davao Forge vs Manila Vipers",
  opponents: [
    { opponent: { id: 21, name: "Davao Forge", acronym: "DVO" } },
    { opponent: { id: 22, name: "Manila Vipers", acronym: "MNL" } },
  ],
  results: [
    { team_id: 21, score: 3 },
    { team_id: 22, score: 2 },
  ],
  maps: [
    { name: "Ascent", results: [{ team_id: 21, score: 13 }, { team_id: 22, score: 9 }] },
    { name: "Haven", results: [{ team_id: 21, score: 11 }, { team_id: 22, score: 13 }] },
  ],
};

describe("mapPandaScoreMatch", () => {
  it("maps a running match onto the domain model", () => {
    const mapped = mapPandaScoreMatch(runningMatch);
    expect(mapped).not.toBeNull();

    const { match, teams } = mapped!;
    expect(match.id).toBe("ps-match-9001");
    expect(match.titleId).toBe("league-of-legends");
    expect(match.status).toBe("live");
    expect(match.bestOf).toBe(3);
    expect(match.leagueId).toBe("ps-league-4197");
    expect(match.tournament).toBe("LCP 2027 Spring");
    expect(match.stage).toBe("Playoffs");
    expect(match.home).toEqual({ teamId: "ps-11", score: 2 });
    expect(match.away).toEqual({ teamId: "ps-12", score: 1 });
    expect(match.stream).toBe("https://example.com/live");
    expect(Date.parse(match.startsAt)).toBe(Date.parse("2026-12-03T10:00:00Z"));

    expect(teams.map((team) => team.name)).toEqual(["Avante", "Cebu Kings"]);
    // A missing acronym falls back to the first letters of the name.
    expect(teams[1].short).toBe("CEB");
    expect(teams[0].titleId).toBe("league-of-legends");
  });

  it("keeps scores null for fixtures that have not started", () => {
    const mapped = mapPandaScoreMatch({
      ...runningMatch,
      id: 9003,
      status: "not_started",
      results: [],
    });

    expect(mapped?.match.status).toBe("upcoming");
    expect(mapped?.match.home.score).toBeNull();
    expect(mapped?.match.away.score).toBeNull();
    expect(mapped?.match.maps).toBeUndefined();
  });

  it("maps completed maps in opponent order", () => {
    const mapped = mapPandaScoreMatch(finishedMatch);
    expect(mapped?.match.bestOf).toBe(5);
    expect(mapped?.match.maps).toEqual([
      { name: "Ascent", scoreA: 13, scoreB: 9 },
      { name: "Haven", scoreA: 11, scoreB: 13 },
    ]);
  });

  it("drops matches it cannot represent instead of guessing", () => {
    expect(mapPandaScoreMatch(null)).toBeNull();
    expect(mapPandaScoreMatch("nope")).toBeNull();
    // Unknown video game.
    expect(
      mapPandaScoreMatch({ ...runningMatch, videogame: { slug: "starcraft-2" } }),
    ).toBeNull();
    // Unknown state.
    expect(mapPandaScoreMatch({ ...runningMatch, status: "canceled" })).toBeNull();
    // Unparseable start time.
    expect(
      mapPandaScoreMatch({ ...finishedMatch, begin_at: null, scheduled_at: "soon" }),
    ).toBeNull();
    // Fewer than two opponents.
    expect(
      mapPandaScoreMatch({ ...runningMatch, opponents: [runningMatch.opponents[0]] }),
    ).toBeNull();
  });
});

describe("mapPandaScoreMatches", () => {
  it("accepts a bare array and an envelope, de-duplicating teams", () => {
    const payload = [runningMatch, finishedMatch, { id: 9004, videogame: { slug: "chess" } }];

    const fromArray = mapPandaScoreMatches(payload);
    expect(fromArray.matches).toHaveLength(2);
    expect(fromArray.teams).toHaveLength(4);

    const fromEnvelope = mapPandaScoreMatches({ data: payload });
    expect(fromEnvelope.matches.map((match) => match.id)).toEqual([
      "ps-match-9001",
      "ps-match-9002",
    ]);
  });

  it("returns an empty result for an unusable payload", () => {
    expect(mapPandaScoreMatches(null)).toEqual({ matches: [], teams: [] });
    expect(mapPandaScoreMatches({ data: "nope" })).toEqual({ matches: [], teams: [] });
  });

  it("gives the same club the same accent every time", () => {
    const first = mapPandaScoreMatches([runningMatch]).teams[0].accent;
    const second = mapPandaScoreMatches([runningMatch]).teams[0].accent;
    expect(first).toBe(second);
  });
});
