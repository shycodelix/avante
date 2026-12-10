import type { EngineState } from "./engine.js";
import type { WorkerInput } from "./worker.js";

export interface RemoteEngine {
  /** The last frame's twenty floats, by `STATE` index. No copy per read. */
  readonly state: Float32Array;
  /** The same frame as named fields, for a HUD or a test. */
  readonly value: EngineState;
  readonly backend: string;
  /** "streaming" when the module was compiled from the response stream. */
  readonly path: "streaming" | "buffer";
  readonly initMs: number;
  advance(dt: number, input?: WorkerInput): Promise<{ state: Float32Array; stats: Float32Array; stepMs: number; frames: number }>;
  attachCanvas(canvas: OffscreenCanvas): Promise<boolean>;
  info(): Promise<{ protocol: number; path: string; frames: number; seed: number; canvas: boolean }>;
  dispose(): void;
}

export declare function createRemoteEngine(options: {
  worker: { postMessage(message: unknown, transfer?: Transferable[]): void; addEventListener(type: "message", listener: (event: MessageEvent) => void): void; removeEventListener(type: "message", listener: (event: MessageEvent) => void): void; terminate?: () => void };
  seed?: number;
  url?: string;
  timeoutMs?: number;
}): Promise<RemoteEngine>;
