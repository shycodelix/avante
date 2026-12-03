import type { TitleId } from "@/lib/types";

/**
 * The one team shape every direct extractor is reduced to.
 *
 * A VLR page, a Liquipedia team page and an HLTV profile describe the same
 * organisation in three different markups. Nothing above this file sees those
 * markups: every extractor returns a `TeamProfile`, fields it could not read
 * are simply absent, and the views fall back rather than invent.
 */

export type ExtractSourceId = "vlr" | "liquipedia" | "hltv";

export type StaffDepartment = "coaching" | "management" | "organizational";

export interface ExtractedPlayer {
  ign: string;
  realName?: string;
  /** The role the game assigns, e.g. Duelist, AWPer. Not a staff title. */
  role?: string;
  /** Two-letter country code when the source publishes a flag. */
  flag?: string;
  /** Absolute remote URL, or a `public/` path for the desk's own assets. */
  photoUrl?: string;
  isStarter: boolean;
  joinedAt?: string;
  profileUrl?: string;
}

export interface ExtractedStaff {
  handle: string;
  name?: string;
  role: string;
  department: StaffDepartment;
  flag?: string;
  photoUrl?: string;
  profileUrl?: string;
}

export interface TeamSocial {
  label: string;
  href: string;
}

export interface TeamProfile {
  slug: string;
  name: string;
  tag?: string;
  game: TitleId;
  region?: string;
  country?: string;
  logoUrl?: string;
  /** Light-ground variant when the source publishes one. */
  lightLogoUrl?: string;
  socials: TeamSocial[];
  players: ExtractedPlayer[];
  staff: ExtractedStaff[];
  source: ExtractSourceId;
  /** The page this profile was read from. */
  sourceUrl: string;
  /** How the source asks to be credited. */
  attribution: string;
  fetchedAt: string;
}

/** One page the pipeline reads, and the game its wiki or host implies. */
export interface TeamTarget {
  source: ExtractSourceId;
  url: string;
  game: TitleId;
  /** A stable page slug; derived from the URL or the team name when absent. */
  slug?: string;
}

export interface ExtractHealth {
  source: ExtractSourceId;
  url: string;
  ok: boolean;
  rows: number;
  at: string;
  note?: string;
}

/**
 * Which staff bucket a role belongs to.
 *
 * Org leadership is checked first: a General Manager is organisational even
 * though the word "manager" appears in the title. Coaching is the default,
 * because an unexplained staff row on an esports page is almost always the
 * performance side.
 */
export function staffDepartment(
  role: string | undefined,
  sourceName = "",
): StaffDepartment {
  const haystack = `${role ?? ""} ${sourceName}`.toLowerCase();

  if (/ceo|founder|owner|president|chair|general manager|\bgm\b|director|head of/.test(haystack)) {
    return "organizational";
  }
  if (/manager|management|operations|logistics|admin|secretary/.test(haystack)) {
    return "management";
  }
  return "coaching";
}
