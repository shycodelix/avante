/** Slots per sector, matching `stream::SLOTS_PER_SECTOR`. */
export declare const SLOTS_PER_SECTOR: 12;
/** Floats per packed placement in the WASM bindings. */
export declare const PLACEMENT_STRIDE: 7;
export declare const DEFAULT_RADIUS: 1;

export declare const SLOT_KIND: {
  readonly BUILDING: 0;
  readonly PROP: 1;
  readonly VEHICLE: 2;
};

export type SlotKind = 0 | 1 | 2;
export type Sector = readonly [number, number];

/** Which kind a slot holds: three vehicles, four props, the rest buildings. */
export declare function slotKind(slot: number): SlotKind;

/** The frozen four-input placement mix, shared with the Rust module. */
export declare function placementHash(seed: number, sectorX: number, sectorZ: number, slot: number): bigint;

export interface Placement {
  kind: SlotKind;
  sector: [number, number];
  slot: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  variant: number;
}

/** A placement from `(worldSeed, sectorX, sectorZ, slotIndex)`, without state. */
export declare function placementAt(
  seed: number,
  sectorX: number,
  sectorZ: number,
  slot: number,
  kind?: SlotKind,
): Placement;

/** The sector a world position falls in, as a tuple, floored toward -infinity. */
export declare function sectorCoordOf(x: number, z: number): [number, number];

export interface RingPlan {
  instantiate: Placement[];
  recycle: { sector: [number, number]; slot: number }[];
  sectors: number;
  live: number;
  recycled: number;
}

/** The ring loader, mirroring `stream::RingLoader`. */
export declare class RingStream {
  constructor(seed: number, radius?: number);
  readonly seed: number;
  readonly radius: number;
  /** Running total of recycled instances; the counter `check:crowd` reads. */
  recycled: number;
  readonly center: [number, number];
  get live(): number;
  ring(centerX: number, centerZ: number): [number, number][];
  update(centerX: number, centerZ: number): RingPlan;
  unloadAll(): { sector: [number, number]; slot: number }[];
}

/** 120 Hz accumulator, mirroring `body::Accumulator`. */
export declare class FixedClock {
  remainder: number;
  completed: number;
  advance(frameDt: number): number;
  elapsed(): number;
}

export interface BlendPoint {
  clip: number;
  speed: number;
}

/** Animation blend weights for a speed; always sums to 1. */
export declare function blendWeights(
  speed: number,
  points?: BlendPoint[] | null,
): { clip: number; weight: number }[];

/** The typed WASM exports, as the wasm-bindgen glue exposes them. */
export interface SimWasm {
  Streamer: new (seed: number, radius: number) => {
    move_to(sectorX: number, sectorZ: number): number;
    instantiate(): Float32Array;
    recycled_ids(): Float32Array;
    recycled(): number;
    live(): number;
    placement_at(sectorX: number, sectorZ: number, slot: number, kind: number): Float32Array;
  };
  Rig: new () => {
    update(speed: number, dt: number): void;
    samples(): Float32Array;
    blend(speed: number): Float32Array;
    state(): number;
    jump(): void;
  };
  Nav: new (crowdReach: number) => {
    grid(cols: number, rows: number, spacing: number): void;
    path(start: number, goal: number): Float32Array;
    path_cost(start: number, goal: number): number;
    add_agent(x: number, z: number, radius: number, speed: number, goalX: number, goalZ: number): number;
    step_crowd(dt: number): number;
    agents(): Float32Array;
    closest(): number;
  };
  WheeledCar: new (topSpeed: number) => {
    controls(throttle: number, brake: number, steer: number, handbrake: boolean): void;
    advance(frameDt: number): number;
    state(): Float32Array;
    contacts(height: number): Float32Array;
    steering_lock(): number;
  };
  ground_query(
    px: number,
    py: number,
    pz: number,
    radius: number,
    halfHeight: number,
    reach: number,
    boxes: Float32Array,
  ): number;
}

export interface SimRuntime {
  runtime: "wasm";
  streamer: (seed: number, radius?: number) => InstanceType<SimWasm["Streamer"]>;
  rig: () => InstanceType<SimWasm["Rig"]>;
  nav: (reach?: number) => InstanceType<SimWasm["Nav"]>;
  car: (topSpeed?: number) => InstanceType<SimWasm["WheeledCar"]>;
  ground: (
    px: number,
    py: number,
    pz: number,
    radius: number,
    halfHeight: number,
    reach: number,
    boxes: number[],
  ) => number;
}

/** Typed WASM adapters, or `null` when the module has no bindings build. */
export declare function attachSim(wasm: Partial<SimWasm> | null): SimRuntime | null;
