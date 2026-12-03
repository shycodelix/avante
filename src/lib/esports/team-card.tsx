import { ImageResponse } from "next/og";

import { activeRoster, staff, substitutes } from "@/lib/esports/sync";
import type { ProTeam } from "@/lib/esports/types";

export type TeamCardVariant = "roster" | "staff";

export const TEAM_CARD_SIZE = { width: 1200, height: 630 };

const COLORS = {
  background: "#0a0c0d",
  text: "#f1ede3",
  muted: "#8b8f92",
  body: "#c9c4b8",
  accent: "#2f4bff",
  rule: "#2a2f31",
};

/**
 * Team share card.
 *
 * Two variants, both built from the synced roster: `roster` lists the starters,
 * `staff` lists the coaching group. A team with no synced roster falls back to
 * the house card rather than a blank frame.
 */
export function renderTeamCard(team: ProTeam | undefined, variant: TeamCardVariant) {
  const starters = team ? activeRoster(team) : [];
  const bench = team ? substitutes(team) : [];
  const coaches = team ? staff(team) : [];

  const heading = team ? team.name : "Live rosters, as published";
  const subtitle =
    variant === "staff"
      ? coaches.map((player) => `${player.ign}${player.role ? ` · ${player.role}` : ""}`).join(" · ") ||
        "No coaching staff published by the source right now"
      : starters.map((player) => player.ign).join(" · ") ||
        "No roster published by the source right now";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: COLORS.background,
          color: COLORS.text,
          padding: "64px 72px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 1,
            textTransform: "uppercase",
            color: COLORS.muted,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", width: 16, height: 16, background: COLORS.accent }} />
            <div style={{ display: "flex" }}>Avante Esports · Teams</div>
          </div>
          <div style={{ display: "flex" }}>
            {team ? `${team.game ?? "esports"} · ${variant}`.toUpperCase() : "ROSTER"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: team && team.name.length > 16 ? 78 : 104,
              lineHeight: 1,
              letterSpacing: -3,
              fontWeight: 700,
              maxWidth: 1056,
            }}
          >
            {heading}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontSize: variant === "staff" ? 26 : 30,
              color: COLORS.body,
              lineHeight: 1.35,
              maxWidth: 1000,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${COLORS.rule}`,
            paddingTop: 24,
            fontSize: 22,
            color: COLORS.muted,
          }}
        >
          <div style={{ display: "flex" }}>
            {team
              ? `${starters.length} active · ${bench.length} substitutes · ${coaches.length} staff`
              : "avanteesports.vercel.app/teams"}
          </div>
          <div style={{ display: "flex", color: COLORS.accent, letterSpacing: 1 }}>
            @avanteesports.gg
          </div>
        </div>
      </div>
    ),
    TEAM_CARD_SIZE,
  );
}
