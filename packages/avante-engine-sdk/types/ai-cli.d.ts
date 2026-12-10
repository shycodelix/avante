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