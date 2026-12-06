//! A uniform-grid broadphase.
//!
//! Raycasts, wall pushes and body steps were linear over every shape in the
//! scene. That is fine for an arena and wasteful for a district: a frame walks
//! thousands of colliders that cannot possibly be hit. This grid keeps a
//! cell → shape map that is maintained on spawn, on move and on respawn, so a
//! query only visits the cells a ray or a body can actually touch.
//!
//! No dependencies and no hasher on purpose. Both maps are sorted `Vec`s with a
//! binary-search lookup: deterministic iteration, no random seed (a wasm module
//! has no OS entropy), and a fraction of the code a `BTreeMap` pulls into the
//! artifact — which matters when the whole module ships to a browser.
//!
//! Ids are packed: `(array_index << 1) | is_box`. The grid indexes into
//! `World::targets` and `World::boxes`, which are append-only, so an id stays
//! valid for the life of the world.

use crate::{Aabb, Ray};

/// Eight metres is roughly a lane barricade plus a car: small enough that a
/// cell holds a handful of shapes, large enough that a ray crosses few cells.
pub const DEFAULT_CELL: f32 = 8.0;

/// Cell visits a single ray may make before the grid gives up. A ray that
/// grazes the world edge must not spin.
const MAX_STEPS: usize = 4096;

/// Cells one shape may occupy before it is treated as scene-sized. A kilometre
/// floor slab belongs in the overflow list, not in two million buckets.
const MAX_SHAPE_CELLS: usize = 512;

type Cell = [i32; 3];

/// Pack an array index and a kind bit into one id.
pub fn pack(index: usize, is_box: bool) -> u32 {
    ((index as u32) << 1) | u32::from(is_box)
}

/// The inverse of [`pack`].
pub fn unpack(id: u32) -> (usize, bool) {
    ((id >> 1) as usize, id & 1 == 1)
}

fn cell_of(value: f32, size: f32) -> i32 {
    (value / size).floor() as i32
}

/// A grid over one scene. Insertion is cheap, queries are local, and every
/// method is deterministic.
#[derive(Clone, Debug)]
pub struct Grid {
    size: f32,
    /// `(cell, ids)`, sorted by cell.
    buckets: Vec<(Cell, Vec<u32>)>,
    /// `(id, occupied cells)`, sorted by id.
    owned: Vec<(u32, Vec<Cell>)>,
    /// Shapes too large to bucket; every query tests them.
    overflow: Vec<u32>,
}

impl Default for Grid {
    fn default() -> Self {
        Grid::new(DEFAULT_CELL)
    }
}

impl Grid {
    pub fn new(size: f32) -> Self {
        Grid {
            size: if size.is_finite() && size > 0.0 { size } else { DEFAULT_CELL },
            buckets: Vec::new(),
            owned: Vec::new(),
            overflow: Vec::new(),
        }
    }

    pub fn cell_size(&self) -> f32 {
        self.size
    }

    fn cell_slot(&self, key: &Cell) -> Result<usize, usize> {
        self.buckets.binary_search_by(|(existing, _)| existing.cmp(key))
    }

    fn owner_slot(&self, id: u32) -> Result<usize, usize> {
        self.owned.binary_search_by_key(&id, |(key, _)| *key)
    }

    fn bucket_mut(&mut self, key: Cell) -> &mut Vec<u32> {
        let index = match self.cell_slot(&key) {
            Ok(index) => index,
            Err(index) => {
                self.buckets.insert(index, (key, Vec::new()));
                index
            }
        };
        &mut self.buckets[index].1
    }

    /// Index a shape by its bounds. Re-inserting the same id moves it, which is
    /// what a target that respawned or was dragged needs.
    pub fn insert(&mut self, id: u32, min: [f32; 3], max: [f32; 3]) {
        self.remove(id);

        let lo = [
            cell_of(min[0].min(max[0]), self.size),
            cell_of(min[1].min(max[1]), self.size),
            cell_of(min[2].min(max[2]), self.size),
        ];
        let hi = [
            cell_of(min[0].max(max[0]), self.size),
            cell_of(min[1].max(max[1]), self.size),
            cell_of(min[2].max(max[2]), self.size),
        ];

        let span = |axis: usize| (hi[axis] - lo[axis] + 1).max(1) as usize;
        let total = span(0).saturating_mul(span(1)).saturating_mul(span(2));
        if total > MAX_SHAPE_CELLS {
            // Scene-sized: every query tests it, no bucket can own it.
            self.overflow.push(id);
            let slot = self.owned_slot_for(id);
            self.owned.insert(slot, (id, Vec::new()));
            return;
        }

        let mut keys = Vec::with_capacity(total);
        for x in lo[0]..=hi[0] {
            for y in lo[1]..=hi[1] {
                for z in lo[2]..=hi[2] {
                    let key = [x, y, z];
                    self.bucket_mut(key).push(id);
                    keys.push(key);
                }
            }
        }
        let slot = self.owned_slot_for(id);
        self.owned.insert(slot, (id, keys));
    }

