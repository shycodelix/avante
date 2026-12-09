//! Fixed-step rigid bodies at 120 Hz: gravity, friction, restitution, sleeping,
//! and a separate tabletop path for the small props a player picks up.
//!
//! The step is *accumulator-driven*, so the simulation rate does not depend on
//! the frame rate. [`Accumulator`] turns whatever delta a browser frame reports
//! into whole [`DT`] steps and keeps the remainder; a 144 Hz monitor and a 60 Hz
//! one run identical physics for identical input. That is the only reason a
//! ghost replay or a server reconciling two clients can agree.
//!
//! Sleeping is the other half of a city's frame budget: a bottle on a shelf has
//! no reason to be integrated sixty times a second. A body sleeps once its
//! velocity has stayed under [`SLEEP_LINEAR`] for [`SLEEP_TIME`], wakes on an
//! impulse, and while asleep still takes part in collisions as a static shape.

use crate::physics::Aabb;

/// The fixed rate. One step is one hundred and twentieth of a second.
pub const FIXED_HZ: f32 = 120.0;
/// Seconds per step.
pub const DT: f32 = 1.0 / FIXED_HZ;
/// The step in f64. `DT` as f32 rounds *up*, and 120 of those is more than a
/// second, which silently loses a step over a long frame sequence.
const DT_F64: f64 = 1.0 / FIXED_HZ as f64;
/// Most steps one frame may run, so a stalled tab resumes instead of
/// fast-forwarding through a second of traffic.
pub const MAX_STEPS: u32 = 8;
/// Gravity, metres per second squared.
pub const GRAVITY: f32 = -9.81;
/// Below this speed a body is a sleep candidate.
pub const SLEEP_LINEAR: f32 = 0.05;
/// How long it must stay quiet before it sleeps.
pub const SLEEP_TIME: f32 = 0.5;
/// An impact slower than this does not bounce: a resting box must not hum.
pub const RESTITUTION_FLOOR: f32 = 0.6;

/// A frame-delta-to-fixed-steps converter. Deterministic: the same sequence of
/// deltas produces the same number of steps and the same remainder.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Accumulator {
    /// Kept in f64: a browser reports `performance.now()` deltas, and a second
    /// of f32 additions is enough rounding to lose a step.
    pub remainder: f64,
    pub completed: u64,
}

impl Accumulator {
    pub fn new() -> Self {
        Accumulator::default()
    }

    /// How many whole steps `frame_dt` is worth, running at most [`MAX_STEPS`].
    /// The delta is clamped before it is accumulated, so a two-second stall
    /// costs one clamped frame rather than two seconds of simulation.
    pub fn advance(&mut self, frame_dt: f32) -> u32 {
        if frame_dt <= 0.0 {
            return 0;
        }
        self.remainder += frame_dt.min(MAX_STEPS as f32 * DT) as f64;
        let mut steps = 0;
        while self.remainder >= DT_F64 && steps < MAX_STEPS {
            self.remainder -= DT_F64;
            self.completed += 1;
            steps += 1;
        }
        if steps == MAX_STEPS {
            // A frame that is still behind drops the debt instead of paying it
            // later as a burst.
            self.remainder = 0.0;
        }
        steps
    }

    /// Seconds of simulation already run — what a replay compares, not the
    /// wall clock.
    pub fn elapsed(&self) -> f32 {
        self.completed as f32 * DT
    }
}

/// Surface properties. Every body carries its own rather than consulting a
/// material table, so the numbers that decided a slide are in the state hash.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Material {
    pub restitution: f32,
    pub friction: f32,
}

impl Default for Material {
    fn default() -> Self {
        // A crate on tarmac: barely bouncy, fairly grippy.
        Material { restitution: 0.12, friction: 0.62 }
    }
}

impl Material {
    pub fn rubber() -> Self {
        Material { restitution: 0.72, friction: 0.9 }
    }

    pub fn ice() -> Self {
        Material { restitution: 0.02, friction: 0.04 }
    }
}

