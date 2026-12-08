//! Sector streaming: deterministic placement of buildings, props and vehicles
//! from `(worldSeed, sectorX, sectorZ, slotIndex)`, and a ring loader that says
//! what to instantiate and what to recycle as the player moves.
//!
//! Determinism is the whole point. A player who walks out of a block and comes
//! back must find the same buildings in the same places, and two clients looking
//! at the same corner must agree without talking to each other. So placement is
//! a pure function of the four numbers in the signature — no counter, no
//! allocation order, no hash map.
//!
//! The loader owns the ring: the sectors within `radius` of the centre. Moving
//! one sector forward recycles one column and instantiates one, and the
//! `recycled_instances` counter is the number the site's `check:crowd` gate reads
//! to prove instances are being reused rather than leaked.

use crate::world::Digest;

/// Side of one sector in metres. A block and a road, roughly.
pub const STREAM_SECTOR_M: f32 = 64.0;

/// How many streamed instances a sector can hold, split between kinds.
pub const SLOTS_PER_SECTOR: u32 = 12;

/// What a slot holds. The kind is part of the placement's identity, so the same
/// slot index cannot produce a vehicle for one seed and a building for another.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SlotKind {
    Building,
    Prop,
    Vehicle,
}

impl SlotKind {
    pub fn all() -> [SlotKind; 3] {
        [SlotKind::Building, SlotKind::Prop, SlotKind::Vehicle]
    }

    pub fn name(self) -> &'static str {
        match self {
            SlotKind::Building => "building",
            SlotKind::Prop => "prop",
            SlotKind::Vehicle => "vehicle",
        }
    }
}

/// A sector coordinate. Integer, so arithmetic never drifts.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct SectorCoord {
    pub x: i32,
    pub z: i32,
}

impl SectorCoord {
    pub fn new(x: i32, z: i32) -> Self {
        SectorCoord { x, z }
    }

    /// The sector a world position falls in. `floor`, not `trunc`: the sector
    /// left of the origin is -1, not 0.
    pub fn of(position: [f32; 3]) -> Self {
        SectorCoord {
            x: (position[0] / STREAM_SECTOR_M).floor() as i32,
            z: (position[2] / STREAM_SECTOR_M).floor() as i32,
        }
    }

    pub fn center(self) -> [f32; 2] {
        [
            (self.x as f32 + 0.5) * STREAM_SECTOR_M,
            (self.z as f32 + 0.5) * STREAM_SECTOR_M,
        ]
    }

    /// Chebyshev distance in sectors, which is the ring's distance.
    pub fn distance(self, other: SectorCoord) -> i32 {
        (self.x - other.x).abs().max((self.z - other.z).abs())
    }
}

/// Where one streamed thing goes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Placement {
    pub kind: SlotKind,
    pub sector: SectorCoord,
    pub slot: u32,
    /// World position. Y is the ground height for the kind: building and prop
    /// sit on zero, a vehicle on the road.
    pub position: [f32; 3],
    /// Yaw in radians.
    pub yaw: f32,
    /// Uniform scale, so one mesh serves a corner shop and a tower.
    pub scale: f32,
    /// Which mesh variant a renderer picks.
    pub variant: u8,
}

/// A pure 64-bit mix of the four placement inputs. Written out rather than
/// borrowed from a crate so the numbers are frozen: a client on an older engine
/// must place the same building.
pub fn placement_hash(world_seed: u64, sector_x: i32, sector_z: i32, slot: u32) -> u64 {
    let mut hash = Digest::default();
    hash.write_u64(world_seed);
    hash.write_i32(sector_x);
    hash.write_i32(sector_z);
    hash.write_u32(slot);
    // A final avalanche so neighbouring slots do not differ in one bit.
    let mut value = hash.finish();
    value ^= value >> 33;
    value = value.wrapping_mul(0xff51_afd7_ed55_8ccd);
    value ^= value >> 33;
    value = value.wrapping_mul(0xc4ce_b9fe_1a85_ec53);
    value ^ (value >> 33)
}

fn unit(hash: u64, shift: u32) -> f32 {
    ((hash >> shift) & 0xffff) as f32 / 65_535.0
}

