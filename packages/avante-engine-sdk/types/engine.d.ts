import type { ScatteredProp } from "./procgen.js";

export declare const WASM_URL: string;

export declare const STATE: Record<
  | "px" | "py" | "pz"
  | "vx" | "vy" | "vz"
  | "ticks" | "fired" | "hits" | "headshots"
  | "alive" | "distance"
  | "speed" | "gear" | "rpm" | "boost"
  | "driving" | "drift" | "handbrake" | "fixed",
  number
>;

export interface Vec3 { x: number; y: number; z: number }

export interface Tier {
  scale: number;
  shadows: boolean;
  bloom: boolean;
  fog: boolean;
  drawDistance: number;
  label: string;
}

export declare const TIERS: Record<"ultra" | "high" | "performance" | "potato", Tier>;

export interface EngineState {
  px: number; py: number; pz: number;
  vx: number; vy: number; vz: number;
  ticks: number; fired: number; hits: number; headshots: number;
  alive: number; distance: number;
  speed: number; gear: number; rpm: number; boost: number;
  driving: number; drift: number; handbrake: number; fixed: number;
}

/** A target in a cartridge: a sphere with a handle beside it. */
export interface CartridgeTarget {
  entity: number;
  p: [number, number, number];
  r: number;
  alive: boolean;
}

/** A wall in a cartridge, already sorted: `min` is the lower corner. */
export interface CartridgeBox {
  entity: number;
  min: [number, number, number];
  max: [number, number, number];
}

/**
 * A scene as the studio reads it. The car is part of the scene, and `heading`
 * is where its nose points: a renderer draws the chassis from this rather than
 * from the eye the state block reports.
 */
export interface Cartridge {
  format: "avante.cartridge";
  version: number;
  fixed: number;
  ticks: number;
  driving: boolean;
  roots: string[];
  player: [number, number, number];
  targets: CartridgeTarget[];
  boxes: CartridgeBox[];
  car: { speed: number; gear: number; boost: number; heading: number; reverse: boolean };
  counters: { fired: number; hits: number; headshots: number; distance: number };
}

export interface Hit {
  t: number;
  id: number;
  target: boolean;
  point: Vec3;
}

export interface EngineInput {
  forward?: number;
  right?: number;
  throttle?: number;
  brake?: number;
  steer?: number;
  jump?: boolean;
  fire?: boolean;
  auto_shift?: boolean;
  handbrake?: boolean;
}

export type Backend = "wasm" | "js" | "disposed";

/**
 * What the broadphase did since the world was created. `broadphase` is false
 * while the scene is small enough that a linear walk is cheaper, and `cells` is
 * zero on the JavaScript mirror, which has no grid.
 */
export interface Stats {
  queries: number;
  candidates: number;
  hits: number;
  shapes: number;
  cells: number;
  broadphase: boolean;
}

/** The twelve-float block `av_sector` returns, named instead of positional. */
export interface SectorSummary {
  originM: [number, number];
  minCm: number;
  maxCm: number;
  meanCm: number;
  temperatureC: number;
  humidity: number;
  biome: number;
  landmarks: number;
  props: number;
  samples: number;
  lod: number;
}

/** What a caller knows about a device; every field optional, defaults are the desktop-safe reading. */
export interface DeviceInput {
  cores?: number;
  memory?: number;
  refresh?: number;
  dpr?: number;
  reduced?: boolean;
  gpuTier?: number;
  gpu_tier?: number;
  mobile?: boolean;
}

/**
 * The scaling profile a device's signals imply. `scale` is never below 1.0:
 * a low tier gives up shadows, bloom, draw distance and workers, never
 * resolution — full native resolution is the contract.
 */
export interface DeviceProfile {
  tier: "low" | "balanced" | "high" | "ultra";
  label: string;
  targetFps: number;
  scale: number;
  shadows: boolean;
  bloom: boolean;
  draw: number;
  workers: number;
}

/** One sensitivity, expressed in another game's units through cm per 360°. */
export interface SensConversion {
  from: string;
  to: string;
  sens: number;
  dpi: number;
  targetSens: number;
  cm360: number;
  edpi: number;
  gain: number;
}

export interface Engine {
  readonly backend: Backend;
  readonly tier: string;
  setTier(tier: string): Tier;
  quality(): Tier;

  spawnTarget(x: number, y: number, z: number, r: number): number;
  spawnBox(min: Vec3, max: Vec3): number;
  respawn(): number;
  moveTarget(id: number, x: number, y: number, z: number): boolean;

  /** Counts as a shot. */
  fire(dir: Vec3, max?: number): Hit | null;
  /** Uncounted: camera arms, line of sight. */
  raycast(dir: Vec3, max?: number): Hit | null;
  /** A fan of uncounted rays, read in one state pass. */
  raycastBatch(directions: Vec3[], max?: number): (Hit | null)[];

  setDriving(on: boolean): void;
  shift(up: boolean): boolean;
  advance(dt: number, input?: EngineInput): number;
  state(): EngineState | null;
  stats(): Stats | null;
  /** Terrain height in centimetres, from the module's generator. */
  heightCm(x: number, z: number): number | null;
  /** The prop under a point, or `null`. Rebuilds the point's sector plan. */
  propAt(x: number, z: number): ScatteredProp | null;
  /** A sector's biome index, from the hash alone. */
  biomeIndex(sx: number, sy: number): number | null;
  /** A sector's identity hash. */
  sectorDigest(sx: number, sy: number, lod?: number): number | null;
  /** The module's sector summary; `null` on a backend that does not publish one. */
  sector(sx: number, sy: number, lod?: number): SectorSummary | null;
  /**
   * The scene as the cartridge a studio reads. `null` when a backend could not
   * serialise it, which is the one case a caller has to handle: a cartridge
   * that parsed is a scene, not a promise of one.
   */
  cartridge(): Cartridge | null;
  /** The scaling profile this device's signals imply; scale never below 1.0. */
  deviceProfile(input?: DeviceInput): DeviceProfile;
  /** The same turn in another game's units, or `null` for an unknown game or an unusable number. */
  sensConvert(from: string, to: string, sens: number, dpi?: number): SensConversion | null;
  /** Degrees of camera rotation per mouse count for a game, or -1 when the table does not know it. */
  yawDegrees(game: string): number;
  /** The look multiplier a sensitivity implies, where 1.0 is the reference feel. */
  lookGainFor(game: string, sens: number, dpi?: number): number;
  dispose(): void;
  frame(now: number): { dt: number; budgetMs: number; overBudget: boolean };
  telemetry(): {
    backend: Backend;
    tier: string;
    ticks: number;
    heapKb: number;
    wasmKb: number;
    bindings: boolean;
  };
}

export declare function createEngine(options?: { seed?: number; tier?: string }): Promise<Engine>;

export declare function tierOptions(): { id: string; label: string }[];
