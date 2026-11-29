/**
 * Domain model for the Avante platform.
 *
 * Everything the site renders is described here, so a CMS, a stats provider or
 * a transfer wire can be mapped onto these shapes without touching the views.
 */

export type TitleId =
  | "league-of-legends"
  | "valorant"
  | "cs2"
  | "rocket-league"
  | "dota-2"
  | "mobile-legends"
  | "tekken-8";

export type Genre = "MOBA" | "Tactical FPS" | "Arena" | "Fighting";

export interface GameTitle {
  id: TitleId;
  name: string;
  short: string;
  genre: Genre;
}

export type Region = "EMEA" | "Americas" | "APAC" | "Korea" | "China" | "Global";

export interface Team {
  id: string;
  name: string;
  short: string;
  titleId: TitleId;
  region: Region;
  /** Two-letter monogram tint, used instead of copyrighted club crests. */
  accent: string;
}

export interface Player {
  id: string;
  handle: string;
  fullName: string;
  role: string;
  teamId: string;
  titleId: TitleId;
  country: string;
  joined: string;
  /** Set for the org's own lineup, used on the studio/roster section. */
  portraitTone?: string;
}

export type FormResult = "W" | "L";

export interface StandingRow {
  teamId: string;
  played: number;
  wins: number;
  losses: number;
  mapDiff: number;
  points: number;
  form: FormResult[];
}

export interface League {
  id: string;
  name: string;
  short: string;
  titleId: TitleId;
  region: Region;
  tier: string;
  format: string;
  season: string;
  prizePool: string;
  description: string;
  standings: StandingRow[];
}

export type MatchStatus = "live" | "upcoming" | "completed";

export interface MatchSide {
  teamId: string;
  score: number | null;
}

export interface MatchMap {
  name: string;
  scoreA: number;
  scoreB: number;
}

export interface Match {
  id: string;
  titleId: TitleId;
  leagueId: string;
  tournament: string;
  stage: string;
  status: MatchStatus;
  /** ISO 8601, always UTC in the seed data. */
  startsAt: string;
  bestOf: 1 | 3 | 5 | 7;
  home: MatchSide;
  away: MatchSide;
  stream?: string;
  venue?: string;
  /** Broadcast context, e.g. "Winners' final · series tied 1–1". */
  note?: string;
  maps?: MatchMap[];
}

export type ArticleCategory =
  | "news"
  | "leaks"
  | "interviews"
  | "features"
  | "guides"
  | "gaming-tech";

export interface ArticleQuote {
  text: string;
  attribution: string;
}

export interface ArticleBlock {
  heading?: string;
  paragraphs: string[];
  quote?: ArticleQuote;
}

export interface Author {
  name: string;
  role: string;
}

/**
 * The badge a story carries on the wire.
 *
 * Separate from `ArticleCategory` on purpose: a category is where a story is
 * filed, a badge is what kind of claim it makes. A `features` piece can carry a
 * `roster-move` badge, and a `news` piece with no sourcing carries none.
 */
export type ArticleBadge =
  | "official"
  | "report"
  | "rumor"
  | "roster-move"
  | "tournament-recap";

export interface Article {
  id: string;
  slug: string;
  title: string;
  dek: string;
  category: ArticleCategory;
  titleIds: TitleId[];
  tags: string[];
  author: Author;
  publishedAt: string;
  readMinutes: number;
  featured?: boolean;
  trending?: boolean;
  image?: string;
  imageAlt?: string;
  sourceUrl?: string;
  photoCredit?: string;
  /** A leak/report needs a visible sourcing status. */
  sourcing?: "confirmed" | "sources" | "rumour";
  /** Overrides the derived badge. Omit and the desk decides from the story. */
  badge?: ArticleBadge;
  blocks: ArticleBlock[];
}

export type TransferStatus = "confirmed" | "report" | "rumour";

export interface Transfer {
  id: string;
  playerHandle: string;
  playerName: string;
  role: string;
  fromTeam: string;
  toTeam: string;
  titleId: TitleId;
  league: string;
  status: TransferStatus;
  date: string;
  note: string;
  reportedBy: string;
  contractUntil?: string;
  /**
   * Editorial confidence, shown as the source indicator. Derived from `status`
   * when absent, so older wire entries keep working untouched.
   */
  credibility?: "high" | "medium" | "low";
  /** The named sources behind a report, beyond the byline. */
  sources?: string[];
}

export interface RosterSnapshot {
  teamId: string;
  league: string;
  incoming: string[];
  outgoing: string[];
  lineup: { handle: string; role: string; status: "staying" | "new" | "coach" }[];
}

