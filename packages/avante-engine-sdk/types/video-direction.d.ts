/* Reading an editing direction in plain words. */

export interface VideoTimeRange { start: number | null; end: number | null; said: string; remove: boolean; }
export interface VideoRevision {
  cut: number | null;
  change: { direction: "shorter" | "longer"; seconds: number | null; amount: "slight" | "normal" | "large" } | null;
  edge: { edge: "start" | "end"; by?: number; at?: number | null } | null;
}
export interface VideoDirection {
  said: string;
  /** Named times, follow-ups and closed pauses are rendered as asked, never re-picked. */
  exact: boolean;
  ranges: VideoTimeRange[];
  join: boolean;
  tighten: boolean;
  teaser: { seconds: number | null } | null;
  /** Asked for, but nothing here can render it. */
  unsupported: string[];
  clips: number | null;
  aspects: ("9:16" | "16:9" | "1:1")[];
  captions: boolean | null;
  audioCleanup: boolean;
  quality: "high" | "small" | null;
  focus: number | null;
  brand: boolean;
  revision: VideoRevision | null;
  /** Things the words turn down, so an earlier version or a brand kit cannot bring them back. */
  refused: { aspects: ("9:16" | "16:9" | "1:1")[]; audioCleanup: boolean };
  /** One question when the words contradict themselves, or an empty string. */
  clarify: string;
}
export function parseTimecode(value: unknown): number | null;
export function readTimeRanges(text?: string): VideoTimeRange[];
export function readClipCount(text?: string): number | null;
export function readAspects(text?: string): ("9:16" | "16:9" | "1:1")[];
export function readCaptions(text?: string): boolean | null;
export function readAudioCleanup(text?: string): boolean;
export function readRevision(text?: string): VideoRevision | null;
export function readBrandKit(text?: string): boolean;
export function readTighten(text?: string): boolean;
export function readTeaser(text?: string): { seconds: number | null } | null;
export function readUnsupported(text?: string): string[];
export function readFocus(text?: string): number | null;
export function readQuality(text?: string): "high" | "small" | null;
export function isVideoDirection(text?: string, options?: { hasFootage?: boolean }): boolean;
export function readContradiction(text?: string): string;
export function withoutRefusedShapes(text?: string): string;
/** "Do not process yet": the footage may not even be opened. */
export function isStrictDraft(text?: string): boolean;
/** "Let me approve it first": plan and show, render nothing. */
export function wantsApproval(text?: string): boolean;
/** What the words settle on their own, and what waits until the footage may be opened. */
export function outlineDirection(direction: VideoDirection): { lines: string[]; unchecked: string[] };
export function readVideoDirection(text?: string): VideoDirection;
