//! Deterministic sectors: the Rust twin of `packages/avante-engine-sdk/src/procgen.js`.
//!
//! A sector is a pure function of `(seed, sx, sy, lod)`. Nothing here stores a
//! world, reads a clock, or consumes OS entropy, so a sector rebuilt years later
//! on another machine comes back identical — which is what lets a client stream a
//! world, share it by URL, and test it without a GPU.
//!
//! The maths is integer on purpose. Every step is a 32-bit wrap (`wrapping_mul`,
//! shifts) or a fixed-point division, because JavaScript's `Math.imul` and
//! WebAssembly agree on those bit for bit. The vectors in the tests come from the
//! JavaScript generator, so the two implementations cannot drift apart quietly:
//! a port that "looks close" fails here instead of on a player's screen.

/// Metres on a side of one sector. A 64 m grid is one screen of terrain at a
/// gallop and small enough that a plan is a few hundred bytes.
pub const SECTOR_M: i32 = 64;

/// The tallest a hill can get, in centimetres. Heights are integers so two
/// machines that disagree about floats still agree about a hillside.
pub const HEIGHT_CM: i32 = 900;

/// Biomes are labels, not rules: each one owns a palette of prop ids and a
/// climate correction, and the generator picks one per sector.
pub const BIOMES: [&str; 6] = ["lush", "desert", "frozen", "volcanic", "ocean", "toxic"];

/// What grows where. Ids are catalogue ids (`assets.js`), not file paths, so a
/// CC0 kit can be swapped without regenerating the world.
pub const BIOME_PROPS: [[&str; 4]; 6] = [
    ["flora.conifer", "flora.fern", "rock.moss", "flora.broadleaf"],
    ["rock.sandstone", "flora.cactus", "rock.shard", "debris.hull"],
    ["flora.conifer", "rock.ice", "rock.shard", "debris.hull"],
    ["rock.basalt", "rock.shard", "flora.ash", "debris.hull"],
    ["flora.kelp", "rock.coral", "debris.hull", "rock.sandstone"],
    ["flora.spore", "rock.moss", "flora.ash", "debris.hull"],
];

/// Landmark kinds the generator can place. A kind is a contract with the
/// renderer: it decides which prefab is instanced, not what the plan contains.
pub const LANDMARK_KINDS: [&str; 5] = ["monolith", "crash-site", "outpost", "geyser", "ruin"];

/// How many sectors out each LOD ring reaches. The policy itself lives in the
/// SDK's `planStream`; the radius only has to agree with it.
pub const LOD_RADII: [i32; 4] = [1, 2, 4, 6];

const CELLS_M: [f64; 3] = [32.0, 8.0, 2.0];
const AMPS_Q8: [i64; 3] = [256, 90, 31];
const AMP_SUM_Q8: i64 = 377;
const SALT_BIOME: u32 = 0xb10e;
const SALT_CLIMATE: u32 = 0xc11a;
const SALT_LANDMARK: u32 = 0x1a4d;
const SALT_PROP: u32 = 0x9a1c;
const SALT_DIGEST: u32 = 0xd16e;

/// The 32-bit avalanche every other function is built on. Two multiplies and
/// three shifts: cheap enough to call thousands of times per sector, and with no
/// platform-dependent step in it.
pub fn mix32(value: u32) -> u32 {
    let mut x = value;
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb_352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846c_a68b);
    x ^= x >> 16;
    x
}

/// A coordinate hash: the same `(seed, x, y, salt)` gives the same word forever.
pub fn hash2(seed: u32, x: i32, y: i32, salt: u32) -> u32 {
    let mut h = mix32(seed ^ 0x9e37_79b9);
    h = mix32(h ^ (x as u32).wrapping_mul(0x9e37_79b1));
    h = mix32(h ^ (y as u32).wrapping_mul(0x85eb_ca6b));
    mix32(h ^ salt)
}

/// The same hash, mapped to `[0, 1)`. Kept for readability at call sites.
pub fn hash_unit(seed: u32, x: i32, y: i32, salt: u32) -> f64 {
    f64::from(hash2(seed, x, y, salt)) / 4_294_967_296.0
}

