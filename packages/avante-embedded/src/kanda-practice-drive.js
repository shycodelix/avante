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

// Independently authored practice presets, not game-car or reference data.
const TUNES = {
  stock: { label: "Stock" },
  power: { label: "Power", acceleration: 1.22 },
  grip: { label: "Grip", slideResponse: 1.0 },
};
export const PRACTICE_TUNES = Object.freeze(Object.entries(TUNES).map(
  ([id, { label }]) => Object.freeze({ id, label }),
));
const normalizeTune = (id) => typeof id === "string" && Object.hasOwn(TUNES, id) ? id : "stock";

const clean = (x, min, max) => Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : 0;

/**
 * A fresh garage run owns its entire fixed-step world, including the
 * accumulator. The render frame reads a narrow pose, not a scene snapshot.
 */
export function createPracticeDrive(initialTune = "stock") {
  let selected = normalizeTune(initialTune);
  const fresh = () => createPracticeVehicleSolver(0x4b414e44, PRACTICE_TRACK.walls, PRACTICE_TRACK.carRadius, TUNES[selected]);
  let solver = fresh();
  const restart = () => {
    solver = fresh();
    return solver.pose();
  };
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
    tune: () => selected,
    setTune(id) {
      selected = normalizeTune(id);
      return restart();
    },
    restart,
  };
}
