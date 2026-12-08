import type { Vec3 } from "./engine.js";

export declare const YAW: Record<"source" | "goldsrc" | "apex" | "overwatch" | "valorant", number>;

export declare function cm360(options?: { dpi?: number; sensitivity?: number; yaw?: number }): number | null;

export declare function sensitivityFor(options?: { dpi?: number; cm360?: number; yaw?: number }): number | null;

export declare function convertSensitivity(options?: {
  from?: string;
  to?: string;
  dpi?: number;
  sensitivity?: number;
  targetDpi?: number;
}): { cm360: number; sensitivity: number } | null;

export declare function normalizeMove(intent?: { forward?: number; right?: number }): {
  forward: number;
  right: number;
};

export type Box = { min: Vec3; max: Vec3 };

export interface SpatialHash {
  readonly cell: number;
  readonly size: number;
  insert(id: number, min: Vec3, max: Vec3): number;
  remove(id: number): boolean;
  query(min: Vec3, max: Vec3): Set<number>;
  ray(origin: Vec3, dir: Vec3, options?: { max?: number; step?: number }): Set<number>;
  clear(): void;
}

export declare function createSpatialHash(options?: { cell?: number }): SpatialHash;

export declare function sweepRay(
  ray: { origin: Vec3; dir: Vec3; max?: number },
  box: Box,
): number | null;

export interface LookSensitivityPreset {
  readonly game: string;
  readonly sensitivity: number;
  readonly dpi: number;
  /** Present when the game's slider is not a cm/360 dial (PUBG). */
  readonly scale?: string;
}

export declare const LOOK_SENSITIVITY: Readonly<Record<string, LookSensitivityPreset>>;

/** The fixed tick the room's props are integrated at (120 Hz). */
export declare const ROOM_STEP: number;

export interface RoomMount {
  to?: { x?: number; y?: number; z?: number };
  /** Spring constant toward the rest pose, in N/m per kg. */
  stiffness?: number;
  /** Velocity damping toward the rest pose. */
  damping?: number;
}

export interface RoomProp {
  id?: string;
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  angle?: number;
  spin?: number;
  /** Collision radius in metres; the floor rest height is `floor + radius`. */
  radius?: number;
  /** Kilograms. */
  mass?: number;
  /** 0..1 bounce. */
  restitution?: number;
  mount?: RoomMount;
}

export interface RoomBody {
  readonly id: string;
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  angle: number;
  spin: number;
  readonly radius: number;
  readonly mass: number;
  readonly asleep: boolean;
}

export interface RoomPose {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly angle: number;
  readonly asleep: boolean;
}

export interface RoomPhysics {
  readonly bodies: RoomBody[];
  /** Advance by `dt` seconds of real time; returns the pending alpha (0..1). */
  step(dt: number): number;
  /** Interpolated poses for the current frame. */
  snapshot(alpha?: number): RoomPose[];
  /** Apply an impulse (N·s) at an optional offset; wakes the body. */
  impulse(
    id: string,
    vector: { x: number; y: number; z: number },
    offset?: { x: number; y: number; z: number } | null,
  ): boolean;
  stats(): { bodies: number; awake: number; steps: number };
  reset(): void;
}

export declare function createRoomPhysics(options?: {
  gravity?: number;
  floor?: number;
  bounds?: { minX?: number; maxX?: number; minZ?: number; maxZ?: number };
  linearDamping?: number;
  angularDamping?: number;
  /** Seconds a body must be still before it is frozen. */
  sleepAfter?: number;
  props?: RoomProp[];
}): RoomPhysics;
