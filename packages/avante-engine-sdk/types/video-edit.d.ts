/* The video-editing skill and the one job path every surface reaches. */

import type { EdlChange } from "./edl.js";
import type { VideoDirection } from "./video-direction.js";
import type { CutPlan } from "./video-cut-plan.js";

export type VideoKind = "edit" | "clip" | "captions" | "reframe" | "status" | "cancel";

export interface VideoArgs {
  clips: number;
  niche: string;
  platform: string;
  quality: "high" | "balanced" | "small";
  aspect: "9:16" | "16:9" | "1:1";
  captions: boolean;
  captionsOff: boolean;
  thumbnail: boolean;
  audioCleanup: boolean;
  trimSeconds: number | null;
  exportPreset: string;
  jobId?: string;
}

export interface VideoRequest {
  kind: VideoKind;
  source: string;
  instruction: string;
  args: Partial<VideoArgs>;
  missingSource: boolean;
  ask?: string;
  /** The words contradict themselves; ask this instead of guessing. */
  clarify?: string;
  /** A draft that may not open the footage. */
  strict?: boolean;
  /** Set when the request names exact times, follows an earlier edit or carries a plan. */
  direction?: VideoDirection;
  /** Whose edits a follow-up may change; "local" for the person at this computer. */
  owner?: string;
  sidecars?: string[];
  cutPlan?: CutPlan;
}

/** A read-only planner for draft wording: it may read the source and writes nothing. */
export type VideoPropose = (request: VideoRequest) => Promise<{ plan: CutPlan; lines: string[] }>;

/** What was measured on each finished file. */
export interface VideoReceipt {
  edit: string;
  version: number;
  source: { name: string; sha256: string; unchanged: boolean };
  files: {
    name: string; cut: string; aspect: string; width: number; height: number; seconds: number; frames: number;
    video: string; audio: string; captions: boolean; decoded: boolean; fastStart: boolean; renderedBy: string; sha256: string; check?: string;
  }[];
}

export interface VideoCategory {
  id: string;
  label: string;
  tool: string;
  licence: string;
  free: boolean;
}

export interface VideoRejected {
  name: string;
  licence: string;
  reason: string;
}

export interface VideoPreset {
  platform?: string;
  aspect: string;
  quality: "high" | "balanced" | "small";
}

export interface VideoStep {
  stage: string;
  tool: string;
  category: string;
  argv: string[];
  optional?: boolean;
}

export interface VideoPlan {
  kind: string;
  steps: VideoStep[];
  note: string;
}

export interface VideoOutput {
  name: string;
  path: string;
}

export interface VideoStageTiming {
  stage: string;
  category: string;
  tool: string;
  ms: number;
  startedAt: number | null;
  finishedAt: number | null;
}

export interface VideoMetrics {
  startedAt: number | null;
  finishedAt: number | null;
  firstCutAt: number | null;
  /** End of the refine step from job start; when the run has no refine step, the first rendered export. */
  firstCutMs: number | null;
  /** "cut" when the refine step ended; "rendered" only when the run has no refine step; "" when unfinished or absent. */
  firstCutKind: "cut" | "rendered" | "";
  renderMs: number;
  outputSeconds: number | null;
  renderMsPerMinute: number | null;
  totalMs: number | null;
  stages: VideoStageTiming[];
}

export interface VideoMetricsRecord {
  id: string;
  kind: string;
  status: string;
  at: number | null;
  startedAt: number | null;
  finishedAt: number | null;
  /** End of the refine step from job start; when the run has no refine step, the first rendered export. */
  firstCutMs: number | null;
  firstCutKind: string;
  renderMs: number | null;
  outputSeconds: number | null;
  renderMsPerMinute: number | null;
  totalMs: number | null;
  stages: { stage: string; category: string; tool: string; ms: number | null }[];
}

