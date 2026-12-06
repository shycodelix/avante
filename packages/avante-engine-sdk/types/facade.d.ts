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
}

export interface Governor {
  readonly overBudget: boolean;
  readonly scale: number;
  /** `null` when neither the tier nor the scale moved. */
  measure(frameMs: number): GovernorChange | null;
  reset(): void;
}

export declare function createGovernor(
  engine: Pick<Engine, "tier" | "setTier">,
  options?: { target?: number; patience?: number; scale?: number },
): Governor;

export interface AvanteEngine extends Engine {
  readonly detectedTier: TierId;
  readonly governor: Governor | null;
  pace(frameMs: number): GovernorChange | null;
  resolution(): number;
  dispose(): void;
}

export declare function createAvante(options?: {
  tier?: string;
  seed?: number;
  govern?: boolean;
}): Promise<AvanteEngine>;