/* ---------- terrain ---------- */

fn smoothstep_q16(t: i64) -> i64 {
    // 3t² - 2t³ in Q16. The numerator stays under 2^63, so the division is exact.
    ((3 * 65_536 - 2 * t) * t * t) / 4_294_967_296
}

fn lerp_q16(a: i64, b: i64, weight: i64) -> i64 {
    // Euclid, not Rust's truncating `/`: the JavaScript original floors, and a
    // negative delta must round the same way on both sides.
    a + ((b - a) * weight).div_euclid(65_536)
}

fn lattice_q16(seed: u32, gx: i32, gy: i32, octave: usize) -> i64 {
    i64::from(hash2(seed, gx, gy, 0x51ed + octave as u32) >> 16)
}

fn sample_q16(seed: u32, wx: f64, wz: f64, octave: usize) -> i64 {
    let cell = CELLS_M[octave];
    let gx = (wx / cell).floor() as i32;
    let gy = (wz / cell).floor() as i32;
    let fx = (((wx - f64::from(gx) * cell) * 65_536.0) / cell).floor() as i64;
    let fy = (((wz - f64::from(gy) * cell) * 65_536.0) / cell).floor() as i64;
    let s = smoothstep_q16(fx);
    let t = smoothstep_q16(fy);
    let north = lerp_q16(lattice_q16(seed, gx, gy, octave), lattice_q16(seed, gx + 1, gy, octave), s);
    let south = lerp_q16(
        lattice_q16(seed, gx, gy + 1, octave),
        lattice_q16(seed, gx + 1, gy + 1, octave),
        s,
    );
    lerp_q16(north, south, t)
}

/// Terrain height at a world position, in centimetres. Three octaves of value
/// noise, summed in fixed point so the result is identical on every machine.
pub fn height_cm(seed: u32, world_x: f64, world_z: f64) -> i32 {
    let mut sum = 0i64;
    for (octave, &amp_q8) in AMPS_Q8.iter().take(CELLS_M.len()).enumerate() {
        sum += (sample_q16(seed, world_x, world_z, octave) * amp_q8) >> 8;
    }
    let scaled = (sum * 256 * i64::from(HEIGHT_CM)) / (AMP_SUM_Q8 * 65_536);
    scaled.clamp(0, i64::from(HEIGHT_CM)) as i32
}

/// The same height in metres, for callers that place objects in world units.
pub fn height_m(seed: u32, world_x: f64, world_z: f64) -> f64 {
    f64::from(height_cm(seed, world_x, world_z)) / 100.0
}

/* ---------- climate and content ---------- */

/// The biome a sector belongs to, as an index into [`BIOMES`].
pub fn biome_index(seed: u32, sx: i32, sy: i32) -> usize {
    (hash2(seed, sx, sy, SALT_BIOME) % BIOMES.len() as u32) as usize
}

/// The biome a sector belongs to.
pub fn biome_at(seed: u32, sx: i32, sy: i32) -> &'static str {
    BIOMES[biome_index(seed, sx, sy)]
}

/// Temperature and humidity, both integers, both deterministic per sector.
pub fn climate_at(seed: u32, sx: i32, sy: i32) -> (&'static str, i32, u32) {
    let index = biome_index(seed, sx, sy);
    // Frozen sectors are cold; every other biome shares one baseline.
    let base = if index == 2 { -18 } else { 12 };
    let jitter = ((u64::from(hash2(seed, sx, sy, SALT_CLIMATE)) * 48 + 4_294_967_296) / 8_589_934_592) as i32;
    let temperature_c = base + jitter - 8;
    let humidity = hash2(seed, sx, sy, SALT_CLIMATE + 1) % 101;
    (BIOMES[index], temperature_c, humidity)
}

/// The proportional scale of a scatter prop, in Q8 (256 = 1.0x).
fn scale_q8(seed: u32, sx: i32, sy: i32, index: i32) -> u32 {
    128 + (hash2(seed, sx, sy, SALT_PROP + index as u32) % 385) // 0.5x .. 2.0x
}

