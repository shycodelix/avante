import { NextResponse } from "next/server";

import { activeRoster, getTrackedDiagnostics, staff, substitutes, syncTeams } from "@/lib/esports/sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Machine-readable roster index.
 *
 * Consumers get the same records the site renders, including the source URL and
 * sync time, so a downstream feed can attribute the data. When nothing synced the
 * response says `available: false` rather than returning an empty array that could
 * be read as "this team has no players".
 */
export async function GET() {
  const diagnostics = getTrackedDiagnostics();
  const result = await syncTeams();

  const teams = result.teams.map((team) => ({
    slug: team.slug,
    name: team.name,
    countryIso2: team.countryIso2 ?? null,
    game: team.game ?? null,
    logoUrl: team.logoUrl ?? null,
    counts: {
      active: activeRoster(team).length,
      substitutes: substitutes(team).length,
      staff: staff(team).length,
    },
    roster: team.roster.map((player) => ({
      id: player.id,
      ign: player.ign,
      realName: player.realName ?? null,
      countryIso2: player.countryIso2 ?? null,
      role: player.role ?? null,
      status: player.status,
      source: player.source,
      profileUrl: player.profileUrl ?? null,
    })),
    sources: team.sources,
    updatedAt: team.updatedAt,
  }));

  return NextResponse.json(
    {
      ok: true,
      available: teams.length > 0,
      count: teams.length,
      updatedAt: teams[0]?.updatedAt ?? null,
      teams,
      tracked: diagnostics.tracked,
      rejected: diagnostics.rejected,
      failures: result.failures,
    },
    {
      headers: {
        "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
