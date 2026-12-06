/* Desktop/mobile host entry point: command bus, cancellation, offline manifest. */

export type Platform = "tauri" | "web" | "node" | "unknown";

export declare function detectPlatform(scope?: unknown): Platform;

export interface Cancellation {
  readonly cancelled: boolean;
  /** Returns false when it was already cancelled. */
  cancel(reason?: unknown): boolean;
  onCancel(listener: (reason: unknown) => void): () => void;
}

export declare function createCancellation(): Cancellation;

export interface HostContext {
  cancellation: Cancellation;
  invoke: ((command: string, args?: unknown) => Promise<unknown>) | null;
  emit(event: string, payload?: unknown): number;
}

export interface Host {
  readonly size: number;
  command(name: string, handler: (payload: unknown, context: HostContext) => unknown): () => void;
  on(event: string, handler: (payload: unknown) => void): () => void;
  emit(event: string, payload?: unknown): number;
  /** Rejects with `UnknownCommandError` for an unregistered name. */
  dispatch(name: string, payload?: unknown, control?: { cancellation?: Cancellation }): Promise<unknown>;
}

export declare function createHost(options?: {
  invoke?: (command: string, args?: unknown) => Promise<unknown>;
  onError?: (error: unknown, event: string) => void;
}): Host;

export interface OfflineEntry {
  path: string;
  digest: string;
  version?: number;
  bytes?: number;
  [key: string]: unknown;
}

export interface OfflineManifest {
  format: "avante.offline";
  version: 1;
  entries: OfflineEntry[];
  /** Digests held by more than one path, so one fetch serves both. */
  deduped: { digest: string; paths: string[] }[];
  bytes: number;
}

export declare function mergeOfflineManifest(
  base: { entries?: OfflineEntry[] } | null,
  patch: { entries?: OfflineEntry[] } | null,
): OfflineManifest;
