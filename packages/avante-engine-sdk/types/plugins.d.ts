/* ---------------------------------------------------------------------------
   The seven runtime middleware plugins and the model roster's declarations.
   --------------------------------------------------------------------------- */

export interface PluginEntry {
  id:
    | "reasoning-effort-router"
    | "rea"
    | "context-compressor"
    | "system-prompt-rewriter"
    | "tool-call-leak-guard"
    | "degeneration-guard"
    | "dsh-awake";
  stage: "before" | "mid" | "after" | "host";
  summary: string;
}

export declare const PLUGINS: PluginEntry[];
export declare const PLUGIN_IDS: PluginEntry["id"][];

export type EffortLevel = "minimal" | "low" | "medium" | "high";

export declare const EFFORT_LEVELS: EffortLevel[];
export declare function effortFor(input?: { task?: string; failures?: number; manual?: EffortLevel | null }): {
  effort: EffortLevel;
  reason: "manual" | "escalated" | "task" | "default";
};

export declare const REA_PROTOCOL: string;
export declare function reaPlan(effort?: EffortLevel): {
  protocol: string;
  effort: EffortLevel;
  maxSteps: number;
  checkpointAt: number;
  budgetTokens: number;
};

export declare const COMPRESS_AT: number;
export declare function shouldCompress(used?: number, window?: number): boolean;
export interface TranscriptRow {
  kind?: "memory" | "delta" | "checkpoint" | string;
  text?: string;
  [key: string]: unknown;
}
export declare function compressTranscript(
  rows?: TranscriptRow[],
  options?: { keep?: number; checkpoint?: string },
): { rows: TranscriptRow[]; dropped: number; compressed: boolean };

export interface ModelFamily {
  id: "glm" | "deepseek" | "gpt" | "kimi" | "opus" | "generic";
  match: string[];
}
export declare const MODEL_FAMILIES: ModelFamily[];
export declare function familyFor(model?: string): ModelFamily;
export declare function rewriteSystemPrompt(input?: {
  base?: string;
  model?: string;
  surface?: string;
  invariants?: string[];
}): { text: string; family: ModelFamily["id"]; surface: string; injected: string[] };

export declare function leaksIn(text?: string): string[];
export declare function sanitizeOutput(text?: string): { text: string; removed: string[]; clean: boolean };

export declare const HANDOFFS: Record<"loop" | "truncated" | "repeated", string>;
export declare function repetitionScore(text?: string): number;
export declare function topRepeat(text?: string): { phrase: string; count: number };
export declare function degenCheck(text?: string, options?: { repeatedFailures?: number }): {
  ok: boolean;
  reason: "loop" | "truncated" | "repeated" | null;
  score: number;
  repeat: { phrase: string; count: number };
  handoff: string | null;
};

export interface AwakeRecipe {
  method: string | null;
  args: string[];
  release: string;
}
export declare const AWAKE_RECIPES: Record<"darwin" | "linux" | "win32" | "browser", AwakeRecipe>;
export declare function awakePlan(platform?: string): AwakeRecipe & { platform: string; supported: boolean };
export declare function awakeState(
  action?: "on" | "off" | "toggle" | "status" | string,
  state?: { on?: boolean; since?: string | null; reason?: string | null },
): { on: boolean; since: string | null; reason: string | null };

export interface RosterEntry {
  id: string;
  role: "primary" | "fast" | "loop-breaker" | "short-text" | "escalation" | "planner";
  pool: "free" | "thirsty";
  restricted?: boolean;
  detail: string;
}
export declare const ROSTER: RosterEntry[];
export declare const MODEL_MODES: { id: "auto-ensemble" | "auto-budget" | "manual"; label: string; detail: string }[];
export declare const EFFORT_MODES: string[];
export declare function rosterFor(input?: {
  mode?: "auto-ensemble" | "auto-budget" | "manual";
  model?: string | null;
  task?: string;
  failures?: number;
  effort?: string;
  allowed?: boolean;
}): {
  mode: "auto-ensemble" | "auto-budget" | "manual";
  model: string;
  models: string[];
  effort: EffortLevel | string;
  escalate: string | null;
};
