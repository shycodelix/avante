import type { Team } from "@/lib/types";

/**
 * Registry for teams that come from a remote source.
 *
 * The seed catalogue is a static map, but a scores provider introduces clubs the
 * repo has never heard of. They are registered when matches are loaded so
 * `getTeamOrFallback()` can render a real name and monogram instead of a raw id.
 * The map is per-instance and disposable: a cold start simply re-registers on
 * the next match read.
 */
const registry = new Map<string, Team>();

export function registerTeams(teams: Team[]): void {
  for (const team of teams) registry.set(team.id, team);
}

export function lookupTeam(id: string): Team | undefined {
  return registry.get(id);
}

/** Exposed for tests and `/api/health` diagnostics. */
export function registeredTeamCount(): number {
  return registry.size;
}