export interface VideoPlanSummary {
  label: string;
  changed: number;
  diffLines: string[];
  changes: EdlChange[];
  summary: string;
  undoDepth: number | null;
  redoDepth: number | null;
  undoLabel: string;
  redoLabel: string;
  initial?: boolean;
  cuts?: number;
  line?: string;
}

export interface VideoPlanChange {
  label: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown>;
  projectFile?: string;
}

export interface VideoJob {
  id: string;
  kind: VideoKind;
  source: string;
  instruction: string;
  args: Partial<VideoArgs>;
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  progress: number;
  statusLine: string;
  createdAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  note: string;
  error: string;
  output: string;
  outputs: VideoOutput[];
  cancelled: boolean;
  receipt?: VideoReceipt;
  /** Which hand-over of files this job made, for recovery after a crash. */
  delivery?: string;
  logs: string[];
  request: VideoRequest;
  metrics: VideoMetrics | null;
  plan: VideoPlanSummary | null;
}

export interface VideoRunnerContext {
  outDir: string;
  isCancelled(): boolean;
  checkCancelled(): void;
  progress(value: number, message?: string): boolean;
  stage(entry: Partial<VideoStageTiming>): boolean;
  plan(entry: VideoPlanChange): boolean;
}

export interface VideoRunOutput {
  tempPath?: string;
  path?: string;
  name?: string;
}

export interface VideoRunResult {
  ok?: boolean;
  outputs?: VideoRunOutput[];
  note?: string;
  error?: string;
  /**
   * Runs once every file has been handed over, and only then. It may not wait.
   * If it throws, the files are taken back and the job fails.
   */
  commit?: (delivered: { delivery: string; outputs: VideoOutput[] }) => { receipt?: Partial<VideoReceipt>; note?: string } | void;
  receipt?: Partial<VideoReceipt>;
  outputSeconds?: number | null;
  metrics?: { outputSeconds?: number | null };
}

export type VideoRunner = (job: VideoJob, ctx: VideoRunnerContext) => VideoRunResult | Promise<VideoRunResult>;

export interface VideoQueue {
  enqueue(request: VideoRequest): VideoJob;
  run(id: string): Promise<VideoJob>;
  cancel(id?: string): { ok: boolean; job: VideoJob | null; line: string };
  status(id?: string): string;
  get(id: string): VideoJob | null;
  list(): VideoJob[];
  subscribe(listener: (job: VideoJob) => void): () => void;
}

export interface VideoQueueOptions {
  runner: VideoRunner;
  writeOutput?: ((input: { job: VideoJob; output: VideoRunOutput; name: string }) => string | { path?: string; name?: string }) | null;
  now?: () => number;
  jobs?: VideoJob[];
  prefix?: string;
  onChange?: ((job: VideoJob) => void) | null;
  /** Names one hand-over of finished files, so a later process can recognise it. */
  deliveryId?: (() => string) | null;
  /** Runs before any file is handed over. If it throws, nothing is delivered. */
  onDelivery?: ((job: VideoJob) => void) | null;
  /** Removes a file again when the rest of its delivery failed. */
  discardOutput?: ((job: VideoJob, output: VideoOutput) => void) | null;
  onFinish?: ((job: VideoJob) => void) | null;
  onMetrics?: ((record: VideoMetricsRecord) => void) | null;
  onPlan?: ((entry: VideoPlanChange, job: VideoJob) => VideoPlanSummary | null) | null;
  outDir?: string;
}

export interface VideoHandleResult {
  ok: boolean;
  kind: VideoKind | "help";
  surface: string;
  request: VideoRequest | null;
  job: VideoJob | null;
  line: string;
  metricsLine?: string;
  metrics?: VideoMetrics | null;
  plan: VideoPlanSummary | null;
  planLine: string;
  planDiffLines: string[];
  note?: string;
  output?: string;
  files?: VideoOutput[];
  missingSource?: boolean;
  ask?: string;
  /** The direction could not be followed; `line` says why and no job was made. */
  invalidDirection?: boolean;
  /** Draft wording with a planner: the real plan, or why there is none yet. */
  proposal?: { plan: CutPlan; lines: string[] };
  proposalNote?: string;
  /** The words contradict themselves; `line` is the one question to ask. */
  clarify?: boolean;
  /** A draft that did not open the footage, and what it could settle without it. */
  strict?: boolean;
  outline?: { lines: string[]; unchecked: string[] };
}

