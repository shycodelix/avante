//! Colliders for a walking player: a capsule, a circle for characters on a
//! plane, and the swept queries a character controller needs against static
//! building geometry.
//!
//! The maths here is exact rather than sampled, because "the player stopped
//! four centimetres inside the wall on some machines" is the class of bug this
//! module exists to make impossible:
//!
//! * A capsule is a segment swept by a ball, so the Minkowski sum of a capsule
//!   and an AABB is an AABB expanded by the radius on every axis plus the
//!   segment's own extent. A sweep is therefore **one ray against one box**,
//!   not a substep loop with a tolerance.
//! * The distance between a vertical capsule and an AABB separates into the
//!   horizontal distance to the footprint and the gap along Y, so ground checks
//!   are exact too.
//!
//! Nothing here allocates, integrates, or knows about frames.

use crate::physics::{Aabb, Ray};

/// A vertical capsule: a player, a pedestrian, a camera with a radius in front
/// of it. `half_height` is half the segment between the two cap centres, so a
/// standing player is `radius 0.35, half_height 0.55` — 1.8 m tall.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Capsule {
    pub center: [f32; 3],
    pub half_height: f32,
    pub radius: f32,
}

impl Capsule {
    pub fn new(center: [f32; 3], half_height: f32, radius: f32) -> Self {
        Capsule { center, half_height: half_height.max(0.0), radius: radius.max(0.0) }
    }

    /// Feet and head of the segment, not of the shape: a limb the renderer can
    /// put on the ground.
    pub fn bottom(&self) -> f32 {
        self.center[1] - self.half_height - self.radius
    }

    pub fn top(&self) -> f32 {
        self.center[1] + self.half_height + self.radius
    }

    pub fn at(&self, delta: [f32; 3]) -> Capsule {
        Capsule {
            center: [
                self.center[0] + delta[0],
                self.center[1] + delta[1],
                self.center[2] + delta[2],
            ],
            ..*self
        }
    }

    /// The box this capsule would sweep into if it moved by `delta`: the
    /// Minkowski hull of both positions plus the radius. Cheap enough to feed to
    /// the broadphase before doing any real work.
    pub fn swept_bounds(&self, delta: [f32; 3]) -> Aabb {
        let lo = [
            self.center[0].min(self.center[0] + delta[0]) - self.radius,
            self.center[1].min(self.center[1] + delta[1]) - self.half_height - self.radius,
            self.center[2].min(self.center[2] + delta[2]) - self.radius,
        ];
        let hi = [
            self.center[0].max(self.center[0] + delta[0]) + self.radius,
            self.center[1].max(self.center[1] + delta[1]) + self.half_height + self.radius,
            self.center[2].max(self.center[2] + delta[2]) + self.radius,
        ];
        Aabb::new(lo, hi)
    }
}

/// A character collider on the ground plane: a disc at `y` with radius `r`.
/// Pedestrians and traffic use this; crowds do not need a capsule to keep their
/// distance.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Circle {
    pub x: f32,
    pub z: f32,
    pub r: f32,
}

impl Circle {
    pub fn new(x: f32, z: f32, r: f32) -> Self {
        Circle { x, z, r: r.max(0.0) }
    }

    /// How much two discs overlap, and the unit direction to separate them
    /// along. Coincident centres get +X, because a deterministic push is better
    /// than a random one: every client must separate the same way.
    pub fn overlap(&self, other: &Circle) -> Option<(f32, [f32; 2])> {
        let dx = other.x - self.x;
        let dz = other.z - self.z;
        let reach = self.r + other.r;
        let dist_sq = dx * dx + dz * dz;
        if dist_sq >= reach * reach {
            return None;
        }
        let dist = dist_sq.sqrt();
        let depth = reach - dist;
        if dist < 1e-6 {
            return Some((depth, [1.0, 0.0]));
        }
        Some((depth, [dx / dist, dz / dist]))
    }
}

