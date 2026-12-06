//! A uniform-grid broadphase.
//!
//! Raycasts, wall pushes and body steps were linear over every shape in the
//! scene. That is fine for an arena and wasteful for a district: a frame walks
//! thousands of colliders that cannot possibly be hit. This grid keeps a
//! cell → shape map that is maintained on spawn, on move and on respawn, so a
//! query only visits the cells a ray or a body can actually touch.
//!
//! No dependencies and no hasher on purpose. Iteration is deterministic and
//! there is no random seed (a wasm module has no OS entropy), so the cell → bucket
//! map is an open-addressed table keyed by a fixed mixing hash rather than a
//! `HashMap`, and the other maps are sorted `Vec`s with a binary-search lookup.
//! A binary search over the buckets is the one lookup a walk pays per cell —
//! fifteen dependent loads across a table of a few megabytes in a district — so
//! it is the one place a flat, probe-once table is worth the code.
//!
//! Ids are packed: `(array_index << 1) | is_box`. The grid indexes into
//! `World::targets` and `World::boxes`, which are append-only, so an id stays
//! valid for the life of the world.
//!
//! A walk over open ground is most of a district, so the grid keeps two coarse
//! views beside the buckets: the region (four fine cells a side with nothing in
//! them) and, per axis, which planes hold a bucket at all. A ray crosses empty
//! space in one step instead of one cell at a time, and a box query visits the
//! planes that exist instead of every cell its reach spans.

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

/// One occupied cell and the shape ids in it.
#[derive(Clone, Debug)]
struct Bucket {
    key: Cell,
    ids: Vec<u32>,
}

/// A free slot in the cell index, and one whose bucket has been removed.
const SLOT_EMPTY: u32 = u32::MAX;
const SLOT_DELETED: u32 = u32::MAX - 1;

/// Smallest cell index worth building. It is a power of two like every later one.
const INDEX_FLOOR: usize = 16;

/// Mix a cell into a table position. Six multiplies, no state: cheap next to the
/// fifteen dependent cache misses a binary search over every bucket costs.
fn hash_cell(cell: Cell) -> u64 {
    let mut hash = (cell[0] as u32 as u64).wrapping_mul(0x9e37_79b9_7f4a_7c15);
    hash = (hash ^ (cell[1] as u32 as u64).wrapping_mul(0xc2b2_ae3d_27d4_eb4f)).rotate_left(23);
    hash = (hash ^ (cell[2] as u32 as u64).wrapping_mul(0x1656_67b1_9e37_79f9)).rotate_left(17);
    hash ^= hash >> 31;
    hash = hash.wrapping_mul(0xbf58_476d_1ce4_e5b9);
    hash ^ (hash >> 29)
}

/// How far a walk may jump, and the cell it lands in. Exactly one axis is crossed
/// at `t`; naming its landing cell is what keeps a plane's own cell from rounding
/// to the side the ray came from.
struct Jump {
    t: f32,
    axis: usize,
    cell: i32,
}