/// Deterministic placement of one slot. The only inputs are the four numbers, so
/// this is the replay function as well as the spawn function.
pub fn place(world_seed: u64, sector: SectorCoord, slot: u32, kind: SlotKind) -> Placement {
    let hash = placement_hash(world_seed, sector.x, sector.z, slot);
    let center = sector.center();
    // Slots are spread over the sector but kept off the edges, so a building
    // never straddles two sectors (a straddling mesh would be streamed twice).
    let inset = STREAM_SECTOR_M * 0.16;
    let x = center[0] + (unit(hash, 0) * 2.0 - 1.0) * (STREAM_SECTOR_M * 0.5 - inset);
    let z = center[1] + (unit(hash, 16) * 2.0 - 1.0) * (STREAM_SECTOR_M * 0.5 - inset);
    let yaw = unit(hash, 32) * std::f32::consts::TAU;
    let (scale, variant, y) = match kind {
        SlotKind::Building => (0.7 + unit(hash, 48) * 1.6, (hash >> 8) as u8 % 4, 0.0),
        SlotKind::Prop => (0.6 + unit(hash, 48) * 0.8, (hash >> 8) as u8 % 6, 0.0),
        SlotKind::Vehicle => (0.9 + unit(hash, 48) * 0.2, (hash >> 8) as u8 % 5, 0.02),
    };
    Placement {
        kind,
        sector,
        slot,
        position: [x, y, z],
        yaw,
        scale,
        variant,
    }
}

/// Which kind a slot holds. Three of twelve slots are vehicles, four are props,
/// the rest buildings, which is the density a city block reads as.
pub fn slot_kind(slot: u32) -> SlotKind {
    match slot % SLOTS_PER_SECTOR {
        0..=2 => SlotKind::Vehicle,
        3..=6 => SlotKind::Prop,
        _ => SlotKind::Building,
    }
}

/// The identity of one streamed instance: where and which slot.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct InstanceId {
    pub sector: SectorCoord,
    pub slot: u32,
}

/// What one `update` call asks the host to do.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct StreamPlan {
    /// New instances to create, in a stable order.
    pub instantiate: Vec<Placement>,
    /// Instances the host may return to its pool.
    pub recycle: Vec<InstanceId>,
    /// Sectors inside the ring after this update.
    pub sectors: usize,
    /// Instances live after this update.
    pub live: usize,
    /// Running total of instances this loader has recycled. A host that pools
    /// should see this grow as the player moves and stay put while they stand
    /// still.
    pub recycled_instances: u64,
}

impl StreamPlan {
    pub fn is_empty(&self) -> bool {
        self.instantiate.is_empty() && self.recycle.is_empty()
    }
}

/// The ring loader. It does not create meshes; it says what to create and what
/// to release, which is all a renderer or a worker needs from it.
#[derive(Clone, Debug)]
pub struct RingLoader {
    pub world_seed: u64,
    /// Ring radius in sectors. 1 is a 3x3 block, 2 is 5x5.
    pub radius: i32,
    pub slots_per_sector: u32,
    loaded: Vec<InstanceId>,
    pub recycled_instances: u64,
    pub center: SectorCoord,
}

impl RingLoader {
    pub fn new(world_seed: u64, radius: i32) -> Self {
        RingLoader {
            world_seed,
            radius: radius.max(0),
            slots_per_sector: SLOTS_PER_SECTOR,
            loaded: Vec::new(),
            recycled_instances: 0,
            center: SectorCoord::default(),
        }
    }

    /// Everything currently live, in load order.
    pub fn loaded(&self) -> &[InstanceId] {
        &self.loaded
    }

    pub fn live(&self) -> usize {
        self.loaded.len()
    }

    /// The sectors a ring at `center` covers, in a stable row-major order.
    pub fn ring(&self, center: SectorCoord) -> Vec<SectorCoord> {
        let mut out = Vec::new();
        for dz in -self.radius..=self.radius {
            for dx in -self.radius..=self.radius {
                out.push(SectorCoord::new(center.x + dx, center.z + dz));
            }
        }
        out
    }

