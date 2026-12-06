/* Hand-written declarations for `../src/procgen.js`. Keep them in sync with the
   module: `types-fixture/index.ts` compiles against these, so a drift fails
   `npm run typecheck` instead of a consumer's editor. */

export declare const SECTOR_M: number;
export declare const HEIGHT_CM: number;
export declare const BIOMES: readonly string[];
export declare const BIOME_PROPS: Readonly<Record<string, readonly string[]>>;
export declare const LANDMARK_KINDS: readonly string[];
export declare const LOD_RADII: readonly number[];
export declare const LOD_DISTANCE_M: readonly number[];

export declare function mix32(value: number): number;
export declare function hash2(seed: number, x: number, y: number, salt?: number): number;
export declare function hashUnit(seed: number, x: number, y: number, salt?: number): number;

export declare function sectorKey(sx: number, sy: number): string;
export declare function parseSectorKey(key: string): { sx: number; sy: number } | null;
export declare function sectorOf(worldX: number, worldZ: number): { sx: number; sy: number };

export declare function heightCm(seed: number, worldX: number, worldZ: number): number;
export declare function heightM(seed: number, worldX: number, worldZ: number): number;

export declare function biomeAt(seed: number, sx: number, sy: number): string;
export declare function climateAt(
  seed: number,
  sx: number,
  sy: number,
): { biome: string; temperatureC: number; humidity: number };

export interface Landmark {
  kind: string;
  x: number;
  z: number;
  yCm: number;
  radiusM: number;
}

export interface ScatteredProp {
  asset: string;
  x: number;
  z: number;
  yCm: number;
  /** 256 = 1.0x. */
  scaleQ8: number;
  /** Thousandths of a degree, 0..359999. */
  yawMilli: number;
}

export interface SectorPlan {
  seed: number;
  sx: number;
  sy: number;
  lod: number;
  originM: [number, number];
  biome: string;
  temperatureC: number;
  humidity: number;
  height: { minCm: number; maxCm: number; meanCm: number; samples: number };
  landmarks: Landmark[];
  props: ScatteredProp[];
  digest: number;
}

export declare function landmarks(seed: number, sx: number, sy: number): Landmark[];
export declare function scatter(seed: number, sx: number, sy: number, lod?: number): ScatteredProp[];
export declare function sectorPlan(seed: number, sx: number, sy: number, lod?: number): SectorPlan;

export declare function lodFor(distanceM: number): number;
export declare function lodRadius(lod: number): number;

export interface StreamLoad {
  key: string;
  sx: number;
  sy: number;
  lod: number;
  distanceM: number;
  reason: "view" | "predictive";
}

export interface StreamPlan {
  centre: { sx: number; sy: number } | null;
  load: StreamLoad[];
  evict: string[];
  keep: number;
  wanted: number;
  deferred: number;
}

export interface StreamOptions {
  camera: { x: number; z: number };
  velocity?: { x: number; z: number };
  loaded?: Iterable<string>;
  pending?: Set<string>;
  budget?: number;
  evictBudget?: number;
  predictive?: number;
}

export declare function planStream(options: StreamOptions): StreamPlan;