/// Where a sweep stopped.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Sweep {
    /// Fraction of the requested delta actually travelled, 0..1.
    pub t: f32,
    /// The swept-out normal, pointing away from the surface that stopped it.
    pub normal: [f32; 3],
    /// Centre of the capsule at the stop, pulled back by [`SKIN`] so the next
    /// step does not start inside the wall.
    pub center: [f32; 3],
}

/// Contact offset between a collider and geometry. Without it a body resting on
/// a floor reports a hit every step and jitters.
pub const SKIN: f32 = 0.002;

/// The AABB a vertical capsule's Minkowski sum covers. Segment extent goes on Y,
/// the radius goes everywhere.
fn expanded(aabb: &Aabb, capsule: &Capsule) -> Aabb {
    Aabb::new(
        [
            aabb.min[0] - capsule.radius,
            aabb.min[1] - capsule.half_height - capsule.radius,
            aabb.min[2] - capsule.radius,
        ],
        [
            aabb.max[0] + capsule.radius,
            aabb.max[1] + capsule.half_height + capsule.radius,
            aabb.max[2] + capsule.radius,
        ],
    )
}

/// Sweep a capsule through one box.
///
/// Exact: the capsule-versus-box sweep is the *centre ray* against the expanded
/// box, because both shapes are convex and a vertical capsule's Minkowski sum
/// with a box is a box. One slab test, no substeps.
pub fn sweep_capsule_aabb(capsule: &Capsule, delta: [f32; 3], aabb: &Aabb) -> Option<Sweep> {
    let hull = expanded(aabb, capsule);
    // Already overlapping: the sweep cannot start, so report a zero-time
    // contact with the escape normal. A character that spawned inside a crate
    // is pushed out by `resolve` rather than frozen.
    if hull.contains(capsule.center) {
        let normal = escape_normal(capsule.center, &hull);
        return Some(Sweep { t: 0.0, normal, center: capsule.center });
    }
    // `ray_aabb` wants a normalised direction, so the ray is measured in
    // metres and the hit is turned back into a fraction of the delta.
    let length = (delta[0] * delta[0] + delta[1] * delta[1] + delta[2] * delta[2]).sqrt();
    if length < 1e-9 {
        return None;
    }
    let unit = [delta[0] / length, delta[1] / length, delta[2] / length];
    let ray = Ray { origin: capsule.center, dir: unit, max: length };
    let distance = crate::physics::ray_aabb(&ray, &hull)?;
    let t = (distance / length).clamp(0.0, 1.0);
    let mut normal = [0.0, 0.0, 0.0];
    // The axis that limited entry is the axis of the hit face.
    let mut best = f32::MAX;
    for axis in 0..3 {
        if unit[axis].abs() < 1e-8 {
            continue;
        }
        let side = if unit[axis] > 0.0 { hull.min[axis] } else { hull.max[axis] };
        let at = (side - capsule.center[axis]) / unit[axis];
        if at < best {
            best = at;
            normal = [0.0, 0.0, 0.0];
            normal[axis] = if unit[axis] > 0.0 { -1.0 } else { 1.0 };
        }
    }
    // Stop a skin short so the resolved position is touching, not inside.
    let travel = (t - SKIN / length).max(0.0);
    Some(Sweep {
        t: travel,
        normal,
        center: [
            capsule.center[0] + delta[0] * travel,
            capsule.center[1] + delta[1] * travel,
            capsule.center[2] + delta[2] * travel,
        ],
    })
}

fn escape_normal(point: [f32; 3], hull: &Aabb) -> [f32; 3] {
    let mut axis = 0usize;
    let mut cost = f32::MAX;
    let mut sign = 1.0f32;
    for candidate in 0..3 {
        let low = (point[candidate] - hull.min[candidate]).abs();
        let high = (hull.max[candidate] - point[candidate]).abs();
        if low < cost {
            axis = candidate;
            cost = low;
            sign = -1.0;
        }
        if high < cost {
            axis = candidate;
            cost = high;
            sign = 1.0;
        }
    }
    let mut normal = [0.0, 0.0, 0.0];
    normal[axis] = sign;
    normal
}