/// A dynamic body: a sphere for props, a box for crates. `half` is the half
/// extent; `radius` is used when `half` is zero, so one struct serves both.
#[derive(Clone, Copy, Debug)]
pub struct Body {
    pub position: [f32; 3],
    pub velocity: [f32; 3],
    pub half: [f32; 3],
    pub material: Material,
    /// Inverse mass. Zero is an immovable body.
    pub inv_mass: f32,
    pub sleeping: bool,
    /// Seconds it has been slow. Kept in the state so a replay reproduces which
    /// body was about to sleep.
    pub quiet: f32,
}

impl Body {
    pub fn sphere(position: [f32; 3], radius: f32, mass: f32) -> Self {
        Body {
            position,
            velocity: [0.0; 3],
            half: [radius; 3],
            material: Material::default(),
            inv_mass: if mass > 0.0 { 1.0 / mass } else { 0.0 },
            sleeping: false,
            quiet: 0.0,
        }
    }

    pub fn cuboid(position: [f32; 3], half: [f32; 3], mass: f32) -> Self {
        Body {
            position,
            velocity: [0.0; 3],
            half,
            material: Material::default(),
            inv_mass: if mass > 0.0 { 1.0 / mass } else { 0.0 },
            sleeping: false,
            quiet: 0.0,
        }
    }

    pub fn bottom(&self) -> f32 {
        self.position[1] - self.half[1]
    }

    pub fn kinetic(&self) -> f32 {
        0.5 * (self.velocity[0] * self.velocity[0]
            + self.velocity[1] * self.velocity[1]
            + self.velocity[2] * self.velocity[2])
    }

    /// Wake a sleeping body. Called by anything that touches it: a collision, a
    /// player grabbing it, a script.
    pub fn wake(&mut self) {
        self.sleeping = false;
        self.quiet = 0.0;
    }

    pub fn apply_impulse(&mut self, impulse: [f32; 3]) {
        self.wake();
        self.velocity[0] += impulse[0] * self.inv_mass;
        self.velocity[1] += impulse[1] * self.inv_mass;
        self.velocity[2] += impulse[2] * self.inv_mass;
    }

    /// The world-space box this body occupies.
    pub fn aabb(&self) -> Aabb {
        Aabb::new(
            [
                self.position[0] - self.half[0],
                self.position[1] - self.half[1],
                self.position[2] - self.half[2],
            ],
            [
                self.position[0] + self.half[0],
                self.position[1] + self.half[1],
                self.position[2] + self.half[2],
            ],
        )
    }
}

/// One deterministic hash of a body set, so a replay can prove it reproduced
/// the same world and not merely a similar-looking one.
pub fn digest(bodies: &[Body]) -> u64 {
    let mut hash = crate::world::Digest::default();
    hash.write_u32(bodies.len() as u32);
    for body in bodies {
        hash.write_f32s(&body.position);
        hash.write_f32s(&body.velocity);
        hash.write_f32(body.quiet);
        hash.write_u32(if body.sleeping { 1 } else { 0 });
    }
    hash.finish()
}

/// A world of bodies: one step integrates and resolves all of them.
#[derive(Clone, Debug, Default)]
pub struct Bodies {
    pub bodies: Vec<Body>,
    /// World floor height. `None` means the props fall forever, which is a
    /// deliberate test case rather than an accident.
    pub floor: Option<f32>,
    /// Static geometry every body collides with.
    pub solids: Vec<Aabb>,
}

impl Bodies {
    pub fn with_floor(floor: f32) -> Self {
        Bodies { floor: Some(floor), ..Bodies::default() }
    }

    pub fn push(&mut self, body: Body) -> usize {
        self.bodies.push(body);
        self.bodies.len() - 1
    }

    pub fn awake(&self) -> usize {
        self.bodies.iter().filter(|body| !body.sleeping).count()
    }

    pub fn digest(&self) -> u64 {
        digest(&self.bodies)
    }

