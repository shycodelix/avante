//! The typed boundary.
//!
//! `abi.rs` is the raw contract: plain functions, a float buffer and a pointer.
//! It is fast and has no glue, and it is what the runtime uses when the module
//! is served straight out of `public/`. This module is the same world with
//! `wasm-bindgen` on top: an owned `Avante` handle, real `bool`/`f32`/`String`
//! arguments instead of packed ints, and generated JavaScript that a host can
//! import without knowing the ABI.
//!
//! Both are compiled from one crate because they must agree. The raw build has
//! no features and therefore no imports, so it instantiates with an empty
//! import object; the bindings build needs generated glue, so it is a separate
//! artifact under `public/avante/pkg/`. The feature gate is what keeps those two
//! honest: `--features bindings` cannot leak into the raw module.
//!
//! Memory discipline: `state` copies twenty floats into a `Vec` per call, which
//! is the price of a typed return. A caller on the hot path that cannot pay it
//! should use the raw ABI's view over linear memory instead — that is exactly
//! why the raw module is still shipped.

use crate::{Input, Ray, World};
use wasm_bindgen::prelude::*;

/// One scene, owned by JavaScript. Dropping it on the JS side frees it here.
#[wasm_bindgen]
pub struct Avante {
    world: World,
    hit: i32,
    hit_target: bool,
}

#[wasm_bindgen]
impl Avante {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: u32) -> Avante {
        Avante { world: World::new(seed as u64), hit: -1, hit_target: false }
    }

    pub fn spawn_target(&mut self, x: f32, y: f32, z: f32, r: f32) -> u32 {
        self.world.spawn_target(x, y, z, r).index
    }

    pub fn spawn_box(&mut self, min_x: f32, min_y: f32, min_z: f32, max_x: f32, max_y: f32, max_z: f32) -> u32 {
        self.world.spawn_box([min_x, min_y, min_z], [max_x, max_y, max_z]).index
    }

    pub fn move_target(&mut self, id: u32, x: f32, y: f32, z: f32) -> bool {
        // Through the world so the broadphase moves with the target.
        self.world.move_target(id, x, y, z)
    }

    pub fn respawn(&mut self) -> i32 {
        self.world.respawn_target().map(|target| target.entity.index as i32).unwrap_or(-1)
    }

    /// One call per frame. `flags` matches the raw ABI: 1 fire, 2 jump, 4 auto
    /// shift, 8 handbrake.
    pub fn advance(&mut self, dt: f32, forward: f32, right: f32, throttle: f32, brake: f32, steer: f32, flags: u32) -> u32 {
        let input = Input {
            forward,
            right,
            throttle,
            brake,
            steer,
            jump: flags & 2 != 0,
            fire: flags & 1 != 0,
            auto_shift: flags & 4 != 0,
            handbrake: flags & 8 != 0,
        };
        self.world.advance(dt, &input)
    }

    pub fn set_driving(&mut self, on: bool) {
        self.world.driving = on;
        // The walker's eye and the driver's eye are at different heights, and
        // the raw ABI sets the same two numbers.
        self.world.player[1] = if on { 0.7 } else { 1.65 };
    }

    pub fn shift(&mut self, up: bool) -> bool {
        let gear = self.world.car.gear;
        let next = if up { (gear + 1).min(6) } else { gear.saturating_sub(1).max(1) };
        if next == gear {
            return false;
        }
        self.world.car.gear = next;
        true
    }

    /// A shot: counts, and stores what it hit for `last_hit`.
    pub fn fire(&mut self, dx: f32, dy: f32, dz: f32, max: f32) -> f32 {
        match self.world.fire([dx, dy, dz], max, 0.22) {
            Some(hit) => {
                self.hit = hit.entity.index as i32;
                self.hit_target = hit.target;
                hit.t
            }
            None => {
                self.hit = -1;
                self.hit_target = false;
                -1.0
            }
        }
    }

    /// A ray that answers without counting as a shot: camera arms, line of sight.
    pub fn query(&mut self, dx: f32, dy: f32, dz: f32, max: f32) -> f32 {
        let ray = Ray { origin: self.world.player, dir: [dx, dy, dz], max };
        match self.world.raycast(&ray) {
            Some(hit) => {
                self.hit = hit.entity.index as i32;
                self.hit_target = hit.target;
                hit.t
            }
            None => {
                self.hit = -1;
                self.hit_target = false;
                -1.0
            }
        }
    }

    pub fn last_hit(&self) -> i32 {
        self.hit
    }

    pub fn last_hit_target(&self) -> bool {
        self.hit_target
    }

    /// The float block, in the same order as `STATE` in the TypeScript runtime.
    pub fn state(&self) -> Vec<f32> {
        let world = &self.world;
        vec![
            world.player[0],
            world.player[1],
            world.player[2],
            world.velocity[0],
            world.velocity[1],
            world.velocity[2],
            world.ticks as f32,
            world.fired as f32,
            world.hits as f32,
            world.headshots as f32,
            world.alive_targets() as f32,
            world.distance,
            world.car.speed,
            world.car.gear as f32,
            world.car.rpm,
            world.car.boost,
            if world.driving { 1.0 } else { 0.0 },
            world.car.drift,
            if world.car.handbrake { 1.0 } else { 0.0 },
            world.fixed,
        ]
    }

    /// The scene as the studio's cartridge format, already serialised.
    pub fn cartridge(&self) -> String {
        self.world.to_json()
    }

    /// The broadphase counters, in the same order as the raw `av_stats` block:
    /// queries, candidates, hits, shapes, cells, broadphase.
    pub fn stats(&self) -> Vec<f32> {
        let stats = self.world.stats();
        vec![
            stats.queries as f32,
            stats.candidates as f32,
            stats.hits as f32,
            stats.shapes as f32,
            stats.cells as f32,
            if stats.broadphase { 1.0 } else { 0.0 },
        ]
    }

    pub fn ticks(&self) -> u32 {
        self.world.ticks as u32
    }

    pub fn speed(&self) -> f32 {
        self.world.car.speed
    }

    pub fn gear(&self) -> u32 {
        self.world.car.gear as u32
    }
}

