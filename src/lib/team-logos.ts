import type { Team } from "@/lib/types";

/** The monochrome Avante mark. Every unresolved team falls back to this. */
export const AVANTE_LOGO_FALLBACK = "/brand/avante-mark.svg";

/**
 * Curated local marks, keyed by normalised team name.
 *
 * Add a file under `public/teams/` and an entry here to guarantee a logo even
 * when a provider sends none. The map is intentionally short: a wrong logo is
 * worse than the Avante placeholder, and guessing at an organisation's brand is
 * not something this site does.
 */
const LOCAL_TEAM_LOGOS: Record<string, string> = {
  avante: AVANTE_LOGO_FALLBACK,
  "avante esports": AVANTE_LOGO_FALLBACK,
};

/**
 * Fold the noise out of a provider team name: sponsor prefixes, "Esports",
 * "Gaming", punctuation and case all differ between feeds for the same org.
 */
function normaliseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\b(esports?|gaming|club|team|gg)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function teamKey(team: Pick<Team, "id" | "name">): string {
  if (team.id.toLowerCase().startsWith("avante-")) return "avante";
  const normalised = normaliseName(team.name);
  return normalised || team.name.trim().toLowerCase();
}

/**
 * Source logo first, then the source's light-ground variant, then a curated
 * local mark, then the monochrome Avante mark. `failed` names every URL that
 * has already failed to load — one, or the whole list — so the chain steps
 * down past all of them instead of oscillating between two broken sources and
 * never reaching the mark.
 */
export function resolveTeamLogoUrl(
  team: Pick<Team, "id" | "name" | "logoUrl" | "lightLogoUrl">,
  failed?: string | string[],
): string {
  const failures = Array.isArray(failed) ? failed : failed ? [failed] : [];
  if (team.logoUrl && !failures.includes(team.logoUrl)) return team.logoUrl;
  if (team.lightLogoUrl && !failures.includes(team.lightLogoUrl)) return team.lightLogoUrl;

  const local = LOCAL_TEAM_LOGOS[teamKey(team)];
  if (local && !failures.includes(local)) return local;

  return AVANTE_LOGO_FALLBACK;
}
