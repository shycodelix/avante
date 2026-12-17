export interface GlitchStyle {
  name: string;
  ink: string;
  paper: string;
  orange: string;
  note: string;
}

export interface ProposalPart {
  id: string;
  name: string;
  repo: string;
  commit: string;
  folder: string;
  licence: string;
  keyEnvs: readonly string[];
  keyHint: string;
  localOnly: boolean;
  capabilities: readonly string[];
  summary: string;
}

export interface ProposalPartStatus {
  id: string;
  loaded: true;
  ready: true;
  keyNeeded: boolean;
  keyPresent: boolean;
  line: string;
}

export interface PackageTier {
  id: string;
  name: string;
  creators: number;
  videos: number;
  price: number;
  priceLabel: string;
  deliverables: string[];
  withinBudget?: boolean | null;
}

export interface RecentPost {
  title: string;
  url: string | null;
  views: number;
  likes: number;
  comments: number;
  date: string | null;
}

export interface CreatorInput {
  handle: string;
  platform?: string;
  followers: number;
  avgViews?: number;
  engagementRate?: number;
  recentPosts: Array<{ title: string; views: number; likes?: number; comments?: number; date?: string | null; url?: string | null }>;
}

export interface ShortlistCreator {
  handle: string;
  platform: string;
  proof: { followers: number; avgViews: number; engagementRate: number; recentPostViews: number; recentPostCount: number; score: number };
  recentPosts: RecentPost[];
  score: number;
}

export interface ClientBrief {
  client: string;
  goal: string;
  budget?: number | null;
  currency?: string;
  weeks?: number;
  shortlistLimit?: number;
  startDate?: string | null;
  tiers?: Array<Omit<PackageTier, "priceLabel" | "withinBudget">>;
}

export interface Proposal {
  title: string;
  client: string;
  goal: string;
  brief: { client: string; goal: string; budget: number | null; currency: string; weeks: number; startDate: string | null; shortlistLimit: number };
  currency: string;
  budget: number | null;
  budgetLabel: string;
  shortlist: ShortlistCreator[];
  reach: { creators: number; followers: number; avgViews: number; lowViews: number; highViews: number; engagementRate: number; method: string };
  tiers: PackageTier[];
  priceOptions: Array<{ tierId: string; tierName: string; price: number; priceLabel: string; withinBudget: boolean | null; options: Array<{ id: string; label: string; amount: number; amountLabel: string; note: string }> }>;
  recommendedTierId: string | null;
  timeline: { weeks: number; startDate: string | null; phases: Array<{ id: string; title: string; detail: string; startWeek: number; endWeek: number; weekLabel: string }> };
  style: GlitchStyle;
  slides: string[];
  generatedAt: string | null;
}

export declare const GLITCH_STYLE: GlitchStyle;
export declare const PROPOSAL_SLIDES: readonly string[];
export declare const PROPOSAL_PARTS: readonly ProposalPart[];
export declare const PROPOSAL_PART_IDS: readonly string[];
export declare const PROPOSAL_KEY_ENVS: readonly string[];
export declare const DEFAULT_PACKAGE_TIERS: ReadonlyArray<Omit<PackageTier, "priceLabel" | "withinBudget">>;

export declare function findOptionalKey(partId: string, env?: Record<string, string | undefined> | null): { key: string; value: string } | null;
export declare function proposalKeyLine(partId: string, env?: Record<string, string | undefined> | null): string;
export declare function proposalPartStatus(env?: Record<string, string | undefined> | null): ProposalPartStatus[];
export declare function proposalStatusLines(env?: Record<string, string | undefined> | null): string[];
export declare function tierErrors(tier: unknown, index?: number): string[];
export declare function normalizeTiers(tiers: unknown[], currency?: string): PackageTier[];
export declare function briefErrors(brief: unknown): string[];
export declare function creatorErrors(creator: unknown, index?: number): string[];
export declare function normalizeCreator(creator: CreatorInput): ShortlistCreator;
export declare function shortlistCreators(creators: CreatorInput[], options?: { limit?: number }): ShortlistCreator[];
export declare function reachEstimate(shortlist: ShortlistCreator[]): Proposal["reach"];
export declare function buildTimeline(options?: { weeks?: number; startDate?: string | null }): Proposal["timeline"];
export declare function buildProposal(input: { brief: ClientBrief; creators: CreatorInput[]; tiers?: Array<Omit<PackageTier, "priceLabel" | "withinBudget">> | null; now?: string | null }): Proposal;
export declare function renderProposalHtml(proposal: Proposal): string;
