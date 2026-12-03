import type { ProPlayer } from "@/lib/esports/types";

/**
 * Roster delta between two syncs.
 *
 * Only starters, substitutes and inactive players count: a coach changing title
 * from "Head coach" to "Coach" is not a roster move, and a staff reshuffle should
 * not put a "roster updated" banner on the page. Names are compared by in-game
 * name because source-native ids are not stable across a re-registration.
 */

export interface RosterChange {
  joined: string[];
  left: string[];
  changed: boolean;
}

const TRACKED: ProPlayer["status"][] = ["active", "substitute", "inactive"];

function rosterKeys(players: ProPlayer[]): string[] {
  return players
    .filter((player) => TRACKED.includes(player.status))
    .map((player) => player.ign.trim().toLowerCase())
    .filter(Boolean);
}

export function diffRoster(
  previous: ProPlayer[] | null | undefined,
  next: ProPlayer[],
): RosterChange {
  if (!previous) return { joined: [], left: [], changed: false };

  const before = new Map(rosterKeys(previous).map((key) => [key, true]));
  const after = new Map(rosterKeys(next).map((key) => [key, true]));

  const joined = [...after.keys()].filter((key) => !before.has(key));
  const left = [...before.keys()].filter((key) => !after.has(key));

  return {
    joined: joined.map(displayName(next)),
    left: left.map(displayName(previous)),
    changed: joined.length > 0 || left.length > 0,
  };
}

function displayName(players: ProPlayer[]): (key: string) => string {
  return (key) => players.find((player) => player.ign.trim().toLowerCase() === key)?.ign ?? key;
}