/* ---------------------------------------------------------------------------
   The open-world modules.

   Everything above is the arena: one scene, one car, shootable targets. The
   block below is additive and separate, because a city needs storage, crowds,
   rigs and a streamer that the arena never did. Each type owns one module from
   the crate and hands JavaScript numbers, `Vec<f32>` blocks and `bool`s — no
   serde, no JSON, no allocation a caller cannot see.

   Packing is documented per method and frozen: a JS consumer reads a block by
   index, so the order is part of the ABI even though these are typed calls.
--------------------------------------------------------------------------- */

use crate::anim::{BlendPoint, BlendTree, State, StateMachine, Transition};
use crate::body::Accumulator as Clock;
use crate::driving::{Car as WheeledCarInner, TorqueCurve, WHEELS};
use crate::nav::{Agent, Crowd, NavGraph};
use crate::stream::{RingLoader, SectorCoord, SlotKind, STREAM_SECTOR_M};

/// One sector's worth of streamed output, flat: seven floats per placement.
pub const PLACEMENT_STRIDE: usize = 7;

fn pack_placement(placement: crate::stream::Placement, out: &mut Vec<f32>) {
    out.push(match placement.kind {
        SlotKind::Building => 0.0,
        SlotKind::Prop => 1.0,
        SlotKind::Vehicle => 2.0,
    });
    out.extend_from_slice(&placement.position);
    out.push(placement.yaw);
    out.push(placement.scale);
    out.push(placement.variant as f32);
}

/// The ring loader. `move_to` returns the placements to instantiate, packed
/// [`PLACEMENT_STRIDE`] floats each; the recycled ids come out of `recycled_ids`
/// as three floats each (sectorX, sectorZ, slot).
#[wasm_bindgen]
pub struct Streamer {
    loader: RingLoader,
    instantiate: Vec<f32>,
    recycled: Vec<f32>,
}

#[wasm_bindgen]
impl Streamer {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: u32, radius: i32) -> Streamer {
        Streamer { loader: RingLoader::new(seed as u64, radius), instantiate: Vec::new(), recycled: Vec::new() }
    }

    /// Move the ring. Returns how many instances to create this call.
    pub fn move_to(&mut self, sector_x: i32, sector_z: i32) -> u32 {
        let plan = self.loader.update(SectorCoord::new(sector_x, sector_z));
        self.instantiate.clear();
        for placement in plan.instantiate {
            pack_placement(placement, &mut self.instantiate);
        }
        self.recycled.clear();
        for id in plan.recycle {
            self.recycled.push(id.sector.x as f32);
            self.recycled.push(id.sector.z as f32);
            self.recycled.push(id.slot as f32);
        }
        (self.instantiate.len() / PLACEMENT_STRIDE) as u32
    }

    /// The packed placements from the last `move_to`.
    pub fn instantiate(&self) -> Vec<f32> {
        self.instantiate.clone()
    }

    /// The packed ids to recycle from the last `move_to`.
    pub fn recycled_ids(&self) -> Vec<f32> {
        self.recycled.clone()
    }

    /// The counter the site's `check:crowd` gate reads.
    pub fn recycled(&self) -> f64 {
        self.loader.recycled_instances as f64
    }

    pub fn live(&self) -> u32 {
        self.loader.live() as u32
    }

    pub fn sector_size(&self) -> f32 {
        STREAM_SECTOR_M
    }

    /// A placement without moving the ring: the replay query.
    pub fn placement_at(&self, sector_x: i32, sector_z: i32, slot: u32, kind: u32) -> Vec<f32> {
        let kind = match kind {
            1 => SlotKind::Prop,
            2 => SlotKind::Vehicle,
            _ => SlotKind::Building,
        };
        let mut out = Vec::with_capacity(PLACEMENT_STRIDE);
        pack_placement(
            crate::stream::place(self.loader.world_seed, SectorCoord::new(sector_x, sector_z), slot, kind),
            &mut out,
        );
        out
    }
}

