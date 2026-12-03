import { VALORANT_ROSTER, VALORANT_STAFF, VALORANT_TEAM } from "@/data/valorant";
import type { TitleId } from "@/lib/types";

import { scrapeVlrTeam } from "../web-scraper";
import { slugify } from "./fetch";
import {
  staffDepartment,
  type ExtractedPlayer,
  type ExtractedStaff,
  type TeamProfile,
  type TeamTarget,
} from "./types";

/**
 * VLR.gg team pages, for VALORANT.
 *
 * The page parsing lives in `web-scraper.ts`, which the division page and the
 * sitemap already read; this adapter is what turns that reading into the
 * pipeline's `TeamProfile`, adding the pipeline's slug, game, staff departments
 * and — for Avante's own team — the desk's local portraits.
 */

const AVANTE_VLR_TEAM_ID = 25782;

const ATTRIBUTION = "VLR.gg team page";

/**
 * The desk's own assets, keyed by handle.
 *
 * Avante's portraits and full names are filed locally, and VLR publishes neither
 * for every player. They are used only for the org's own team id, so another
 * team's profile can never inherit one of them.
 */
const CURATED: { photos: Map<string, string>; names: Map<string, string> } = (() => {
  const photos = new Map<string, string>();
  const names = new Map<string, string>();

  for (const person of [...VALORANT_ROSTER, ...VALORANT_STAFF]) {
    const key = person.handle.toLowerCase();
    if (person.photo) photos.set(key, `/images/avante/${encodeURIComponent(person.photo)}`);
    if (person.fullName) names.set(key, person.fullName);
  }

  return { photos, names };
})();

function vlrSlug(url: string): string | undefined {
  return /\/team\/\d+\/([a-z0-9-]+)/i.exec(url)?.[1]?.toLowerCase();
}

/**
 * A VLR team number as a profile.
 *
 * Used both for the configured targets and for the `/teams/vlr-<id>` route,
 * which resolves any public team number rather than only the seeded ones.
 */
export async function profileForVlrTeam(
  teamId: number,
  options: { slug?: string; game?: TitleId } = {},
): Promise<TeamProfile | undefined> {
  const scraped = await scrapeVlrTeam(teamId);
  if (!scraped) return undefined;

  const curated = teamId === AVANTE_VLR_TEAM_ID;
  const photoFor = (handle: string) =>
    curated ? CURATED.photos.get(handle.toLowerCase()) : undefined;
  const nameFor = (handle: string) =>
    curated ? CURATED.names.get(handle.toLowerCase()) : undefined;

  const players: ExtractedPlayer[] = scraped.players.map((person) => ({
    ign: person.handle,
    realName: person.fullName ?? nameFor(person.handle),
    role: person.role,
    flag: person.country,
    photoUrl: person.photoUrl ?? photoFor(person.handle),
    isStarter: true,
    profileUrl: person.vlrUrl,
  }));

  const staff: ExtractedStaff[] = scraped.staff.map((person) => {
    const role = person.role ?? "Staff";
    return {
      handle: person.handle,
      name: person.fullName ?? nameFor(person.handle),
      role,
      department: staffDepartment(role, "staff"),
      flag: person.country,
      photoUrl: person.photoUrl ?? photoFor(person.handle),
      profileUrl: person.vlrUrl,
    };
  });

  return {
    slug: options.slug ?? vlrSlug(scraped.sourceUrl) ?? slugify(scraped.name),
    name: scraped.name,
    tag: scraped.tag,
    game: options.game ?? "valorant",
    // VLR prints a country, not a league. The one region that is recorded is
    // the desk's own division, and it applies only to the org's team id.
    region: curated ? VALORANT_TEAM.region : undefined,
    country: scraped.country,
    logoUrl: scraped.logoUrl,
    socials: scraped.socials,
    players,
    staff,
    source: "vlr",
    sourceUrl: scraped.sourceUrl,
    attribution: ATTRIBUTION,
    fetchedAt: new Date().toISOString(),
  };
}

export async function extractVlrTeam(target: TeamTarget): Promise<TeamProfile | undefined> {
  const teamId = /\/team\/(\d+)/.exec(target.url)?.[1];
  if (!teamId) return undefined;

  return profileForVlrTeam(Number(teamId), { slug: target.slug, game: target.game });
}
