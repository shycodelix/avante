import type { TitleId } from "@/lib/types";

export interface PandaScoreGame {
  id: number;
  slug: string;
  route: string;
  titleId: TitleId;
}

export const PANDASCORE_GAMES: PandaScoreGame[] = [
  { id: 1, slug: "league-of-legends", route: "lol", titleId: "league-of-legends" },
  { id: 3, slug: "cs-go", route: "csgo", titleId: "cs2" },
  { id: 4, slug: "dota-2", route: "dota2", titleId: "dota-2" },
  { id: 14, slug: "ow", route: "ow", titleId: "overwatch-2" },
  { id: 20, slug: "pubg", route: "pubg", titleId: "pubg" },
  { id: 22, slug: "rl", route: "rl", titleId: "rocket-league" },
  { id: 23, slug: "cod-mw", route: "codmw", titleId: "call-of-duty" },
  { id: 24, slug: "r6-siege", route: "r6siege", titleId: "rainbow-six-siege" },
  { id: 25, slug: "fifa", route: "fifa", titleId: "fifa" },
  { id: 26, slug: "valorant", route: "valorant", titleId: "valorant" },
  { id: 27, slug: "kog", route: "kog", titleId: "king-of-glory" },
  { id: 28, slug: "lol-wild-rift", route: "lol-wild-rift", titleId: "wild-rift" },
  { id: 29, slug: "starcraft-2", route: "starcraft-2", titleId: "starcraft-2" },
  { id: 30, slug: "starcraft-brood-war", route: "starcraft-brood-war", titleId: "starcraft-brood-war" },
  { id: 34, slug: "mlbb", route: "mlbb", titleId: "mobile-legends" },
];

export const PANDASCORE_GAME_FILTER = PANDASCORE_GAMES.map((game) => game.id).join(",");

export function pandaScoreTitleId(value: unknown): TitleId | undefined {
  if (typeof value === "number" || typeof value === "string") {
    const id = Number(value);
    const game = Number.isInteger(id)
      ? PANDASCORE_GAMES.find((entry) => entry.id === id)
      : PANDASCORE_GAMES.find((entry) => entry.slug === value || entry.route === value);
    return game?.titleId;
  }

  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const game = value as Record<string, unknown>;
  return pandaScoreTitleId(game.id) ?? pandaScoreTitleId(game.slug);
}
