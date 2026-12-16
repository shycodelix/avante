export declare const NETCODE_FLAG: "AVANTE_NETCODE";
export declare const NETCODE_PROTOCOL: 1;
export declare const MESSAGE_TYPES: readonly string[];
export declare const NETCODE_LIMITS: Readonly<Record<string, number>>;

export type MessageType = "input" | "snapshot" | "ping" | "pong" | "spawn" | "despawn" | "event";
export interface NetcodeVec3 { x: number; y: number; z: number; }
export interface NetcodeMessage { type: MessageType; protocol: number; seq: number; ack: number; payload: unknown; }

export declare function isNetcodeEnabled(env?: Record<string, string | undefined> | null): boolean;
export declare function encodeMessage(options: { type: MessageType; seq?: number; ack?: number; payload?: unknown; maxBytes?: number }): Uint8Array;
export declare function decodeMessage(frame: Uint8Array | ArrayBuffer, options?: { maxBytes?: number }): NetcodeMessage;
export declare function createFrameDecoder(options?: { maxBytes?: number }): {
  push(chunk: Uint8Array | ArrayBuffer): NetcodeMessage[];
  readonly bufferedBytes: number;
  reset(): void;
};

export declare function createTickClock(options?: { tickRate?: number; startTick?: number; maxCatchUp?: number }): {
  readonly tickRate: number;
  readonly step: number;
  readonly maxCatchUp: number;
  readonly tick: number;
  readonly accumulator: number;
  timeAt(atTick: number): number;
  tickAt(seconds: number): number;
  advance(elapsedSeconds: number): number;
};

export declare function createServerAuthority(options?: { tickRate?: number; maxCatchUp?: number; maxClients?: number; maxInputBytes?: number }): {
  readonly clock: ReturnType<typeof createTickClock>;
  readonly tick: number;
  readonly pendingCount: number;
  setInput(clientId: string, seq: number, input?: unknown): { ok: boolean; seq?: number; error?: string };
  step(elapsedSeconds: number, simulate?: (state: { tick: number; inputs: { clientId: string; seq: number; input: unknown }[] }) => unknown): { tick: number; inputs: { clientId: string; seq: number; input: unknown }[]; output: unknown }[];
};

export declare function interpolateSnapshots(from: Record<string, NetcodeVec3>, to: Record<string, NetcodeVec3>, alpha: number): Record<string, NetcodeVec3>;
export declare function createSnapshotBuffer(options?: { capacity?: number; delayTicks?: number; maxEntities?: number }): {
  readonly capacity: number;
  readonly delayTicks: number;
  readonly size: number;
  ticks(): number[];
  has(tick: number): boolean;
  push(tick: number, entities: Record<string, NetcodeVec3> | { id: string }[]): boolean;
  renderTick(serverTick: number): number;
  sample(renderTick: number): Record<string, NetcodeVec3> | null;
  retireBefore(tick: number): number;
};

export declare function createLagCompensator(options?: { historyTicks?: number; maxRewindTicks?: number; maxEntities?: number }): {
  readonly historyTicks: number;
  readonly maxRewindTicks: number;
  readonly size: number;
  ticks(): number[];
  record(tick: number, entities: Record<string, NetcodeVec3> | { id: string }[]): boolean;
  rewind(serverTick: number, latencyTicks?: number): { tick: number; rewoundTicks: number; entities: Record<string, NetcodeVec3> };
  traceShot(options: { serverTick: number; latencyTicks?: number; origin: NetcodeVec3; direction: NetcodeVec3; range: number; radius?: number }): { hit: boolean; tick: number; rewoundTicks: number; id?: string; distance?: number; point?: NetcodeVec3 };
};

export declare function createInterestManager(options?: { radius?: number; maxVisible?: number; maxObservers?: number }): {
  readonly radius: number;
  readonly maxVisible: number;
  setObserver(id: string, position: NetcodeVec3): boolean;
  removeObserver(id: string): boolean;
  visibleFor(observerId: string, entities: Record<string, NetcodeVec3> | { id: string }[]): string[];
};

export declare function createNetcodeSession(options?: Record<string, unknown>): {
  readonly protocol: number;
  readonly tickRate: number;
  readonly snapshotRate: number;
  readonly snapshotEveryTicks: number;
  readonly interpolationDelayTicks: number;
  readonly clock: ReturnType<typeof createTickClock>;
  readonly authority: ReturnType<typeof createServerAuthority>;
  readonly snapshots: ReturnType<typeof createSnapshotBuffer>;
  readonly lagCompensation: ReturnType<typeof createLagCompensator>;
  readonly interest: ReturnType<typeof createInterestManager>;
  encodeMessage: typeof encodeMessage;
  decodeMessage: typeof decodeMessage;
  createFrameDecoder: () => ReturnType<typeof createFrameDecoder>;
  isSnapshotTick(tick: number): boolean;
};
