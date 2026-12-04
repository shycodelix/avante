import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Tournaments and brackets — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The tournaments hub's card. */
export default function OpengraphImage() {
  return teamImage({
    name: "Tournaments",
    kicker: "Listings · brackets when published",
    meta: ["By title", "Live & upcoming"],
  });
}
