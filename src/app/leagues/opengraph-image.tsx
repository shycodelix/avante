import { getTitles } from "@/lib/content";
import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Tournament standings — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * The standings hub card. It uses the same layout as a team card — mark, title,
 * kicker and the figures printed on the page — because a hub and a team card
 * are the same object to an unfurler: a name, a subject and a few counts.
 */
export default function OpengraphImage() {
  return teamImage({
    name: "Tournament standings",
    kicker: "Leagues · event tables",
    meta: [`${getTitles().length} titles`, "Event tables"],
  });
}
