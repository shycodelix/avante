import type { ExtractedTeam, ProPlayer, SourceRef } from "@/lib/esports/types";

/**
 * Multi-source extraction merge.
 *
 * Tracking the same club on VLR and Liquipedia should produce one roster, not two
 * partial ones. The higher-priority source owns every field it actually supplied;
 * a lower-priority source only fills gaps (a missing country, a real name, a role)
 * and is always credited in `sources`. Nothing is inferred across sources.
 */

export const SOURCE_RANK: Record<ExtractedTeam["source"], number> = {
  vlr: 0,
  liquipedia: 1,
  hltv: 2,
};

function key(ign: string): string {
  return ign.trim().toLowerCase();
}

function refOf(team: ExtractedTeam, fetchedAt: string): SourceRef {
  return { id: team.source, url: team.sourceUrl, fetchedAt };
}

export function mergeExtracted(
  slug: string,
  incoming: (ExtractedTeam | null | undefined)[],
  fetchedAt = new Date().toISOString(),
): ExtractedTeam | null {
  const teams = incoming
    .filter((team): team is ExtractedTeam => Boolean(team))
    .sort((a, b) => SOURCE_RANK[a.source] - SOURCE_RANK[b.source]);

  const primary = teams[0];
  if (!primary) return null;

  const players: Omit<ProPlayer, "source">[] = [];
  const index = new Map<string, number>();

  for (const team of teams) {
    for (const player of team.players) {
      const id = key(player.ign);
      if (!id) continue;

      const existing = index.get(id);
      if (existing === undefined) {
        index.set(id, players.length);
        players.push({ ...player });
        continue;
      }

      // Lower-priority sources only fill blanks on an already-known player.
      const target = players[existing];
      const fills = {
        realName: target.realName ?? player.realName,
        countryIso2: target.countryIso2 ?? player.countryIso2,
        countryLabel: target.countryLabel ?? player.countryLabel,
        role: target.role ?? player.role,
        portraitUrl: target.portraitUrl ?? player.portraitUrl,
        profileUrl: target.profileUrl ?? player.profileUrl,
      };
      players[existing] = {
        ...target,
        ...Object.fromEntries(
          Object.entries(fills).filter(([, value]) => value !== undefined),
        ),
      } as Omit<ProPlayer, "source">;
    }
  }

  const sources = teams.map((team) => refOf(team, fetchedAt));

  return {
    source: primary.source,
    sourceUrl: primary.sourceUrl,
    slug,
    name: primary.name || teams.find((team) => team.name)?.name || slug,
    ...(primary.countryIso2 ?? teams.find((team) => team.countryIso2)?.countryIso2
      ? { countryIso2: primary.countryIso2 ?? teams.find((team) => team.countryIso2)?.countryIso2 }
      : {}),
    ...(primary.logoUrl ?? teams.find((team) => team.logoUrl)?.logoUrl
      ? { logoUrl: primary.logoUrl ?? teams.find((team) => team.logoUrl)?.logoUrl }
      : {}),
    ...(primary.game ?? teams.find((team) => team.game)?.game
      ? { game: primary.game ?? teams.find((team) => team.game)?.game }
      : {}),
    players,
    sources,
  };
}
