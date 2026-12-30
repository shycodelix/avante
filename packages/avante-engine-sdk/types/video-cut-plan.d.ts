/* The cut plan: one source-bound edit and the steps that render it. */

import type { VideoDirection } from "./video-direction.js";

export type CutShape = "9:16" | "16:9" | "1:1" | "source";
export interface CutSource {
  path: string; name: string; size: number; sha256: string; duration: number; width: number; height: number; fps: number;
  hasAudio: boolean; videoCodec?: string; audioCodec?: string; pixelFormat?: string;
  /** The file skips frames, as phones do; `fps` is then the steady rate it is rendered at. */
  variable?: boolean;
  /** The file has no index, so it is copied into one before anything seeks in it. */
  unindexed?: boolean;
}
export interface CutWord { text: string; start: number; end: number; }
export interface CutCard extends CutWord { words?: CutWord[]; }
export interface CutTranscript { words: CutWord[]; cues: CutCard[]; }
export interface PlannedCut { id: string; start: number; end: number; title: string; focusX: number; segments?: [number, number][]; reasons?: string[]; score?: number; beats?: TeaserBeat[]; }
export interface TeaserBeat { start: number; end: number; reasons: string[]; }
/** Picture changes, black stretches and half-second loudness, all in seconds and dB. */
export interface VideoMoments { changes: number[]; black: [number, number][]; levels: [number, number][]; }
export interface CutBrand { name: string; text?: string; outline?: string; highlight?: string; font?: string; style?: "clean" | "bold" | "karaoke"; loudness?: number; aspect?: CutShape; }
export interface CutPlan {
  schema: "avante-cut-plan-v1"; owner: string; source: CutSource; cuts: PlannedCut[];
  captions: { burnIn: boolean; source: string; cards: CutCard[] } | null;
  audio: { cleanup: boolean; loudness: number }; outputs: CutShape[]; quality: "high" | "balanced" | "small"; brand: CutBrand | null;
  speechLock?: "transcript" | "sound level only";
}
export interface CutRender {
  name: string; cut: string; aspect: CutShape; segments: [number, number][]; seconds: number; frames: number;
  crop: { x: number; y: number; width: number; height: number }; lines: CutCard[]; cleanup: boolean; hasAudio: boolean;
  quality: string; crf: number; loudness: number; brand: CutBrand | null; focusX: number; deliver: "clipfarm" | "ffmpeg"; steadyFps: number; prepare: boolean;
}
interface CutExtras { transcript?: CutTranscript | null; transcriptNote?: string; silences?: [number, number][] | null; brand?: Record<string, unknown> | null; }

export const CUT_PLAN_SCHEMA: "avante-cut-plan-v1";
export const CLIPFARM_SECONDS: Readonly<{ min: number; max: number }>;
export const CAPTION_SAFE: Readonly<Record<string, Readonly<{ left: number; right: number; bottom: number; size: number }>>>;
export const CAPTIONS_NEED_WORDS: string;
export const NOISE_FILTER: string;
export class CutPlanError extends Error {}
export function snapToFrame(seconds: number, fps: number): number;
export function frameCount(start: number, end: number, fps: number): number;
export function clockTime(seconds: number): string;
export function shapeCrop(width: number, height: number, aspect: string, focusX?: number): { x: number; y: number; width: number; height: number };
export function aspectOf(width: number, height: number): CutShape;
export function parseTranscript(text: string): CutTranscript;
export function groupWords(words: CutWord[], options?: { maxChars?: number; maxSeconds?: number; maxGap?: number }): CutCard[];
export function parseSilences(report: string, duration: number): [number, number][];
export function quietLevel(report: string): number;
export function keepSegments(options: { start: number; end: number; silences: [number, number][]; words?: CutWord[]; fps: number; breath?: number; longest?: number }): [number, number][];
export function lostWords(cut: Pick<PlannedCut, "start" | "end" | "segments">, words: CutWord[]): CutWord[];
export function parseMoments(report: string): VideoMoments;
export function pickTeaser(options: { source: Pick<CutSource, "duration" | "fps">; moments: VideoMoments; cues?: CutCard[]; seconds?: number | null }): TeaserBeat[];
export function segmentsOf(cut: Pick<PlannedCut, "start" | "end" | "segments">): [number, number][];
export function cutSeconds(cut: Pick<PlannedCut, "start" | "end" | "segments">): number;
export function buildCutPlan(options: { direction: VideoDirection; source: CutSource; owner?: string; candidates?: { start: number; end: number; title?: string; score?: number; reasons?: string[]; focusX?: number }[] | null; moments?: VideoMoments | null } & CutExtras): CutPlan;
export function reviseCutPlan(previous: CutPlan, direction: VideoDirection, options?: { selected?: string } & CutExtras): { plan: CutPlan; render: string[]; selected: string };
export function checkCutPlan(plan: CutPlan): CutPlan;
export function readBrand(kit: unknown): CutBrand;
export function captionsOnCut(plan: CutPlan, cut: PlannedCut): CutCard[];
export function captionScript(lines: CutCard[], options: { width: number; height: number; aspect: string; brand?: CutBrand | null }): { size: number; limit: number; rows: number; text: string };
export function cutPlanRenders(plan: CutPlan, options?: { cuts?: string[] | null }): CutRender[];
export function prepareArgs(render: CutRender, options: { input: string; output: string; captions?: string; final?: boolean }): string[];
export function clipfarmProject(render: CutRender, options: { projectId: string; clipId: string; path: string; media: Record<string, unknown>; start: number; end: number; date: string }): Record<string, unknown>;
export function describeCutPlan(plan: CutPlan): string[];