/// What one axis lets a walk conclude about the cells ahead of it.
enum Reach {
    /// Nothing the ray can still reach holds a bucket.
    Empty,
    /// The nearest plane this axis can justify skipping to.
    Jump(Jump),
    /// This axis is occupied along the way, so it proves nothing.
    Occupied,
}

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
    /// One slot per occupied cell. Slots come from a free list instead of being
    /// shifted on removal, because the index below names them by position.
    buckets: Vec<Option<Bucket>>,
    /// Slots a removal emptied, reused before the arena grows.
    free: Vec<u32>,
    /// Open-addressed `cell -> slot` table, always a power of two long. This is
    /// the lookup a ray or a box pays per cell: one probe of a flat array, or two
    /// when a collision pushes it along, instead of a binary search over every
    /// bucket in the scene.
    index: Vec<u32>,
    /// Occupied cells: the `Some` entries of `buckets`.
    live: usize,
    /// Index entries a removal left behind. They cost a probe, not a bucket, and
    /// only until the table is rebuilt.
    tombstones: usize,
    /// `(id, occupied cells)`, sorted by id.
    owned: Vec<(u32, Vec<Cell>)>,
    /// `(coarse cell, occupied fine cells)`, sorted by coarse cell. Zero entries
    /// are dropped, so a lookup miss means "nothing at all in this region".
    regions: Vec<(Cell, u32)>,
    /// `(coordinate, buckets)`, one sorted list per axis. A bucket occupies one
    /// coordinate on every axis, so a plane with no entry holds no shape at all —
    /// which is what lets a ray in the open cross a district in two steps, and a
    /// box query look up the planes it can reach instead of the cube it spans.
    axis: [Vec<(i32, u32)>; 3],
    /// Shapes too large to bucket; every query tests them.
    overflow: Vec<u32>,
    /// One visit stamp per id, so a box query hands a shape spanning several
    /// cells over once. Same trick as the ray walk's stamps: a generation number
    /// costs less than sorting the result, and the buffer is reused rather than
    /// cleared.
    stamps: Vec<std::cell::Cell<u32>>,
    /// The stamp written into `stamps` for the current box query.
    query_generation: std::cell::Cell<u32>,
}

impl Default for Grid {
    fn default() -> Self {
        Grid::new(DEFAULT_CELL)
    }
}

impl Grid {
    pub fn new(size: f32) -> Self {
        Grid {
            size: if size.is_finite() && size > 0.0 {
                size
            } else {
                DEFAULT_CELL
            },
            buckets: Vec::new(),
            free: Vec::new(),
            index: vec![SLOT_EMPTY; INDEX_FLOOR],
            live: 0,
            tombstones: 0,
            owned: Vec::new(),
            regions: Vec::new(),
            axis: [Vec::new(), Vec::new(), Vec::new()],
            overflow: Vec::new(),
            stamps: Vec::new(),
            query_generation: std::cell::Cell::new(0),
        }
    }

    pub fn cell_size(&self) -> f32 {
        self.size
    }

    fn owner_slot(&self, id: u32) -> Result<usize, usize> {
        self.owned.binary_search_by_key(&id, |(key, _)| *key)
    }

    /// Where `cell` sits in the index, or where it would be inserted.
    fn table_position(&self, cell: Cell) -> Result<usize, usize> {
        let mask = self.index.len() - 1;
        let mut position = (hash_cell(cell) as usize) & mask;
        let mut spare: Option<usize> = None;
        loop {
            match self.index[position] {
                // The table never fills past three quarters, so a probe run always
                // reaches an empty entry.
                SLOT_EMPTY => return Err(spare.unwrap_or(position)),
                SLOT_DELETED => {
                    if spare.is_none() {
                        spare = Some(position);
                    }
                }
                slot => {
                    if self.buckets[slot as usize]
                        .as_ref()
                        .map(|bucket| bucket.key)
                        == Some(cell)
                    {
                        return Ok(position);
                    }
                }
            }
            position = (position + 1) & mask;
        }
    }

    /// The bucket slot `cell` occupies, if any.
    fn index_lookup(&self, cell: Cell) -> Option<u32> {
        let position = self.table_position(cell).ok()?;
        Some(self.index[position])
    }

    /// Rebuild the table at a size that fits the live buckets and forgets every
    /// deleted entry.
    fn index_rebuild(&mut self) {
        let capacity = (self.live * 2).max(INDEX_FLOOR).next_power_of_two();
        self.index = vec![SLOT_EMPTY; capacity];
        self.tombstones = 0;
        let mask = capacity - 1;
        for (slot, bucket) in self.buckets.iter().enumerate() {
            let Some(bucket) = bucket else {
                continue;
            };
            let mut position = (hash_cell(bucket.key) as usize) & mask;
            while self.index[position] != SLOT_EMPTY {
                position = (position + 1) & mask;
            }
            self.index[position] = slot as u32;
        }
    }