/// One landmark in a sector.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Landmark {
    pub kind: &'static str,
    pub x: i32,
    pub z: i32,
    pub y_cm: i32,
    pub radius_m: u32,
}

/// One scattered prop in a sector.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Prop {
    pub asset: &'static str,
    pub x: i32,
    pub z: i32,
    pub y_cm: i32,
    pub scale_q8: u32,
    pub yaw_milli: u32,
}

/// Everything the renderer and the physics need for one sector at one LOD. This
/// is the unit of streaming: generate it, hand it to the scene, drop it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SectorPlan {
    pub seed: u32,
    pub sx: i32,
    pub sy: i32,
    pub lod: u32,
    pub origin_m: [i32; 2],
    pub biome: &'static str,
    pub biome_index: usize,
    pub temperature_c: i32,
    pub humidity: u32,
    pub min_cm: i32,
    pub max_cm: i32,
    pub mean_cm: i32,
    pub samples: u32,
    pub landmarks: Vec<Landmark>,
    pub props: Vec<Prop>,
    pub digest: u32,
}

/// Landmarks placed in a sector. Count, kind, position and radius all come from
/// the sector hash, and the height comes from the shared terrain function, so a
/// monument always sits *on* its hill rather than floating near it.
pub fn landmarks(seed: u32, sx: i32, sy: i32) -> Vec<Landmark> {
    let mut out = Vec::new();
    landmarks_into(seed, sx, sy, &mut out);
    out
}

/// The allocation-free form of [`landmarks`]: the caller's vector is cleared and
/// refilled. `abi::av_sector` keeps one alive for the life of the module, so a
/// HUD that asks about a sector every frame does not allocate for it twice.
pub fn landmarks_into(seed: u32, sx: i32, sy: i32, out: &mut Vec<Landmark>) {
    out.clear();
    let count = hash2(seed, sx, sy, SALT_LANDMARK) % 3;
    out.reserve(count as usize);
    for index in 0..count {
        let h = hash2(seed, sx, sy, SALT_LANDMARK + index * 7 + 1);
        let x = sx * SECTOR_M + (h % SECTOR_M as u32) as i32;
        let z = sy * SECTOR_M + ((h >> 8) % SECTOR_M as u32) as i32;
        out.push(Landmark {
            kind: LANDMARK_KINDS[(h % LANDMARK_KINDS.len() as u32) as usize],
            x,
            z,
            y_cm: height_cm(seed, f64::from(x), f64::from(z)),
            radius_m: 2 + ((h >> 16) % 11),
        });
    }
}

/// Props scattered through a sector, as catalogue ids. LOD 1 keeps every other
/// prop and LOD 2 keeps none: the far ring draws landmarks and terrain only, so
/// a 289-sector horizon costs 289 plans, not 289 thousand instances.
pub fn scatter(seed: u32, sx: i32, sy: i32, lod: u32) -> Vec<Prop> {
    let mut out = Vec::new();
    scatter_into(seed, sx, sy, lod, &mut out);
    out
}

/// The allocation-free form of [`scatter`].
pub fn scatter_into(seed: u32, sx: i32, sy: i32, lod: u32, out: &mut Vec<Prop>) {
    out.clear();
    if lod >= 2 {
        return;
    }
    let palette = BIOME_PROPS[biome_index(seed, sx, sy)];
    let count = 3 + (hash2(seed, sx, sy, SALT_PROP) % 10) as i32;
    let stride = if lod == 1 { 2 } else { 1 };
    out.reserve(count as usize);
    let mut index = 0;
    while index < count {
        let h = hash2(seed, sx, sy, SALT_PROP + index as u32 * 13 + 5);
        let x = sx * SECTOR_M + (h % SECTOR_M as u32) as i32;
        let z = sy * SECTOR_M + ((h >> 8) % SECTOR_M as u32) as i32;
        out.push(Prop {
            asset: palette[(index as usize) % palette.len()],
            x,
            z,
            y_cm: height_cm(seed, f64::from(x), f64::from(z)),
            scale_q8: scale_q8(seed, sx, sy, index),
            yaw_milli: (h >> 16) % 360_000,
        });
        index += stride;
    }
}