/// Move a capsule by `delta` through a set of boxes, stopping at the first
/// contact. Returns the resolved centre and the surface normal, or `None` when
/// the path was clear.
///
/// Looping is deliberate: sliding along a wall is the caller's job (project the
/// delta onto the plane and call again), and doing it here would hide the second
/// hit behind the first.
pub fn sweep_capsule(capsule: &Capsule, delta: [f32; 3], boxes: &[Aabb]) -> Option<Sweep> {
    let mut nearest: Option<Sweep> = None;
    for aabb in boxes {
        if let Some(hit) = sweep_capsule_aabb(capsule, delta, aabb) {
            if nearest.map(|best: Sweep| hit.t < best.t).unwrap_or(true) {
                nearest = Some(hit);
            }
        }
    }
    nearest
}

/// Exact distance from a vertical capsule to a box: horizontal footprint
/// distance and the Y gap, combined. Zero means touching.
pub fn capsule_aabb_distance(capsule: &Capsule, aabb: &Aabb) -> f32 {
    let dx = (aabb.min[0] - capsule.center[0]).max(capsule.center[0] - aabb.max[0]).max(0.0);
    let dz = (aabb.min[2] - capsule.center[2]).max(capsule.center[2] - aabb.max[2]).max(0.0);
    let lo = capsule.center[1] - capsule.half_height;
    let hi = capsule.center[1] + capsule.half_height;
    let dy = (aabb.min[1] - hi).max(lo - aabb.max[1]).max(0.0);
    // The segment-to-box distance first, then the ball around it: a capsule is
    // its segment grown by the radius, so the shape distance is a subtraction,
    // not a second clamp.
    let segment = (dx * dx + dz * dz + dy * dy).sqrt();
    (segment - capsule.radius.max(0.0)).max(0.0)
}

/// What the ground under a capsule is: how far away, which way is up out of it,
/// and which box it is. A renderer uses this for foot placement, a controller to
/// decide whether a jump is allowed, and the JS debug overlay to draw it.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ground {
    /// Distance from the capsule's bottom to the surface, along the normal.
    /// Zero or [`SKIN`] means standing on it.
    pub distance: f32,
    pub normal: [f32; 3],
    pub point: [f32; 3],
    /// Index into the slice the caller passed.
    pub index: usize,
}

/// The highest floor under a capsule within `reach`, ignoring walls whose top is
/// above the feet (a capsule beside a tower is not standing on it).
pub fn ground_check(capsule: &Capsule, boxes: &[Aabb], reach: f32) -> Option<Ground> {
    let feet = capsule.bottom();
    let mut best: Option<Ground> = None;
    for (index, aabb) in boxes.iter().enumerate() {
        // The footprint has to overlap horizontally.
        let dx = (aabb.min[0] - capsule.center[0]).max(capsule.center[0] - aabb.max[0]).max(0.0);
        let dz = (aabb.min[2] - capsule.center[2]).max(capsule.center[2] - aabb.max[2]).max(0.0);
        if dx * dx + dz * dz > capsule.radius * capsule.radius {
            continue;
        }
        // A box whose top is above the feet is a wall or a ceiling, not a floor.
        let top = aabb.max[1];
        if top > feet + 1e-4 {
            continue;
        }
        let distance = feet - top;
        if distance > reach {
            continue;
        }
        if best.map(|current: Ground| distance < current.distance).unwrap_or(true) {
            best = Some(Ground {
                distance,
                normal: [0.0, 1.0, 0.0],
                point: [capsule.center[0], top, capsule.center[2]],
                index,
            });
        }
    }
    best
}

