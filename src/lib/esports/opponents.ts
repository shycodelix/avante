import type { Match } from "@/lib/types";

/**
 * Opponent discovery from real fixtures.
 *
 * "Frequent opponents" is derived only from series that the aggregation layer
 * actually returned for this club. With no fixtures there are no opponents, and
 * the section stays hidden — nothing is inferred from a roster page or a wiki.
 */

export interface OpponentRecord {
  teamId: string;
  name: string;
  played: number;
  wins: number;
  losses: number;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function frequentOpponents(
  teamName: string,
  matches: Match[],
  resolveName: (teamId: string) => string,
  limit = 4,
): OpponentRecord[] {
  const wanted = normalize(teamName);
  const records = new Map<string, OpponentRecord>();

  for (const match of matches) {
    if (match.status === "upcoming") continue;

    const homeName = normalize(resolveName(match.home.teamId));
    const awayName = normalize(resolveName(match.away.teamId));
    const isHome = homeName === wanted || normalize(match.home.teamId) === wanted;
    const isAway = awayName === wanted || normalize(match.away.teamId) === wanted;
    if (!isHome && !isAway) continue;

    const opponentId = isHome ? match.away.teamId : match.home.teamId;
    const ownScore = (isHome ? match.home.score : match.away.score) ?? 0;
    const theirScore = (isHome ? match.away.score : match.home.score) ?? 0;

    const record =
      records.get(opponentId) ??
      ({
        teamId: opponentId,
        name: resolveName(opponentId),
        played: 0,
        wins: 0,
        losses: 0,
      } satisfies OpponentRecord);

    record.played += 1;
    if (ownScore > theirScore) record.wins += 1;
    else if (theirScore > ownScore) record.losses += 1;
    records.set(opponentId, record);
  }

  return [...records.values()]
    .sort((a, b) => b.played - a.played || b.wins - a.wins || a.name.localeCompare(b.name))
    .slice(0, limit);
}
