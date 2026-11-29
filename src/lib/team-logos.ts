import type { Team } from "@/lib/types";

export const AVANTE_LOGO_FALLBACK = "/brand/avante-mark.svg";

const LOCAL_TEAM_LOGOS: Record<string, string> = {
  avante: AVANTE_LOGO_FALLBACK,
  "avante esports": AVANTE_LOGO_FALLBACK,
};

function teamKey(team: Pick<Team, "id" | "name">): string {
  if (team.id.toLowerCase().startsWith("avante-")) return "avante";
  return team.name.trim().toLowerCase();
}

/** Provider logo first, then a supplied local mark, then Avante's monochrome mark. */
export function resolveTeamLogoUrl(
  team: Pick<Team, "id" | "name" | "logoUrl">,
  failedSource?: string,
): string {
  if (team.logoUrl && team.logoUrl !== failedSource) return team.logoUrl;
  const local = LOCAL_TEAM_LOGOS[teamKey(team)];
  if (local && local !== failedSource) return local;
  return AVANTE_LOGO_FALLBACK;
}