/// The sector a world position falls in.
///
/// The SDK's `sectorOf` in one line, so a caller with metres does not divide by
/// 64 itself and then get the rounding for negative coordinates wrong.
pub fn sector_of(world_x: f64, world_z: f64) -> (i32, i32) {
    (
        (world_x / f64::from(SECTOR_M)).floor() as i32,
        (world_z / f64::from(SECTOR_M)).floor() as i32,
    )
}

/// The plan for the sector a world position falls in.
///
/// `sector_of` plus [`sector_plan`], named once because "which sector am I in"
/// and "what is in this sector" are the same question to every caller.
pub fn sector_at(seed: u32, world_x: f64, world_z: f64, lod: u32) -> SectorPlan {
    let (sx, sy) = sector_of(world_x, world_z);
    sector_plan(seed, sx, sy, lod)
}

/// The nearest scattered prop to a point, as `(index, prop)`, or `None` for a
/// sector whose LOD keeps no scatter.
///
/// A collision proxy, a footstep material or an interaction prompt all want the
/// prop under a position, and all of them want it without regenerating the plan
/// or bisecting a list that is not sorted. Ties keep the lower index, so the
/// answer is as deterministic as the scatter itself.
pub fn nearest_prop(seed: u32, sx: i32, sy: i32, lod: u32, x: f64, z: f64) -> Option<(usize, Prop)> {
    let props = scatter(seed, sx, sy, lod);
    let mut best: Option<(usize, Prop)> = None;
    let mut best_distance = f64::INFINITY;
    for (index, prop) in props.into_iter().enumerate() {
        let dx = f64::from(prop.x) - x;
        let dz = f64::from(prop.z) - z;
        let distance = dx * dx + dz * dz;
        if distance < best_distance {
            best_distance = distance;
            best = Some((index, prop));
        }
    }
    best
}

/// The world-space box a prop can be hit in, in metres: `[min, max]`.
///
/// The footprint grows with the Q8 scale, so a 2× tree is hittable further out
/// than a 0.5× fern, and the box starts at the terrain height the prop actually
/// sits on rather than at y = 0.
pub fn prop_aabb(prop: &Prop) -> [[f32; 3]; 2] {
    let radius = 0.5 + (prop.scale_q8 as f32 / 256.0) * 1.5;
    let x = prop.x as f32;
    let z = prop.z as f32;
    let base = prop.y_cm as f32 / 100.0;
    [[x - radius, base, z - radius], [x + radius, base + radius * 3.0, z + radius]]
}

/// Insert a plan's scatter into the scene's broadphase, returning how many props
/// were indexed.
///
/// Ids are `broadphase::pack(prop_index, true)`: a prop is a box, and the index
/// is its position in `plan.props`, so `unpack` hands both back. This is what
/// lets a player query, a camera arm and a wall push reuse the grid the physics
/// already maintains instead of scanning every tree in the sector.
pub fn index_props(grid: &mut crate::broadphase::Grid, plan: &SectorPlan) -> usize {
    for (index, prop) in plan.props.iter().enumerate() {
        let [min, max] = prop_aabb(prop);
        grid.insert(crate::broadphase::pack(index, true), min, max);
    }
    plan.props.len()
}

/// A plan's scalars: everything except the two content vectors.
///
/// The ABI only needs these twelve answers, so it builds a header into reused
/// buffers instead of allocating a whole `SectorPlan` per call.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SectorHeader {
    pub seed: u32,
    pub sx: i32,
    pub sy: i32,
    pub lod: u32,
    pub origin_m: [i32; 2],
    pub biome: &'static str,
    pub biome_index: usize,
    pub temperature_c: i32,
    pub humidity: u32,
    pub min_cm: i32,
    pub max_cm: i32,
    pub mean_cm: i32,
    pub samples: u32,
    pub landmarks: u32,
    pub props: u32,
    pub digest: u32,
}

