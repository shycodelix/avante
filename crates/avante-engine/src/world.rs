//! The entity/component world: sparse-set storage, typed handles, filtered
//! queries and a fixed-step `World::step` a browser frame can drive.
//!
//! This sits beside the legacy scene [`crate::World`] rather than replacing it.
//! The legacy type is one hard-coded player, a car and a list of targets — fine
//! for the arena, wrong for a city block with pedestrians, props, doors and six
//! kinds of vehicle. This module is the general one.
//!
//! Two rules make it replayable, and both are load-bearing rather than
//! decorative:
//!
//! * **No hash map is ever iterated.** Components live in a *sparse set*: a
//!   dense array of `(entity, value)` in the order they were inserted, and a
//!   sparse array from entity index to dense slot. Iteration walks the dense
//!   array, so the order is a pure function of the sequence of inserts and
//!   removes. Two clients that received the same commands walk the same order.
//! * **Nothing depends on wall-clock time.** [`World::advance`] turns a frame
//!   delta into whole 120 Hz steps and keeps the remainder, so a 60 Hz frame and
//!   a 240 Hz frame produce identical state for identical input.
//!
//! Handles carry a generation, so a component handle from a despawned entity is
//! inert rather than reading whoever reused the slot.

use std::any::Any;
use std::marker::PhantomData;

use crate::ecs::{Allocator, Entity};

/// The simulation rate. One step is one tick of everything below.
pub const STEP: f32 = 1.0 / 120.0;

/// Most steps one [`World::advance`] call will run, so a tab that was asleep for
/// ten seconds resumes instead of simulating ten seconds inside one frame.
pub const MAX_SUBSTEPS: u32 = 8;

/// A running 64-bit hash. Deliberately simple and fully specified: the same
/// bytes give the same number on every target, which is what a determinism
/// assertion needs.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Digest(pub u64);

impl Default for Digest {
    fn default() -> Self {
        Digest(0xcbf2_9ce4_8422_2325)
    }
}

impl Digest {
    pub fn write_u32(&mut self, value: u32) {
        for byte in value.to_le_bytes() {
            self.0 ^= byte as u64;
            self.0 = self.0.wrapping_mul(0x0000_0100_0000_01b3);
        }
    }

    pub fn write_u64(&mut self, value: u64) {
        self.write_u32(value as u32);
        self.write_u32((value >> 32) as u32);
    }

    /// Floats are hashed by bit pattern, not by value: `0.1 + 0.2` and a literal
    /// `0.3` are different numbers and a determinism proof must see that.
    pub fn write_f32(&mut self, value: f32) {
        self.write_u32(value.to_bits());
    }

    pub fn write_f32s(&mut self, values: &[f32]) {
        for value in values {
            self.write_f32(*value);
        }
    }

    pub fn write_i32(&mut self, value: i32) {
        self.write_u32(value as u32);
    }

    pub fn finish(self) -> u64 {
        self.0
    }
}

/// A component: anything a system stores per entity, hashable for the state
/// digest. `digest` is explicit rather than derived from `Any` because a state
/// hash has to say which fields matter — padding and caches do not.
pub trait Component: 'static {
    fn digest(&self, hash: &mut Digest);
}

/// A typed component handle, handed out by [`World::register`]. It is a token,
/// not a pointer: the world keeps the storage, and a handle from another world
/// simply finds nothing.
pub struct Comp<T> {
    id: usize,
    _marker: PhantomData<fn() -> T>,
}

impl<T> Comp<T> {
    pub fn id(&self) -> usize {
        self.id
    }
}

impl<T> Clone for Comp<T> {
    fn clone(&self) -> Self {
        *self
    }
}

impl<T> Copy for Comp<T> {}

impl<T> std::fmt::Debug for Comp<T> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_tuple("Comp").field(&self.id).finish()
    }
}

/// One component type's storage. Dense order is insertion order; removals swap
/// the last element into the hole, which keeps the array compact and keeps the
/// order reproducible.
#[derive(Debug)]
pub struct SparseSet<T> {
    dense: Vec<(Entity, T)>,
    /// Entity index → dense slot + 1. Zero means "no component".
    sparse: Vec<u32>,
}