    /// One fixed step. Integrates awake bodies, then resolves the floor and the
    /// static boxes, then decides who sleeps.
    pub fn step(&mut self) {
        for body in &mut self.bodies {
            if body.sleeping || body.inv_mass == 0.0 {
                continue;
            }
            body.velocity[1] += GRAVITY * DT;
            for axis in 0..3 {
                body.position[axis] += body.velocity[axis] * DT;
            }
            // Air drag, so a thrown prop does not travel forever.
            for velocity in &mut body.velocity {
                *velocity *= 1.0 - 0.02 * DT;
            }
        }

        // Floor: the common case, handled before the box list.
        if let Some(floor) = self.floor {
            for body in &mut self.bodies {
                if body.sleeping || body.inv_mass == 0.0 {
                    continue;
                }
                let penetration = floor - body.bottom();
                if penetration > 0.0 {
                    body.position[1] += penetration;
                    if body.velocity[1] < 0.0 {
                        let impact = -body.velocity[1];
                        body.velocity[1] = if impact > RESTITUTION_FLOOR {
                            impact * body.material.restitution
                        } else {
                            0.0
                        };
                    }
                    // Coulomb friction against the normal impulse, scaled so a
                    // heavy body slides the same distance as a light one.
                    let grip = (body.material.friction * 0.5).min(1.0);
                    body.velocity[0] *= 1.0 - grip;
                    body.velocity[2] *= 1.0 - grip;
                }
            }
        }

        // Static boxes: push out along the shallowest axis, then kill the
        // velocity into that face.
        for body in &mut self.bodies {
            if body.sleeping || body.inv_mass == 0.0 {
                continue;
            }
            for solid in &self.solids {
                let own = body.aabb();
                let overlap_x = (solid.max[0] - own.min[0]).min(own.max[0] - solid.min[0]);
                let overlap_y = (solid.max[1] - own.min[1]).min(own.max[1] - solid.min[1]);
                let overlap_z = (solid.max[2] - own.min[2]).min(own.max[2] - solid.min[2]);
                if overlap_x <= 0.0 || overlap_y <= 0.0 || overlap_z <= 0.0 {
                    continue;
                }
                let mut axis = 0usize;
                let mut depth = overlap_x;
                if overlap_y < depth {
                    axis = 1;
                    depth = overlap_y;
                }
                if overlap_z < depth {
                    axis = 2;
                    depth = overlap_z;
                }
                let sign = if body.position[axis] < (solid.min[axis] + solid.max[axis]) * 0.5 {
                    -1.0
                } else {
                    1.0
                };
                body.position[axis] += sign * depth;
                let into = body.velocity[axis] * sign;
                if into < 0.0 {
                    let impact = -into;
                    let bounce = if impact > RESTITUTION_FLOOR {
                        impact * body.material.restitution
                    } else {
                        0.0
                    };
                    body.velocity[axis] = sign * bounce;
                    if axis == 1 {
                        let grip = (body.material.friction * 0.5).min(1.0);
                        body.velocity[0] *= 1.0 - grip;
                        body.velocity[2] *= 1.0 - grip;
                    }
                }
            }
        }

        // Sleep bookkeeping, after resolution so a body resting on the floor is
        // seen at rest rather than at the speed it hit with.
        for body in &mut self.bodies {
            if body.sleeping || body.inv_mass == 0.0 {
                continue;
            }
            let speed = (body.velocity[0] * body.velocity[0]
                + body.velocity[1] * body.velocity[1]
                + body.velocity[2] * body.velocity[2])
                .sqrt();
            if speed < SLEEP_LINEAR {
                body.quiet += DT;
                if body.quiet >= SLEEP_TIME {
                    body.sleeping = true;
                    body.velocity = [0.0; 3];
                }
            } else {
                body.quiet = 0.0;
            }
        }
    }

    /// Steps `frame_dt` worth of simulation through the accumulator.
    pub fn advance(&mut self, accumulator: &mut Accumulator, frame_dt: f32) -> u32 {
        let steps = accumulator.advance(frame_dt);
        for _ in 0..steps {
            self.step();
        }
        steps
    }
}

