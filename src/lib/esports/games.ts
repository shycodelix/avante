import type { TitleId } from "@/lib/types";

export interface PandaScoreGame {
  id: number;
  slug: string;
  route: string;
  titleId: TitleId;
}

/**
 * The built-in videogame map.
 *
 * Ids and slugs here are a starting point, not the source of truth: the
 * provider renames games (`cs-go` → `cs2`, `fifa` → `ea-sports-fc`), so the
 * provider layer resolves the live list from `/videogames` at runtime and
 * falls back to this only when that call fails.
 */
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

/**
 * Slug aliases.
 *
 * A deployment must not lose a title because the provider edited a slug, so the
 * current and former names of every mapped game are listed here.
 */
const SLUG_ALIASES: Record<string, TitleId> = {
  "league-of-legends": "league-of-legends",
  lol: "league-of-legends",
  "dota-2": "dota-2",
  dota2: "dota-2",
  valorant: "valorant",
  "cs-go": "cs2",
  csgo: "cs2",
  cs2: "cs2",
  "counter-strike": "cs2",
  "mobile-legends": "mobile-legends",
  "mobile-legends-bang-bang": "mobile-legends",
  mlbb: "mobile-legends",
  ow: "overwatch-2",
  overwatch: "overwatch-2",
  "overwatch-2": "overwatch-2",
  pubg: "pubg",
  rl: "rocket-league",
  "rocket-league": "rocket-league",
  "r6-siege": "rainbow-six-siege",
  r6siege: "rainbow-six-siege",
  "rainbow-six-siege": "rainbow-six-siege",
  fifa: "fifa",
  "ea-sports-fc": "fifa",
  kog: "king-of-glory",
  "king-of-glory": "king-of-glory",
  "lol-wild-rift": "wild-rift",
  "wild-rift": "wild-rift",
  "starcraft-2": "starcraft-2",
  "starcraft-brood-war": "starcraft-brood-war",
};

/** Title for a PandaScore videogame slug, including renamed and variant slugs. */
export function titleIdForSlug(value: unknown): TitleId | undefined {
  if (typeof value !== "string") return undefined;

  const slug = value.trim().toLowerCase();
  if (!slug) return undefined;

  const aliased = SLUG_ALIASES[slug];
  if (aliased) return aliased;

  const listed = PANDASCORE_GAMES.find(
    (game) => game.slug === slug || game.route === slug,
  )?.titleId;
  if (listed) return listed;

  // Publisher-prefixed variants: cod-mw2, cod-vanguard, fifa-23, mlbb-…
  if (slug.startsWith("cod-")) return "call-of-duty";
  if (slug.startsWith("fifa")) return "fifa";
  if (slug.startsWith("mobile-legends")) return "mobile-legends";

  return undefined;
}

/**
 * Title for any PandaScore videogame reference: an id, a slug, or the embedded
 * `{ id, slug }` object every match and tournament carries.
 */
export function pandaScoreTitleId(value: unknown): TitleId | undefined {
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? PANDASCORE_GAMES.find((game) => game.id === value)?.titleId
      : undefined;
  }

  if (typeof value === "string") {
    const numeric = Number(value);
    if (value.trim() !== "" && Number.isInteger(numeric)) {
      return PANDASCORE_GAMES.find((game) => game.id === numeric)?.titleId;
    }
    return titleIdForSlug(value);
  }

  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const game = value as Record<string, unknown>;
  return pandaScoreTitleId(game.id) ?? titleIdForSlug(game.slug);
}