/// The animation rig: a four-state locomotion machine and the blend tree beside
/// it, which is exactly what a rigged pedestrian needs.
#[wasm_bindgen]
pub struct Rig {
    machine: StateMachine,
    blend: BlendTree,
    params: Vec<f32>,
}

#[wasm_bindgen]
impl Rig {
    /// Idle, walk, run, jump — clips 0..3, in that order.
    #[wasm_bindgen(constructor)]
    pub fn new() -> Rig {
        let states = vec![
            State::new(0, 2.0),
            State::new(1, 1.0),
            State::new(2, 0.8),
            State::hold(3, 0.5),
        ];
        let transitions = vec![
            Transition::when_above(0, 1, 0, 0.5, 0.2),
            Transition::when_above(1, 2, 0, 3.0, 0.25),
            Transition::when_below(2, 1, 0, 2.8, 0.25),
            Transition::when_below(1, 0, 0, 0.4, 0.2),
        ];
        Rig {
            machine: StateMachine::new(states, transitions),
            blend: BlendTree::new(vec![
                BlendPoint { clip: 0, speed: 0.0 },
                BlendPoint { clip: 1, speed: 1.6 },
                BlendPoint { clip: 2, speed: 5.0 },
            ]),
            params: vec![0.0],
        }
    }

    /// One fixed step for a ground speed.
    pub fn update(&mut self, speed: f32, dt: f32) {
        self.params[0] = speed;
        self.machine.update(&self.params, dt);
    }

    /// Clip playback, packed as (clip, time, weight) triples.
    pub fn samples(&self) -> Vec<f32> {
        let mut out = Vec::new();
        for sample in self.machine.samples() {
            out.push(sample.clip as f32);
            out.push(sample.time);
            out.push(sample.weight);
        }
        out
    }

    /// Blend-tree weights for a speed, packed as (clip, weight) pairs.
    pub fn blend(&self, speed: f32) -> Vec<f32> {
        let mut out = Vec::new();
        for (clip, weight) in self.blend.weights(speed) {
            out.push(clip as f32);
            out.push(weight);
        }
        out
    }

    pub fn state(&self) -> u32 {
        self.machine.current as u32
    }

    /// Jump, on demand: the same call a script makes for a vault.
    pub fn jump(&mut self) {
        self.machine.play(3, 0.1);
    }
}

/// The waypoint graph and the crowd, in one handle because a traffic agent looks
/// up a route and a pedestrian is pushed aside by one.
#[wasm_bindgen]
pub struct Nav {
    graph: NavGraph,
    crowd: Crowd,
}

#[wasm_bindgen]
impl Nav {
    #[wasm_bindgen(constructor)]
    pub fn new(crowd_reach: f32) -> Nav {
        Nav { graph: NavGraph::new(), crowd: Crowd::new(crowd_reach) }
    }

    /// A rectangular street grid, `cols` by `rows`, `spacing` metres apart.
    pub fn grid(&mut self, cols: u32, rows: u32, spacing: f32) {
        self.graph = NavGraph::grid(cols as usize, rows as usize, spacing);
    }

    /// A* over the graph: node indices packed as floats, empty when unreachable.
    pub fn path(&mut self, start: u32, goal: u32) -> Vec<f32> {
        match self.graph.astar(start as usize, goal as usize) {
            Some(path) => path.nodes.into_iter().map(|node| node as f32).collect(),
            None => Vec::new(),
        }
    }

    pub fn path_cost(&mut self, start: u32, goal: u32) -> f32 {
        self.graph.astar(start as usize, goal as usize).map(|path| path.cost).unwrap_or(-1.0)
    }

    pub fn nodes(&self) -> u32 {
        self.graph.len() as u32
    }

