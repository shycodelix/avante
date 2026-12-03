import { asHttpsImageUrl, asNumber, asRecord, asString } from "./normalize";

/** Normalized standings row; source ranks and ties are preserved exactly. */
export interface TournamentStanding {
  rank: number;
  teamId: string;
  teamName: string;
  acronym?: string;
  location?: string;
  logoUrl?: string;
  wins?: number;
  losses?: number;
  gameWins?: number;
  gameLosses?: number;
  gameTies?: number;
}

function count(record: Record<string, unknown>, key: string): number | undefined {
  const value = asNumber(record[key]);
  return value !== undefined && Number.isInteger(value) && value >= 0 ? value : undefined;
}

/** Reduce either PandaScore group or bracket standings to the same row shape. */
export function mapPandaScoreStanding(raw: unknown): TournamentStanding | null {
  const row = asRecord(raw);
  const team = asRecord(row?.team);
  const rank = asNumber(row?.rank);
  const teamName = asString(team?.name);

  if (!row || !team || !teamName || rank === undefined || !Number.isInteger(rank) || rank < 0) {
    return null;
  }

  const teamId = asString(team.id) ?? teamName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return {
    rank,
    teamId,
    teamName,
    acronym: asString(team.acronym),
    location: asString(team.location),
    logoUrl: asHttpsImageUrl(team.image_url) ?? asHttpsImageUrl(team.dark_mode_image_url),
    wins: count(row, "wins"),
    losses: count(row, "losses"),
    gameWins: count(row, "game_wins"),
    gameLosses: count(row, "game_losses"),
    gameTies: count(row, "game_ties"),
  };
}
