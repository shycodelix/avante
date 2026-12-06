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
