import { jsonWithEtag } from "@/lib/esports/etag";
import { activeRoster, getProTeam, staff, substitutes } from "@/lib/esports/sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Machine-readable roster feed for one team.
 *
 * It mirrors the page exactly — same source, same sync time, same separation of
 * starters, bench and staff — and is cacheable for five minutes with an hour of
 * stale tolerance. An untracked slug is a 404, never an empty roster.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const team = await getProTeam(slug);

  if (!team) {
    return Response.json(
      { error: "team_not_tracked", slug, message: "This team is not in the live roster index." },
      { status: 404, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
    );
  }

  const body = {
    slug: team.slug,
    name: team.name,
    game: team.game ?? null,
    countryIso2: team.countryIso2 ?? null,
    updatedAt: team.updatedAt,
    counts: {
      active: activeRoster(team).length,
      substitutes: substitutes(team).length,
      staff: staff(team).length,
    },
    roster: {
      active: activeRoster(team),
      substitutes: substitutes(team),
      staff: staff(team),
    },
    sources: team.sources,
  };

  return jsonWithEtag(request, body, { maxAge: 300, staleWhileRevalidate: 3_600 });
}