/// Push a capsule out of every box it overlaps, shortest axis first. Used for
/// spawns, teleports and the one frame after a sector streams in.
pub fn resolve_capsule(capsule: &mut Capsule, boxes: &[Aabb]) -> usize {
    let mut moved = 0;
    for _pass in 0..4 {
        let mut any = false;
        for aabb in boxes {
            if capsule_aabb_distance(capsule, aabb) > 0.0 {
                continue;
            }
            let hull = expanded(aabb, capsule);
            let normal = escape_normal(capsule.center, &hull);
            let inside = hull.contains(capsule.center);
            if !inside {
                continue;
            }
            let mut offset = 0.0;
            for axis in 0..3 {
                if normal[axis] > 0.5 {
                    offset = hull.max[axis] - capsule.center[axis] + SKIN;
                } else if normal[axis] < -0.5 {
                    offset = hull.min[axis] - capsule.center[axis] - SKIN;
                }
            }
            for axis in 0..3 {
                if normal[axis].abs() > 0.5 {
                    capsule.center[axis] += offset;
                }
            }
            any = true;
            moved += 1;
        }
        if !any {
            break;
        }
    }
    moved
}

/// Discs pushing each other apart: one pass, both sides share the correction, so
/// a crowd settles instead of vibrating. Returns the number of pairs separated.
pub fn separate_circles(circles: &mut [Circle]) -> usize {
    let mut separated = 0;
    for i in 0..circles.len() {
        for j in (i + 1)..circles.len() {
            let (left, right) = circles.split_at_mut(j);
            if let Some((depth, dir)) = left[i].overlap(&right[0]) {
                let half = depth * 0.5 + SKIN * 0.5;
                left[i].x -= dir[0] * half;
                left[i].z -= dir[1] * half;
                right[0].x += dir[0] * half;
                right[0].z += dir[1] * half;
                separated += 1;
            }
        }
    }
    separated
}

#[cfg(test)]
mod tests {
    use super::*;

    fn wall() -> Aabb {
        Aabb::new([2.0, 0.0, -10.0], [2.4, 4.0, 10.0])
    }

    fn floor() -> Aabb {
        Aabb::new([-20.0, -0.4, -20.0], [20.0, 0.0, 20.0])
    }

    #[test]
    fn a_walk_stops_a_radius_from_the_wall() {
        let player = Capsule::new([0.0, 0.9, 0.0], 0.55, 0.35);
        let hit = sweep_capsule_aabb(&player, [5.0, 0.0, 0.0], &wall()).expect("hits the wall");
        // Centre travels until the capsule's side touches x = 2.0.
        let travelled = hit.t * 5.0;
        let stop = player.center[0] + travelled + player.radius;
        assert!((stop - 2.0).abs() <= SKIN + 1e-4, "stopped at {stop}");
        assert_eq!(hit.normal, [-1.0, 0.0, 0.0]);
        assert!(hit.t > 0.0 && hit.t < 1.0);
    }

    #[test]
    fn a_clear_path_reports_no_hit_and_a_long_step_reaches_the_end() {
        let player = Capsule::new([0.0, 0.9, 0.0], 0.55, 0.35);
        assert!(sweep_capsule_aabb(&player, [-5.0, 0.0, 0.0], &wall()).is_none());
        // Walking parallel to the wall, one metre away: nothing.
        let along = Capsule::new([1.0, 0.9, 0.0], 0.55, 0.35);
        assert!(sweep_capsule_aabb(&along, [0.0, 0.0, 9.0], &wall()).is_none());
        // A zero move is not a hit either.
        assert!(sweep_capsule_aabb(&player, [0.0, 0.0, 0.0], &wall()).is_none());
    }

    #[test]
    fn a_falling_body_lands_on_the_floor_not_through_it() {
        let player = Capsule::new([0.0, 3.0, 0.0], 0.55, 0.35);
        let hit = sweep_capsule_aabb(&player, [0.0, -10.0, 0.0], &floor()).expect("lands");
        assert_eq!(hit.normal, [0.0, 1.0, 0.0]);
        let feet = hit.center[1] - player.half_height - player.radius;
        assert!((feet - 0.0).abs() <= SKIN + 1e-4, "feet at {feet}");
    }

