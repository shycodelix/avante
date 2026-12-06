/* Hand-written declarations for `../src/procgen.js`. Keep them in sync with the
   module: `types-fixture/index.ts` compiles against these, so a drift fails
   `npm run typecheck` instead of a consumer's editor. */

export type Biome = "lush" | "desert" | "frozen" | "volcanic" | "ocean" | "toxic";
export type LandmarkKind = "monolith" | "crash-site" | "outpost" | "geyser" | "ruin";

export declare const SECTOR_M: number;
export declare const HEIGHT_CM: number;
export declare const BIOMES: readonly Biome[];
export declare const BIOME_PROPS: Readonly<Record<Biome, readonly string[]>>;
export declare const LANDMARK_KINDS: readonly LandmarkKind[];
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

export declare function biomeAt(seed: number, sx: number, sy: number): Biome;
export declare function climateAt(
  seed: number,
  sx: number,
  sy: number,
): { biome: Biome; temperatureC: number; humidity: number };

export interface Landmark {
  kind: LandmarkKind;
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
  biome: Biome;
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
export declare function sectorPlanAsync(
  seed: number,
  sx: number,
  sy: number,
  lod?: number,
  options?: { yieldTo?: () => void | Promise<void> },
): Promise<SectorPlan>;

export interface SectorCache {
  get(seed: number, sx: number, sy: number, lod?: number): SectorPlan;
  has(seed: number, sx: number, sy: number, lod?: number): boolean;
  readonly size: number;
  clear(): void;
}

export declare function createSectorCache(options?: { limit?: number }): SectorCache;

export interface HeightSampler {
  /** Height in centimetres, quantised to the metre. */
  cm(worldX: number, worldZ: number): number;
  m(worldX: number, worldZ: number): number;
  readonly size: number;
  clear(): void;
}

/** Memoised `heightCm` for one seed, keyed by integer metre. */
export declare function createHeightSampler(seed: number, options?: { limit?: number }): HeightSampler;

export interface StreamCommit {
  resident: Set<string>;
  added: number;
  evicted: number;
  size: number;
}

/** The next resident set: apply a plan's evictions, then its loads. */
export declare function commitStream(plan: StreamPlan, resident?: Iterable<string>): StreamCommit;

export interface SectorMesh {
  /** `[x, y, z]` triples in world metres. */
  positions: Float32Array;
  indices: Uint32Array;
  stride: number;
  vertices: number;
  triangles: number;
}

/** A prop's hittable box in world metres: `[min, max]`. */
export declare function propAabb(
  prop: ScatteredProp,
): [[number, number, number], [number, number, number]];

/** The props whose boxes overlap a world-space box, as plan indices. */
export declare function queryProps(
  plan: SectorPlan,
  min: [number, number, number],
  max: [number, number, number],
): number[];

/** The first prop whose footprint contains a point, ignoring height. */
export declare function propAt(plan: SectorPlan, x: number, z: number): ScatteredProp | null;

/** A plan's scatter as indexable boxes, in plan order. */
export declare function indexSectorProps(
  plan: SectorPlan,
): { index: number; min: [number, number, number]; max: [number, number, number] }[];

/** One height per mesh vertex, in centimetres. `sample` lets a caller that has
 *  the module loaded read `av_height` instead of the JavaScript octaves. */
export declare function sectorMeshHeights(
  plan: SectorPlan,
  options?: { stride?: number; sample?: (x: number, z: number) => number },
): Float32Array;

/** Cached one deep: a re-drawn sector returns the same buffers, so treat them
 *  as read-only. A caller-supplied `sample` bypasses the cache. */
export declare function buildSectorMesh(
  plan: SectorPlan,
  options?: { stride?: number; sample?: (x: number, z: number) => number },
): SectorMesh;

/** The nearest scattered prop to a point, as `[index, prop]`, or `null`. */
export declare function nearestProp(
  seed: number,
  sx: number,
  sy: number,
  lod: number,
  x: number,
  z: number,
): [number, ScatteredProp] | null;

export declare function lodFor(distanceM: number): number;
export declare function lodRadius(lod: number): number;

export interface StreamLoad {
  key: string;
  sx: number;
  sy: number;
  lod: number;
  distanceM: number;
  reason: "view" | "predictive";
  /** 1 at LOD 0 down to 0.15 at LOD 3, for a pop-free cross-fade. */
  fade: number;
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
  /** Shifts this frame's LOD: negative is denser (photo mode), positive coarser. */
  lodBias?: number;
}

export declare function planStream(options: StreamOptions): StreamPlan;

/** One line for a HUD: `4 load / 2 evict / 169 resident`. */
export declare function describeStreamPlan(plan: StreamPlan): string;
