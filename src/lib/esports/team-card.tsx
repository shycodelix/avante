import { ImageResponse } from "next/og";

import { ogBackdrop, ogFonts, ogLockup } from "@/lib/brand/og";
import { activeRoster, staff, substitutes } from "@/lib/esports/sync";
import type { ProTeam } from "@/lib/esports/types";

export type TeamCardVariant = "roster" | "staff";

export const TEAM_CARD_SIZE = { width: 1200, height: 630 };

const COLORS = {
  background: "#070707",
  text: "#e8e8e8",
  muted: "#8a8a8a",
  body: "#cfcfcf",
  rule: "#2a2a2a",
};

/**
 * Team share card.
 *
 * Two variants, both built from the synced roster: `roster` lists the starters,
 * `staff` lists the coaching group. A team with no synced roster falls back to the
 * house card rather than a blank frame. Type and mark come from the brand kit, so
 * a team link unfurls in the same identity as the rest of the site.
 */
export async function renderTeamCard(
  team: ProTeam | undefined,
  variant: TeamCardVariant,
) {
  const starters = team ? activeRoster(team) : [];
  const bench = team ? substitutes(team) : [];
  const coaches = team ? staff(team) : [];

  const heading = team ? team.name : "Live rosters, as published";
  const subtitle =
    variant === "staff"
      ? coaches
          .map((player) => `${player.ign}${player.role ? ` · ${player.role}` : ""}`)
          .join(" · ") || "No coaching staff published by the source right now"
      : starters.map((player) => player.ign).join(" · ") ||
        "No roster published by the source right now";

  const [fonts, lockup, backdrop] = await Promise.all([
    ogFonts(),
    ogLockup(),
    ogBackdrop(),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          background: COLORS.background,
          color: COLORS.text,
          padding: "58px 72px 54px",
        }}
      >
        {backdrop ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={backdrop}
            alt=""
            width={1200}
            height={630}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            background:
              "linear-gradient(180deg, rgba(7,7,7,0.6) 0%, rgba(7,7,7,0.2) 45%, rgba(7,7,7,0.9) 100%)",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {lockup ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lockup} alt="" width={240} height={69} />
          ) : (
            <div
              style={{
                display: "flex",
                fontFamily: "IT Kroxen",
                fontWeight: 900,
                fontSize: 28,
              }}
            >
              AVANTE ESPORTS
            </div>
          )}
          <div
            style={{
              display: "flex",
              fontFamily: "Helvena",
              fontWeight: 500,
              fontSize: 18,
              letterSpacing: 2.4,
              textTransform: "uppercase",
              color: COLORS.muted,
            }}
          >
            {team
              ? `${team.game ?? "esports"} · ${variant}`.toUpperCase()
              : "ROSTER"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: 1040,
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "IT Kroxen",
              fontWeight: 900,
              fontSize: team && team.name.length > 16 ? 74 : 96,
              lineHeight: 1,
              letterSpacing: -1.6,
              textTransform: "uppercase",
            }}
          >
            {heading}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontFamily: "Helvena",
              fontWeight: variant === "staff" ? 400 : 500,
              fontSize: variant === "staff" ? 26 : 30,
              color: COLORS.body,
              lineHeight: 1.35,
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
            paddingTop: 20,
            fontFamily: "Helvena",
            fontWeight: 400,
            fontSize: 20,
            color: COLORS.muted,
          }}
        >
          <div style={{ display: "flex" }}>
            {team
              ? `${starters.length} active · ${bench.length} substitutes · ${coaches.length} staff`
              : "avanteesports.vercel.app/teams"}
          </div>
          <div style={{ display: "flex", color: COLORS.text, letterSpacing: 1 }}>
            @avanteesports.gg
          </div>
        </div>
      </div>
    ),
    { ...TEAM_CARD_SIZE, fonts },
  );
}
