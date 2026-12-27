import type { Vec3 } from "./engine.js";
import type { ScatteredProp } from "./procgen.js";

export interface Preset {
  id: string;
  label: string;
  scale: number;
  maxDpr: number;
  shadows: boolean;
  bloom: boolean;
  fog: boolean;
  drawDistance: number;
  dither?: boolean;
  filter?: string;
}

export declare const PRESETS: Record<"ultra" | "high" | "performance" | "potato" | "psx", Preset>;

export declare function tierPreset(id: string): Preset;

export type RenderBackend = "webgpu" | "webgl2" | "webgl" | "2d" | "none";

export declare const BACKEND_LADDER: {
  desktop: string[];
  ios: string[];
  ipados: string[];
};

export declare function detectBackend(canvas?: unknown, navigator?: unknown): RenderBackend;

export declare function resolutionScale(options?: {
  dpr?: number;
  preset?: string;
  width?: number;
  height?: number;
  maxPixels?: number;
}): number;

export declare function pixelSize(options?: {
  width: number;
  height: number;
  dpr?: number;
  preset?: string;
  maxPixels?: number;
}): { scale: number; drawWidth: number; drawHeight: number };

export declare function adaptResolution(
  current?: number,
  options?: {
    frameMs?: number;
    targetMs?: number;
    step?: number;
    /** Keeps the resolution inside the preset's own band. */
    preset?: string;
    min?: number;
    max?: number;
    /** `reduced` halves the step so a comfort setting does not lurch. */
    motion?: "full" | "reduced";
  },
): number;

export type Plane = [number, number, number, number];

export declare function frustumPlanes(matrix: number[]): Plane[];
export declare function sphereInFrustum(planes: Plane[], center: Vec3, radius?: number): boolean;
export declare function isVisible(options: {
  planes: Plane[];
  position: Vec3;
  radius?: number;
  distance?: number;
  drawDistance?: number;
}): boolean;

/** One instance batch per asset id, culled by the frustum as whole batches. */
export declare function batchInstances(
  props: Iterable<ScatteredProp>,
  options?: {
    planes?: Plane[] | null;
    cull?: boolean;
    /** Sorts each batch front-to-back from this point when given. */
    origin?: { x: number; z: number } | null;
    /** `reduced` skips the reorder; the sort is a win, not a requirement. */
    motion?: "full" | "reduced";
  },
): { batches: Map<string, ScatteredProp[]>; visible: number; culled: number };

export declare const CONTRAST: { normal: number; large: number };

/** One badge colour per quality preset, for a settings row or a HUD chip. */
export declare const PRESET_BADGE: Record<"ultra" | "high" | "performance" | "potato" | "psx", string>;

/** The badge colour for a preset id, or the muted foreground if it would fail AA. */
export declare function presetBadge(id: string): string;

export declare const UI_TOKENS: {
  ink: string;
  panel: string;
  raised: string;
  text: string;
  muted: string;
  accent: string;
  warning: string;
};

export declare function luminance(hex: string): number | null;
export declare function contrastRatio(foreground: string, background: string): number | null;
export declare function meetsContrast(
  foreground: string,
  background: string,
  options?: { size?: "normal" | "large" },
): boolean;
