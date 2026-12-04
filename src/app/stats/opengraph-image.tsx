import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Team and player stats — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The stats hub's card: provider-derived records, no invented metric. */
export default function OpengraphImage() {
  return teamImage({
    name: "Team & player stats",
    kicker: "Stats · what the feeds report",
    meta: ["Recent form", "OpenDota"],
  });
}