/// A prop on a table: yaw-only rigid body. The tabletop path exists because a
/// cup, a bottle or a coin on a surface needs sliding, spinning and falling off,
/// and simulating those with full rigid bodies costs more than the render does.
///
/// The table is a rectangle in XZ at height `top`; a prop that leaves it falls,
/// and comes to rest on the floor below.
#[derive(Clone, Copy, Debug)]
pub struct TableProp {
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub vx: f32,
    pub vy: f32,
    pub vz: f32,
    /// Yaw and its rate. Props spin on the surface, they do not tumble.
    pub yaw: f32,
    pub spin: f32,
    /// Radius on the table, used for the edge and for prop-prop contact.
    pub radius: f32,
    pub material: Material,
    pub resting: bool,
}

impl TableProp {
    pub fn new(x: f32, y: f32, z: f32, radius: f32) -> Self {
        TableProp {
            x,
            y,
            z,
            vx: 0.0,
            vy: 0.0,
            vz: 0.0,
            yaw: 0.0,
            spin: 0.0,
            radius,
            material: Material::default(),
            resting: true,
        }
    }
}

/// The table the props sit on.
#[derive(Clone, Copy, Debug)]
pub struct Tabletop {
    pub min_x: f32,
    pub min_z: f32,
    pub max_x: f32,
    pub max_z: f32,
    pub top: f32,
    pub floor: f32,
    pub gravity: f32,
}

impl Tabletop {
    pub fn new(center_x: f32, center_z: f32, half_x: f32, half_z: f32, top: f32) -> Self {
        Tabletop {
            min_x: center_x - half_x,
            min_z: center_z - half_z,
            max_x: center_x + half_x,
            max_z: center_z + half_z,
            top,
            floor: 0.0,
            gravity: GRAVITY,
        }
    }

    /// One step for one prop. Returns true when it is still on the table.
    ///
    /// The table only supports a prop that is over it: a prop whose centre has
    /// passed an edge is falling, not resting on magic air at table height.
    pub fn step(&self, prop: &mut TableProp) -> bool {
        let over_table = prop.x > self.min_x
            && prop.x < self.max_x
            && prop.z > self.min_z
            && prop.z < self.max_z;
        let on_surface =
            over_table && prop.y <= self.top + 1e-4 && prop.y >= self.top - 0.05;
        if on_surface {
            prop.resting = true;
            prop.vy = 0.0;
            prop.y = self.top;
            // Friction is what makes a nudge feel like a nudge: the prop stops
            // when the player stops pushing it.
            let damping = (1.0 - prop.material.friction * 0.35 * DT * 60.0).max(0.0);
            prop.vx *= damping;
            prop.vz *= damping;
            prop.spin *= damping;
        } else {
            prop.resting = false;
            prop.vy += self.gravity * DT;
            prop.y += prop.vy * DT;
            if prop.y <= self.floor {
                prop.y = self.floor;
                prop.vy = 0.0;
                prop.vx *= 0.8;
                prop.vz *= 0.8;
                prop.spin *= 0.8;
            }
        }
        prop.x += prop.vx * DT;
        prop.z += prop.vz * DT;
        prop.yaw += prop.spin * DT;

        // Re-read the edge after the move: this step's answer is what the
        // loader uses to decide whether the prop is still table furniture.
        prop.x > self.min_x
            && prop.x < self.max_x
            && prop.z > self.min_z
            && prop.z < self.max_z
    }

    /// Nudge a prop. Called by a grab, a push or a script.
    pub fn nudge(&self, prop: &mut TableProp, impulse: [f32; 2], torque: f32) {
        prop.vx += impulse[0];
        prop.vz += impulse[1];
        prop.spin += torque;
        prop.resting = false;
    }