    pub fn add_agent(&mut self, x: f32, z: f32, radius: f32, speed: f32, goal_x: f32, goal_z: f32) -> u32 {
        self.crowd.add(Agent::new(x, z, radius, speed), [goal_x, goal_z]) as u32
    }

    /// One crowd step. Returns how many agents are on their goal.
    pub fn step_crowd(&mut self, dt: f32) -> u32 {
        self.crowd.step(dt) as u32
    }

    /// Agent positions, packed (x, z, vx, vz) per agent.
    pub fn agents(&self) -> Vec<f32> {
        let mut out = Vec::with_capacity(self.crowd.agents.len() * 4);
        for agent in &self.crowd.agents {
            out.push(agent.position[0]);
            out.push(agent.position[1]);
            out.push(agent.velocity[0]);
            out.push(agent.velocity[1]);
        }
        out
    }

    /// The closest two agents are, surfaces included. Negative is overlapping.
    pub fn closest(&self) -> f32 {
        self.crowd.closest_pair()
    }
}

/// The wheel-level car: `drive.shift`, per-wheel contact and the state block.
#[wasm_bindgen]
pub struct WheeledCar {
    car: WheeledCarInner,
    clock: Clock,
}

#[wasm_bindgen]
impl WheeledCar {
    #[wasm_bindgen(constructor)]
    pub fn new(top_speed: f32) -> WheeledCar {
        let mut car = WheeledCarInner::default();
        if top_speed > 0.0 {
            car.top_speed = top_speed;
        }
        WheeledCar { car, clock: Clock::new() }
    }

    pub fn controls(&mut self, throttle: f32, brake: f32, steer: f32, handbrake: bool) {
        self.car.throttle = throttle.clamp(0.0, 1.0);
        self.car.brake = brake.clamp(0.0, 1.0);
        self.car.steer = steer.clamp(-1.0, 1.0);
        self.car.handbrake = handbrake;
    }

    /// Frame delta in, whole 120 Hz steps out.
    pub fn advance(&mut self, frame_dt: f32) -> u32 {
        self.car.advance(&mut self.clock, frame_dt);
        self.clock.completed as u32
    }

    /// Chassis state: speed, heading, yaw, rpm, gear, then the per-wheel blocks
    /// `slip`, `lateral`, `spin`, `contact` — four floats each, in wheel order
    /// front-left, front-right, rear-left, rear-right.
    pub fn state(&self) -> Vec<f32> {
        let mut out = vec![
            self.car.speed,
            self.car.heading,
            self.car.yaw,
            self.car.rpm,
            self.car.gearbox.gear as f32,
        ];
        for wheel in self.car.wheels.iter() {
            out.push(wheel.slip);
        }
        for wheel in self.car.wheels.iter() {
            out.push(wheel.lateral);
        }
        for wheel in self.car.wheels.iter() {
            out.push(wheel.spin);
        }
        for wheel in self.car.wheels.iter() {
            out.push(if wheel.contact { 1.0 } else { 0.0 });
        }
        out
    }

    /// Solve wheel contact against flat ground at `height`, so the renderer knows
    /// which wheels are down and how fast each one is spinning.
    pub fn contacts(&mut self, height: f32) -> Vec<f32> {
        let origin = [0.0, height + self.car.ride_height + self.car.wheels[0].radius, 0.0];
        let contacts = self.car.solve_contacts(origin, |_x, _z| Some(height));
        let mut out = Vec::with_capacity(WHEELS * 2);
        for contact in contacts.iter() {
            out.push(if contact.contact { 1.0 } else { 0.0 });
            out.push(contact.spin);
        }
        out
    }

    /// The steering lock left at the current speed: the number a HUD draws.
    pub fn steering_lock(&self) -> f32 {
        crate::driving::lock_at(&self.car)
    }

    pub fn torque_at(&self, rpm: f32) -> f32 {
        TorqueCurve::STREET.torque(rpm)
    }
}

/// The ground query a debug overlay uses: the tallest floor under a capsule.
/// `boxes` is a flat list of six floats per box — min xyz then max xyz.
/// Returns the feet-to-floor distance, or -1 when nothing is under the capsule
/// within `reach`.
#[wasm_bindgen]
pub fn ground_query(
    px: f32,
    py: f32,
    pz: f32,
    radius: f32,
    half_height: f32,
    reach: f32,
    boxes: &[f32],
) -> f32 {
    let capsule = crate::colliders::Capsule::new([px, py, pz], half_height, radius);
    let mut world: Vec<crate::physics::Aabb> = Vec::with_capacity(boxes.len() / 6);
    for chunk in boxes.chunks_exact(6) {
        world.push(crate::physics::Aabb::new(
            [chunk[0], chunk[1], chunk[2]],
            [chunk[3], chunk[4], chunk[5]],
        ));
    }
    match crate::colliders::ground_check(&capsule, &world, reach) {
        Some(ground) => ground.distance,
        None => -1.0,
    }
}


