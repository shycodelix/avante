import { renderTeamCard, TEAM_CARD_SIZE } from "@/lib/esports/team-card";
import { getProTeam } from "@/lib/esports/sync";

export const alt = "Avante Esports — live team roster";
export const size = TEAM_CARD_SIZE;
export const contentType = "image/png";

/**
 * Default share card for a team page, rendered from the synced roster so the card
 * cannot advertise a lineup the page does not show.
 */
export default async function TeamOpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return renderTeamCard(await getProTeam(slug), "roster");
}
