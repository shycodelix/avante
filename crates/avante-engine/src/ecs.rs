//! Entities, generations and the two component arrays the engine keeps hot.
//!
//! This is deliberately not a general-purpose ECS with archetypes and queries.
//! It is the shape the games need: handles that survive a despawn, and flat
//! vectors of spheres and boxes that a loop can walk without indirection.

/// A handle. The generation is what makes a stale handle harmless: an entity id
/// reused from the free list is a different entity, and the old handle says so.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Entity {
    pub index: u32,
    pub generation: u32,
}

#[derive(Clone, Debug, Default)]
pub struct Allocator {
    generations: Vec<u32>,
    free: Vec<u32>,
}

impl Allocator {
    pub fn new() -> Self {
        Allocator::default()
    }

    pub fn spawn(&mut self) -> Entity {
        if let Some(index) = self.free.pop() {
            let generation = self.generations[index as usize];
            return Entity { index, generation };
        }
        let index = self.generations.len() as u32;
        self.generations.push(0);
        Entity { index, generation: 0 }
    }

    pub fn despawn(&mut self, entity: Entity) {
        if let Some(slot) = self.generations.get(entity.index as usize) {
            if *slot == entity.generation {
                self.free.push(entity.index);
                self.generations[entity.index as usize] += 1;
            }
        }
    }

    pub fn is_alive(&self, entity: Entity) -> bool {
        self.generations
            .get(entity.index as usize)
            .map(|generation| *generation == entity.generation)
            .unwrap_or(false)
    }

    pub fn len(&self) -> usize {
        self.generations.len()
    }

    pub fn is_empty(&self) -> bool {
        self.generations.is_empty()
    }
}

/// A simulated sphere: a target, a pickup, a bot's centre of mass.
#[derive(Clone, Copy, Debug)]
pub struct Target {
    pub entity: Entity,
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub r: f32,
    pub alive: bool,
}

/// A static box: a wall, a lane barricade, a floor slab.
#[derive(Clone, Copy, Debug)]
pub struct BoxBody {
    pub entity: Entity,
    pub min: [f32; 3],
    pub max: [f32; 3],
}

/// xorshift64*, because a deterministic scatter does not need a crate.
#[derive(Clone, Copy, Debug)]
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Self {
        Rng(if seed == 0 { 0x9e37_79b9_7f4a_7c15 } else { seed })
    }

    pub fn next_u64(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        self.0 = x;
        x.wrapping_mul(0x2545_f491_4f6c_dd1d)
    }

    /// 0..1
    pub fn unit(&mut self) -> f32 {
        (self.next_u64() >> 40) as f32 / 16_777_216.0
    }

    pub fn range(&mut self, lo: f32, hi: f32) -> f32 {
        lo + (hi - lo) * self.unit()
    }
}
