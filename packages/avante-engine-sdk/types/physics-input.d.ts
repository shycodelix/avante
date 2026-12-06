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
