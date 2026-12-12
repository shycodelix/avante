import type { EngineState } from "./engine.js";

export declare const PROTOCOL: number;
export declare const DEFAULT_WASM_URL: string;
export declare const STATE_LEN: 20;
export declare const STATS_LEN: 6;
export declare const STATE: Record<keyof EngineState, number>;

export interface EngineFeatures {
  worker: boolean;
  streaming: boolean;
  offscreenCanvas: boolean;
  tiers: readonly ("low" | "balanced" | "high" | "ultra")[];
  bindings: string;
}

export declare const FEATURES: Readonly<EngineFeatures>;

export interface WorkerInput {
  forward?: number;
  right?: number;
  throttle?: number;
  brake?: number;
  steer?: number;
  fire?: boolean;
  jump?: boolean;
  handbrake?: boolean;
  auto_shift?: boolean;
}

export interface WorkerPort {
  post(message: unknown, transfer?: Transferable[]): void;
  on(handler: (message: any) => void): void;
  fetchImpl?: typeof fetch;
}

export interface WorkerCore {
  handle(message: { type: string; [key: string]: unknown }): Promise<void>;
  info(): { path: "streaming" | "buffer" | "none"; frames: number; seed: number; canvas: boolean };
}

export declare function createCore(options: {
  post: (message: unknown, transfer?: Transferable[]) => void;
  fetchImpl?: typeof fetch;
}): WorkerCore;

export declare function serve(port: WorkerPort): WorkerCore;
