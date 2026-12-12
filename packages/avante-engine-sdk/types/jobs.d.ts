export declare const STAGES: readonly string[];
export declare const EFFORT: Readonly<Record<string, string>>;

export interface StageCheckpoint {
  stage: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  model: unknown;
  note: string | null;
}

export declare function nextStage(done?: string[]): string | null;
export declare function invalidateFrom(done: string[], stage: string): string[];

export declare function checkpoint(
  stage: string,
  durationMs: number,
  options?: { model?: unknown; note?: string | null; now?: number },
): StageCheckpoint;

export interface JobQueue {
  resume(): Promise<JobQueue>;
  done(): string[];
  next(): string | null;
  isDone(stage: string): boolean;
  records(): StageCheckpoint[];
  run(stage: string, work: () => unknown | Promise<unknown>): Promise<StageCheckpoint>;
  runAll(
    workByStage: Record<string, () => unknown | Promise<unknown>>,
  ): Promise<StageCheckpoint[]>;
  invalidate(stage: string): StageCheckpoint[];
}

export declare function createJobQueue(options?: {
  load?: () => StageCheckpoint[] | Promise<StageCheckpoint[]>;
  save?: (records: StageCheckpoint[]) => void | Promise<void>;
  now?: () => number;
}): JobQueue;
