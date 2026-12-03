import { describe, expect, it } from "vitest";

import { classifyStatus, parseRosterItem, parseVlrTeam } from "@/lib/esports/sources/vlr";

/**
 * Fixture shaped like the markup VLR served for the Avante Esports team page:
 * a header block, six roster rows, one coach row and one substitute row.
 */
const HTML = `
<title>Avante Esports: Valorant Team Profile | VLR.gg</title>
<div class="team-header">
  <div class="team-header-logo"><img src="//owcdn.net/img/team-logo.png" /></div>
  <div class="team-header-name">Avante Esports</div>
  <div class="team-header-country"><i class="flag mod-ph"></i></div>
</div>
<div class="team-roster-item">
  <a href="/player/55905/mowtiii">
    <div class="team-roster-item-name">
      <div class="team-roster-item-name-alias"><i class="flag mod-ph"></i> Mowtiii</div>
      <div class="team-roster-item-name-real">Raymart Juanitez</div>
    </div>
    <img src="//owcdn.net/img/6b0b64d218070.png" />
  </a>
</div>
<div class="team-roster-item">
  <a href="/player/12345/patootie">
    <div class="team-roster-item-name">
      <div class="team-roster-item-name-alias"><i class="flag mod-kr"></i> Patootie</div>
      <div class="team-roster-item-name-real">Kim Min-su</div>
    </div>
  </a>
</div>
<div class="team-roster-item">
  <a href="/player/99999/benchguy">
    <div class="team-roster-item-name">
      <div class="team-roster-item-name-alias">benchguy</div>
      <div class="team-roster-item-name-role">Substitute</div>
    </div>
  </a>
</div>
<div class="team-roster-item">
  <a href="/player/11111/coachguy">
    <div class="team-roster-item-name">
      <div class="team-roster-item-name-alias">coachguy</div>
      <div class="team-roster-item-name-role">Head Coach</div>
    </div>
  </a>
</div>
`;

describe("classifyStatus", () => {
  it("recognises bench and staff wording", () => {
    expect(classifyStatus("Substitute")).toBe("substitute");
    expect(classifyStatus("Inactive")).toBe("substitute");
    expect(classifyStatus("Stand-in")).toBe("substitute");
    expect(classifyStatus("Head Coach")).toBe("coach");
    expect(classifyStatus("Analyst")).toBe("analyst");
    expect(classifyStatus("Manager")).toBe("manager");
    expect(classifyStatus("Mowtiii")).toBe("active");
  });
});

describe("parseRosterItem", () => {
  it("reads IGN, real name, flag, portrait and profile link", () => {
    const chunk = HTML.split('class="team-roster-item"')[1];
    const player = parseRosterItem(chunk);

    expect(player).not.toBeNull();
    expect(player?.ign).toBe("Mowtiii");
    expect(player?.realName).toBe("Raymart Juanitez");
    expect(player?.countryIso2).toBe("ph");
    expect(player?.countryLabel).toBe("Philippines");
    expect(player?.portraitUrl).toBe("https://owcdn.net/img/6b0b64d218070.png");
    expect(player?.profileUrl).toBe("https://www.vlr.gg/player/55905/mowtiii");
    expect(player?.status).toBe("active");
  });

  it("returns null for a chunk that is not a player row", () => {
    expect(parseRosterItem("<div>nothing here</div>")).toBeNull();
  });
});

describe("parseVlrTeam", () => {
  const team = parseVlrTeam(HTML, "avante-esports");

  it("reads the team header", () => {
    expect(team.name).toBe("Avante Esports");
    expect(team.countryIso2).toBe("ph");
    expect(team.logoUrl).toBe("https://owcdn.net/img/team-logo.png");
    expect(team.sourceUrl).toBe("https://www.vlr.gg/team/avante-esports");
  });

  it("keeps starters, substitutes and coaches apart", () => {
    expect(team.players.map((player) => player.ign)).toEqual([
      "Mowtiii",
      "Patootie",
      "benchguy",
      "coachguy",
    ]);
    expect(team.players.filter((player) => player.status === "active")).toHaveLength(2);
    expect(team.players.find((player) => player.ign === "benchguy")?.status).toBe("substitute");
    expect(team.players.find((player) => player.ign === "coachguy")?.status).toBe("coach");
  });

  it("de-duplicates a player listed twice", () => {
    const doubled = HTML + HTML.split('class="team-roster-item"')[1];
    const parsed = parseVlrTeam(doubled, "avante-esports");
    expect(parsed.players.filter((player) => player.ign === "Mowtiii")).toHaveLength(1);
  });

  it("does not invent a roster when the page has no rows", () => {
    const parsed = parseVlrTeam("<div class=\"team-header-name\">Empty FC</div>", "empty-fc");
    expect(parsed.players).toEqual([]);
    expect(parsed.name).toBe("Empty FC");
  });
});
