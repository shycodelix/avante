/* Editor keyboard shortcuts over a real clip plan. */

import type { EdlChange, EdlDiff, EdlHistory } from "./edl.js";

export interface EditorShortcutHint {
  keys: string;
  action: string;
}

export interface EditorCut {
  index: number;
  id: string;
  start: number | null;
  end: number | null;
  range: string;
  text: string;
}

export interface EditorExportPayload {
  plan: Record<string, unknown>;
  cutIndex: number;
  cut: EditorCut;
  playhead: number;
  inPoint: number;
  outPoint: number;
  range: string;
  source: string;
}

export interface EditorExportResult {
  ok?: boolean;
  line?: string;
  [key: string]: unknown;
}

export interface EditorSnapshot {
  plan: Record<string, unknown>;
  cuts: EditorCut[];
  cutIndex: number;
  cut: EditorCut | null;
  playhead: number;
  playheadLine: string;
  rate: number;
  speed: number;
  direction: "forward" | "reverse" | "paused";
  playing: boolean;
  transportLine: string;
  inPoint: number;
  outPoint: number;
  range: string;
  undoDepth: number;
  redoDepth: number;
  undoLabel: string;
  redoLabel: string;
  lastAction: string;
  lastLine: string;
  lastDiffLines: string[];
  exportRequests: number;
  lastExport: (EditorExportPayload & { ok: boolean; result: EditorExportResult | null; line: string }) | null;
  shortcuts: EditorShortcutHint[];
}

export interface EditorKeyResult {
  handled: boolean;
  action: string;
  ok: boolean;
  line: string;
  diffLines: string[];
  export: (EditorExportPayload & { ok: boolean; result: EditorExportResult | null; line: string }) | null;
  state: EditorSnapshot | null;
}

export interface ClipEditor {
  history: EdlHistory;
  snapshot(): EditorSnapshot;
  key(event: Record<string, unknown>): EditorKeyResult;
  seek(seconds: number): EditorSnapshot;
  selectCut(index: number): EditorSnapshot;
  tick(atMs?: number): boolean;
}

export interface EditorView {
  title: string;
  cutLine: string;
  transportLine: string;
  rangeLine: string;
  undoLine: string;
  actionLine: string;
  diffLines: string[];
  exportLine: string;
  line: string;
  shortcuts: EditorShortcutHint[];
}

export interface ClipEditorOptions {
  plan: Record<string, unknown>;
  history?: EdlHistory | null;
  cutIndex?: number;
  playhead?: number | null;
  now?: () => number;
  onExport?: ((payload: EditorExportPayload) => EditorExportResult | void) | null;
  minClipSeconds?: number;
  maxRate?: number;
}

export declare const EDITOR_SHORTCUT_HINTS: readonly EditorShortcutHint[];
export declare const EDITOR_MIN_CLIP_SECONDS: number;
export declare const EDITOR_MAX_RATE: number;
export declare function isTypingTarget(target: unknown): boolean;
export declare function createClipEditor(options: ClipEditorOptions): ClipEditor;
export declare function attachEditorKeys(
  editor: ClipEditor,
  target: { addEventListener(type: string, listener: (event: Record<string, unknown>) => unknown): void; removeEventListener?(type: string, listener: (event: Record<string, unknown>) => unknown): void },
  options?: { onChange?: ((result: EditorKeyResult, editor: ClipEditor) => void) | null },
): () => void;
export declare function editorView(editorOrState: ClipEditor | EditorSnapshot): EditorView;

export type { EdlChange, EdlDiff };
