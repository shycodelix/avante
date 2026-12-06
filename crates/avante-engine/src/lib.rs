//! The world: one scene, one fixed timestep, two queries.
//!
//! `World` owns the scene tree (`Workspace`, `Lighting`, `Players`), the
//! component arrays, the walker and the car. It is a plain Rust struct so the
//! native tests can drive it without a browser and the wasm ABI can hand it
//! floats across the boundary.

pub mod ecs;
pub mod physics;
pub mod vehicle;

#[cfg(target_arch = "wasm32")]
pub mod abi;

/// The typed boundary. Compiled only when the `bindings` feature is on, because
/// the raw module must stay free of imports so a browser can instantiate it
/// without glue.
#[cfg(all(target_arch = "wasm32", feature = "bindings"))]
pub mod bindings;

pub use ecs::{Allocator, BoxBody, Entity, Rng, Target};
pub use physics::{ray_aabb, ray_sphere, step_body, Aabb, Ray, Sphere};
pub use vehicle::{Vehicle, GEARS};

/// The six roots every Avante scene has. Named after the tree a Roblox-trained
/// creator already knows, because the point of the engine is that the mental
/// model transfers.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Root {
    Workspace,
    Players,
    Lighting,
    ReplicatedStorage,
    ServerScriptService,
    StarterGui,
}

impl Root {
    pub fn name(self) -> &'static str {
        match self {
            Root::Workspace => "Workspace",
            Root::Players => "Players",
            Root::Lighting => "Lighting",
            Root::ReplicatedStorage => "ReplicatedStorage",
            Root::ServerScriptService => "ServerScriptService",
            Root::StarterGui => "StarterGui",
        }
    }

    pub fn all() -> [Root; 6] {
        [
            Root::Workspace,
            Root::Players,
            Root::Lighting,
            Root::ReplicatedStorage,
            Root::ServerScriptService,
            Root::StarterGui,
        ]
    }
}

/// What one fixed step is told. The same struct serves a walker and a car.
#[derive(Clone, Copy, Debug, Default)]
pub struct Input {
    pub forward: f32,
    pub right: f32,
    pub throttle: f32,
    pub brake: f32,
    pub steer: f32,
    pub jump: bool,
    pub fire: bool,
    pub auto_shift: bool,
    pub handbrake: bool,
}

/// Where a shot landed.
#[derive(Clone, Copy, Debug)]
pub struct Hit {
    pub entity: Entity,
    pub t: f32,
    pub point: [f32; 3],
    pub target: bool,
}

/// One scene. Fixed step, so the same inputs replay to the same frame.
pub struct World {
    pub entities: Allocator,
    pub targets: Vec<Target>,
    pub boxes: Vec<BoxBody>,
    pub player: [f32; 3],
    pub velocity: [f32; 3],
    pub radius: f32,
    pub car: Vehicle,
    pub driving: bool,
    pub rng: Rng,
    pub fixed: f32,
    pub accumulator: f32,
    pub ticks: u64,
    pub fired: u32,
    pub hits: u32,
    pub headshots: u32,
    pub distance: f32,
}

impl World {
    pub fn new(seed: u64) -> Self {
        World {
            entities: Allocator::new(),
            targets: Vec::new(),
            boxes: Vec::new(),
            player: [0.0, 1.65, 0.0],
            velocity: [0.0, 0.0, 0.0],
            radius: 0.35,
            car: Vehicle::new(83.0, 9.4, 0.82, 0.7),
            driving: false,
            rng: Rng::new(seed),
            fixed: 1.0 / 120.0,
            accumulator: 0.0,
            ticks: 0,
            fired: 0,
            hits: 0,
            headshots: 0,
            distance: 0.0,
        }
    }

    pub fn spawn_target(&mut self, x: f32, y: f32, z: f32, r: f32) -> Entity {
        let entity = self.entities.spawn();
        self.targets.push(Target { entity, x, y, z, r, alive: true });
        entity
    }