/* ---------------------------------------------------------------------------
   The device and sensitivity answers, as documents.

   The CLI prints these as JSON; the browser needs the same answers without a
   process. Hand-written, like `World::to_json`, because the crate carries no
   serde and these are four small documents. A refused input is a document that
   says so (`{"ok":false,...}`) rather than a panic: a wasm trap reads as a dead
   page, and a converter that cannot describe a turn is a narrower failure.
--------------------------------------------------------------------------- */

fn quote(value: &str) -> String {
    let escaped = value.replace('\\', "\\\\").replace('"', "\\\"");
    format!("\"{escaped}\"")
}

fn number(value: f32) -> String {
    if value.is_finite() {
        format!("{value}")
    } else {
        "null".to_string()
    }
}

/// The scaling profile a device's signals imply, as the CLI's `device` prints
/// it. `reduced` and `mobile` are the switches a settings window already has.
#[wasm_bindgen]
pub fn device_profile(cores: u32, memory: u32, refresh: f32, dpr: f32, reduced: bool, gpu_tier: u32, mobile: bool) -> String {
    let profile = crate::device::profile_for(crate::device::DeviceInput { cores, memory, refresh, dpr, reduced, gpu_tier, mobile });
    let tier = quote(profile.tier.id());
    let label = quote(profile.tier.label());
    let scale = number(profile.scale);
    let draw = number(profile.draw);
    let target_fps = profile.target_fps;
    let shadows = profile.shadows;
    let bloom = profile.bloom;
    let workers = profile.workers;
    format!("{{\"ok\":true,\"tier\":{tier},\"label\":{label},\"targetFps\":{target_fps},\"scale\":{scale},\"shadows\":{shadows},\"bloom\":{bloom},\"draw\":{draw},\"workers\":{workers}}}")
}

/// The same turn in another game's units, as the CLI's `sens` prints it. An
/// unknown game or a number that cannot describe a turn answers `ok:false`
/// with the reason named.
#[wasm_bindgen]
pub fn sens_convert(from: &str, to: &str, sens: f32, dpi: f32) -> String {
    let unknown = |game: &str| {
        let name = quote(game);
        format!("{{\"ok\":false,\"error\":\"unknown game {name}; the table is valorant, cs2, roblox, pubg, tarkov, avante\"}}")
    };
    let Some(from_yaw) = crate::sens::yaw_for(from) else { return unknown(from) };
    let Some(to_yaw) = crate::sens::yaw_for(to) else { return unknown(to) };
    let Some(converted) = crate::sens::convert_sensitivity(sens, from_yaw, to_yaw, dpi, dpi) else {
        return "{\"ok\":false,\"error\":\"the numbers cannot describe a turn\"}".to_string();
    };
    let cm = crate::sens::cm_per_360(dpi, converted, to_yaw).unwrap_or(f32::NAN);
    let gain = crate::sens::look_gain(dpi, sens, from_yaw);
    let edpi = crate::sens::edpi(dpi, sens).unwrap_or(f32::NAN);
    let from_q = quote(from);
    let to_q = quote(to);
    let sens_n = number(sens);
    let dpi_n = number(dpi);
    let target_n = number(converted);
    let cm_n = number(cm);
    let edpi_n = number(edpi);
    let gain_n = number(gain);
    format!("{{\"ok\":true,\"from\":{from_q},\"to\":{to_q},\"sens\":{sens_n},\"dpi\":{dpi_n},\"targetSens\":{target_n},\"cm360\":{cm_n},\"edpi\":{edpi_n},\"gain\":{gain_n}}}")
}

/// One game's yaw in degrees per count, or -1 when the table does not know it:
/// a caller distinguishes "unknown" from a real yaw of zero, which no game has.
#[wasm_bindgen]
pub fn yaw_degrees(game: &str) -> f32 {
    crate::sens::yaw_for(game).unwrap_or(-1.0)
}

/// The look multiplier a sensitivity implies for one game, where 1.0 is the
/// reference feel. An unknown game answers 1.0, the same neutral answer the
/// converter gives a turn it cannot describe.
#[wasm_bindgen]
pub fn look_gain_for(game: &str, sens: f32, dpi: f32) -> f32 {
    match crate::sens::yaw_for(game) {
        Some(yaw) => crate::sens::look_gain(dpi, sens, yaw),
        None => 1.0,
    }
}
