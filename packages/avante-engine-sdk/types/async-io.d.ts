export interface CommandBus {
  on(topic: string, handler: (payload: unknown) => void): () => void;
  once(topic: string, handler: (payload: unknown) => void): () => void;
  off(topic: string, handler: (payload: unknown) => void): boolean;
  /** How many handlers received the command. */
  send(topic: string, payload?: unknown): number;
  topics(): string[];
  close(): void;
  readonly closed: boolean;
}

export declare function createCommandBus(): CommandBus;

export interface ScheduledTask<T> {
  id: number;
  label: string;
  promise: Promise<T>;
  /** Cancel while queued; returns false once the task has started or settled. */
  cancel(): boolean;
}

export interface TaskScheduler {
  submit<T>(run: () => T | Promise<T>, options?: { priority?: number; label?: string }): ScheduledTask<T>;
  readonly pending: number;
  readonly running: number;
  readonly peak: number;
}

export declare function createTaskScheduler(options?: { concurrency?: number; now?: () => number }): TaskScheduler;

export declare function chunkBuffer(input: ArrayBuffer | ArrayBufferView, size?: number): Generator<Uint8Array, void, void>;

export declare function readInChunks(
  source: { size?: number; byteLength?: number; slice?: (start: number, end: number) => unknown; subarray?: (start: number, end: number) => Uint8Array },
  options: {
    size?: number;
    signal?: AbortSignal;
    onChunk: (chunk: Uint8Array, meta: { offset: number; end: number; total: number }) => void | Promise<void>;
  },
): Promise<{ bytes: number; aborted: boolean }>;

export type SocketStatus = "idle" | "connecting" | "open" | "closed" | "error" | "unavailable";

export interface TelemetrySocket {
  open(): void;
  send(message: unknown): boolean;
  /** Push a coalesced batch out immediately. Returns how many frames went. */
  flush(): number;
  close(): void;
  readonly status: SocketStatus;
  readonly queued: number;
}

export declare function createTelemetrySocket(options: {
  url: string;
  onEvent?: (event: unknown) => void;
  onStatus?: (status: SocketStatus, detail?: unknown) => void;
  WebSocketImpl?: unknown;
  minDelay?: number;
  maxDelay?: number;
  jitter?: number;
  /** Batch outgoing JSON frames into one array per animation frame. */
  coalesce?: boolean;
}): TelemetrySocket;

export interface WorkerLike {
  postMessage(message: unknown, transfer?: unknown[]): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  terminate?(): void;
}

export interface WorkerPool {
  readonly available: boolean;
  readonly size: number;
  run<T = unknown>(message: Record<string, unknown>, options?: { transfer?: ArrayBuffer[] }): Promise<T>;
  terminate(): void;
}

export declare function createWorkerPool(options: {
  spawn?: () => WorkerLike | null;
  size?: number;
}): WorkerPool;
