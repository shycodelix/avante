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

/// The coarse level: `1 << COARSE_SHIFT` fine cells per side. A ray that crosses
/// an empty region skips it in one step instead of stepping through every empty
/// bucket in it, which is what a district-sized scene is mostly made of.
const COARSE_SHIFT: i32 = 2;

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

fn region_key(cell: Cell) -> Cell {
    [
        cell[0].div_euclid(1 << COARSE_SHIFT),
        cell[1].div_euclid(1 << COARSE_SHIFT),
        cell[2].div_euclid(1 << COARSE_SHIFT),
    ]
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
    /// `(coarse cell, occupied fine cells)`, sorted by coarse cell. Zero entries
    /// are dropped, so a lookup miss means "nothing at all in this region".
    regions: Vec<(Cell, u32)>,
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
            regions: Vec::new(),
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
                // A new bucket makes its coarse region non-empty.
                self.bump_region(region_key(key), 1);
                index
            }
        };
        &mut self.buckets[index].1
    }

    /// Count one fine bucket coming or going in a coarse region.
    fn bump_region(&mut self, key: Cell, delta: i32) {
        match self.regions.binary_search_by(|(existing, _)| existing.cmp(&key)) {
            Ok(index) => {
                let count = self.regions[index].1 as i32 + delta;
                if count <= 0 {
                    self.regions.remove(index);
                } else {
                    self.regions[index].1 = count as u32;
                }
            }
            Err(index) => {
                if delta > 0 {
                    self.regions.insert(index, (key, delta as u32));
                }
            }
        }
    }

    /// Whether any fine bucket in the region holding `cell` is occupied.
    fn region_has(&self, cell: Cell) -> bool {
        self.regions
            .binary_search_by(|(key, _)| key.cmp(&region_key(cell)))
            .is_ok()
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
                    self.bump_region(region_key(key), -1);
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
        self.ray_walk(ray, |id, _| {
            out.push(id);
            true
        });
    }

    /// Walk the cells a ray crosses, handing each shape id and the distance at
    /// which the walk leaves the current cell to `visit`. Returning `false`
    /// stops the walk, which is what lets a caller stop as soon as it holds a
    /// hit closer than the next cell: the narrow phase never sees a shape
    /// behind the wall it has already found.
    ///
    /// Two levels are consulted. When the current fine cell has no bucket and no
    /// bucket in its coarse region exists at all, the walk jumps to the far side
    /// of that region instead of crossing its empty cells one at a time.
    pub fn ray_walk(&self, ray: &Ray, mut visit: impl FnMut(u32, f32) -> bool) {
        // Scene-sized shapes are not in any cell, so every walk tests them. The
        // callback's answer is ignored here: "stop before the next cell" has no
        // meaning when the shape is not in a cell at all.
        for id in &self.overflow {
            let _ = visit(*id, f32::INFINITY);
        }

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
            match self.cell_slot(&cell) {
                Ok(index) => {
                    let next = t_max[0].min(t_max[1]).min(t_max[2]);
                    // Finish the cell even when the callback says a hit is
                    // already nearer than the next cell: the bucket may hold a
                    // nearer shape that has not been tested yet.
                    let mut stop = false;
                    for id in &self.buckets[index].1 {
                        if !visit(*id, next) {
                            stop = true;
                        }
                    }
                    if stop {
                        return;
                    }
                }
                Err(_) => {
                    // Nothing here: if the whole region is empty, jump to its far
                    // edge and start again there. Stepping afterwards would skip
                    // the region's *first* cell, which is exactly the cell a
                    // shape on the boundary lives in.
                    if !self.region_has(cell) {
                        if !self.skip_region(ray, &mut cell, &step, &mut t_max) {
                            return;
                        }
                        continue;
                    }
                }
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
                return;
            }
            cell[axis] += step[axis];
            t_max[axis] += t_delta[axis];
        }
    }

    /// Move the walk past the coarse region it is in. Returns false when the ray
    /// ends before the region does.
    fn skip_region(&self, ray: &Ray, cell: &mut [i32; 3], step: &[i32; 3], t_max: &mut [f32; 3]) -> bool {
        let pitch = self.size * (1 << COARSE_SHIFT) as f32;
        let coarse = [
            cell[0].div_euclid(1 << COARSE_SHIFT),
            cell[1].div_euclid(1 << COARSE_SHIFT),
            cell[2].div_euclid(1 << COARSE_SHIFT),
        ];

        let mut exit = f32::INFINITY;
        for axis in 0..3 {
            if step[axis] == 0 {
                continue;
            }
            let boundary = if step[axis] > 0 {
                (coarse[axis] + 1) as f32 * pitch
            } else {
                coarse[axis] as f32 * pitch
            };
            exit = exit.min(((boundary - ray.origin[axis]) / ray.dir[axis]).max(0.0));
        }
        if !exit.is_finite() || exit > ray.max {
            return false;
        }

        // Land on the ray *at* the region exit, not on each axis's own region
        // boundary: a ray leaving the region through z should not be pushed to
        // the far side of the region along x as well. One axis is exactly at its
        // boundary, the others are already inside the new region.
        for axis in 0..3 {
            if step[axis] == 0 {
                continue;
            }
            let position = ray.origin[axis] + ray.dir[axis] * exit + step[axis] as f32 * self.size * 0.01;
            cell[axis] = cell_of(position, self.size);
            let face = if step[axis] > 0 {
                (cell[axis] + 1) as f32 * self.size
            } else {
                cell[axis] as f32 * self.size
            };
            t_max[axis] = ((face - ray.origin[axis]) / ray.dir[axis]).max(0.0);
        }
        true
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
