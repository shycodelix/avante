export declare const ROOTS: readonly string[];

export interface Store<T extends Record<string, unknown>> {
  get(): T;
  /** Merges one level and returns the keys that actually changed. */
  set(patch: Partial<T> | ((state: T) => Partial<T> | null)): string[];
  subscribe(listener: (state: T, changed: string[]) => void): () => void;
  snapshot(): Readonly<T>;
}

export declare function createStore<T extends Record<string, unknown>>(initial?: T): Store<T>;

export interface ManifestProblem {
  ok: boolean;
  errors: string[];
  manifest: {
    format: string;
    version: number;
    fixed: number;
    quality: string;
    roots: string[];
    targets: unknown[];
    boxes: unknown[];
  } | null;
}

export declare function validateManifest(input: unknown): ManifestProblem;

export declare function prefersReducedMotion(): boolean;

export declare function bindVisibility(
  scheduler: Scheduler,
  target?: unknown,
  options?: { onResume?: () => void },
): () => void;

export type SchedulerMode = "active" | "idle";

export interface SchedulerStats {
  mode: SchedulerMode;
  ticks: number;
  skipped: number;
  frameMs: number;
  running: boolean;
}

export interface SchedulerOptions {
  mode?: SchedulerMode;
  hz?: number;
  now?: () => number;
  frame?: (callback: (time: number) => void) => unknown;
  cancel?: (handle: unknown) => void;
  /** Force `idle` when the device asks for reduced motion. Defaults to true. */
  respectMotion?: boolean;
  /** Runs when the scheduler switches to `idle`, never on a no-op. */
  onIdle?: (info: { ticks: number; skipped: number }) => void;
  /** Runs when the scheduler switches back to `active`. */
  onActive?: (info: { ticks: number; skipped: number }) => void;
}

export interface Scheduler {
  start(callback?: (dt: number, info: { mode: SchedulerMode; ticks: number; frameMs: number }) => void): Scheduler;
  stop(): Scheduler;
  markDirty(): Scheduler;
  setMode(mode: SchedulerMode): SchedulerMode;
  readonly mode: SchedulerMode;
  readonly running: boolean;
  readonly step: number;
  stats(): SchedulerStats;
}

export declare function createScheduler(options?: SchedulerOptions): Scheduler;