    pub fn spawn_box(&mut self, min: [f32; 3], max: [f32; 3]) -> Entity {
        let entity = self.entities.spawn();
        self.boxes.push(BoxBody { entity, min, max });
        entity
    }

    /// Pop one target, chosen by the deterministic RNG. The arena uses this as
    /// its respawn: the next target is the engine's decision, not React's.
    pub fn respawn_target(&mut self) -> Option<&Target> {
        let alive: Vec<usize> = self
            .targets
            .iter()
            .enumerate()
            .filter(|(_, target)| !target.alive)
            .map(|(index, _)| index)
            .collect();
        if alive.is_empty() {
            return None;
        }
        let pick = alive[(self.rng.next_u64() as usize) % alive.len()];
        let target = &mut self.targets[pick];
        target.x = self.rng.range(-6.0, 6.0);
        target.y = self.rng.range(1.1, 2.4);
        target.z = self.rng.range(-14.0, -5.0);
        target.alive = true;
        self.targets.get(pick)
    }

    pub fn alive_targets(&self) -> usize {
        self.targets.iter().filter(|target| target.alive).count()
    }

    /// Nearest hit along a ray: boxes occlude targets, and a near miss is a miss.
    pub fn raycast(&self, ray: &Ray) -> Option<Hit> {
        let mut best: Option<Hit> = None;
        for target in &self.targets {
            if !target.alive {
                continue;
            }
            let sphere = Sphere { x: target.x, y: target.y, z: target.z, r: target.r };
            if let Some(t) = ray_sphere(ray, &sphere) {
                if best.map(|hit| t < hit.t).unwrap_or(true) {
                    best = Some(Hit {
                        entity: target.entity,
                        t,
                        point: [ray.origin[0] + ray.dir[0] * t, ray.origin[1] + ray.dir[1] * t, ray.origin[2] + ray.dir[2] * t],
                        target: true,
                    });
                }
            }
        }
        for body in &self.boxes {
            let aabb = Aabb::new(body.min, body.max);
            if let Some(t) = ray_aabb(ray, &aabb) {
                if best.map(|hit| t < hit.t).unwrap_or(true) {
                    best = Some(Hit {
                        entity: body.entity,
                        t,
                        point: [ray.origin[0] + ray.dir[0] * t, ray.origin[1] + ray.dir[1] * t, ray.origin[2] + ray.dir[2] * t],
                        target: false,
                    });
                }
            }
        }
        best
    }

    /// Fire along a direction. Counts the shot, and the hit if there is one.
    pub fn fire(&mut self, dir: [f32; 3], max: f32, head_height: f32) -> Option<Hit> {
        self.fired += 1;
        let ray = Ray { origin: self.player, dir, max };
        let hit = self.raycast(&ray);
        if let Some(found) = hit {
            if found.target {
                self.hits += 1;
                if (found.point[1] - (self.player[1] + head_height)).abs() < 0.28 {
                    self.headshots += 1;
                }
                if let Some(target) = self.targets.iter_mut().find(|target| target.entity == found.entity) {
                    target.alive = false;
                }
            }
        }
        hit
    }

    /// One fixed step of walking. `walls` are the box colliders.
    pub fn step_walk(&mut self, input: &Input) {
        let speed = 5.4;
        self.velocity[0] = input.right * speed;
        self.velocity[2] = input.forward * speed;
        // Launch from the ground only. Re-arming in the air made a held jump climb
        // forever, since every falling step reset the upward speed.
        if input.jump && self.player[1] <= self.radius + 1e-3 {
            self.velocity[1] = 9.0;
        }
        let ground = 0.0;
        let walls: Vec<Aabb> = self.boxes.iter().map(|body| Aabb::new(body.min, body.max)).collect();
        let mut position = self.player;
        let mut velocity = self.velocity;
        step_body(&mut position, &mut velocity, self.fixed, &walls, self.radius, ground);
        self.distance += ((position[0] - self.player[0]).powi(2) + (position[2] - self.player[2]).powi(2)).sqrt();
        self.player = position;
        self.velocity = velocity;
    }

