/* EDL diff and bounded undo/redo over real clip plans. */

export interface EdlCut {
  index: number;
  id: string;
  sourceIn: number | null;
  sourceOut: number | null;
  range: string;
  textKey: string;
  text: string;
  fields: Record<string, unknown>;
}

export interface EdlCaptionCard {
  index: number;
  sourceIn: number | null;
  sourceOut: number | null;
  range: string;
  text: string;
  fields: Record<string, unknown>;
}

export interface EdlCaptions {
  burnIn: boolean;
  cards: EdlCaptionCard[];
}

export interface EdlNormalizedPlan {
  kind: "edit-plan-v1" | "clipfarm-project" | "edl" | "unknown";
  cuts: EdlCut[];
  captions: EdlCaptions | null;
  other: Record<string, unknown>;
}

export interface EdlChange {
  kind: "cut" | "caption" | "captions" | "field";
  action: "added" | "removed" | "changed";
  index?: number;
  field?: string;
  path?: string;
  before?: unknown;
  after?: unknown;
  line: string;
}

export interface EdlDiff {
  ok: true;
  kinds: [EdlNormalizedPlan["kind"], EdlNormalizedPlan["kind"]];
  lines: string[];
  changes: EdlChange[];
  added: number;
  removed: number;
  changed: number;
  hasChanges: boolean;
  summary: string;
}

export interface EdlEntry {
  label: string;
  plan: Record<string, unknown>;
}

export interface EdlHistoryState {
  present: Record<string, unknown> | null;
  undo: EdlEntry[];
  redo: EdlEntry[];
}

export interface EdlCommitResult {
  changed: boolean;
  label: string;
  plan: Record<string, unknown>;
  diffLines: string[];
  changes: EdlChange[];
  summary: string;
  undo: number;
  redo: number;
  limit: number;
}

export interface EdlHistoryStepResult extends EdlCommitResult {
  ok: boolean;
}

export interface EdlHistoryOptions {
  limit?: number;
  initial?: Record<string, unknown> | null;
  state?: Partial<EdlHistoryState> | null;
}

export interface EdlHistory {
  reset(plan: Record<string, unknown> | null, label?: string): EdlHistory;
  restore(saved: Partial<EdlHistoryState> | null): EdlHistory;
  state(): EdlHistoryState;
  current(): Record<string, unknown> | null;
  canUndo(): boolean;
  canRedo(): boolean;
  undoLabel(): string;
  redoLabel(): string;
  depth(): { undo: number; redo: number; limit: number };
  commit(label: string, nextPlan: Record<string, unknown>): EdlCommitResult;
  edit(label: string, mutate: (draft: Record<string, unknown>) => Record<string, unknown> | void): EdlCommitResult;
  undo(): EdlHistoryStepResult;
  redo(): EdlHistoryStepResult;
}

export declare const EDL_UNDO_LIMIT: number;
export declare function formatCutTime(seconds: number): string;
export declare function formatCutRange(start: number | null | undefined, end: number | null | undefined): string;
export declare function normalizePlan(plan: unknown): EdlNormalizedPlan;
export declare function diffPlans(beforePlan: unknown, afterPlan: unknown): EdlDiff;
export declare function formatPlanLines(plan: unknown): string[];
export declare function updateCutRange(
  plan: Record<string, unknown>,
  index: number,
  range: { start?: number | null; end?: number | null },
): Record<string, unknown>;
export declare function createEdlHistory(options?: EdlHistoryOptions): EdlHistory;
