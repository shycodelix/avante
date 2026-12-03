import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { parseVlrMatches, parseVlrTimestamp } from "@/lib/esports/sources/vlr-matches";
import { parseVlrTeam } from "@/lib/esports/sources/vlr";

const fixtures = join(process.cwd(), "tests", "fixtures");
const teamHtml = readFileSync(join(fixtures, "vlr-team.html"), "utf8");
const matchesHtml = readFileSync(join(fixtures, "vlr-matches.html"), "utf8");

describe("VLR roster extraction", () => {
  const team = parseVlrTeam(teamHtml, "team-liquid");

  it("reads the header and de-duplicates repeated roster modules", () => {
    expect(team.name).toBe("Team Liquid");
    expect(team.countryIso2).toBe("us");
    expect(team.logoUrl).toBe("https://owcdn.net/img/liquid.png");

    const zeek = team.players.filter((player) => player.ign === "zeek");
    expect(zeek).toHaveLength(1);
    expect(zeek[0]?.realName).toBe("Alexander Smith");
    expect(zeek[0]?.role).toBe("Duelist");
    expect(zeek[0]?.status).toBe("active");
  });

  it("classifies a substitute from the printed role", () => {
    const bench = team.players.find((player) => player.ign === "benchguy");
    expect(bench?.status).toBe("substitute");
  });

  it("merges the separate staff module with the right statuses", () => {
    const coach = team.players.find((player) => player.ign === "coach");
    const analyst = team.players.find((player) => player.ign === "analyst");
    const manager = team.players.find((player) => player.ign === "manager");

    expect(coach?.status).toBe("coach");
    expect(coach?.realName).toBe("Jordan Bell");
    expect(analyst?.status).toBe("analyst");
    expect(manager?.status).toBe("manager");
    expect(team.players.filter((player) => player.status === "active")).toHaveLength(2);
  });
});

describe("VLR match extraction", () => {
  const matches = parseVlrMatches(matchesHtml);

  it("reads every card with its event, stage and series score", () => {
    expect(matches).toHaveLength(3);

    const upcoming = matches.find((match) => match.id === "502165");
    expect(upcoming).toMatchObject({
      status: "upcoming",
      event: "Pacific Ascension",
      stage: "Group Stage",
      dateLabel: "2026/12/04",
      timeLabel: "10:00",
      home: { name: "Alpha", score: 2 },
      away: { name: "Beta", score: 1 },
    });
    expect(upcoming?.url).toBe("https://www.vlr.gg/502165/alpha-vs-beta");
  });

  it("distinguishes completed and live cards", () => {
    expect(matches.find((match) => match.id === "502166")?.status).toBe("completed");
    expect(matches.find((match) => match.id === "502167")?.status).toBe("live");
  });

  it("parses a printed timestamp without assuming a timezone", () => {
    expect(parseVlrTimestamp("2026/12/04 10:00")).toBe("2026-12-04T10:00:00Z");
    expect(parseVlrTimestamp("tbd")).toBeNull();
  });
});
