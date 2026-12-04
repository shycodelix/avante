import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "About Avante Esports — four pillars, one studio";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The agency portfolio's card. */
export default function OpengraphImage() {
  return teamImage({
    name: "About Avante",
    kicker: "Four pillars · one studio",
    meta: ["Cebu · PH", "Since 2019"],
  });
}
