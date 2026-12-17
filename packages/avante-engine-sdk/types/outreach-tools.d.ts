export declare const PIPELINE_STAGES: readonly string[];
export declare const PRIVACY_RULES: readonly string[];
export declare const OUTREACH_PART_IDS: readonly string[];
export declare const OUTREACH_TOKEN_ENVS: readonly string[];

export interface OutreachPart {
  id: string;
  name: string;
  repo: string;
  commit: string;
  folder: string;
  licence: string;
  tokenEnvs: readonly string[];
  capabilities: readonly string[];
  summary: string;
}

export declare const OUTREACH_PARTS: readonly OutreachPart[];

export interface OutreachPartStatus {
  id: string;
  loaded: true;
  ready: true;
  tokenPresent: boolean;
  line: string;
}

export interface Deal {
  id: string;
  name: string;
  company: string;
  stage: "lead" | "talked" | "pitched" | "won" | "lost";
  nextStep: string | null;
  owner: string;
  source: string;
  notes: string;
  to: string;
  replied: boolean;
  repliedAt: string | null;
  followUpsStopped: boolean;
  history: Array<{ stage: string; at: string | null }>;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OutreachDraft {
  id: string;
  dealId: string;
  kind: "outreach" | "follow-up";
  to: string;
  creatorName: string;
  subject: string;
  body: string;
  status: "draft" | "approved" | "sent";
  requiresApproval: true;
  approved: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  sent: boolean;
  createdAt: string | null;
  sentAt?: string | null;
  transportResult?: unknown;
}

export declare function findOptionalToken(partId: string, env?: Record<string, string | undefined> | null): { key: string; value: string } | null;
export declare function outreachTokenLine(partId: string, env?: Record<string, string | undefined> | null): string;
export declare function outreachPartStatus(env?: Record<string, string | undefined> | null): OutreachPartStatus[];
export declare function outreachStatusLines(env?: Record<string, string | undefined> | null): string[];

export declare function dealErrors(deal: unknown): string[];
export declare function createDeal(input?: Partial<Deal> & { now?: string | null }): Deal;
export declare function updateDeal(deal: Deal, patch?: Partial<Deal> & { repliedAt?: string | null }, options?: { now?: string | null }): Deal;
export declare function moveDeal(deal: Deal, stage: Deal["stage"], options?: { nextStep?: string | null; now?: string | null }): Deal;
export declare function markReplied(deal: Deal, options?: { now?: string | null }): Deal;
export declare function handleReply(deal: Deal, options?: { now?: string | null }): Deal;
export declare function canFollowUp(deal: Deal): boolean;
export declare function dueDeals(deals: Deal[], today: string): Deal[];
export declare function pipelineSummary(deals: Deal[]): Record<string, number>;

export declare function redactSecrets(value: unknown): string;
export declare function draftOutreach(input: { deal: Deal; creatorName?: string; kind?: "outreach" | "follow-up"; to?: string; context?: { offer?: string; angle?: string }; now?: string | null }): OutreachDraft;
export declare function draftFollowUp(input: { deal: Deal; creatorName?: string; to?: string; context?: { offer?: string; angle?: string }; now?: string | null }): OutreachDraft;
export declare function approveDraft(draft: OutreachDraft, options?: { by?: string; approvedBy?: string; now?: string | null }): OutreachDraft;
export declare function sendDraft(draft: OutreachDraft, options?: { send?: ((message: { to: string; subject: string; body: string }) => unknown) | null; by?: string; now?: string | null }): OutreachDraft;