    #[test]
    fn the_nearest_box_wins_a_multi_box_sweep() {
        let near = Aabb::new([1.0, 0.0, -1.0], [1.2, 3.0, 1.0]);
        let far = Aabb::new([3.0, 0.0, -1.0], [3.2, 3.0, 1.0]);
        let player = Capsule::new([0.0, 0.9, 0.0], 0.55, 0.35);
        let hit = sweep_capsule(&player, [6.0, 0.0, 0.0], &[far, near]).expect("hits");
        assert!(hit.center[0] < 1.0, "stopped before the near box");
    }

    #[test]
    fn ground_checks_find_the_floor_and_ignore_walls_and_ceilings() {
        let player = Capsule::new([0.0, 0.9, 0.0], 0.55, 0.35);
        let boxes = [floor(), wall()];
        let ground = ground_check(&player, &boxes, 0.2).expect("standing");
        assert_eq!(ground.index, 0);
        assert!(ground.distance.abs() < 1e-4);
        assert_eq!(ground.normal, [0.0, 1.0, 0.0]);

        // Airborne by a metre: out of reach.
        assert!(ground_check(&Capsule::new([0.0, 1.9, 0.0], 0.55, 0.35), &boxes, 0.2).is_none());
        // A ceiling slab above the feet is not ground.
        let ceiling = Aabb::new([-2.0, 1.4, -2.0], [2.0, 1.5, 2.0]);
        assert!(ground_check(&player, &[ceiling], 3.0).is_none());
        // A tower beside the player, overlapping the footprint, is not ground.
        let tower = Aabb::new([0.1, 0.0, -0.1], [1.0, 6.0, 0.1]);
        assert!(ground_check(&player, &[tower], 3.0).is_none());
    }

    #[test]
    fn distance_is_exact_for_a_capsule_beside_and_above_a_box() {
        let boxy = Aabb::new([1.0, 0.0, -1.0], [2.0, 1.0, 1.0]);
        // Capsule beside it on the same floor: gap 0.5 - 0.35 = 0.15.
        let beside = Capsule::new([0.5, 0.9, 0.0], 0.55, 0.35);
        assert!((capsule_aabb_distance(&beside, &boxy) - 0.15).abs() < 1e-4);
        // Feet 1 m above the top of a 1 m box: the gap, exactly.
        let above = Capsule::new([1.5, 2.0 + 0.55 + 0.35, 0.0], 0.55, 0.35);
        assert!((capsule_aabb_distance(&above, &boxy) - 1.0).abs() < 1e-4);
        // Far away: plain Euclidean.
        let far = Capsule::new([11.0, 0.9, 0.0], 0.55, 0.35);
        assert!((capsule_aabb_distance(&far, &boxy) - 8.65).abs() < 1e-3);
    }

    #[test]
    fn a_body_spawned_inside_geometry_is_pushed_out_once() {
        let mut player = Capsule::new([2.2, 0.9, 0.0], 0.55, 0.35);
        assert!(capsule_aabb_distance(&player, &wall()) == 0.0);
        let moved = resolve_capsule(&mut player, &[wall()]);
        assert!(moved > 0);
        assert!(capsule_aabb_distance(&player, &wall()) > 0.0);
        // Resolving again changes nothing.
        let before = player;
        assert_eq!(resolve_capsule(&mut player, &[wall()]), 0);
        assert_eq!(player, before);
    }

    #[test]
    fn a_crowd_separates_deterministically() {
        let mut crowd = vec![
            Circle::new(0.0, 0.0, 0.4),
            Circle::new(0.0, 0.0, 0.4),
            Circle::new(0.5, 0.0, 0.4),
        ];
        assert!(separate_circles(&mut crowd) >= 1);
        // Same input, same result: coincident discs split along +X both times.
        let mut again = vec![
            Circle::new(0.0, 0.0, 0.4),
            Circle::new(0.0, 0.0, 0.4),
            Circle::new(0.5, 0.0, 0.4),
        ];
        separate_circles(&mut again);
        assert_eq!(crowd, again);
        // Three discs in a line: each pair is pushed apart in order, and the
        // ordering of the result is a function of that order, not of a hash.
        assert!(crowd[0].x < crowd[1].x && crowd[1].x < crowd[2].x);
    }
}
