import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Events calendar — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The calendar hub card, in the same frame as a team card. */
export default function OpengraphImage() {
  return teamImage({
    name: "Events",
    kicker: "Events · LAN, online & studio",
    meta: ["Cebu · PH", "PHT"],
  });
}
