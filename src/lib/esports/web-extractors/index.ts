import { cached, refreshCached } from "../cache";
import { esportsConfig } from "../config";
import { extractHltvTeam } from "./hltv";
import { extractLiquipediaTeam } from "./liquipedia";
import { teamTargets } from "./targets";
import type { ExtractHealth, TeamProfile, TeamTarget } from "./types";
import { extractVlrTeam } from "./vlr";

/**
 * The team-profile board.
 *
 * Every target page is read directly — no key, no API — and reduced to one
 * `TeamProfile` each. Reads are isolated per target: a site that blocks, times
 * out or changes its markup removes its own row and nothing else, which is why
 * one blocked page can never empty the directory.
 *
 * Six hours between reads keeps the pipeline polite to three hosts that publish
 * no quota for this, and the stale window lets a page render while the next read
 * happens behind it.
 */

// 2 — Liquipedia file names now resolve to servable image URLs, and player
// nationality no longer inherits the team's location. A cached v1 profile would
// keep every Liquipedia crest empty for the whole six-hour window.
const PARSER_VERSION = 2;
const TTL_MS = 6 * 3_600_000;
const CACHE_KEY = `extractors:teams:v${PARSER_VERSION}`;

export interface TeamProfileBoard {
  profiles: TeamProfile[];
  health: ExtractHealth[];
  fetchedAt: string;
}

const EMPTY: TeamProfileBoard = {
  profiles: [],
  health: [],
  fetchedAt: new Date(0).toISOString(),
};

function readTarget(target: TeamTarget): Promise<TeamProfile | undefined> {
  if (target.source === "vlr") return extractVlrTeam(target);
  if (target.source === "liquipedia") return extractLiquipediaTeam(target);
  return extractHltvTeam(target);
}

async function loadProfiles(): Promise<TeamProfileBoard> {
  const targets = teamTargets();

  const readings = await Promise.all(
    targets.map(async (target) => {
      try {
        return { target, profile: await readTarget(target) };
      } catch {
        // An extractor that throws is the same as one that found nothing.
        return { target, profile: undefined };
      }
    }),
  );

  const profiles: TeamProfile[] = [];
  const health: ExtractHealth[] = [];
  const bySlug = new Map<string, TeamProfile>();
  const at = new Date().toISOString();

  for (const { target, profile } of readings) {
    const rows = profile ? profile.players.length + profile.staff.length : 0;

    health.push({
      source: target.source,
      url: target.url,
      ok: Boolean(profile) && rows > 0,
      rows,
      at,
      note: profile
        ? rows === 0
          ? "page read, but no roster rows parsed — the markup may have changed"
          : undefined
        : "the page was unavailable, blocked, or no longer matches the parser",
    });

    if (!profile) continue;

    // Two pages can describe the same organisation. The game is the tiebreak,
    // because a slug has to stay one page: a duplicate is dropped, not merged.
    const slug = bySlug.has(profile.slug) ? `${profile.slug}-${profile.game}` : profile.slug;
    if (bySlug.has(slug)) continue;

    const stored = { ...profile, slug };
    bySlug.set(slug, stored);
    profiles.push(stored);
  }

  profiles.sort((a, b) => a.game.localeCompare(b.game) || a.name.localeCompare(b.name));

  return { profiles, health, fetchedAt: at };
}

/** Every extracted profile, plus how each source page read. */
export async function getTeamProfiles(): Promise<TeamProfileBoard> {
  if (!esportsConfig.live) return EMPTY;
  return cached(CACHE_KEY, TTL_MS, loadProfiles);
}

/** One profile by its page slug; `undefined` when no target produced it. */
export async function getTeamProfile(slug: string): Promise<TeamProfile | undefined> {
  const board = await getTeamProfiles();
  return board.profiles.find((profile) => profile.slug === slug);
}

/** Force a fresh read, for the authenticated sync endpoint. */
export async function refreshTeamProfiles(): Promise<TeamProfileBoard> {
  if (!esportsConfig.live) return EMPTY;
  return refreshCached(CACHE_KEY, TTL_MS, loadProfiles);
}
