import { OG_SIZE, teamImage } from "@/lib/og";
import { VALORANT_RESULTS, VALORANT_TEAM } from "@/data/valorant";

export const alt = "Avante Esports — VALORANT division card";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The division's own card: the mark, the team, and the figures the page prints. */
export default function OpengraphImage() {
  return teamImage({
    name: VALORANT_TEAM.name,
    kicker: `${VALORANT_TEAM.division} · ${VALORANT_TEAM.country}`,
    meta: [
      `Rank #${VALORANT_TEAM.rank} ${VALORANT_TEAM.region}`,
      `Rating ${VALORANT_TEAM.rating}`,
      `${VALORANT_TEAM.record.wins}–${VALORANT_TEAM.record.losses} in ${VALORANT_RESULTS.length} recent series`,
    ],
  });
}
