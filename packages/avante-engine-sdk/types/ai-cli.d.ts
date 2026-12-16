/* ---------------------------------------------------------------------------
   The command and schema layer's declarations: the same registry the CLI
   holds, typed for a TypeScript surface that offers the commands in a UI.
   --------------------------------------------------------------------------- */

export type ParamKind = "string" | "number" | "bool";

export interface Param {
  name: string;
  kind: ParamKind;
  required: boolean;
  /** The documented default as a string, or `null` when there is none. */
  default: string | null;
}

export interface CommandSchema {
  id: string;
  summary: string;
  usage: string;
  params: Param[];
}

export interface ValidArgs {
  [name: string]: string | number | boolean;
}

export type Validation =
  | { ok: true; args: ValidArgs }
  | { ok: false; errors: string[] };

export declare const COMMANDS: CommandSchema[];
export declare function cliName(id: string): string;
export declare function commandById(id: string): CommandSchema | null;
export declare function validateArgs(id: string, args?: Record<string, unknown>): Validation;
export declare function renderHelp(id?: string): string;

/* ---------- the agent layer ---------- */

export type ModelTier = "fast" | "balanced" | "code" | "reason" | "edge";

export interface ModelEntry {
  id: string;
  name: string;
  provider: string;
  tier: ModelTier;
  context: number;
  latencyMs: number;
  price: string;
}

export type Health = Record<string, "ok" | "down" | string>;

export interface ModelPick {
  model: ModelEntry;
  reason: "offline" | "pinned" | "router" | "fallback" | "all-down";
  tried: number;
}

export declare const MODEL_POOL: ModelEntry[];
export declare const EDGE_MODEL: ModelEntry;
export declare const MODEL_TIERS: ModelTier[];
export declare const TASK_TIERS: Record<string, ModelTier>;
export declare function pickModel(input?: { task?: string; keyed?: boolean; health?: Health; prefer?: string | null }): ModelPick;
export declare function describeModel(model: ModelEntry | null): string;

export interface PermissionMode {
  id: "ask" | "auto" | "bypass";
  label: string;
  detail: string;
}

export declare const PERMISSION_MODES: PermissionMode[];
export declare function cyclePermission(mode: string): string;
export declare function permissionMode(id: string): PermissionMode;

export declare const TRACE_VERBS: string[];
export interface TraceStep {
  verb: string;
  target: string;
  text: string;
}
export declare function traceStep(verb: string, target?: string): TraceStep;
export declare function formatElapsed(ms: number): string;

export interface BuffyTask {
  id: string;
  repo: string;
  title: string;
  kind?: string;
  blockedBy?: string[];
}

export interface BuffyPlan {
  groups: { repo: string; tasks: BuffyTask[] }[];
  order: string[];
  duplicates: { id: string; of: string }[];
  cycles: string[];
  tasks: BuffyTask[];
}

export declare function consolidate(tasks?: BuffyTask[]): BuffyPlan;
export declare function renderPlan(plan: BuffyPlan): string;

export interface Sponsor {
  id: string;
  label: string;
  line: string;
  url: string;
}

export interface SponsorCard extends Sponsor {
  disclosure: string;
  sponsored: true;
}

export declare const SPONSOR_DISCLOSURE: string;
export declare const SPONSORS: Sponsor[];
export declare function sponsorFor(turn?: number): SponsorCard;
export declare function adsEnabled(settings?: { ads?: boolean }): boolean;

export interface AgentSession {
  readonly rows: unknown[];
  readonly model: string | null;
  readonly permission: string;
  readonly ads: boolean;
  readonly turn: number;
  append(next: unknown | unknown[]): AgentSession;
  setModel(id: string | null): AgentSession;
  setPermission(mode: string): AgentSession;
  setAds(on: boolean): AgentSession;
  endTurn(): number;
  clear(): AgentSession;
  save(): AgentSession;
  load(): AgentSession;
}

export declare function createAgentSession(input?: {
  store?: { getItem(key: string): string | null; setItem(key: string, value: string): void } | null;
  key?: string;
  limit?: number;
}): AgentSession;

export interface SlashCommand {
  id: string;
  summary: string;
}

