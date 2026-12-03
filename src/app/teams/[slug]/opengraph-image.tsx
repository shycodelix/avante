import { titleById } from "@/data/catalogue";
import { getTeam } from "@/lib/content";
import { brandImage, OG_SIZE, teamImage } from "@/lib/og";
import { getTeamProfile } from "@/lib/esports/web-extractors";
import { profileForVlrTeam } from "@/lib/esports/web-extractors/vlr";

export const alt = "Team card — Avante Esports";
export const size = OG_SIZE;
export const contentType = "image/png";

const VLR_ID = /^vlr-(\d+)$/;

/**
 * One card per team route: an extracted profile carries its roster figures, a
 * catalogue team its title and region, and a team that cannot be resolved right
 * now falls back to the brand card rather than failing the image route.
 */
export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const vlr = VLR_ID.exec(slug);
  const profile = vlr
    ? await profileForVlrTeam(Number(vlr[1]))
    : await getTeamProfile(slug);

  if (profile) {
    const game = titleById.get(profile.game);
    return teamImage({
      name: profile.name,
      kicker: [game?.name ?? profile.game, profile.country ?? profile.region]
        .filter(Boolean)
        .join(" · "),
      meta: [
        `${profile.players.length} players`,
        `${profile.staff.length} staff`,
      ],
    });
  }

  const known = getTeam(slug);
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
