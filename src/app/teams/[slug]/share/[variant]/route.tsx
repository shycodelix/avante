import { renderTeamCard, type TeamCardVariant } from "@/lib/esports/team-card";
import { getProTeam } from "@/lib/esports/sync";

export const runtime = "nodejs";

/**
 * Alternate share card for a team: `/teams/<slug>/share/roster` and
 * `/teams/<slug>/share/staff`.
 *
 * Both variants are generated from the same synced roster the page renders. An
 * unknown variant falls back to the roster card; an untracked slug gets the house
 * card rather than a 404 image in a social embed.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; variant: string }> },
) {
  const { slug, variant } = await params;
  const team = await getProTeam(slug);
  const resolved: TeamCardVariant = variant === "staff" ? "staff" : "roster";
  return renderTeamCard(team, resolved);
}