impl<T> Default for SparseSet<T> {
    fn default() -> Self {
        SparseSet::new()
    }
}

impl<T> SparseSet<T> {
    pub fn new() -> Self {
        SparseSet { dense: Vec::new(), sparse: Vec::new() }
    }

    pub fn len(&self) -> usize {
        self.dense.len()
    }

    pub fn is_empty(&self) -> bool {
        self.dense.is_empty()
    }

    /// Insert or replace. Returns the value it displaced, if any.
    pub fn insert(&mut self, entity: Entity, value: T) -> Option<T> {
        let index = entity.index as usize;
        if index < self.sparse.len() {
            let slot = self.sparse[index];
            if slot != 0 {
                let slot = slot as usize - 1;
                // The slot may hold a *different* generation that reused the
                // index; that is a replace, not a hit.
                if self.dense[slot].0.index == entity.index {
                    self.dense[slot].0 = entity;
                    return Some(std::mem::replace(&mut self.dense[slot].1, value));
                }
            }
        } else {
            self.sparse.resize(index + 1, 0);
        }
        self.dense.push((entity, value));
        self.sparse[index] = self.dense.len() as u32;
        None
    }

    /// The value for exactly this entity, generation included.
    pub fn get(&self, entity: Entity) -> Option<&T> {
        self.slot_of(entity).map(|slot| &self.dense[slot].1)
    }

    pub fn get_mut(&mut self, entity: Entity) -> Option<&mut T> {
        match self.slot_of(entity) {
            Some(slot) => Some(&mut self.dense[slot].1),
            None => None,
        }
    }

    pub fn contains(&self, entity: Entity) -> bool {
        self.slot_of(entity).is_some()
    }

    pub fn remove(&mut self, entity: Entity) -> Option<T> {
        let slot = self.slot_of(entity)?;
        self.sparse[entity.index as usize] = 0;
        let (_, value) = self.dense.swap_remove(slot);
        // The element that moved into `slot` needs its pointer fixed.
        if let Some(moved) = self.dense.get(slot) {
            let moved_index = moved.0.index as usize;
            if moved_index < self.sparse.len() {
                self.sparse[moved_index] = slot as u32 + 1;
            }
        }
        Some(value)
    }

    /// Dense order. This is the only iteration order the engine has.
    pub fn iter(&self) -> impl Iterator<Item = (Entity, &T)> {
        self.dense.iter().map(|(entity, value)| (*entity, value))
    }

    pub fn entities(&self) -> impl Iterator<Item = Entity> + '_ {
        self.dense.iter().map(|(entity, _)| *entity)
    }

    fn slot_of(&self, entity: Entity) -> Option<usize> {
        let slot = *self.sparse.get(entity.index as usize)?;
        if slot == 0 {
            return None;
        }
        let slot = slot as usize - 1;
        // Generation is checked here and nowhere else.
        if self.dense.get(slot)?.0 == entity {
            Some(slot)
        } else {
            None
        }
    }
}

/// Type-erased set operations the world needs without knowing `T`.
trait ErasedSet: Any {
    fn remove_entity(&mut self, entity: Entity);
    fn digest(&self, hash: &mut Digest);
    fn as_any(&self) -> &dyn Any;
    fn as_any_mut(&mut self) -> &mut dyn Any;
}

impl<T: Component> ErasedSet for SparseSet<T> {
    fn remove_entity(&mut self, entity: Entity) {
        self.remove(entity);
    }

    fn digest(&self, hash: &mut Digest) {
        // Length first, so two sets that merely trade order are still caught.
        hash.write_u32(self.len() as u32);
        for (entity, value) in self.iter() {
            hash.write_u32(entity.index);
            hash.write_u32(entity.generation);
            value.digest(hash);
        }
    }

    fn as_any(&self) -> &dyn Any {
        self
    }

    fn as_any_mut(&mut self) -> &mut dyn Any {
        self
    }
}

/// A system: the world plus the step it is being run for. Registered closures
/// run in registration order, which is the second half of determinism.
type System = Box<dyn FnMut(&mut World, f32)>;

