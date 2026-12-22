import { createPracticeVehicleSolver } from "./engine.js";

const point = (x, y, z) => Object.freeze({ x, y, z });
const wall = (x0, z0, x1, z1) => Object.freeze({
  min: point(x0, 0, z0), max: point(x1, 1.6, z1),
});

export const PRACTICE_TRACK = Object.freeze({
  carRadius: 2.45,
  bounds: Object.freeze({ minX: -65, maxX: 65, minZ: -90, maxZ: 20 }),
  walls: Object.freeze([
    wall(-69, -94, -65, 24), wall(65, -94, 69, 24),
    wall(-65, -94, 65, -90), wall(-65, 20, 65, 24),
    wall(9, -64, 45, -13),
  ]),
});

const clean = (x, min, max) => Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : 0;

/**
 * A fresh garage run owns its entire fixed-step world, including the
 * accumulator. The render frame reads a narrow pose, not a scene snapshot.
 */
export function createPracticeDrive() {
  const fresh = () => createPracticeVehicleSolver(0x4b414e44, PRACTICE_TRACK.walls, PRACTICE_TRACK.carRadius);
  let solver = fresh();
  return {
    advance(dt, input) {
      return solver.advance(clean(dt, 0, 0.1), {
        throttle: clean(input?.throttle, 0, 1),
        brake: clean(input?.brake, 0, 1),
        steer: clean(input?.steer, -1, 1),
        handbrake: input?.handbrake === true,
      });
    },
    pose: () => solver.pose(),
    restart() {
      solver = fresh();
      return solver.pose();
    },
  };
}