    fn index_insert(&mut self, cell: Cell, slot: u32) {
        if (self.live + self.tombstones + 1) * 4 >= self.index.len() * 3 {
            self.index_rebuild();
        }
        let position = match self.table_position(cell) {
            Ok(position) | Err(position) => position,
        };
        self.index[position] = slot;
    }

    fn index_remove(&mut self, cell: Cell) {
        if let Ok(position) = self.table_position(cell) {
            self.index[position] = SLOT_DELETED;
            self.tombstones += 1;
        }
    }

    /// The ids in `cell`'s bucket, if that cell holds one.
    fn bucket_ids(&self, cell: &Cell) -> Option<&[u32]> {
        let slot = self.index_lookup(*cell)?;
        self.buckets[slot as usize]
            .as_ref()
            .map(|bucket| bucket.ids.as_slice())
    }

    fn bucket_mut(&mut self, key: Cell) -> &mut Vec<u32> {
        let slot = match self.index_lookup(key) {
            Some(slot) => slot,
            None => {
                let slot = match self.free.pop() {
                    Some(slot) => {
                        self.buckets[slot as usize] = Some(Bucket {
                            key,
                            ids: Vec::new(),
                        });
                        slot
                    }
                    None => {
                        self.buckets.push(Some(Bucket {
                            key,
                            ids: Vec::new(),
                        }));
                        (self.buckets.len() - 1) as u32
                    }
                };
                self.live += 1;
                // A new bucket makes its coarse region non-empty, and puts one
                // coordinate on each axis' list.
                self.bump_region(region_key(key), 1);
                self.bump_axis(key, 1);
                self.index_insert(key, slot);
                slot
            }
        };
        &mut self.buckets[slot as usize]
            .as_mut()
            .expect("a bucket slot the index named is occupied")
            .ids
    }