pub struct World {
    entities: Allocator,
    /// Live entities in spawn order. The allocator owns generations; this is the
    /// list a system walks when it needs "every entity", not just "every entity
    /// with component X".
    alive: Vec<Entity>,
    sets: Vec<Box<dyn ErasedSet>>,
    kinds: Vec<&'static str>,
    types: Vec<std::any::TypeId>,
    systems: Vec<System>,
    /// Whole steps since construction.
    pub ticks: u64,
    /// Time handed to `advance` that did not fill a whole step yet.
    pub remainder: f32,
}

impl Default for World {
    fn default() -> Self {
        World::new()
    }
}

impl World {
    pub fn new() -> Self {
        World {
            entities: Allocator::new(),
            alive: Vec::new(),
            sets: Vec::new(),
            kinds: Vec::new(),
            types: Vec::new(),
            systems: Vec::new(),
            ticks: 0,
            remainder: 0.0,
        }
    }

    /// Register a component type. Idempotent: a second call returns the handle
    /// that is already there rather than a second storage.
    pub fn register<T: Component>(&mut self) -> Comp<T> {
        let type_id = std::any::TypeId::of::<T>();
        if let Some(id) = self.types.iter().position(|known| *known == type_id) {
            return Comp { id, _marker: PhantomData };
        }
        let id = self.sets.len();
        self.sets.push(Box::new(SparseSet::<T>::new()));
        self.types.push(type_id);
        self.kinds.push(std::any::type_name::<T>());
        Comp { id, _marker: PhantomData }
    }

    /// A component type that was registered before; `None` if it never was.
    pub fn comp<T: Component>(&self) -> Option<Comp<T>> {
        let type_id = std::any::TypeId::of::<T>();
        self.types.iter().position(|known| *known == type_id).map(|id| Comp { id, _marker: PhantomData })
    }

    pub fn spawn(&mut self) -> Entity {
        let entity = self.entities.spawn();
        self.alive.push(entity);
        entity
    }

    /// Despawn and strip the entity from every component set. Removing from all
    /// sets is what stops a recycled index inheriting the old entity's health.
    pub fn despawn(&mut self, entity: Entity) {
        if !self.entities.is_alive(entity) {
            return;
        }
        self.entities.despawn(entity);
        self.alive.retain(|live| *live != entity);
        for set in &mut self.sets {
            set.remove_entity(entity);
        }
    }

    pub fn is_alive(&self, entity: Entity) -> bool {
        self.entities.is_alive(entity)
    }

    pub fn entities(&self) -> &[Entity] {
        &self.alive
    }

    pub fn len(&self) -> usize {
        self.alive.len()
    }

    pub fn is_empty(&self) -> bool {
        self.alive.is_empty()
    }

    pub fn insert<T: Component>(&mut self, comp: Comp<T>, entity: Entity, value: T) {
        if !self.entities.is_alive(entity) {
            return;
        }
        self.set_mut(comp).insert(entity, value);
    }

    pub fn remove<T: Component>(&mut self, comp: Comp<T>, entity: Entity) -> Option<T> {
        self.set_mut(comp).remove(entity)
    }

    pub fn get<T: Component>(&self, comp: Comp<T>, entity: Entity) -> Option<&T> {
        self.set(comp).get(entity)
    }

    pub fn get_mut<T: Component>(&mut self, comp: Comp<T>, entity: Entity) -> Option<&mut T> {
        self.set_mut(comp).get_mut(entity)
    }

    pub fn contains<T: Component>(&self, comp: Comp<T>, entity: Entity) -> bool {
        self.set(comp).contains(entity)
    }

    pub fn count<T: Component>(&self, comp: Comp<T>) -> usize {
        self.set(comp).len()
    }

    /// Every entity with `T`, in dense order.
    pub fn query<T: Component>(&self, comp: Comp<T>) -> impl Iterator<Item = (Entity, &T)> {
        self.set(comp).iter()
    }

