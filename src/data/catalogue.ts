import type { GameTitle, Team, TitleId } from "@/lib/types";

/**
 * Game taxonomy.
 *
 * Titles are structure, not invented data: these are the six games the
 * organisation actually covers. The fabricated club directory that used to live
 * here is gone; real teams come from `lib/esports/sync`.
 */
export const titles: GameTitle[] = [
  { id: "league-of-legends", name: "League of Legends", short: "LoL", genre: "MOBA" },
  { id: "valorant", name: "VALORANT", short: "VAL", genre: "Tactical FPS" },
  { id: "cs2", name: "Counter-Strike 2", short: "CS2", genre: "Tactical FPS" },
  { id: "rocket-league", name: "Rocket League", short: "RL", genre: "Arena" },
  { id: "dota-2", name: "Dota 2", short: "Dota", genre: "MOBA" },
  { id: "tekken-8", name: "Tekken 8", short: "T8", genre: "Fighting" },
];

export const titleById = new Map<TitleId, GameTitle>(titles.map((title) => [title.id, title]));

/**
 * Editorial clubs are not seeded. Kept as an empty map so match components can
 * ask without branching; a live team's name comes from the scores provider.
 */
export const teamById = new Map<string, Team>();
