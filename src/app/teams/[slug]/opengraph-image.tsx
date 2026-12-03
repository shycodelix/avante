import { ImageResponse } from "next/og";

import { activeRoster, getProTeam, staff, substitutes } from "@/lib/esports/sync";

export const alt = "Avante Esports — live team roster";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Share card for a team page.
 *
 * Built from the synced roster, so the card cannot advertise a lineup the page
 * does not show. A team with no synced roster falls back to the house card rather
 * than a blank frame.
 */
export default async function TeamOpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const team = await getProTeam(slug);

  const starters = team ? activeRoster(team) : [];
  const bench = team ? substitutes(team) : [];
  const coaches = team ? staff(team) : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0c0d",
          color: "#f1ede3",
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
            color: "#8b8f92",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", width: 16, height: 16, background: "#2f4bff" }} />
            <div style={{ display: "flex" }}>Avante Esports · Teams</div>
          </div>
          <div style={{ display: "flex" }}>
            {team ? (team.game ?? "esports").toUpperCase() : "ROSTER"}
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
            {team ? team.name : "Live rosters, as published"}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontSize: 30,
              color: "#c9c4b8",
              lineHeight: 1.35,
              maxWidth: 1000,
            }}
          >
            {team
              ? starters.slice(0, 5).map((player) => player.ign).join(" · ") ||
                "No roster published by the source right now"
              : "Extracted from public team profiles"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #2a2f31",
            paddingTop: 24,
            fontSize: 22,
            color: "#8b8f92",
          }}
        >
          <div style={{ display: "flex" }}>
            {team
              ? `${starters.length} active · ${bench.length} substitutes · ${coaches.length} staff`
              : "avanteesports.vercel.app/teams"}
          </div>
          <div style={{ display: "flex", color: "#2f4bff", letterSpacing: 1 }}>
            @avanteesports.gg
          </div>
        </div>
      </div>
    ),
    size,
  );
}