    /// The same, minus entities the caller has already decided against. Filters
    /// exist so a system does not have to collect a list first and sort it.
    pub fn query_filtered<'a, T: Component>(
        &'a self,
        comp: Comp<T>,
        filter: impl Fn(Entity) -> bool + 'a,
    ) -> impl Iterator<Item = (Entity, &'a T)> + 'a {
        self.set(comp).iter().filter(move |(entity, _)| filter(*entity))
    }

    /// Mutation over a filtered query. The values are collected through the
    /// dense order, then written back, so a system can read one component and
    /// write another without borrowing the same storage twice.
    pub fn each_mut<T: Component>(&mut self, comp: Comp<T>, mut apply: impl FnMut(Entity, &mut T)) {
        let entities: Vec<Entity> = self.set(comp).entities().collect();
        for entity in entities {
            if let Some(value) = self.set_mut(comp).get_mut(entity) {
                apply(entity, value);
            }
        }
    }

    /// Inner join of two component sets, walked from the smaller one so a query
    /// over 10 000 footprints and 40 cars does 40 lookups, not 10 000.
    pub fn query2<A: Component, B: Component>(
        &self,
        a: Comp<A>,
        b: Comp<B>,
    ) -> Vec<(Entity, &A, &B)> {
        let first = self.set(a);
        let second = self.set(b);
        let mut out = Vec::new();
        if first.len() <= second.len() {
            for (entity, left) in first.iter() {
                if let Some(right) = second.get(entity) {
                    out.push((entity, left, right));
                }
            }
        } else {
            for (entity, right) in second.iter() {
                if let Some(left) = first.get(entity) {
                    out.push((entity, left, right));
                }
            }
        }
        out
    }

    /// Register a system. Systems see `&mut World`, so a system may spawn,
    /// despawn and insert; it may not hold a reference across steps.
    pub fn add_system(&mut self, system: impl FnMut(&mut World, f32) + 'static) {
        self.systems.push(Box::new(system));
    }

    pub fn system_count(&self) -> usize {
        self.systems.len()
    }

    /// One step at [`STEP`]. Systems run in registration order.
    pub fn step(&mut self) {
        let mut systems = std::mem::take(&mut self.systems);
        for system in systems.iter_mut() {
            system(self, STEP);
        }
        self.systems = systems;
        self.ticks += 1;
    }

    /// A frame's worth of time in whole steps. Returns how many ran. A frame
    /// delta larger than [`MAX_SUBSTEPS`] steps is dropped rather than queued:
    /// a stall must not become a fast-forward.
    pub fn advance(&mut self, frame_dt: f32) -> u32 {
        if !(frame_dt > 0.0) {
            return 0;
        }
        self.remainder += frame_dt.min(MAX_SUBSTEPS as f32 * STEP);
        let mut steps = 0;
        while self.remainder >= STEP && steps < MAX_SUBSTEPS {
            self.step();
            self.remainder -= STEP;
            steps += 1;
        }
        if steps == MAX_SUBSTEPS {
            self.remainder = 0.0;
        }
        steps
    }

    /// The replay proof: everything that can influence a later step, hashed.
    /// Entity counts and component values in their deterministic order, then the
    /// clock.
    pub fn state_hash(&self) -> u64 {
        let mut hash = Digest::default();
        hash.write_u64(self.ticks);
        hash.write_f32(self.remainder);
        hash.write_u32(self.alive.len() as u32);
        for entity in &self.alive {
            hash.write_u32(entity.index);
            hash.write_u32(entity.generation);
        }
        for (id, set) in self.sets.iter().enumerate() {
            hash.write_u32(id as u32);
            set.digest(&mut hash);
        }
        hash.finish()
    }

    /// Types that are registered, in registration order. Diagnostics only.
    pub fn components(&self) -> impl Iterator<Item = &'static str> + '_ {
        self.kinds.iter().copied()
    }

    fn set<T: Component>(&self, comp: Comp<T>) -> &SparseSet<T> {
        self.sets
            .get(comp.id)
            .and_then(|set| set.as_any().downcast_ref::<SparseSet<T>>())
            .expect("component handle used with a world that never registered it")
    }

    fn set_mut<T: Component>(&mut self, comp: Comp<T>) -> &mut SparseSet<T> {
        self.sets
            .get_mut(comp.id)
            .and_then(|set| set.as_any_mut().downcast_mut::<SparseSet<T>>())
            .expect("component handle used with a world that never registered it")
    }
}