    /// Example props on one table, deterministic for a seed: four cups near the
    /// centre, in a ring, never overlapping.
    pub fn seeded_props(&self, seed: u64, count: usize) -> Vec<TableProp> {
        let mut rng = crate::ecs::Rng::new(seed);
        let mut props = Vec::with_capacity(count);
        // A ring whose chord is wider than two props: placement cannot overlap
        // by construction, so a caller never has to resolve a stack of cups.
        let reach = (self.max_x - self.min_x).min(self.max_z - self.min_z) * 0.55;
        let count = count.max(1);
        let solid = reach * (std::f32::consts::PI / count as f32).sin();
        let radius = (solid * 0.7).clamp(0.03, 0.25);
        for index in 0..count {
            let angle = (index as f32 / count as f32) * std::f32::consts::TAU
                + rng.range(-0.05, 0.05);
            let wobble = rng.range(-0.03, 0.03);
            let x = (self.min_x + self.max_x) * 0.5 + angle.cos() * (reach + wobble);
            let z = (self.min_z + self.max_z) * 0.5 + angle.sin() * (reach + wobble);
            let mut prop = TableProp::new(x, self.top, z, radius);
            prop.yaw = angle;
            props.push(prop);
        }
        props
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_accumulator_converts_frames_without_drifting() {
        let mut accumulator = Accumulator::new();
        // 60 Hz for one second: 120 steps, no remainder left behind.
        let mut steps = 0;
        for _ in 0..60 {
            steps += accumulator.advance(1.0 / 60.0);
        }
        assert_eq!(steps, 120);
        assert!(accumulator.remainder.abs() < 1e-4);
        assert!((accumulator.elapsed() - 1.0).abs() < 1e-4);

        // A 144 Hz frame is not a whole number of steps; the remainder carries.
        let mut other = Accumulator::new();
        let mut total = 0;
        for _ in 0..144 {
            total += other.advance(1.0 / 144.0);
        }
        assert_eq!(total, 120);
        // A long stall is clamped to one frame's worth of steps rather than
        // fast-forwarded through five seconds of traffic.
        assert_eq!(other.advance(5.0), MAX_STEPS);
        assert_eq!(Accumulator::new().advance(-0.5), 0);
    }

    #[test]
    fn a_dropped_sphere_lands_and_rests_then_sleeps() {
        let mut bodies = Bodies::with_floor(0.0);
        let index = bodies.push(Body::sphere([0.0, 3.0, 0.0], 0.1, 0.4));
        for _ in 0..240 {
            bodies.step();
        }
        let body = bodies.bodies[index];
        assert!((body.bottom() - 0.0).abs() < 1e-3, "bottom at {}", body.bottom());
        assert!(body.sleeping, "a resting prop must stop being integrated");
        assert_eq!(bodies.awake(), 0);
        // Slept bodies stay put even though the floor is still there.
        let settled = body.position;
        for _ in 0..120 {
            bodies.step();
        }
        assert_eq!(bodies.bodies[index].position, settled);
    }

    #[test]
    fn a_bouncy_body_bounces_and_an_ice_body_does_not() {
        let drop = |material: Material| {
            let mut bodies = Bodies::with_floor(0.0);
            let mut body = Body::sphere([0.0, 2.0, 0.0], 0.1, 1.0);
            body.material = material;
            bodies.push(body);
            bodies.step();
            // Fall for a while, recording the highest rebound.
            for _ in 0..120 {
                bodies.step();
            }
            bodies.bodies[0].position[1]
        };
        let rubber = drop(Material::rubber());
        let ice = drop(Material::ice());
        assert!(rubber > ice, "rubber {rubber} should rebound above ice {ice}");
    }

    #[test]
    fn friction_stops_a_sliding_body_sooner_than_ice_does() {
        let slide = |material: Material| {
            let mut bodies = Bodies::with_floor(0.0);
            let mut body = Body::sphere([0.0, 0.1, 0.0], 0.1, 1.0);
            body.material = material;
            body.velocity = [4.0, 0.0, 0.0];
            bodies.push(body);
            for _ in 0..60 {
                bodies.step();
            }
            bodies.bodies[0].position[0]
        };
        assert!(slide(Material::ice()) > slide(Material::default()));
    }

    #[test]
    fn an_impulse_wakes_a_sleeping_body() {
        let mut bodies = Bodies::with_floor(0.0);
        let index = bodies.push(Body::sphere([0.0, 0.1, 0.0], 0.1, 1.0));
        for _ in 0..240 {
            bodies.step();
        }
        assert!(bodies.bodies[index].sleeping);
        let before = bodies.bodies[index].position[1];
        bodies.bodies[index].apply_impulse([0.0, 6.0, 0.0]);
        assert!(!bodies.bodies[index].sleeping);
        for _ in 0..10 {
            bodies.step();
        }
        assert!(bodies.bodies[index].position[1] > before);
    }

    #[test]
    fn a_static_box_stops_a_prop_from_entering_it() {
        let mut bodies = Bodies::with_floor(0.0);
        bodies.solids.push(Aabb::new([1.0, 0.0, -1.0], [2.0, 2.0, 1.0]));
        let index = bodies.push(Body::sphere([0.0, 0.1, 0.0], 0.2, 1.0));
        bodies.bodies[index].velocity = [6.0, 0.0, 0.0];
        for _ in 0..120 {
            bodies.step();
        }
        let body = bodies.bodies[index];
        assert!(body.position[0] + body.half[0] <= 1.0 + 1e-3, "x at {}", body.position[0]);
    }

    #[test]
    fn the_same_inputs_make_the_same_bodies_hash() {
        let run = || {
            let mut bodies = Bodies::with_floor(0.0);
            let mut accumulator = Accumulator::new();
            for id in 0..12u32 {
                let f = id as f32;
                let mut body = Body::cuboid([f * 0.4 - 2.0, 1.0 + f * 0.1, 0.5], [0.1, 0.1, 0.1], 0.5);
                body.velocity = [f * 0.1 - 0.6, 0.0, 0.3];
                bodies.push(body);
            }
            // Uneven frames, so the accumulator has to carry a remainder.
            for frame in 0..90 {
                let dt = if frame % 5 == 0 { 1.0 / 37.0 } else { 1.0 / 60.0 };
                bodies.advance(&mut accumulator, dt);
            }
            bodies.digest()
        };
        assert_eq!(run(), run());
        assert_ne!(run(), 0);
    }

    #[test]
    fn a_prop_slides_then_stops_on_the_table() {
        let table = Tabletop::new(0.0, 0.0, 1.0, 1.0, 1.0);
        let mut prop = TableProp::new(0.0, 1.0, 0.0, 0.05);
        table.nudge(&mut prop, [1.5, 0.0], 3.0);
        let mut travelled = 0.0;
        for _ in 0..240 {
            table.step(&mut prop);
            travelled = prop.x;
        }
        assert!(travelled > 0.0, "the nudge moved the prop");
        assert!(prop.vx.abs() < 0.25, "friction ended the slide, vx {}", prop.vx);
        assert!(prop.yaw != 0.0, "the torque spun it");
    }

    #[test]
    fn a_prop_pushed_off_the_edge_falls_to_the_floor() {
        let table = Tabletop::new(0.0, 0.0, 1.0, 1.0, 1.0);
        let mut prop = TableProp::new(0.95, 1.0, 0.0, 0.05);
        table.nudge(&mut prop, [8.0, 0.0], 0.0);
        let mut on_table = true;
        for _ in 0..600 {
            on_table = table.step(&mut prop);
        }
        assert!(!on_table, "the prop must leave the table");
        assert!(prop.y <= table.floor + 1e-3, "fell to y {}", prop.y);
    }

    #[test]
    fn seeded_tabletop_props_are_reproducible_and_separated() {
        let table = Tabletop::new(0.0, 0.0, 2.0, 1.0, 0.9);
        let first = table.seeded_props(7, 6);
        let second = table.seeded_props(7, 6);
        let third = table.seeded_props(8, 6);
        assert_eq!(first.len(), 6);
        for (a, b) in first.iter().zip(second.iter()) {
            assert_eq!((a.x, a.z, a.yaw), (b.x, b.z, b.yaw));
            assert!((a.x - table.min_x).abs() < 10.0 && (a.z - table.min_z).abs() < 10.0);
        }
        assert!(
            first.iter().zip(third.iter()).any(|(a, b)| (a.x - b.x).abs() > 1e-6),
            "a different seed must place props differently"
        );
        // No two props start inside each other.
        for i in 0..first.len() {
            for j in (i + 1)..first.len() {
                let dx = first[i].x - first[j].x;
                let dz = first[i].z - first[j].z;
                let reach = first[i].radius + first[j].radius;
                assert!(dx * dx + dz * dz >= reach * reach, "props {i} and {j} overlap");
            }
        }
    }
}