export declare const SLASH_COMMANDS: SlashCommand[];
export declare function parseSlash(input: string): { command: string; arg: string; known: boolean } | null;

/* ---------- lanes, handling, allowance, jobs, rail ---------- */

export interface ModelLane {
  id: "uncensored-code" | "fast-scout" | "deep-synth" | "local/byok";
  label: string;
  detail: string;
}

export type DataHandling = "no-retention" | "may-train" | "local";

export declare const MODEL_LANES: ModelLane[];
export declare const DATA_HANDLING: Record<DataHandling, string>;
export declare const LANE_BY_MODEL: Record<string, ModelLane["id"]>;
export declare const HANDLING_BY_MODEL: Record<string, DataHandling>;
export declare function laneOf(model: ModelEntry | string): ModelLane;
export declare function handlingOf(model: ModelEntry | string): DataHandling;
export declare function describeLane(model: ModelEntry | string): string;
export declare function modelsForLane(
  lane?: ModelLane["id"] | null,
  options?: { refuseTraining?: boolean; keyed?: boolean },
): ModelEntry[];

export interface TierPlan {
  turnsPerDay: number;
  cost: Record<ModelLane["id"], number>;
}

export interface Allowance {
  readonly day: string;
  readonly spent: number;
  readonly plan: TierPlan;
  costFor(lane?: ModelLane["id"]): number;
  remaining(): number;
  canAfford(lane?: ModelLane["id"]): { ok: boolean; cost: number; remaining: number };
  roll(today: string): Allowance;
  spend(lane?: ModelLane["id"], today?: string): { ok: boolean; cost: number; remaining: number };
  save(): Allowance;
  load(): Allowance;
}

export declare const FREE_TIER: TierPlan;
export declare function createAllowance(input?: {
  store?: { getItem(key: string): string | null; setItem(key: string, value: string): void } | null;
  key?: string;
  today?: string;
  plan?: TierPlan;
}): Allowance;

export type JobStatus = "queued" | "running" | "done" | "gap";

export interface Job {
  id: string;
  repo: string;
  title: string;
  status: JobStatus;
  elapsedMs: number;
  note: string;
}

export declare const JOB_STATUS: JobStatus[];
export declare function planJobs(tasks?: BuffyTask[]): Job[];
export declare function startJob(jobs: Job[], id: string): Job[];
export declare function finishJob(jobs: Job[], id: string, result?: { ok?: boolean; note?: string; elapsedMs?: number }): Job[];
export declare function jobNote(jobs?: Job[]): string;

export interface Wave {
  index: number;
  tasks: BuffyTask[];
  batches: BuffyTask[][];
}

export interface WavePlan {
  waves: Wave[];
  width: number;
  concurrency: number;
  duplicates: { id: string; of: string }[];
  cycles: string[];
  tasks: BuffyTask[];
}

export declare function planWaves(tasks?: BuffyTask[], options?: { concurrency?: number }): WavePlan;
export declare function renderWaves(plan: WavePlan): string;

export interface JobOutcome {
  id: string;
  ok?: boolean;
  note?: string;
  elapsedMs?: number;
}

export declare function collectResults(
  jobs?: Job[],
  outcomes?: JobOutcome[],
): { jobs: Job[]; done: number; gaps: number; note: string };

export interface SessionView {
  id: "capabilities" | "messaging" | "inbox" | "artifacts" | "jobs";
  label: string;
}

export interface RailSession {
  id: string;
  title: string;
  repo?: string;
  kind?: "telegram";
  pinned?: boolean;
  project?: string;
  active?: boolean;
  updatedAt?: number;
}

export declare const SESSION_VIEWS: SessionView[];
export declare const RAIL_GROUPS: ("pinned" | "projects" | "active" | "sessions" | "telegram")[];
export declare function relativeAge(now: number, then: number): string;
export declare function railGroups(
  sessions?: RailSession[],
  now?: number,
): { pinned: (RailSession & { age: string })[]; projects: (RailSession & { age: string })[]; active: (RailSession & { age: string })[]; sessions: (RailSession & { age: string })[]; telegram: (RailSession & { age: string })[] };

/* ---------- the Telegram surface and the absorption gate ---------- */