/// A position. Present on everything that moves; the simulation never assumes
/// a component's absence means "leave it alone".
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Position {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

impl Position {
    pub fn new(x: f32, y: f32, z: f32) -> Self {
        Position { x, y, z }
    }
}

impl Component for Position {
    fn digest(&self, hash: &mut Digest) {
        hash.write_f32(self.x);
        hash.write_f32(self.y);
        hash.write_f32(self.z);
    }
}

/// Velocity in metres per second.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Velocity {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

impl Component for Velocity {
    fn digest(&self, hash: &mut Digest) {
        hash.write_f32(self.x);
        hash.write_f32(self.y);
        hash.write_f32(self.z);
    }
}

/// A tag with no data: a pedestrian, a prop, a building. Tags are how a query
/// says "only these" without a boolean field inside a fatter component.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Marker;

impl Component for Marker {
    fn digest(&self, hash: &mut Digest) {
        hash.write_u32(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Clone, Copy, Debug, PartialEq)]
    struct Health(f32);

    impl Component for Health {
        fn digest(&self, hash: &mut Digest) {
            hash.write_f32(self.0);
        }
    }

    fn world_with_health() -> (World, Comp<Health>) {
        let mut world = World::new();
        let health = world.register::<Health>();
        (world, health)
    }

    #[test]
    fn a_sparse_set_forgets_a_stale_generation() {
        let (mut world, health) = world_with_health();
        let first = world.spawn();
        world.insert(health, first, Health(100.0));
        world.despawn(first);
        let second = world.spawn();
        world.insert(health, second, Health(40.0));
        // The reused index belongs to `second` only.
        assert!(world.get(health, first).is_none());
        assert_eq!(world.get(health, second), Some(&Health(40.0)));
        assert!(!world.contains(health, first));
    }

    #[test]
    fn despawn_strips_every_component_set() {
        let mut world = World::new();
        let health = world.register::<Health>();
        let position = world.register::<Position>();
        let entity = world.spawn();
        world.insert(health, entity, Health(1.0));
        world.insert(position, entity, Position::new(1.0, 2.0, 3.0));
        world.despawn(entity);
        assert!(world.query(health).next().is_none());
        assert!(world.query(position).next().is_none());
        // A recycled entity starts empty.
        let recycled = world.spawn();
        assert!(world.get(health, recycled).is_none());
        assert_eq!(world.len(), 1);
    }

    #[test]
    fn iteration_order_is_the_insertion_and_removal_sequence() {
        // Two worlds receiving the same operations must walk identically, and a
        // third receiving a different order must not — otherwise this test
        // would pass on an implementation that sorted everything.
        let run = |order: &[usize]| {
            let (mut world, health) = world_with_health();
            let mut entities = Vec::new();
            for id in 0..6 {
                let entity = world.spawn();
                world.insert(health, entity, Health(id as f32));
                entities.push(entity);
            }
            for id in order {
                world.remove(health, entities[*id]);
            }
            world
                .query(health)
                .map(|(_, value)| value.0 as u32)
                .collect::<Vec<u32>>()
        };
        assert_eq!(run(&[0, 3]), run(&[0, 3]));
        // Removal order is visible: the swap-remove that fills the hole puts the
        // last element where the first removal was, so the surviving order
        // differs. A hash-map implementation would pass both and prove nothing.
        assert_eq!(run(&[0, 3]), vec![5, 1, 2, 4]);
        assert_eq!(run(&[3, 0]), vec![4, 1, 2, 5]);
        assert_ne!(run(&[0, 3]), run(&[3, 0]));
    }

    #[test]
    fn a_two_set_query_walks_only_the_join() {
        let mut world = World::new();
        let health = world.register::<Health>();
        let position = world.register::<Position>();
        let mut with_both = 0;
        for id in 0..5 {
            let entity = world.spawn();
            world.insert(position, entity, Position::new(id as f32, 0.0, 0.0));
            if id % 2 == 0 {
                world.insert(health, entity, Health(id as f32));
                with_both += 1;
            }
        }
        let joined = world.query2(health, position);
        assert_eq!(joined.len(), with_both);
        for (entity, health, position) in &joined {
            assert_eq!(health.0, position.x);
            assert!(world.is_alive(*entity));
        }
        // Filtered queries keep dense order.
        let filtered: Vec<u32> = world
            .query_filtered(health, |entity| entity.index % 4 == 0)
            .map(|(_, value)| value.0 as u32)
            .collect();
        assert_eq!(filtered, vec![0, 4]);
    }

    #[test]
    fn a_frame_delta_becomes_whole_steps_at_a_hundred_and_twenty_hertz() {
        let mut world = World::new();
        // 60 Hz frames: two steps each, exactly.
        assert_eq!(world.advance(1.0 / 60.0), 2);
        assert_eq!(world.ticks, 2);
        assert!(world.remainder.abs() < 1e-6);
        // 30 Hz: four steps.
        assert_eq!(world.advance(1.0 / 30.0), 4);
        // A partial frame runs nothing and keeps the remainder for later.
        let before = world.ticks;
        assert_eq!(world.advance(STEP * 0.5), 0);
        assert_eq!(world.ticks, before);
        assert_eq!(world.advance(STEP * 0.5), 1);
        // A long stall is clamped instead of fast-forwarding.
        assert!(world.advance(10.0) <= MAX_SUBSTEPS);
        assert_eq!(world.advance(-1.0), 0);
    }

    #[test]
    fn seven_step_proves_the_same_inputs_replay_to_the_same_hash() {
        // A world where input arrives as step-shaped calls, which is how a
        // browser frame drives it: no wall-clock time reaches the systems.
        fn build() -> (World, Comp<Position>, Comp<Velocity>) {
            let mut world = World::new();
            let position = world.register::<Position>();
            let velocity = world.register::<Velocity>();
            world.add_system(move |world: &mut World, dt: f32| {
                // Copy the velocities out first: a system reads one set and
                // writes another, which the world cannot lend at once.
                let speeds: Vec<(Entity, Velocity)> =
                    world.query(velocity).map(|(entity, vel)| (entity, *vel)).collect();
                // Integrate, then bounce off an invisible wall at x = 12.
                world.each_mut(position, |entity, pos| {
                    if let Some((_, vel)) = speeds.iter().find(|(id, _)| *id == entity) {
                        pos.x += vel.x * dt;
                        pos.z += vel.z * dt;
                        if pos.x > 12.0 {
                            pos.x = 12.0;
                        }
                    }
                });
                world.each_mut(velocity, |_, vel| {
                    vel.z -= 9.81 * dt;
                });
            });
            (world, position, velocity)
        }

        let run = || {
            let (mut world, position, velocity) = build();
            let mut offsets = Vec::new();
            for id in 0..32u32 {
                let entity = world.spawn();
                // A cheaper stand-in for a seeded scatter, so the *input* is
                // reproducible without pulling in the RNG.
                let f = id as f32;
                offsets.push((position, entity));
                world.insert(position, entity, Position::new(f * 0.5, 0.0, f * -0.25));
                world.insert(velocity, entity, Velocity { x: 3.0 + f * 0.01, y: 0.0, z: 2.5 });
            }
            for _frame in 0..90 {
                world.advance(1.0 / 60.0);
            }
            world.state_hash()
        };

        assert_eq!(run(), run());
        // And the hash is not a constant: different entity state must differ.
        let (mut world, position, _) = build();
        let entity = world.spawn();
        world.insert(position, entity, Position::new(1.0, 0.0, 2.0));
        let before = world.state_hash();
        world.insert(position, entity, Position::new(1.0, 0.0, 2.001));
        assert_ne!(before, world.state_hash());
    }

    #[test]
    fn registering_twice_returns_the_same_storage() {
        let mut world = World::new();
        let first = world.register::<Health>();
        let second = world.register::<Health>();
        assert_eq!(first.id(), second.id());
        assert_eq!(world.components().count(), 1);
        let entity = world.spawn();
        world.insert(first, entity, Health(9.0));
        assert_eq!(world.get(second, entity), Some(&Health(9.0)));
    }

    #[test]
    fn a_component_on_a_dead_entity_is_refused() {
        let (mut world, health) = world_with_health();
        let entity = world.spawn();
        world.despawn(entity);
        world.insert(health, entity, Health(1.0));
        assert!(world.get(health, entity).is_none());
        assert_eq!(world.count(health), 0);
    }
}