    fn owned_slot_for(&self, id: u32) -> usize {
        match self.owner_slot(id) {
            Ok(index) => {
                // `insert` removed the old entry first, so this is defensive:
                // replacing in place would need a slice swap, and one extra
                // sorted insert is not worth the unsafe.
                let _ = index;
                self.owned
                    .binary_search_by_key(&id, |(key, _)| *key)
                    .unwrap_or_else(|slot| slot)
            }
            Err(slot) => slot,
        }
    }

    /// Forget a shape. Returns whether it was indexed.
    pub fn remove(&mut self, id: u32) -> bool {
        if let Some(position) = self.overflow.iter().position(|entry| *entry == id) {
            self.overflow.swap_remove(position);
        }

        let Ok(slot) = self.owner_slot(id) else {
            return false;
        };
        let (_, keys) = self.owned.remove(slot);
        for key in keys {
            if let Ok(index) = self.cell_slot(&key) {
                let bucket = &mut self.buckets[index].1;
                if let Some(position) = bucket.iter().position(|entry| *entry == id) {
                    bucket.swap_remove(position);
                }
                if bucket.is_empty() {
                    self.buckets.remove(index);
                }
            }
        }
        true
    }

    /// Every shape id whose cells the ray crosses, in traversal order, plus the
    /// overflow shapes. Not deduplicated: a shape spanning several cells appears
    /// once per cell, and the caller decides how to fold that.
    pub fn query_ray(&self, ray: &Ray, out: &mut Vec<u32>) {
        out.clear();
        out.extend_from_slice(&self.overflow);

        let mut cell = [0i32; 3];
        let mut step = [0i32; 3];
        let mut t_max = [f32::INFINITY; 3];
        let mut t_delta = [f32::INFINITY; 3];

        for axis in 0..3 {
            cell[axis] = cell_of(ray.origin[axis], self.size);
            let dir = ray.dir[axis];
            if dir.abs() < 1e-8 {
                continue;
            }
            step[axis] = if dir > 0.0 { 1 } else { -1 };
            let boundary = if dir > 0.0 {
                (cell[axis] + 1) as f32 * self.size
            } else {
                cell[axis] as f32 * self.size
            };
            t_max[axis] = ((boundary - ray.origin[axis]) / dir).max(0.0);
            t_delta[axis] = (self.size / dir).abs();
        }

        for _ in 0..MAX_STEPS {
            if let Ok(index) = self.cell_slot(&cell) {
                out.extend_from_slice(&self.buckets[index].1);
            }
            // Leave the current cell through the nearest face.
            let axis = if t_max[0] <= t_max[1] && t_max[0] <= t_max[2] {
                0
            } else if t_max[1] <= t_max[2] {
                1
            } else {
                2
            };
            if step[axis] == 0 || t_max[axis] > ray.max {
                break;
            }
            cell[axis] += step[axis];
            t_max[axis] += t_delta[axis];
        }
    }

    /// Every shape id whose cells overlap the box. A box larger than the visit
    /// budget degenerates to "everything", which is correct and rare.
    pub fn query_aabb(&self, min: [f32; 3], max: [f32; 3], out: &mut Vec<u32>) {
        out.clear();
        out.extend_from_slice(&self.overflow);

        let lo = [
            cell_of(min[0], self.size),
            cell_of(min[1], self.size),
            cell_of(min[2], self.size),
        ];
        let hi = [
            cell_of(max[0], self.size),
            cell_of(max[1], self.size),
            cell_of(max[2], self.size),
        ];
        let span = |axis: usize| (hi[axis] - lo[axis] + 1).max(1) as usize;
        if span(0).saturating_mul(span(1)).saturating_mul(span(2)) > MAX_STEPS {
            out.extend(self.owned.iter().map(|(id, _)| *id));
            return;
        }
        for x in lo[0]..=hi[0] {
            for y in lo[1]..=hi[1] {
                for z in lo[2]..=hi[2] {
                    if let Ok(index) = self.cell_slot(&[x, y, z]) {
                        out.extend_from_slice(&self.buckets[index].1);
                    }
                }
            }
        }
    }

    /// Shapes currently indexed.
    pub fn len(&self) -> usize {
        self.owned.len()
    }

    pub fn is_empty(&self) -> bool {
        self.owned.is_empty()
    }

    /// Occupied cells, for a debug overlay or a test.
    pub fn cells(&self) -> usize {
        self.buckets.len()
    }

    /// The bounds of the whole grid, or `None` when it is empty.
    pub fn bounds(&self) -> Option<Aabb> {
        let mut min = [f32::INFINITY; 3];
        let mut max = [f32::NEG_INFINITY; 3];
        for (key, _) in &self.buckets {
            for axis in 0..3 {
                min[axis] = min[axis].min(key[axis] as f32 * self.size);
                max[axis] = max[axis].max((key[axis] + 1) as f32 * self.size);
            }
        }
        if min[0].is_finite() && max[0].is_finite() {
            Some(Aabb::new(min, max))
        } else {
            None
        }
    }
}
