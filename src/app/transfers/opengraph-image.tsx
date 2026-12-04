import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "Transfer tracker — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * The transfers desk card. The desk renders a notice until a verified feed is
 * configured (`TRANSFERS_FEED_URL`), but the route exists either way, so a
 * shared link unfurls with the desk's own card rather than the root image.
 */
export default function OpengraphImage() {
  return teamImage({
    name: "Transfer tracker",
    kicker: "Transfers · roster moves",
    meta: ["Roster moves", "Verified feeds only"],
  });
}