    /// One fixed step of driving.
    pub fn step_drive(&mut self, input: &Input) {
        self.car.handbrake = input.handbrake;
        let speed = self.car.step(input.throttle, input.brake, input.steer, input.auto_shift);
        self.distance += speed * self.fixed;
        // The car walks its own body through the same walls, so a wild line
        // costs speed instead of leaving the district.
        let walls: Vec<Aabb> = self.boxes.iter().map(|body| Aabb::new(body.min, body.max)).collect();
        for wall in &walls {
            if let Some(out) = wall.push_out(self.player, self.radius) {
                self.player = out;
                self.car.speed *= 0.86;
            }
        }
    }

    /// Drive the accumulator, then return how many fixed steps ran. The caller
    /// passes real frame time; the simulation never sees it.
    pub fn advance(&mut self, dt: f32, input: &Input) -> u32 {
        self.accumulator += dt.clamp(0.0, 0.1);
        let mut steps = 0;
        while self.accumulator >= self.fixed && steps < 8 {
            if self.driving {
                self.step_drive(input);
            } else {
                self.step_walk(input);
            }
            self.accumulator -= self.fixed;
            self.ticks += 1;
            steps += 1;
        }
        steps
    }

    /// The whole scene as the studio's cartridge format.
    pub fn to_json(&self) -> String {
        let mut out = String::with_capacity(512 + self.targets.len() * 96);
        out.push_str("{\"format\":\"avante.cartridge\",\"version\":1,\"fixed\":");
        push_f32(&mut out, self.fixed);
        out.push_str(",\"ticks\":");
        out.push_str(&self.ticks.to_string());
        out.push_str(",\"player\":[");
        push_vec3(&mut out, self.player);
        out.push_str("],\"driving\":");
        out.push_str(if self.driving { "true" } else { "false" });
        out.push_str(",\"roots\":[");
        for (index, root) in Root::all().iter().enumerate() {
            if index > 0 {
                out.push(',');
            }
            out.push('"');
            out.push_str(root.name());
            out.push('"');
        }
        out.push_str("],\"targets\":[");
        for (index, target) in self.targets.iter().enumerate() {
            if index > 0 {
                out.push(',');
            }
            out.push_str("{\"entity\":");
            out.push_str(&target.entity.index.to_string());
            out.push_str(",\"p\":[");
            push_vec3(&mut out, [target.x, target.y, target.z]);
            out.push_str("],\"r\":");
            push_f32(&mut out, target.r);
            out.push_str(",\"alive\":");
            out.push_str(if target.alive { "true" } else { "false" });
            out.push('}');
        }
        out.push_str("],\"boxes\":[");
        for (index, body) in self.boxes.iter().enumerate() {
            if index > 0 {
                out.push(',');
            }
            out.push_str("{\"entity\":");
            out.push_str(&body.entity.index.to_string());
            out.push_str(",\"min\":[");
            push_vec3(&mut out, body.min);
            out.push_str("],\"max\":[");
            push_vec3(&mut out, body.max);
            out.push_str("]}");
        }
        out.push_str("],\"counters\":{\"fired\":");
        out.push_str(&self.fired.to_string());
        out.push_str(",\"hits\":");
        out.push_str(&self.hits.to_string());
        out.push_str(",\"headshots\":");
        out.push_str(&self.headshots.to_string());
        out.push_str(",\"distance\":");
        push_f32(&mut out, self.distance);
        out.push_str("}}");
        out
    }
}

fn push_f32(out: &mut String, value: f32) {
    // Three decimals is what a transform needs and what a cartridge can diff.
    let rounded = (value * 1000.0).round() / 1000.0;
    out.push_str(&format!("{}", rounded));
}

fn push_vec3(out: &mut String, value: [f32; 3]) {
    push_f32(out, value[0]);
    out.push(',');
    push_f32(out, value[1]);
    out.push(',');
    push_f32(out, value[2]);
}