export interface CosplayEntry {
  id: string;
  name: string;
  character: string;
  franchise: string;
  location: string;
  photographer: string;
  builder: string;
  tags: string[];
  image?: string;
  imageAlt?: string;
  quote?: string;
}

export type EventFormat = "lan" | "online" | "hybrid";
export type EventStatus = "on-sale" | "invite-only" | "free-entry" | "sold-out";

export interface EventItem {
  id: string;
  name: string;
  titleId?: TitleId;
  city: string;
  country: string;
  format: EventFormat;
  startDate: string;
  endDate: string;
  venue: string;
  status: EventStatus;
  blurb: string;
}

export interface StudioProject {
  id: string;
  client: string;
  project: string;
  year: number;
  disciplines: string[];
  summary: string;
  metrics: { label: string; value: string }[];
  image: string;
  imageAlt: string;
  imageFit?: "cover" | "contain";
  /** Layout ratio for the editorial rail. */
  ratio: "wide" | "tall";
}

export interface Capability {
  id: string;
  name: string;
  summary: string;
  items: string[];
}

export interface Pillar {
  id: string;
  name: string;
  /** The one-line promise that sits under the pillar name. */
  lead: string;
  summary: string;
  items: string[];
}

export interface BrandValue {
  id: string;
  name: string;
  summary: string;
}

export interface SocialLink {
  id: "facebook" | "instagram" | "tiktok" | "threads";
  label: string;
  handle: string;
  href: string;
}

export interface Brand {
  name: string;
  tagline: string;
  location: string;
  region: string;
  founded: number;
  intro: string;
  whoWeAre: string;
  vision: string;
  mission: string;
  belief: string;
  horizon: string;
  email: string;
}

export interface HubDefinition {
  id: string;
  href: string;
  name: string;
  description: string;
  count: string;
  accent?: boolean;
}


// ── Tournament coverage ─────────────────────────────────────────────────────

export type TournamentStatus = "active" | "upcoming" | "completed";

export interface BracketMatch {
  id: string;
  label: string;
  /** Team ids; `getTeamOrFallback` renders an unknown bracket slot safely. */
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  startsAt?: string;
  bestOf: 1 | 3 | 5 | 7;
  note?: string;
}

export interface BracketRound {
  name: string;
  matches: BracketMatch[];
}

export interface Tournament {
  id: string;
  name: string;
  short: string;
  titleId: TitleId;
  leagueId: string;
  region: Region;
  status: TournamentStatus;
  startsAt: string;
  endsAt: string;
  prizePool: string;
  teamCount: number;
  format: string;
  stage: string;
  venue?: string;
  stream?: string;
  summary: string;
  /** Group table or bracket snapshot, one entry per round. */
  rounds: BracketRound[];
}

// ── Stats hub ──────────────────────────────────────────────────────────────

export interface TeamStat {
  id: string;
  teamId: string;
  titleId: TitleId;
  leagueId: string;
  league: string;
  seriesPlayed: number;
  seriesWon: number;
  seriesLost: number;
  mapsWon: number;
  mapsLost: number;
  /** 0–100, pre-computed so no table does arithmetic during render. */
  winRate: number;
  mapDiff: number;
  /** "W4" or "L2" — the current run, not a five-game window. */
  streak: string;
  form: FormResult[];
}

export interface PlayerStat {
  id: string;
  handle: string;
  fullName: string;
  teamId: string;
  titleId: TitleId;
  role: string;
  country: string;
  maps: number;
  /** Title-normalised 0–2 rating scale, so titles can share one table. */
  rating: number;
  kd: number;
  impact: number;
  mvps: number;
}

// ── Agency / portfolio ─────────────────────────────────────────────────────

export interface AgencyPillar {
  id: string;
  /** "01"–"04", rendered as a large tinted numeral in the editorial layout. */
  index: string;
  name: string;
  lead: string;
  summary: string;
  capabilities: string[];
  proof: { label: string; value: string }[];
}

export interface ServiceLine {
  id: string;
  name: string;
  pillarId: AgencyPillar["id"];
  summary: string;
  deliverables: string[];
}

export interface CaseHighlight {
  id: string;
  client: string;
  title: string;
  year: number;
  pillarId: AgencyPillar["id"];
  summary: string;
  tags: string[];
  metrics: { label: string; value: string }[];
}

export interface CreatorProfile {
  id: string;
  handle: string;
  role: string;
  titleId?: TitleId;
  focus: string;
  channels: string[];
  bio: string;
  accent: string;
  kind: "leadership" | "creator";
}

export interface ProcessStep {
  id: string;
  name: string;
  detail: string;
}

export interface InquiryRoute {
  id: string;
  name: string;
  detail: string;
  email: string;
}
