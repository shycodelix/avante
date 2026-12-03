/**
 * Domain types for extracted esports data.
 *
 * These are deliberately separate from the editorial `Article`/`Match` types:
 * a roster scraped from a tournament wiki has a source, a fetch time and a
 * confidence that an editorial record does not.
 */

export type RosterStatus = "active" | "substitute" | "inactive" | "coach" | "analyst" | "manager";

export interface ProPlayer {
  /** Stable id within the source, e.g. `vlr-player-55905`. */
  id: string;
  ign: string;
  realName?: string;
  /** Lowercase ISO-3166-1 alpha-2, or `eu` / `un`. */
  countryIso2?: string;
  countryLabel?: string;
  /** Free-text role exactly as the source stated it (duelist, rifler, …). */
  role?: string;
  status: RosterStatus;
  portraitUrl?: string;
  profileUrl?: string;
  /** Which extractor produced this record. */
  source: SourceId;
}

export type SourceId = "vlr" | "liquipedia" | "hltv";

export interface SourceRef {
  id: SourceId;
  url: string;
  fetchedAt: string;
}

export interface ProTeam {
  /** URL slug, e.g. `avante-esports`. */
  slug: string;
  name: string;
  /** Lowercase ISO-3166-1 alpha-2 where the source states it. */
  countryIso2?: string;
  logoUrl?: string;
  game?: string;
  roster: ProPlayer[];
  sources: SourceRef[];
  /** Newest `fetchedAt` across sources. */
  updatedAt: string;
}

export interface TrackedTeam {
  source: SourceId;
  /** Source-native id: VLR numeric id, Liquipedia page title, HLTV numeric id. */
  id: string;
  slug: string;
  /** Optional display name override for the tracked list. */
  name?: string;
}

/** What an extractor returns before merging. */
export interface ExtractedTeam {
  source: SourceId;
  sourceUrl: string;
  slug: string;
  name: string;
  countryIso2?: string;
  logoUrl?: string;
  game?: string;
  players: Omit<ProPlayer, "source">[];
  /** Every source that contributed to a merged extraction. */
  sources?: SourceRef[];
}

export interface ExtractionFailure {
  source: SourceId;
  url: string;
  reason: string;
}