export interface VideoApiResponse {
  status: number;
  body: {
    ok: boolean;
    kind?: VideoKind;
    line: string;
    metricsLine?: string;
    metrics?: VideoMetrics | null;
    plan?: VideoPlanSummary | null;
    planLine?: string;
    planDiffLines?: string[];
    note?: string;
    output?: string | null;
    request?: VideoRequest | null;
    job?: VideoJob | null;
  };
}

export declare const VIDEO_SKILL: string;
export declare const VIDEO_SKILL_BOT: Readonly<{
  id: string;
  name: string;
  handle: string;
  scope: string;
  model: string;
}>;
export declare const VIDEO_ASK_FOR_FILE: string;
export declare const VIDEO_EXPORT_PRESETS: Readonly<Record<string, VideoPreset>>;
export declare const VIDEO_CATEGORIES: readonly VideoCategory[];
export declare const VIDEO_REJECTED: readonly VideoRejected[];
export declare const VIDEO_AUDIO_CLEANUP_FILTER: string;
export declare const VIDEO_COMMAND_IDS: readonly string[];
export declare const VIDEO_JOB_STATUS: readonly string[];

export declare function videoHelpText(): string;
export declare function attachmentSource(item: unknown): string;
export declare function findSourceInText(text?: string): string;
export declare function videoArgs(kind?: string, instruction?: string, source?: string): VideoArgs;
export declare function parseVideoRequest(
  input: string | Record<string, unknown>,
  options?: { attachments?: unknown[] },
): VideoRequest | null;
export declare function planVideoJob(
  request: VideoRequest | null | undefined,
  options?: { outDir?: string; projectId?: string },
): VideoPlan;
export declare function videoDoneNote(
  request: VideoRequest | null | undefined,
  options?: { files?: (VideoOutput | string)[] },
): string;
export declare function videoJobLine(job: VideoJob | null | undefined): string;
export declare function videoMetricsLine(job: VideoJob | null | undefined): string;
export declare function videoMetricsRecord(job: VideoJob | null | undefined): VideoMetricsRecord;
export declare function videoPlanLine(job: VideoJob | null | undefined): string;
export declare function videoQueueSummary(jobs?: VideoJob[]): string;

export declare class VideoCancelledError extends Error {
  constructor();
}

export declare function createVideoQueue(options: VideoQueueOptions): VideoQueue;

export declare function handleVideoRequest(
  input: string | Record<string, unknown>,
  options: { queue: VideoQueue; surface?: string; attachments?: unknown[]; run?: boolean; propose?: VideoPropose | null },
): Promise<VideoHandleResult | null>;

export declare function telegramVideoUpdate(options: {
  update: Record<string, unknown>;
  queue: VideoQueue;
  run?: boolean;
  propose?: VideoPropose | null;
}): Promise<VideoHandleResult | null>;

export declare function desktopVideoLine(options: {
  line: string;
  attachments?: unknown[];
  queue: VideoQueue;
  run?: boolean;
  propose?: VideoPropose | null;
}): Promise<VideoHandleResult | null>;

export declare function parseCliVideoArgs(argv?: string[]): { text: string; attachments: string[] };
export declare function cliVideoInvoke(options: {
  argv: string[];
  queue: VideoQueue;
  run?: boolean;
  propose?: VideoPropose | null;
}): Promise<VideoHandleResult>;

export declare function videoApiHandler(options: {
  body: Record<string, unknown>;
  queue: VideoQueue;
  run?: boolean;
  propose?: VideoPropose | null;
  /** From the host's own sign-in; a request body cannot set it. */
  owner?: string;
}): Promise<VideoApiResponse>;