    /// Count one fine bucket coming or going in a coarse region.
    fn bump_region(&mut self, key: Cell, delta: i32) {
        match self
            .regions
            .binary_search_by(|(existing, _)| existing.cmp(&key))
        {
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

    /// Count one bucket coming or going on each of its axis coordinates.
    fn bump_axis(&mut self, key: Cell, delta: i32) {
        for axis in 0..3 {
            let coordinate = key[axis];
            let entries = &mut self.axis[axis];
            match entries.binary_search_by_key(&coordinate, |(existing, _)| *existing) {
                Ok(index) => {
                    let count = entries[index].1 as i32 + delta;
                    if count <= 0 {
                        entries.remove(index);
                    } else {
                        entries[index].1 = count as u32;
                    }
                }
                Err(index) => {
                    if delta > 0 {
                        entries.insert(index, (coordinate, delta as u32));
                    }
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
    ///
    /// A shape that lands in exactly the cells it already occupies is left
    /// alone. Buckets name ids, not boxes, so there is nothing to update — and
    /// this is the common case, not the corner one: a body stepping a few
    /// centimetres inside its own cell asks for it on every fixed tick, and it
    /// used to pay a full remove and re-insert, which is a memmove of the owned
    /// list per edit. At ten thousand shapes that was 18 µs a tick; unchanged, it
    /// is a comparison per cell.
    pub fn insert(&mut self, id: u32, min: [f32; 3], max: [f32; 3]) {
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
        let oversized = total > MAX_SHAPE_CELLS;

        // Already indexed where it belongs. An oversized shape owns no cells, so
        // an empty key list is the state this insert would produce.
        if let Ok(position) = self.owner_slot(id) {
            let keys = &self.owned[position].1;
            let unchanged = if oversized {
                keys.is_empty()
            } else {
                self.same_cells(keys, lo, hi, total)
            };
            if unchanged {
                return;
            }
        }

        self.remove(id);
        if self.stamps.len() <= id as usize {
            self.stamps
                .resize(id as usize + 1, std::cell::Cell::new(0));
        }

        if oversized {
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

    /// Whether `keys` is exactly the `lo..=hi` lattice, in the order `insert`
    /// builds it. Comparing instead of rebuilding is what makes a same-cell edit
    /// free: the ids already in those buckets are already this shape's.
    fn same_cells(&self, keys: &[Cell], lo: [i32; 3], hi: [i32; 3], total: usize) -> bool {
        if keys.len() != total {
            return false;
        }
        let mut index = 0;
        for x in lo[0]..=hi[0] {
            for y in lo[1]..=hi[1] {
                for z in lo[2]..=hi[2] {
                    if keys[index] != [x, y, z] {
                        return false;
                    }
                    index += 1;
                }
            }
        }
        true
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
            let Some(slot) = self.index_lookup(key) else {
                continue;
            };
            let bucket = self.buckets[slot as usize]
                .as_mut()
                .expect("a bucket slot the index named is occupied");
            if let Some(position) = bucket.ids.iter().position(|entry| *entry == id) {
                bucket.ids.swap_remove(position);
            }
            if bucket.ids.is_empty() {
                self.buckets[slot as usize] = None;
                self.free.push(slot);
                self.live -= 1;
                self.index_remove(key);
                self.bump_region(region_key(key), -1);
                self.bump_axis(key, -1);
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
            match self.bucket_ids(&cell) {
                Some(ids) => {
                    let next = t_max[0].min(t_max[1]).min(t_max[2]);
                    // Finish the cell even when the callback says a hit is
                    // already nearer than the next cell: the bucket may hold a
                    // nearer shape that has not been tested yet.
                    let mut stop = false;
                    for id in ids {
                        if !visit(*id, next) {
                            stop = true;
                        }
                    }
                    if stop {
                        return;
                    }
                }
                None => {
                    // Nothing here. Two independent bounds say how far the way
                    // stays empty: the coarse region (four fine cells a side)
                    // and the per-axis planes (a coordinate no bucket touches).
                    // Both are prefixes of the way ahead, so the farther one
                    // wins; between them they cover both shapes a district has —
                    // an open lane, where the axis planes are far apart, and a
                    // dense floor whose region is empty while its axes are
                    // occupied.
                    let mut jump: Option<Jump> = None;
                    if !self.region_has(cell) {
                        // `None`: the region runs past the end of the ray, so
                        // the rest of the ray is empty too.
                        match self.region_jump(ray, cell, &step) {
                            Some(found) => jump = Some(found),
                            None => return,
                        }
                    }
                    // A cell holds a bucket only when every axis coordinate is
                    // taken, so an axis that is free along this stretch is proof
                    // the stretch is empty — that is what makes an open lane
                    // cheaper than a dense one.
                    match self.axis_reach(ray, &cell, &step) {
                        Reach::Empty => return,
                        Reach::Jump(found) => {
                            if jump
                                .as_ref()
                                .map(|current| found.t > current.t)
                                .unwrap_or(true)
                            {
                                jump = Some(found);
                            }
                        }
                        Reach::Occupied => {}
                    }
                    if let Some(found) = jump {
                        self.advance_to(ray, &mut cell, &step, &mut t_max, &found);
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

    /// How far ahead the coarse region holding `cell` stays empty: the distance
    /// to its far side, or `None` when the ray ends inside it.
    fn region_jump(&self, ray: &Ray, cell: Cell, step: &[i32; 3]) -> Option<Jump> {
        let pitch = self.size * (1 << COARSE_SHIFT) as f32;
        let mut best: Option<Jump> = None;
        for axis in 0..3 {
            if step[axis] == 0 {
                continue;
            }
            let coarse = cell[axis].div_euclid(1 << COARSE_SHIFT);
            // Crossing a region face enters the next region's first fine cell,
            // which is named rather than read off a position sitting exactly on
            // the plane.
            let (boundary, landing) = if step[axis] > 0 {
                ((coarse + 1) as f32 * pitch, (coarse + 1) << COARSE_SHIFT)
            } else {
                (coarse as f32 * pitch, (coarse << COARSE_SHIFT) - 1)
            };
            let t = ((boundary - ray.origin[axis]) / ray.dir[axis]).max(0.0);
            if best.as_ref().map(|current| t < current.t).unwrap_or(true) {
                best = Some(Jump {
                    t,
                    axis,
                    cell: landing,
                });
            }
        }
        best.filter(|jump| jump.t.is_finite() && jump.t <= ray.max)
    }

    /// What the axis lists say about the way ahead of a walk.
    ///
    /// A cell holds a bucket only when a bucket sits on that coordinate on *every*
    /// axis. So a coordinate the ray keeps, or one it crosses, that no bucket
    /// touches proves the cells along it empty — and when the next occupied plane
    /// lies past the end of the ray, everything left to reach is empty. An
    /// occupied coordinate proves nothing, and says so instead of guessing.
    fn axis_reach(&self, ray: &Ray, cell: &[i32; 3], step: &[i32; 3]) -> Reach {
        let mut best: Option<Jump> = None;
        for axis in 0..3 {
            let entries = &self.axis[axis];
            let from = cell[axis];
            // One search answers both questions — is this coordinate taken, and
            // which plane comes next — because the split is the same in either
            // case. These lists are the longest thing a walk touches, and every
            // lookup is a chain of cache misses, so the second search was the
            // expensive half of an empty cell.
            let split = entries.partition_point(|(key, _)| *key < from);
            // Shapes that keep this coordinate can sit anywhere along the other
            // two axes, which means they can sit in the way. Nothing to conclude.
            if matches!(entries.get(split), Some((key, _)) if *key == from) {
                continue;
            }
            if step[axis] == 0 {
                // The ray never leaves this coordinate and nothing occupies it:
                // no cell the ray can reach holds a bucket.
                return Reach::Empty;
            }
            let next = if step[axis] > 0 {
                // `split` already points past `from`, taken or not.
                entries.get(split)
            } else {
                split.checked_sub(1).and_then(|index| entries.get(index))
            };
            let Some((key, _)) = next else {
                return Reach::Empty;
            };
            let boundary = if step[axis] > 0 {
                *key as f32 * self.size
            } else {
                (*key + 1) as f32 * self.size
            };
            let t = ((boundary - ray.origin[axis]) / ray.dir[axis]).max(0.0);
            // The next occupied plane is past the end of the ray, so every
            // coordinate the ray can still reach on this axis is free.
            if !t.is_finite() || t > ray.max {
                return Reach::Empty;
            }
            if best.as_ref().map(|current| t < current.t).unwrap_or(true) {
                best = Some(Jump {
                    t,
                    axis,
                    cell: *key,
                });
            }
        }
        match best {
            Some(found) => Reach::Jump(found),
            None => Reach::Occupied,
        }
    }

    /// Move the walk to a jump's distance and cell. Both skips share this: they
    /// differ only in how far they can prove the way is empty, not in what a jump
    /// means.
    fn advance_to(
        &self,
        ray: &Ray,
        cell: &mut [i32; 3],
        step: &[i32; 3],
        t_max: &mut [f32; 3],
        jump: &Jump,
    ) {
        // The crossed axis lands on the cell the jump names: `floor` of a position
        // that sits exactly on the plane rounds back to the cell being left, which
        // is how a walk steps through — or skips — the shape on the boundary.
        // Every other axis reads the ray at the same distance, so all three
        // coordinates come from one point in time and no cell is jumped over.
        for axis in 0..3 {
            if step[axis] == 0 {
                continue;
            }
            cell[axis] = if axis == jump.axis {
                jump.cell
            } else {
                cell_of(ray.origin[axis] + ray.dir[axis] * jump.t, self.size)
            };
            let face = if step[axis] > 0 {
                (cell[axis] + 1) as f32 * self.size
            } else {
                cell[axis] as f32 * self.size
            };
            t_max[axis] = ((face - ray.origin[axis]) / ray.dir[axis]).max(0.0);
        }
    }

    /// The occupied planes on one axis inside `lo..=hi`, in coordinate order.
    fn axis_range(&self, axis: usize, lo: i32, hi: i32) -> &[(i32, u32)] {
        let entries = &self.axis[axis];
        let start = entries.partition_point(|(key, _)| *key < lo);
        let end = entries[start..].partition_point(|(key, _)| *key <= hi);
        &entries[start..start + end]
    }

    /// Whether this query may hand `id` over: the first time it is asked, yes,
    /// and the stamp makes every later cell say no. A shape with no stamp row is
    /// still handed over, so a missing row costs a duplicate, never a shape.
    fn first_visit(&self, id: u32, generation: u32) -> bool {
        match self.stamps.get(id as usize) {
            Some(stamp) if stamp.get() == generation => false,
            Some(stamp) => {
                stamp.set(generation);
                true
            }
            // Untracked id: better a duplicate than a missing collider.
            None => true,
        }
    }

    /// The stamp value for the next box query. Wrapping to zero means every stamp
    /// is stale anyway, so the buffer is cleared once and the count restarts at
    /// one — a query never clears a buffer it is about to fill.
    fn next_query_generation(&self) -> u32 {
        let next = self.query_generation.get().wrapping_add(1);
        if next == 0 {
            for stamp in &self.stamps {
                stamp.set(0);
            }
            self.query_generation.set(1);
            1
        } else {
            self.query_generation.set(next);
            next
        }
    }

    /// Every shape id whose cells overlap the box, each id once, plus the
    /// scene-sized shapes.
    ///
    /// The walk crosses the planes that hold a bucket on each axis rather than
    /// every cell in the box: a bucket needs a coordinate on all three axes, so a
    /// plane nothing touches cannot hold one. A body step in a district therefore
    /// looks up the cells that exist instead of the cube its reach spans, and the
    /// caller no longer has to sort and dedup what comes back — the visit stamps
    /// hand each shape over once, the way the ray walk's stamps do. A box whose
    /// reach still covers more cells than the visit budget covers the scene,
    /// which is correct and rare.
    pub fn query_aabb(&self, min: [f32; 3], max: [f32; 3], out: &mut Vec<u32>) {
        out.clear();
        let generation = self.next_query_generation();
        // Scene-sized shapes are in no bucket, so every box test sees them.
        for id in &self.overflow {
            if self.first_visit(*id, generation) {
                out.push(*id);
            }
        }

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
        let lanes = [
            self.axis_range(0, lo[0], hi[0]),
            self.axis_range(1, lo[1], hi[1]),
            self.axis_range(2, lo[2], hi[2]),
        ];
        let visits = lanes[0]
            .len()
            .saturating_mul(lanes[1].len())
            .saturating_mul(lanes[2].len());
        if visits > MAX_STEPS {
            for (id, _) in &self.owned {
                if self.first_visit(*id, generation) {
                    out.push(*id);
                }
            }
            return;
        }
        for (x, _) in lanes[0] {
            for (y, _) in lanes[1] {
                for (z, _) in lanes[2] {
                    if let Some(ids) = self.bucket_ids(&[*x, *y, *z]) {
                        for id in ids {
                            if self.first_visit(*id, generation) {
                                out.push(*id);
                            }
                        }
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
        self.live
    }

    /// The bounds of the whole grid, or `None` when it is empty.
    pub fn bounds(&self) -> Option<Aabb> {
        let mut min = [f32::INFINITY; 3];
        let mut max = [f32::NEG_INFINITY; 3];
        for bucket in self.buckets.iter().flatten() {
            for axis in 0..3 {
                min[axis] = min[axis].min(bucket.key[axis] as f32 * self.size);
                max[axis] = max[axis].max((bucket.key[axis] + 1) as f32 * self.size);
            }
        }
        if min[0].is_finite() && max[0].is_finite() {
            Some(Aabb::new(min, max))
        } else {
            None
        }
    }
}