export declare const TELEGRAM_LIMIT: number;
export declare const TELEGRAM_COALESCE_MS: number;
export declare const TELEGRAM_COMMANDS: { id: string; summary: string }[];
export declare const TELEGRAM_COMMAND_ALIASES: Record<string, string>;
export declare function resolveTelegramCommand(command?: string): string;
export declare const TELEGRAM_ALLOWLIST_ENV: string;
export declare function parseTelegramCommand(input?: string): { command: string; arg: string; known: boolean } | null;
export declare function telegramSessionKey(chatId: string | number): string;
export declare function coalesceTexts(texts?: string[]): string;
export declare function chunkReply(text?: string, limit?: number): string[];
export declare function sameSecret(expected?: string, provided?: string): boolean;
export declare function allowlistFromEnv(value?: string): string[];
export declare function chatAllowed(list?: string[], chatId?: string): boolean;
export declare function telegramStatus(input?: {
  sessions?: RailSession[];
  jobs?: Job[];
  pins?: { consumer?: string; repo?: string; revision?: string }[];
}): string;

export interface SkillRoute {
  id: string;
  intent: string;
  match: string[];
  skills: string[];
  tools: string[];
}

export declare const SKILL_ROUTES: SkillRoute[];
export declare function resolveSkillRoute(prompt?: string): SkillRoute | null;

export interface SyncRepo {
  repo: string;
  role: string;
}

export declare const SYNC_REPOS: SyncRepo[];
export declare function syncLedger(): string;

export declare const ABSORB_STAGES: ("inspect" | "license" | "distill" | "verify")[];
export declare const ABSORB_TARGETS: ("repo" | "agent" | "app")[];
export declare const PERMISSIVE_LICENSES: string[];
export declare function licenseAccepted(id?: string): boolean;
export interface AbsorbRecord {
  source: string;
  kind: "repo" | "agent" | "app";
  license: string;
  commit: string;
  url: string;
  notice: string;
  stages: { stage: "inspect" | "license" | "distill" | "verify"; done: boolean }[];
}
export declare function absorbRecord(input?: { source?: string; kind?: "repo" | "agent" | "app"; license?: string; commit?: string; url?: string }): AbsorbRecord;
export declare function noticeEntry(record: AbsorbRecord): string;
export declare function verifyBeforeClose(input?: {
  golden?: boolean;
  cargo?: boolean;
  tsc?: boolean;
  primitiveBlocks?: number;
  downscales?: number;
}): { ok: boolean; reasons: string[] };

export type ReviewSeverity = "blocker" | "important" | "nit";

export interface ReviewFinding {
  severity?: ReviewSeverity;
  summary?: string;
  file?: string;
  line?: number;
  resolved?: boolean;
}

export interface NormalizedFinding {
  severity: ReviewSeverity;
  summary: string;
  file: string;
  line: number;
  resolved: boolean;
}

export interface ReviewGate {
  ok: boolean;
  blocking: NormalizedFinding[];
  open: NormalizedFinding[];
  counts: Record<ReviewSeverity, number>;
  resolved: number;
  reasons: string[];
}

export declare const REVIEW_SEVERITIES: ReviewSeverity[];
export declare function reviewGate(findings?: ReviewFinding[], options?: { blockOn?: ReviewSeverity[] }): ReviewGate;
export declare function renderReview(gate: ReviewGate): string;
export declare function closeGate(input?: {
  verify?: { golden?: boolean; cargo?: boolean; tsc?: boolean; primitiveBlocks?: number; downscales?: number };
  review?: ReviewFinding[];
  blockOn?: ReviewSeverity[];
}): { ok: boolean; build: { ok: boolean; reasons: string[] }; review: ReviewGate; reasons: string[] };
/**
 * The text of a provider's answer, from the message content, the Responses
 * API's `output_text`/`output`, Gemini's parts, or the reasoning fields.
 */
export declare function replyText(data: unknown): string;
export declare function absorbPlan(
  source: string,
  options?: { kind?: "repo" | "agent" | "app" },
): { source: string; kind: "repo" | "agent" | "app"; stages: { stage: "inspect" | "license" | "distill" | "verify"; ask: string }[] };
