import type { Engine, Tier } from "./engine.js";

export * from "./engine.js";

export type TierId = "ultra" | "high" | "performance" | "potato";

/** The tier this device was judged at. */
export declare function detectTier(): TierId;

export interface GovernorChange {
  tier: string;
  label: string;
  /** Device-pixel ratio the renderer should now use, 0.35..1. */
  scale: number;
  /** `reduced` when the device asked for less movement. */
  motion: "full" | "reduced";
}

export interface Governor {
  readonly overBudget: boolean;
  readonly scale: number;
  readonly motion: "full" | "reduced";
  /** Streaming pressure in the same units as `patience`. */
  readonly streamPressure: number;
  /** `null` when neither the tier nor the scale moved. */
  measure(frameMs: number): GovernorChange | null;
  /**
   * Fold a streaming backlog into the demotion counter, so a ring the device
   * cannot keep resident is demoted before it stutters.
   */
  observeStream(pressure?: {
    deferred?: number;
    queued?: number;
    budget?: number;
  }): { deferred: number; queued: number; crowded: boolean; pressure: number };
  reset(): void;
}

export declare function createGovernor(
  engine: Pick<Engine, "tier" | "setTier">,
  options?: {
    target?: number;
    patience?: number;
    scale?: number;
    /** Minimum milliseconds between two tier changes. */
    cooldown?: number;
    /** Comfortable frames needed to undo one demotion. Defaults to 240. */
    promoteAfter?: number;
    now?: () => number;
  },
): Governor;

export interface AvanteEngine extends Engine {
  readonly detectedTier: TierId;
  readonly governor: Governor | null;
  /** The preset to draw with; effects that move are off under reduced motion. */
  quality(): Tier;
  /** Frame duration, and optionally the streaming backlog that produced it. */
  pace(
    frameMs: number,
    options?: { stream?: { deferred?: number; queued?: number; budget?: number } },
  ): GovernorChange | null;
  resolution(): number;
  dispose(): void;
}

export declare function createAvante(options?: {
  tier?: string;
  seed?: number;
  govern?: boolean;
}): Promise<AvanteEngine>;
