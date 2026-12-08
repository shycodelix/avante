export type Signal = Float32Array | number[];

export declare function peaks(samples: Signal, buckets: number): Float32Array;
export declare function rms(samples: Signal): number;
export declare function downmix(interleaved: Signal, channels: number): Float32Array;
export declare function meanAbsDiff(luma: Signal): Float32Array;
export declare function sceneCuts(luma: Signal, threshold?: number): number[];

export interface Segment {
  index: number;
  startFrame: number;
  endFrame: number;
  start: number;
  end: number;
  seconds: number;
}

export declare function timelineSegments(
  luma: Signal,
  options?: { duration?: number; threshold?: number; fps?: number },
): Segment[];

export declare function toTransferable(samples: Signal): ArrayBuffer;
export declare function fromTransferable(buffer: ArrayBuffer | Float32Array): Float32Array;

export type ClipSignal = "hook" | "pacing" | "clarity" | "retention";

export interface Word {
  text: string;
  start: number;
  end: number;
  /** Faster-Whisper's confidence; present when the transcript kept it. */
  probability?: number;
}

export interface SpeechSegment {
  start: number;
  end: number;
}

export interface ScoreTerm {
  /** Which rule fired, e.g. `dense-speech`. */
  id: string;
  signal: Exclude<ClipSignal, "clarity">;
  delta: number;
}

export interface WindowScore {
  start: number;
  end: number;
  duration: number;
  /** Seconds of speech over window seconds, 0..1. */
  density: number;
  /** Words per second. */
  pace: number;
  /** The number clipfarm's Rust scorer returns for the same inputs, 0..100. */
  total: number;
  /** 0..100 display sub-scores; 50 means no term for that signal fired. */
  hook: number;
  pacing: number;
  retention: number;
  /** Mean word confidence as 0..100, or null when the transcript has none. */
  clarity: number | null;
  terms: ScoreTerm[];
  reasons: string[];
  hookLine: string;
}

export declare const CLIP_SCORE_BASE: number;
export declare const CLIP_SIGNALS: ReadonlyArray<ClipSignal>;

export declare function scoreWindow(options?: {
  start?: number;
  end?: number;
  words?: Word[];
  speech?: SpeechSegment[];
  nicheKeywords?: string[];
  nicheLabel?: string;
  /** Peak loudness in dBFS; above -24 counts as high energy. */
  peakDb?: number;
  /** The profile's ceiling in seconds. */
  maxSeconds?: number;
  /** Built once with `clipContext`; replaces `words`/`speech` for this call. */
  context?: ClipContext | null;
  /** Cut points (scene changes, loudness jumps, word ends) the edges can snap to. */
  pacingSignals?: number[];
  /** The profile's cut cadence in seconds; 0 (the default) means no profile. */
  cutEvery?: number;
}): WindowScore;

export declare function hookLine(opening: string, nicheLabel?: string, start?: number): string;

/** How far an edge may sit from a cut point and still count as built. */
export declare const CUT_SLACK: number;

/** Nearest cut point within `±slack`, or null when the caller keeps its edge. */
export declare function snapToCut(signals: number[], time: number, slack?: number): number | null;

export declare const CAPTION_DEFAULTS: Readonly<{ maxChars: number; maxSeconds: number; maxGap: number }>;

export interface CaptionLine {
  start: number;
  end: number;
  text: string;
  words: string[];
}

export declare function captionLines(
  words: Word[],
  options?: { maxChars?: number; maxSeconds?: number; maxGap?: number },
): CaptionLine[];

export declare function withoutFillers(words: Word[]): Word[];

export type Aspect = "9:16" | "4:5" | "1:1" | "16:9";

export interface SafeZone {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export declare const SAFE_ZONES: Readonly<Record<Aspect, SafeZone>>;

export declare function captionBox(
  aspect: Aspect | number,
  width: number,
  height: number,
  placement?: "lower-third" | "center",
): { x: number; y: number; width: number; height: number; zone: SafeZone };

/** A crop keeps the whole frame it shows; a fit is letterboxed on a blur. */
export type CropRect = ViewportRect & { mode: "crop" };

export type ReframePreset = "full-crop" | "focus-left" | "focus-right" | "split-facecam" | "blurred-backdrop";

export interface ViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
  mode: "crop" | "fit";
  background?: "blur";
}

export declare const REFRAME_PRESETS: Readonly<
  Record<ReframePreset, { mode: "crop" | "split" | "fit"; focus: { x: number; y: number }; label: string }>
>;

/** Source-pixel rects for each viewport. Never scales: a crop only. */
export declare function reframeCrops(
  source: { width: number; height: number },
  aspect: Aspect | number,
  preset?: "blurred-backdrop",
  focus?: { x: number; y: number } | null,
): Array<ViewportRect & { mode: "fit"; background: "blur" }>;
export declare function reframeCrops(
  source: { width: number; height: number },
  aspect: Aspect | number,
  preset?: Exclude<ReframePreset, "blurred-backdrop">,
  focus?: { x: number; y: number } | null,
): CropRect[];

export declare function mapPool<T, R>(
  items: Iterable<T>,
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]>;

/** The window-independent half of a scan, built once per transcript. */
export interface ClipContext {
  readonly words: Word[];
  readonly lower: string[];
  /** Speech spans, sorted by start. */
  readonly spans: Array<[number, number]>;
  /**
   * Running total of the spans' lengths: `prefix[i]` is the length of the first
   * `i` spans, so the speech wholly inside a window is one subtraction.
   */
  readonly prefix: Float64Array;
}

export declare function clipContext(input?: { words?: Word[]; speech?: SpeechSegment[] }): ClipContext;

/** Score every window of one transcript against one shared context. */
export declare function scoreWindows(
  windows: Array<{ start: number; end: number } | [number, number]>,
  options?: Omit<Parameters<typeof scoreWindow>[0], "start" | "end" | "context"> & {
    words?: Word[];
    speech?: SpeechSegment[];
  },
): WindowScore[];

/** Caption lines as an SRT, with `offset` (the clip's start) as zero. */
export declare function captionSrt(lines: CaptionLine[], offset?: number): string;

/** Every function above, as one frozen namespace a Worker can be handed. */
export declare const MediaCompute: Readonly<{
  peaks: typeof peaks;
  rms: typeof rms;
  downmix: typeof downmix;
  meanAbsDiff: typeof meanAbsDiff;
  sceneCuts: typeof sceneCuts;
  timelineSegments: typeof timelineSegments;
  toTransferable: typeof toTransferable;
  fromTransferable: typeof fromTransferable;
  clipContext: typeof clipContext;
  snapToCut: typeof snapToCut;
  scoreWindow: typeof scoreWindow;
  scoreWindows: typeof scoreWindows;
  hookLine: typeof hookLine;
  captionLines: typeof captionLines;
  withoutFillers: typeof withoutFillers;
  captionSrt: typeof captionSrt;
  captionBox: typeof captionBox;
  reframeCrops: typeof reframeCrops;
  mapPool: typeof mapPool;
}>;
