import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { mergeExtracted } from "@/lib/esports/merge";
import { parseLiquipediaRoster } from "@/lib/esports/sources/liquipedia";
import { parseVlrTeam } from "@/lib/esports/sources/vlr";
import type { ExtractedTeam } from "@/lib/esports/types";

const fixtures = join(process.cwd(), "tests", "fixtures");
const vlr = parseVlrTeam(
  readFileSync(join(fixtures, "vlr-team.html"), "utf8"),
  "team-liquid",
);
const liquipediaPlayers = parseLiquipediaRoster(
  readFileSync(join(fixtures, "liquipedia-team.html"), "utf8"),
);
const liquipedia: ExtractedTeam = {
  source: "liquipedia",
  sourceUrl: "https://liquipedia.net/valorant/Team_Liquid",
  slug: "team-liquid",
  name: "Team Liquid",
  countryIso2: "us",
  game: "valorant",
  players: liquipediaPlayers,
};

describe("multi-source merge", () => {
  it("keeps the primary source's order and fills gaps from the secondary", () => {
    const merged = mergeExtracted("team-liquid", [liquipedia, vlr], "2026-11-05T00:00:00.000Z");

    expect(merged?.source).toBe("vlr");
    expect(merged?.name).toBe("Team Liquid");
    expect(merged?.players[0]?.ign).toBe("zeek");
    // VLR supplied the country for zeek; the merged record still has it.
    expect(merged?.players[0]?.countryIso2).toBe("us");
    // Liquipedia is credited even though it only contributed one gap.
    expect(merged?.sources?.map((source) => source.id).sort()).toEqual(["liquipedia", "vlr"]);
  });

  it("adds a player that only the lower-priority source listed", () => {
    const onlySecondary: ExtractedTeam = {
      ...liquipedia,
      players: [
        ...liquipedia.players,
        { id: "lp-extra", ign: "extra", status: "active" },
      ],
    };

    const merged = mergeExtracted("team-liquid", [vlr, onlySecondary]);
    expect(merged?.players.some((player) => player.ign === "extra")).toBe(true);
  });

  it("returns null when no source produced a roster", () => {
    expect(mergeExtracted("team-liquid", [null, undefined])).toBeNull();
  });
});