    /// Move the ring to `center` and report the change. Calling it twice with the
    /// same centre produces an empty plan the second time — a loader that
    /// re-instantiated on every frame would be a leak, not a stream.
    pub fn update(&mut self, center: SectorCoord) -> StreamPlan {
        let ring = self.ring(center);
        let wanted_sectors: Vec<SectorCoord> = ring
            .iter()
            .copied()
            .filter(|sector| sector.distance(center) <= self.radius)
            .collect();

        let mut recycle = Vec::new();
        self.loaded.retain(|instance| {
            let keep = instance.sector.distance(center) <= self.radius;
            if !keep {
                recycle.push(*instance);
            }
            keep
        });
        // Sorted so a host pooling by kind gets a stable release order.
        recycle.sort();

        let mut instantiate = Vec::new();
        for sector in &wanted_sectors {
            for slot in 0..self.slots_per_sector {
                let id = InstanceId { sector: *sector, slot };
                if self.loaded.contains(&id) {
                    continue;
                }
                instantiate.push(place(self.world_seed, *sector, slot, slot_kind(slot)));
                self.loaded.push(id);
            }
        }

        self.recycled_instances += recycle.len() as u64;
        self.center = center;
        StreamPlan {
            instantiate,
            recycle,
            sectors: wanted_sectors.len(),
            live: self.loaded.len(),
            recycled_instances: self.recycled_instances,
        }
    }