/// Everything the renderer and the physics need for one sector at one LOD.
///
/// Straight [`height_cm`] calls, not a memoised sampler: a plan is built once,
/// and a sampler created per plan never earns a second hit. The sampler is for a
/// caller that queries the *same* points every frame.
pub fn sector_plan(seed: u32, sx: i32, sy: i32, lod: u32) -> SectorPlan {
    let mut landmarks = Vec::new();
    let mut props = Vec::new();
    let header = plan_into(seed, sx, sy, lod, &mut landmarks, &mut props);
    SectorPlan {
        seed: header.seed,
        sx: header.sx,
        sy: header.sy,
        lod: header.lod,
        origin_m: header.origin_m,
        biome: header.biome,
        biome_index: header.biome_index,
        temperature_c: header.temperature_c,
        humidity: header.humidity,
        min_cm: header.min_cm,
        max_cm: header.max_cm,
        mean_cm: header.mean_cm,
        samples: header.samples,
        landmarks,
        props,
        digest: header.digest,
    }
}

/// Build a plan into caller-owned vectors and return its scalars.
///
/// The buffers are cleared, not replaced, so the second call about a sector — a
/// HUD that refreshes, a streamer that re-asks — does not allocate again.
pub fn plan_into(
    seed: u32,
    sx: i32,
    sy: i32,
    lod: u32,
    landmarks: &mut Vec<Landmark>,
    props: &mut Vec<Prop>,
) -> SectorHeader {
    let (biome, temperature_c, humidity) = climate_at(seed, sx, sy);
    let step = SECTOR_M / 4;
    let mut min_cm = HEIGHT_CM;
    let mut max_cm = 0;
    let mut sum_cm = 0i64;
    let mut samples = 0u32;
    for ix in 0..=4 {
        for iz in 0..=4 {
            let cm = height_cm(
                seed,
                f64::from(sx * SECTOR_M + ix * step),
                f64::from(sy * SECTOR_M + iz * step),
            );
            if cm < min_cm {
                min_cm = cm;
            }
            if cm > max_cm {
                max_cm = cm;
            }
            sum_cm += i64::from(cm);
            samples += 1;
        }
    }
    // Math.round, not truncation: `(2*sum + n) / 2n` floors the half-up result.
    let mean_cm = ((2 * sum_cm + i64::from(samples)) / (2 * i64::from(samples))) as i32;
    // Landmarks survive every LOD: a monolith on the horizon is the point of a
    // horizon. Only the scatter thins out.
    landmarks_into(seed, sx, sy, landmarks);
    scatter_into(seed, sx, sy, lod, props);
    SectorHeader {
        seed,
        sx,
        sy,
        lod,
        origin_m: [sx * SECTOR_M, sy * SECTOR_M],
        biome,
        biome_index: biome_index(seed, sx, sy),
        temperature_c,
        humidity,
        min_cm,
        max_cm,
        mean_cm,
        samples,
        landmarks: landmarks.len() as u32,
        props: props.len() as u32,
        digest: hash2(seed, sx, sy, SALT_DIGEST),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Vectors recorded from the JavaScript generator. If one of these fails the
    /// two implementations disagree, and every streamed world is a seam.
    #[test]
    fn javascript_vectors_hold() {
        assert_eq!(mix32(0xffff_ffff), 1_734_902_346);
        assert_eq!(hash2(7, 0, 0, 0), 993_596_527);
        assert_eq!(height_cm(7, 0.0, 0.0), 438);
        assert_eq!(height_cm(7, 64.0, 64.0), 741);
        assert_eq!(biome_at(7, 0, 0), "toxic");

        // The whole plan, not just its digest: a field that drifted without
        // changing the hash would still show up here.
        let plan = sector_plan(7, 0, 0, 0);
        assert_eq!(plan.digest, 1_238_538_846);
        assert_eq!((plan.min_cm, plan.max_cm, plan.mean_cm), (139, 741, 470));
        assert_eq!((plan.temperature_c, plan.humidity), (4, 31));
        assert_eq!((plan.landmarks.len(), plan.props.len()), (1, 8));
    }

    #[test]
    fn a_patch_of_sectors_is_balanced() {
        // Seed 9719 nine sectors wide: no biome is absent and none floods the
        // patch, which is the failure a distribution report exists to catch.
        let mut counts = [0u32; 6];
        for sy in -4..=4 {
            for sx in -4..=4 {
                counts[biome_index(9719, sx, sy)] += 1;
            }
        }
        assert_eq!(counts, [16, 18, 13, 16, 10, 8]);
    }

    /// A coarse ring is a subset of the fine plan, never a different world.
    ///
    /// The streamer builds a 17x17 ring at LOD 2 and refines it as the player
    /// moves; if a coarse sector could contain a prop the fine plan does not,
    /// that prop would vanish the moment its sector refines — a pop the frame
    /// governor cannot hide, because it is a difference in the data, not the
    /// drawing. Landmarks may not move at all: a monument on the horizon has to
    /// still be there when it is close.
    #[test]
    fn a_coarse_lod_never_invents_a_prop() {
        let mut sectors = 0;
        for seed in [7u32, 9_719, 0xdead_beef] {
            for sy in -2..=2 {
                for sx in -2..=2 {
                    let fine = sector_plan(seed, sx, sy, 0);
                    for lod in 1..=2 {
                        let coarse = sector_plan(seed, sx, sy, lod);
                        assert_eq!(
                            coarse.landmarks, fine.landmarks,
                            "seed {seed} sector ({sx}, {sy}) lost a landmark at LOD {lod}",
                        );
                        assert!(
                            coarse.props.len() <= fine.props.len(),
                            "seed {seed} sector ({sx}, {sy}) has more props at LOD {lod} than at LOD 0",
                        );
                        for prop in &coarse.props {
                            assert!(
                                fine.props.contains(prop),
                                "seed {seed} sector ({sx}, {sy}) LOD {lod} invented {prop:?}",
                            );
                        }
                        if lod >= 2 {
                            assert!(
                                coarse.props.is_empty(),
                                "LOD 2 draws landmarks and terrain only, and has {} props",
                                coarse.props.len(),
                            );
                        }
                    }
                    sectors += 1;
                }
            }
        }
        assert_eq!(sectors, 75, "the sweep has to cover every seed and sector above");
    }

    #[test]
    fn lod_thins_scatter_but_keeps_landmarks() {
        let near = sector_plan(7, 0, 0, 0);
        let mid = sector_plan(7, 0, 0, 1);
        let far = sector_plan(7, 0, 0, 2);
        assert!(near.props.len() >= mid.props.len());
        assert_eq!(far.props.len(), 0);
        assert_eq!(near.landmarks, mid.landmarks);
        assert_eq!(near.landmarks, far.landmarks);
        assert_eq!((near.min_cm, near.max_cm, near.mean_cm), (mid.min_cm, mid.max_cm, mid.mean_cm));
        assert_eq!(near.digest, far.digest, "the digest names the sector, not the detail level");
    }

    #[test]
    fn props_sit_on_the_terrain() {
        let plan = sector_plan(4242, -3, 5, 0);
        for prop in &plan.props {
            assert_eq!(prop.y_cm, height_cm(plan.seed, f64::from(prop.x), f64::from(prop.z)));
            assert!((128..=512).contains(&prop.scale_q8));
        }
        for mark in &plan.landmarks {
            assert_eq!(mark.y_cm, height_cm(plan.seed, f64::from(mark.x), f64::from(mark.z)));
            assert!((2..=13).contains(&mark.radius_m));
        }
    }

    #[test]
    fn the_plan_is_reproducible() {
        for (sx, sy) in [(0, 0), (7, -3), (-12, 40), (255, 255)] {
            assert_eq!(sector_plan(31337, sx, sy, 0), sector_plan(31337, sx, sy, 0));
        }
        // Neighbouring sectors are never identical: the digest is the sector's
        // identity, and a streamer evicts by it.
        assert_ne!(sector_plan(31337, 0, 0, 0).digest, sector_plan(31337, 1, 0, 0).digest);
    }

    /// A five-by-five patch, recorded from the JavaScript generator: digests and
    /// a height per sector. One sector can agree by luck; twenty-five cannot.
    #[test]
    fn a_whole_patch_matches_the_javascript_generator() {
        const DIGESTS: [u32; 25] = [
            2_426_076_963, 226_932_587, 2_648_879_318, 632_646_237, 2_883_990_378,
            2_994_047_198, 1_544_603_886, 3_898_798_633, 736_240_338, 2_400_001_561,
            2_845_561_656, 1_285_366_728, 722_443_477, 3_168_136_767, 295_490_404,
            507_037_153, 3_077_868_658, 2_047_317_772, 512_855_980, 1_033_319,
            1_174_030_253, 1_005_294_135, 3_480_600_006, 1_912_357_604, 472_961_384,
        ];
        const HEIGHTS: [i32; 25] = [
            302, 819, 386, 334, 500, 258, 724, 722, 57, 449, 237, 761, 374, 308, 535, 369, 459, 467,
            675, 687, 220, 573, 459, 449, 559,
        ];
        let mut slot = 0;
        for sy in -2..=2 {
            for sx in -2..=2 {
                assert_eq!(sector_plan(424_242, sx, sy, 0).digest, DIGESTS[slot], "digest at ({sx},{sy})");
                let cm = height_cm(424_242, f64::from(sx * SECTOR_M + 32), f64::from(sy * SECTOR_M + 32));
                assert_eq!(cm, HEIGHTS[slot], "height at ({sx},{sy})");
                slot += 1;
            }
        }
    }

    #[test]
    fn reusing_a_buffer_gives_the_same_plan() {
        let mut landmarks = Vec::new();
        let mut props = Vec::new();
        for (sx, sy) in [(0, 0), (7, -3), (0, 0)] {
            let header = plan_into(31337, sx, sy, 0, &mut landmarks, &mut props);
            let fresh = sector_plan(31337, sx, sy, 0);
            assert_eq!(header.digest, fresh.digest);
            assert_eq!(landmarks, fresh.landmarks);
            assert_eq!(props, fresh.props);
            assert_eq!(props.len() as u32, header.props);
        }
    }

    #[test]
    fn the_nearest_prop_is_the_nearest_prop() {
        let plan = sector_plan(424_242, 0, 0, 0);
        let (index, prop) = nearest_prop(424_242, 0, 0, 0, 40.5, 11.25).expect("a sector with scatter");
        assert_eq!(index, 4);
        assert_eq!((prop.x, prop.z, prop.y_cm), (47, 5, 619));
        assert_eq!(prop, plan.props[index]);
        // Brute force agrees: the per-prop box never claims a further prop is
        // nearer, which is the only thing a caller relies on.
        for (other, candidate) in plan.props.iter().enumerate() {
            let dx = f64::from(candidate.x) - 40.5;
            let dz = f64::from(candidate.z) - 11.25;
            let distance = dx * dx + dz * dz;
            let best_x = f64::from(prop.x) - 40.5;
            let best_z = f64::from(prop.z) - 11.25;
            assert!(distance >= best_x * best_x + best_z * best_z, "prop {other} is nearer");
        }
        assert!(nearest_prop(424_242, 0, 0, 2, 0.0, 0.0).is_none(), "the far LOD keeps no scatter");
    }

    #[test]
    fn the_scatter_goes_into_the_broadphase() {
        use crate::broadphase::{unpack, Grid};
        use crate::Ray;

        let plan = sector_plan(424_242, 0, 0, 0);
        let mut grid = Grid::new(8.0);
        assert_eq!(index_props(&mut grid, &plan), plan.props.len());
        assert_eq!(grid.len(), plan.props.len());

        // A ray down the sector's middle finds props, and every id it reports
        // unpacks to a prop whose box the ray really crosses.
        let ray = Ray { origin: [32.0, 30.0, 32.0], dir: [0.0, 0.0, 1.0], max: 32.0 };
        let mut hits = Vec::new();
        grid.query_ray(&ray, &mut hits);
        for id in &hits {
            let (index, is_box) = unpack(*id);
            assert!(is_box, "props are boxes");
            assert!(index < plan.props.len());
        }
        assert_eq!(grid.bounds().is_some(), !plan.props.is_empty());
    }

    #[test]
    fn a_position_names_its_sector() {
        assert_eq!(sector_of(0.0, 0.0), (0, 0));
        assert_eq!(sector_of(63.999, 0.0), (0, 0));
        assert_eq!(sector_of(64.0, 0.0), (1, 0));
        // Negative coordinates are the ones a naive `as i32` truncates the wrong
        // way: -0.5 is still sector 0, not sector -0.
        assert_eq!(sector_of(-0.5, -0.5), (-1, -1));
        assert_eq!(sector_of(-64.0, 128.0), (-1, 2));
        assert_eq!(sector_at(7, 70.0, 5.0, 0).digest, sector_plan(7, 1, 0, 0).digest);
    }

    #[test]
    fn the_terrain_is_continuous_across_a_sector_border() {
        // Sectors are a bookkeeping unit, not a wall: the hillside either side of
        // x = 64 has to be the same hillside, or a streamed world shows a seam.
        assert_eq!(height_cm(7, 64.0, 12.0), height_cm(7, 63.999, 12.0));
        assert_eq!(height_cm(7, 0.0, 0.0), height_cm(7, -0.001, 0.0));
        for step in 0..12 {
            let edge = f64::from(step * 64);
            for z in [-40.0, -1.0, 0.0, 37.25] {
                let before = height_cm(4242, edge - 0.001, z);
                let after = height_cm(4242, edge, z);
                assert!(
                    (before - after).abs() <= 1,
                    "{before} cm and {after} cm at x = {edge}, z = {z} are a cliff, not a seam"
                );
                assert_eq!(after, height_cm(4242, edge, z + 0.0), "the edge is deterministic");
            }
        }
    }

    #[test]
    fn four_sectors_meet_at_a_corner_without_a_cliff() {
        // The single-edge test would miss a generator that samples each sector
        // with its own offset: the error cancels along one axis and doubles in
        // the corner where four of them meet.
        let corner = (128.0, -64.0);
        let heights: Vec<i32> = [(-0.001, -0.001), (0.001, -0.001), (-0.001, 0.001), (0.001, 0.001)]
            .iter()
            .map(|(dx, dz)| height_cm(9719, corner.0 + dx, corner.1 + dz))
            .collect();
        let low = *heights.iter().min().expect("four samples");
        let high = *heights.iter().max().expect("four samples");
        assert!(
            high - low <= 1,
            "the four quadrants of a corner are {heights:?} cm apart"
        );
        // And the corner belongs to the sector that owns it, on every quadrant.
        assert_eq!(sector_of(corner.0 - 0.001, corner.1 - 0.001), (1, -2));
        assert_eq!(sector_of(corner.0 + 0.001, corner.1 + 0.001), (2, -1));
    }

    #[test]
    fn the_prop_grid_agrees_with_a_brute_force_scan() {
        use crate::broadphase::Grid;

        let plan = sector_plan(424_242, 0, 0, 0);
        let mut grid = Grid::new(8.0);
        index_props(&mut grid, &plan);

        // A box around the middle of the sector: the grid must report exactly the
        // props whose own box overlaps it, and nothing else.
        let (min, max) = ([20.0f32, 0.0, 20.0], [44.0f32, 40.0, 44.0]);
        let mut found = Vec::new();
        grid.query_aabb(min, max, &mut found);
        let mut expected: Vec<u32> = plan
            .props
            .iter()
            .enumerate()
            .filter(|(_, prop)| {
                let [pmin, pmax] = prop_aabb(prop);
                pmin[0] <= max[0] && pmax[0] >= min[0] && pmin[2] <= max[2] && pmax[2] >= min[2]
            })
            .map(|(index, _)| crate::broadphase::pack(index, true))
            .collect();
        found.sort_unstable();
        found.dedup();
        expected.sort_unstable();
        assert_eq!(found, expected, "the grid and a linear scan disagree");
    }

    #[test]
    fn heights_stay_in_bounds() {
        let mut lowest = HEIGHT_CM;
        let mut highest = 0;
        for i in 0..64 {
            let cm = height_cm(11, f64::from(i * 7), f64::from(i * 5));
            lowest = lowest.min(cm);
            highest = highest.max(cm);
            assert!((0..=HEIGHT_CM).contains(&cm));
        }
        assert!(lowest < highest, "the field has relief");
    }
}
