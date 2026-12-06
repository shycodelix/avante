//! The world: one scene, one fixed timestep, two queries.
//!
//! `World` owns the scene tree (`Workspace`, `Lighting`, `Players`), the
//! component arrays, the walker and the car. It is a plain Rust struct so the
//! native tests can drive it without a browser and the wasm ABI can hand it
//! floats across the boundary.

pub mod broadphase;
pub mod ecs;
pub mod physics;
pub mod procgen;
pub mod vehicle;

#[cfg(target_arch = "wasm32")]
pub mod abi;

/// The typed boundary. Compiled only when the `bindings` feature is on, because
/// the raw module must stay free of imports so a browser can instantiate it
/// without glue.
#[cfg(all(target_arch = "wasm32", feature = "bindings"))]
pub mod bindings;

pub use broadphase::Grid;
pub use ecs::{Allocator, BoxBody, Entity, Rng, Target};
pub use physics::{ray_aabb, ray_sphere, step_body, Aabb, Ray, Sphere};
pub use procgen::{
    biome_at, biome_index, hash2, height_cm, index_props, landmarks, mix32, nearest_prop, plan_into,
    prop_aabb, scatter, sector_plan, Landmark, Prop, SectorHeader, SectorPlan, HEIGHT_CM, SECTOR_M,
};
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
/// Frame counters, kept in `Cell`s so a `&self` query can still record what it
/// did. The world is single-threaded by design — one frame loop owns it — and
/// this is what makes "is the broadphase actually paying?" answerable instead
/// of guessable.
#[derive(Clone, Debug, Default)]
pub struct Counters {
    pub queries: std::cell::Cell<u64>,
    pub candidates: std::cell::Cell<u64>,
    pub hits: std::cell::Cell<u64>,
}

