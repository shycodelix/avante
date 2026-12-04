import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Matches and fixtures — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The live board's card, in the same frame as a team card. */
export default function OpengraphImage() {
  return teamImage({
    name: "The live board",
    kicker: "Matches · scores & fixtures",
    meta: ["Live", "Results"],
  });
}
