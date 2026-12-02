import { OG_SIZE, brandImage, teamImage } from "@/lib/og";
import { titleById } from "@/data/catalogue";
import { getTeam } from "@/lib/content";
import { scrapeVlrTeam } from "@/lib/esports/web-scraper";

export const alt = "Team card — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

const VLR_ID = /^vlr-(\d+)$/;

/**
 * One card per team route: a scraped VLR team carries its roster figures, a
 * catalogue team its title and region, and a team that cannot be resolved right
 * now falls back to the brand card rather than failing the image route.
 */
export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const vlr = VLR_ID.exec(id);
  if (vlr) {
    const scraped = await scrapeVlrTeam(Number(vlr[1]));
    if (scraped) {
      return teamImage({
        name: scraped.name,
        kicker: scraped.country ? `VLR.gg · ${scraped.country}` : "Read from VLR.gg",
        meta: [
          `${scraped.players.length} players`,
          `${scraped.staff.length} staff`,
        ],
      });
    }
    return brandImage();
  }

  const known = getTeam(id);
  if (known) {
    const game = titleById.get(known.titleId);
    return teamImage({
      name: known.name,
      kicker: `${game?.name ?? known.titleId} · ${known.region}`,
      meta: [game?.short ?? known.titleId, known.short],
    });
  }

  return brandImage();
}
