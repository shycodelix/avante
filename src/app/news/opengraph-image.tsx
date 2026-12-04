import { OG_SIZE, teamImage } from "@/lib/og";

export const alt = "The Avante newsroom";
export const size = OG_SIZE;
export const contentType = "image/png";

/** The newsroom's card; a story route generates its own. */
export default function OpengraphImage() {
  return teamImage({
    name: "Newsroom",
    kicker: "Reporting · every story, newest first",
    meta: ["News", "Features"],
  });
}