    /// Recycle everything, for a teardown or a return to the menu.
    pub fn unload_all(&mut self) -> Vec<InstanceId> {
        let mut released = std::mem::take(&mut self.loaded);
        released.sort();
        self.recycled_instances += released.len() as u64;
        released
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn placement_is_a_pure_function_of_the_four_numbers() {
        let sector = SectorCoord::new(3, -2);
        let first = place(42, sector, 7, SlotKind::Building);
        let second = place(42, sector, 7, SlotKind::Building);
        assert_eq!(first, second);
        // Every input matters.
        assert_ne!(first, place(43, sector, 7, SlotKind::Building));
        assert_ne!(first, place(42, SectorCoord::new(4, -2), 7, SlotKind::Building));
        assert_ne!(first, place(42, SectorCoord::new(3, -1), 7, SlotKind::Building));
        assert_ne!(first, place(42, sector, 8, SlotKind::Building));
        assert_ne!(first.position, place(42, sector, 8, SlotKind::Building).position);
        // And the kind changes what is placed, not where the slot sits.
        let vehicle = place(42, sector, 7, SlotKind::Vehicle);
        assert_eq!((vehicle.position[0], vehicle.position[2]), (first.position[0], first.position[2]));
        assert_ne!(vehicle.kind, first.kind);
    }

    #[test]
    fn a_placement_stays_inside_its_sector_and_off_the_edges() {
        for sector_x in -3..=3 {
            for sector_z in -2..=2 {
                let sector = SectorCoord::new(sector_x, sector_z);
                let origin = [
                    sector_x as f32 * STREAM_SECTOR_M,
                    sector_z as f32 * STREAM_SECTOR_M,
                ];
                for slot in 0..SLOTS_PER_SECTOR {
                    let placement = place(9, sector, slot, slot_kind(slot));
                    assert!(placement.position[0] > origin[0], "slot {slot} on the left edge");
                    assert!(placement.position[0] < origin[0] + STREAM_SECTOR_M);
                    assert!(placement.position[2] > origin[1]);
                    assert!(placement.position[2] < origin[1] + STREAM_SECTOR_M);
                    assert!(placement.scale > 0.0);
                    assert!(placement.yaw >= 0.0 && placement.yaw < std::f32::consts::TAU);
                }
            }
        }
    }

    #[test]
    fn the_sector_of_a_position_floors_toward_negative_infinity() {
        assert_eq!(SectorCoord::of([0.0, 0.0, 0.0]), SectorCoord::new(0, 0));
        assert_eq!(SectorCoord::of([63.9, 0.0, 0.0]), SectorCoord::new(0, 0));
        assert_eq!(SectorCoord::of([64.0, 0.0, 0.0]), SectorCoord::new(1, 0));
        // The bug this test exists to prevent: -0.5 belongs to sector -1.
        assert_eq!(SectorCoord::of([-0.5, 0.0, 0.0]), SectorCoord::new(-1, 0));
        assert_eq!(SectorCoord::of([-64.5, 0.0, -0.5]), SectorCoord::new(-2, -1));
        // Sector centres round-trip.
        let sector = SectorCoord::new(2, -3);
        assert_eq!(SectorCoord::of([sector.center()[0], 0.0, sector.center()[1]]), sector);
    }

    #[test]
    fn a_ring_loads_every_sector_once_and_a_second_update_is_empty() {
        let mut loader = RingLoader::new(5, 1);
        let plan = loader.update(SectorCoord::new(0, 0));
        assert_eq!(plan.sectors, 9);
        assert_eq!(plan.instantiate.len(), 9 * SLOTS_PER_SECTOR as usize);
        assert!(plan.recycle.is_empty());
        assert_eq!(plan.recycled_instances, 0);
        assert_eq!(plan.live, 9 * SLOTS_PER_SECTOR as usize);
        // Standing still costs nothing.
        let again = loader.update(SectorCoord::new(0, 0));
        assert!(again.is_empty());
        assert_eq!(again.live, plan.live);
        assert_eq!(again.recycled_instances, 0);
        // And no instance is in the list twice.
        let mut ids: Vec<(i32, i32, u32)> =
            loader.loaded().iter().map(|id| (id.sector.x, id.sector.z, id.slot)).collect();
        let before = ids.len();
        ids.sort();
        ids.dedup();
        assert_eq!(ids.len(), before);
    }

    #[test]
    fn one_sector_forward_recycles_one_column_and_instantiates_one() {
        let mut loader = RingLoader::new(11, 1);
        let snapshot = loader.update(SectorCoord::new(0, 0));
        let moved = loader.update(SectorCoord::new(1, 0));
        // A 3x3 ring loses the column at x = -1 and gains the one at x = 2.
        assert_eq!(moved.recycle.len(), 3 * SLOTS_PER_SECTOR as usize);
        assert_eq!(moved.instantiate.len(), 3 * SLOTS_PER_SECTOR as usize);
        assert_eq!(moved.live, snapshot.live);
        assert_eq!(moved.recycled_instances, moved.recycle.len() as u64);
        for id in &moved.recycle {
            assert_eq!(id.sector.x, -1);
        }
        for placement in &moved.instantiate {
            assert_eq!(placement.sector.x, 2);
        }
        // The recycled counter accumulates as the player keeps moving.
        let further = loader.update(SectorCoord::new(2, 0));
        assert_eq!(further.recycled_instances, moved.recycled_instances + 3 * SLOTS_PER_SECTOR as u64);
    }

    #[test]
    fn a_teleport_releases_everything_and_loads_the_new_ring() {
        let mut loader = RingLoader::new(3, 2);
        let start = loader.update(SectorCoord::new(0, 0));
        assert_eq!(start.sectors, 25);
        // 200 sectors away: nothing overlaps, so everything is recycled.
        let jump = loader.update(SectorCoord::new(200, 200));
        assert_eq!(jump.recycle.len(), start.live);
        assert_eq!(jump.instantiate.len(), 25 * SLOTS_PER_SECTOR as usize);
        assert_eq!(jump.live, jump.instantiate.len());
        assert_eq!(jump.recycled_instances, start.live as u64);
        // The new place is deterministic, so coming back re-creates exactly the
        // buildings that were there before.
        let first_here = place(3, SectorCoord::new(200, 200), 0, slot_kind(0));
        assert!(jump.instantiate.iter().any(|placement| *placement == first_here));
        let back = loader.update(SectorCoord::new(0, 0));
        let original = place(3, SectorCoord::new(0, 0), 0, slot_kind(0));
        assert!(back.instantiate.iter().any(|placement| *placement == original));
    }

    #[test]
    fn unloading_everything_accounts_for_every_instance() {
        let mut loader = RingLoader::new(1, 1);
        let plan = loader.update(SectorCoord::new(0, 0));
        let released = loader.unload_all();
        assert_eq!(released.len(), plan.live);
        assert_eq!(loader.live(), 0);
        assert_eq!(loader.recycled_instances, plan.live as u64);
        assert_eq!(loader.update(SectorCoord::new(0, 0)).instantiate.len(), plan.live);
    }

    #[test]
    fn slot_kinds_are_mixed_and_stable() {
        let kinds: Vec<SlotKind> = (0..SLOTS_PER_SECTOR).map(slot_kind).collect();
        assert_eq!(kinds[0], SlotKind::Vehicle);
        assert_eq!(kinds[3], SlotKind::Prop);
        assert_eq!(kinds[(SLOTS_PER_SECTOR - 1) as usize], SlotKind::Building);
        // The mapping is periodic, so a sector with more slots still has traffic.
        assert_eq!(slot_kind(SLOTS_PER_SECTOR), slot_kind(0));
        assert_eq!(SlotKind::all().len(), 3);
        assert_eq!(SlotKind::Vehicle.name(), "vehicle");
    }
}