/// A snapshot of [`Counters`] plus the scene's shape, taken by `World::stats`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Stats {
    pub queries: u64,
    pub candidates: u64,
    pub hits: u64,
    pub shapes: u32,
    pub cells: u32,
    pub broadphase: bool,
}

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
    /// The broadphase. Maintained on every spawn, move and respawn; consulted
    /// only once a scene is big enough for it to pay.
    pub grid: Grid,
    /// Scratch ids for a broadphase query, reused so a frame allocates nothing.
    pub candidates: Vec<u32>,
    /// Scratch colliders for a body step, reused for the same reason.
    pub walls: Vec<Aabb>,
    /// What this world has queried, counted rather than estimated.
    pub counters: Counters,
    /// Per-shape stamps for the interleaved ray walk. A generation number is
    /// cheaper than sorting a candidate list and lets the narrow phase run while
    /// the grid is still walking cells.
    pub visited: Vec<u32>,
    /// The stamp written into `visited` for the current walk.
    pub walk_generation: u32,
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
            grid: Grid::new(broadphase::DEFAULT_CELL),
            candidates: Vec::new(),
            walls: Vec::new(),
            counters: Counters::default(),
            visited: Vec::new(),
            walk_generation: 0,
        }
    }

    /// What the broadphase is doing: queries, candidate shapes handed to the
    /// narrow phase, hits, and how much of the scene is indexed.
    pub fn stats(&self) -> Stats {
        Stats {
            queries: self.counters.queries.get(),
            candidates: self.counters.candidates.get(),
            hits: self.counters.hits.get(),
            shapes: (self.targets.len() + self.boxes.len()) as u32,
            cells: self.grid.cells() as u32,
            broadphase: self.uses_broadphase(),
        }
    }

    pub fn spawn_target(&mut self, x: f32, y: f32, z: f32, r: f32) -> Entity {
        let entity = self.entities.spawn();
        let slot = self.targets.len();
        self.targets.push(Target { entity, x, y, z, r, alive: true });
        self.grid.insert(
            broadphase::pack(slot, false),
            [x - r, y - r, z - r],
            [x + r, y + r, z + r],
        );
        entity
    }

    pub fn spawn_box(&mut self, min: [f32; 3], max: [f32; 3]) -> Entity {
        let entity = self.entities.spawn();
        let slot = self.boxes.len();
        self.boxes.push(BoxBody { entity, min, max });
        self.grid.insert(broadphase::pack(slot, true), min, max);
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
        {
            let target = &mut self.targets[pick];
            target.x = self.rng.range(-6.0, 6.0);
            target.y = self.rng.range(1.1, 2.4);
            target.z = self.rng.range(-14.0, -5.0);
            target.alive = true;
        }
        // The target moved, so its cells moved with it.
        self.reindex_target(pick);
        self.targets.get(pick)
    }

    /// Move a target by entity index. Returns false for an unknown id.
    pub fn move_target(&mut self, index: u32, x: f32, y: f32, z: f32) -> bool {
        let Some(slot) = self
            .targets
            .iter()
            .position(|target| target.entity.index == index)
        else {
            return false;
        };
        {
            let target = &mut self.targets[slot];
            target.x = x;
            target.y = y;
            target.z = z;
            target.alive = true;
        }
        self.reindex_target(slot);
        true
    }

    fn reindex_target(&mut self, slot: usize) {
        let Some(target) = self.targets.get(slot) else {
            return;
        };
        let (x, y, z, r) = (target.x, target.y, target.z, target.r);
        self.grid.insert(
            broadphase::pack(slot, false),
            [x - r, y - r, z - r],
            [x + r, y + r, z + r],
        );
    }

    /// A scene small enough that walking it is cheaper than a tree lookup.
    pub fn uses_broadphase(&self) -> bool {
        self.targets.len() + self.boxes.len() >= 24
    }

    pub fn alive_targets(&self) -> usize {
        self.targets.iter().filter(|target| target.alive).count()
    }

    /// Nearest hit along a ray: boxes occlude targets, and a near miss is a miss.
    pub fn raycast(&self, ray: &Ray) -> Option<Hit> {
        let found = self.raycast_nearest(ray);
        self.counters.queries.set(self.counters.queries.get() + 1);
        if found.is_some() {
            self.counters.hits.set(self.counters.hits.get() + 1);
        }
        found
    }

    /// The body of [`World::raycast`], split out so the counters wrap it once.
    ///
    /// The walk and the narrow phase are interleaved here for the same reason
    /// the reusing path does it: a shared borrow used to collect every shape
    /// along the ray into a fresh `Vec`, sort it and dedup it before testing any
    /// of them, so a hundred-metre miss among ten thousand shapes cost about
    /// ten times what the identical query costs on the reusing path. Testing a
    /// shape twice is harmless — the nearest hit wins — so the duplicates a
    /// multi-cell shape produces are tolerated instead of paid for by every ray.
    fn raycast_nearest(&self, ray: &Ray) -> Option<Hit> {
        let mut best: Option<Hit> = None;
        if self.uses_broadphase() {
            let mut tested = 0u64;
            // Held locally for the walk: reaching through `self` per candidate
            // is a pointer chase the reusing path does not pay, and it showed
            // up as a 2x gap between two identical walks.
            let targets = &self.targets;
            let boxes = &self.boxes;
            self.grid.ray_walk(ray, |id, next| {
                let (slot, is_box) = broadphase::unpack(id);
                tested += 1;
                let found = if is_box {
                    boxes.get(slot).and_then(|body| hit_box(ray, body))
                } else {
                    targets.get(slot).and_then(|target| hit_target(ray, target))
                };
                if let Some(hit) = found {
                    if best.map(|existing| hit.t < existing.t).unwrap_or(true) {
                        best = Some(hit);
                    }
                }
                // A hit no farther than the next cell's entry makes every
                // remaining cell irrelevant.
                match best {
                    Some(hit) => hit.t > next,
                    None => true,
                }
            });
            self.counters.candidates.set(self.counters.candidates.get() + tested);
        } else {
            // A small scene pays for the walk instead of the grid, but the narrow
            // phase still ran, so the counter must say so or `stats()` would
            // imply a query that tested nothing.
            self.counters.candidates.set(
                self.counters.candidates.get() + (self.targets.len() + self.boxes.len()) as u64,
            );
            for slot in 0..self.targets.len() {
                self.test_target(ray, slot, &mut best);
            }
            for slot in 0..self.boxes.len() {
                self.test_box(ray, slot, &mut best);
            }
        }
        best
    }

    fn test_target(&self, ray: &Ray, slot: usize, best: &mut Option<Hit>) {
        let Some(target) = self.targets.get(slot) else {
            return;
        };
        if let Some(hit) = hit_target(ray, target) {
            if best.map(|existing| hit.t < existing.t).unwrap_or(true) {
                *best = Some(hit);
            }
        }
    }

    fn test_box(&self, ray: &Ray, slot: usize, best: &mut Option<Hit>) {
        let Some(body) = self.boxes.get(slot) else {
            return;
        };
        if let Some(hit) = hit_box(ray, body) {
            if best.map(|existing| hit.t < existing.t).unwrap_or(true) {
                *best = Some(hit);
            }
        }
    }

    /// The same nearest-hit rule as [`World::raycast`], but reusing the world's
    /// candidate buffer instead of allocating one per call. This is the path a
    /// per-frame camera arm or a line-of-sight check takes; `raycast` stays for
    /// callers holding only a shared borrow.
    pub fn raycast_mut(&mut self, ray: &Ray) -> Option<Hit> {
        if !self.uses_broadphase() {
            return self.raycast(ray);
        }
        let found = self.raycast_reusing(ray);
        self.counters.queries.set(self.counters.queries.get() + 1);
        if found.is_some() {
            self.counters.hits.set(self.counters.hits.get() + 1);
        }
        found
    }

    /// The reusing-buffer path, split out so [`World::raycast_mut`] counts once.
    ///
    /// The walk and the narrow phase are interleaved: once a hit is nearer than
    /// the next cell boundary, nothing later can beat it, so the ray stops there
    /// instead of gathering every collider along its whole length first. Shapes
    /// that span several cells are tested once thanks to the stamp buffer, which
    /// replaces the sort-and-dedup the shared-borrow path still needs.
    fn raycast_reusing(&mut self, ray: &Ray) -> Option<Hit> {
        self.walk_generation = self.walk_generation.wrapping_add(1);
        if self.walk_generation == 0 {
            for stamp in &mut self.visited {
                *stamp = 0;
            }
            self.walk_generation = 1;
        }
        let generation = self.walk_generation;
        let target_len = self.targets.len();
        if self.visited.len() < target_len + self.boxes.len() {
            self.visited.resize(target_len + self.boxes.len(), 0);
        }

        let targets = &self.targets;
        let boxes = &self.boxes;
        let visited = &mut self.visited;
        let counters = &self.counters;
        let mut best: Option<Hit> = None;
        let mut tested = 0u64;

        self.grid.ray_walk(ray, |id, next| {
            let (slot, is_box) = broadphase::unpack(id);
            // Targets and boxes have their own slot namespaces, so the stamp
            // buffer keeps them apart by offsetting the box half.
            let key = if is_box { target_len + slot } else { slot };
            let Some(stamp) = visited.get_mut(key) else {
                return true;
            };
            if *stamp == generation {
                return true;
            }
            *stamp = generation;
            tested += 1;

            let found = if is_box {
                boxes.get(slot).and_then(|body| hit_box(ray, body))
            } else {
                targets
                    .get(slot)
                    .filter(|target| target.alive)
                    .and_then(|target| hit_target(ray, target))
            };
            if let Some(hit) = found {
                if best.map(|existing| hit.t < existing.t).unwrap_or(true) {
                    best = Some(hit);
                }
            }
            // `true` continues the walk. A hit no farther than the next cell's
            // entry makes every remaining cell irrelevant.
            match best {
                Some(hit) => hit.t > next,
                None => true,
            }
        });
        counters.candidates.set(counters.candidates.get() + tested);
        best
    }

    /// Fire along a direction. Counts the shot, and the hit if there is one.
    pub fn fire(&mut self, dir: [f32; 3], max: f32, head_height: f32) -> Option<Hit> {
        self.fired += 1;
        let ray = Ray { origin: self.player, dir, max };
        let hit = self.raycast_mut(&ray);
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
        self.collect_walls();
        let mut position = self.player;
        let mut velocity = self.velocity;
        step_body(&mut position, &mut velocity, self.fixed, &self.walls, self.radius, ground);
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
        self.collect_walls();
        for wall in &self.walls {
            if let Some(out) = wall.push_out(self.player, self.radius) {
                self.player = out;
                self.car.speed *= 0.86;
            }
        }
    }

    /// Fill the reusable wall scratch with the colliders this body could reach.
    /// Small scenes keep the linear walk; a district asks the grid for the cells
    /// the step can touch, so the per-step allocation and the full walk are both
    /// gone.
    fn collect_walls(&mut self) {
        self.walls.clear();
        if !self.uses_broadphase() {
            for body in &self.boxes {
                self.walls.push(Aabb::new(body.min, body.max));
            }
            return;
        }

        let reach = self.radius
            + (self.velocity[0].abs() + self.velocity[1].abs() + self.velocity[2].abs()) * self.fixed
            + 1.0;
        let center = self.player;
        let min = [center[0] - reach, center[1] - reach, center[2] - reach];
        let max = [center[0] + reach, center[1] + reach, center[2] + reach];

        self.candidates.clear();
        self.grid.query_aabb(min, max, &mut self.candidates);
        self.candidates.sort_unstable_by_key(|id| broadphase::unpack(*id));
        self.candidates.dedup();

        for id in &self.candidates {
            let (slot, is_box) = broadphase::unpack(*id);
            if !is_box {
                continue;
            }
            if let Some(body) = self.boxes.get(slot) {
                self.walls.push(Aabb::new(body.min, body.max));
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

/// One sphere against one ray, as a hit. Keeping this free-standing is what
/// lets both the shared-borrow and the reusable-buffer raycast share one rule.
fn hit_target(ray: &Ray, target: &Target) -> Option<Hit> {
    if !target.alive {
        return None;
    }
    let sphere = Sphere { x: target.x, y: target.y, z: target.z, r: target.r };
    let t = ray_sphere(ray, &sphere)?;
    Some(Hit {
        entity: target.entity,
        t,
        point: [
            ray.origin[0] + ray.dir[0] * t,
            ray.origin[1] + ray.dir[1] * t,
            ray.origin[2] + ray.dir[2] * t,
        ],
        target: true,
    })
}

/// One box against one ray, as a hit.
fn hit_box(ray: &Ray, body: &BoxBody) -> Option<Hit> {
    let aabb = Aabb::new(body.min, body.max);
    let t = ray_aabb(ray, &aabb)?;
    Some(Hit {
        entity: body.entity,
        t,
        point: [
            ray.origin[0] + ray.dir[0] * t,
            ray.origin[1] + ray.dir[1] * t,
            ray.origin[2] + ray.dir[2] * t,
        ],
        target: false,
    })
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
