/** One turn of an Ava job: what was said, and (sometimes) its provider signature. */
export interface Turn {
  role?: string;
  text?: string;
  signature?: string;
  checkpoint?: boolean;
}

export interface Checkpoint {
  checkpoint: true;
  text: string;
}

export interface JobState {
  system?: string;
  turns?: Turn[];
  checkpoints?: Checkpoint[];
  memory?: string;
  ledger?: string;
  folded?: number;
  compactions?: number;
  [key: string]: unknown;
}

export interface WindowParts {
  system: number;
  turns: number;
  checkpoints: number;
  memory: number;
  ledger: number;
  total: number;
}

/** Compact at 65% of the window, measured. */
export declare const COMPACT_AT: 0.65;
/** Turns always kept whole at the tail. */
export declare const KEEP_TURNS: 4;

export declare function estimateTokens(text: string): number;
export declare function measureWindow(state: JobState): WindowParts;
export declare function shouldCompact(state: JobState, options?: { window?: number; at?: number }): boolean;
export declare function windowUsage(state: JobState, options?: { window?: number }): number;
export declare function compact(state: JobState, options?: { keep?: number }): JobState;
export declare function maybeCompact(
  state: JobState,
  options?: { window?: number; at?: number; keep?: number },
): { state: JobState; compacted: boolean; usage: number };
export declare function checkpointText(state: JobState): string;
