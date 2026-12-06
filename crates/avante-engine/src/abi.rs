//! The browser boundary.
//!
//! Deliberately raw: no `wasm-bindgen`, no glue file, no npm build step. The
//! module the linker produces exports `memory` and these functions, and the
//! TypeScript runtime reads plain floats out of one buffer. That means a Vercel
//! build with no Rust toolchain still succeeds — it ships the committed `.wasm`
//! — and a browser without WebAssembly falls back to the JavaScript runtime.

use crate::{Input, World};
use std::cell::UnsafeCell;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::OnceLock;

struct Global(UnsafeCell<World>);
// One world, one thread: a browser module is single-threaded, and the games
// step it from the frame loop that owns it.
unsafe impl Sync for Global {}

static WORLD: OnceLock<Global> = OnceLock::new();

fn world() -> &'static mut World {
    let cell = WORLD.get_or_init(|| Global(UnsafeCell::new(World::new(0x5eed_1234))));
    unsafe { &mut *cell.0.get() }
}

/// The float block the runtime reads each frame. Fixed layout, documented in
/// `lib/avante/engine.js` — the two must move together.
const STATE_LEN: usize = 20;

/// One buffer with interior mutability, so the module has no `static mut` in it:
/// the browser imports none of this, and a future edition will not break it.
struct Buf<T>(UnsafeCell<T>);
unsafe impl<T> Sync for Buf<T> {}

static STATE: Buf<[f32; STATE_LEN]> = Buf(UnsafeCell::new([0.0; STATE_LEN]));
static HIT_ENTITY: AtomicU32 = AtomicU32::new(u32::MAX);
static HIT_TARGET: AtomicU32 = AtomicU32::new(0);
static JSON: Buf<Option<String>> = Buf(UnsafeCell::new(None));

/// `queries, candidates, hits, shapes, cells, broadphase` — counters a HUD or a
/// profiler can read instead of guessing whether the grid is earning its keep.
const STATS_LEN: usize = 6;
static STATS: Buf<[f32; STATS_LEN]> = Buf(UnsafeCell::new([0.0; STATS_LEN]));

/// One sector's summary, in the order documented on `av_sector`:
/// `originX, originZ, minCm, maxCm, meanCm, temperatureC, humidity,
/// biomeIndex, landmarks, props, samples, lod`. Twelve floats is enough for a
/// debug overlay or a streamer to decide without copying the whole plan across
/// the boundary; the full plan (with every prop) is what the SDK generates.
const SECTOR_LEN: usize = 12;
static SECTOR: Buf<[f32; SECTOR_LEN]> = Buf(UnsafeCell::new([0.0; SECTOR_LEN]));

/// The plan's content vectors, kept between calls so asking about a sector twice
/// does not allocate twice. They are internal: the block above is what crosses
/// the boundary.
static SECTOR_LANDMARKS: Buf<Vec<crate::procgen::Landmark>> = Buf(UnsafeCell::new(Vec::new()));
static SECTOR_PROPS: Buf<Vec<crate::procgen::Prop>> = Buf(UnsafeCell::new(Vec::new()));

fn pack_state() -> *const f32 {
    let world = world();
    let state = unsafe { &mut *STATE.0.get() };
    state[0] = world.player[0];
    state[1] = world.player[1];
    state[2] = world.player[2];
    state[3] = world.velocity[0];
    state[4] = world.velocity[1];
    state[5] = world.velocity[2];
    state[6] = world.ticks as f32;
    state[7] = world.fired as f32;
    state[8] = world.hits as f32;
    state[9] = world.headshots as f32;
    state[10] = world.alive_targets() as f32;
    state[11] = world.distance;
    state[12] = world.car.speed;
    state[13] = world.car.gear as f32;
    state[14] = world.car.rpm;
    state[15] = world.car.boost;
    state[16] = if world.driving { 1.0 } else { 0.0 };
    state[17] = world.car.drift;
    state[18] = if world.car.handbrake { 1.0 } else { 0.0 };
    state[19] = world.fixed;
    state.as_ptr()
}

/// Start a fresh scene. A seed of 0 is a valid seed and is replaced inside the
/// engine, so the browser can pass whatever it has.
#[no_mangle]
pub extern "C" fn av_init(seed: u32) -> u32 {
    let cell = WORLD.get_or_init(|| Global(UnsafeCell::new(World::new(seed as u64))));
    let world = unsafe { &mut *cell.0.get() };
    *world = World::new(seed as u64);
    HIT_ENTITY.store(u32::MAX, Ordering::Relaxed);
    state_len()
}

#[no_mangle]
pub extern "C" fn av_state_len() -> u32 {
    STATE_LEN as u32
}

#[no_mangle]
pub extern "C" fn av_state() -> *const f32 {
    pack_state()
}

#[no_mangle]
pub extern "C" fn av_spawn_target(x: f32, y: f32, z: f32, r: f32) -> u32 {
    world().spawn_target(x, y, z, r).index
}

#[no_mangle]
pub extern "C" fn av_spawn_box(minx: f32, miny: f32, minz: f32, maxx: f32, maxy: f32, maxz: f32) -> u32 {
    world().spawn_box([minx, miny, minz], [maxx, maxy, maxz]).index
}

/// Move a target by its entity index. The studio's inspector edits through
/// this, so a change lands in the simulation the next step, not in a copy.
#[no_mangle]
pub extern "C" fn av_move_target(index: u32, x: f32, y: f32, z: f32) -> u32 {
    // Through the world so the broadphase moves with the target.
    u32::from(world().move_target(index, x, y, z))
}

#[no_mangle]
pub extern "C" fn av_respawn_target() -> i32 {
    world().respawn_target().map(|target| target.entity.index as i32).unwrap_or(-1)
}

/// Fire one ray. Returns the distance travelled, or -1 for a miss; the entity
/// it hit is read with `av_last_hit`.
#[no_mangle]
pub extern "C" fn av_ray(ox: f32, oy: f32, oz: f32, dx: f32, dy: f32, dz: f32, max: f32) -> f32 {
    let world = world();
    let before = world.player;
    world.player = [ox, oy, oz];
    let hit = world.fire([dx, dy, dz], max, 0.22);
    world.player = before;
    match hit {
        Some(found) => {
            HIT_ENTITY.store(found.entity.index, Ordering::Relaxed);
            HIT_TARGET.store(if found.target { 1 } else { 0 }, Ordering::Relaxed);
            found.t
        }
        None => {
            HIT_ENTITY.store(u32::MAX, Ordering::Relaxed);
            HIT_TARGET.store(0, Ordering::Relaxed);
            -1.0
        }
    }
}

/// A ray that answers without counting as a shot: the camera's spring arm, a
/// ground snap, a line-of-sight check. Same nearest-hit rule, no counters.
#[no_mangle]
pub extern "C" fn av_query(ox: f32, oy: f32, oz: f32, dx: f32, dy: f32, dz: f32, max: f32) -> f32 {
    let ray = crate::Ray { origin: [ox, oy, oz], dir: [dx, dy, dz], max };
    // The camera arm and the line-of-sight check run every frame, so they take
    // the path that reuses the candidate buffer instead of allocating.
    match world().raycast_mut(&ray) {
        Some(found) => {
            HIT_ENTITY.store(found.entity.index, Ordering::Relaxed);
            HIT_TARGET.store(if found.target { 1 } else { 0 }, Ordering::Relaxed);
            found.t
        }
        None => {
            HIT_ENTITY.store(u32::MAX, Ordering::Relaxed);
            HIT_TARGET.store(0, Ordering::Relaxed);
            -1.0
        }
    }
}

#[no_mangle]
pub extern "C" fn av_last_hit_target() -> u32 {
    HIT_TARGET.load(Ordering::Relaxed)
}

#[no_mangle]
pub extern "C" fn av_last_hit() -> u32 {
    HIT_ENTITY.load(Ordering::Relaxed)
}

/// Step real frame time through the fixed accumulator. Flags are a bitfield so
/// the signature stays short enough to call from JS without an allocator:
/// 1 fire, 2 jump, 4 auto-shift, 8 handbrake.
#[no_mangle]
pub extern "C" fn av_advance(dt: f32, forward: f32, right: f32, throttle: f32, brake: f32, steer: f32, flags: u32) -> u32 {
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
    let steps = world().advance(dt, &input);
    pack_state();
    steps
}

#[no_mangle]
pub extern "C" fn av_set_driving(on: u32) {
    let world = world();
    world.driving = on != 0;
    if world.driving {
        world.player[1] = 0.7;
    } else {
        world.player[1] = 1.65;
    }
}

#[no_mangle]
pub extern "C" fn av_shift(up: u32) -> u32 {
    world().car.shift(up != 0) as u32
}

/// The scene as a cartridge. The pointer stays valid until the next call, which
/// is enough for the runtime to copy it out in the same tick.
#[no_mangle]
pub extern "C" fn av_json() -> *const u8 {
    let json = world().to_json();
    let slot = unsafe { &mut *JSON.0.get() };
    *slot = Some(json);
    slot.as_ref().map(|text| text.as_ptr()).unwrap_or(std::ptr::null())
}

#[no_mangle]
pub extern "C" fn av_stats() -> *const f32 {
    let stats = world().stats();
    let out = unsafe { &mut *STATS.0.get() };
    out[0] = stats.queries as f32;
    out[1] = stats.candidates as f32;
    out[2] = stats.hits as f32;
    out[3] = stats.shapes as f32;
    out[4] = stats.cells as f32;
    out[5] = if stats.broadphase { 1.0 } else { 0.0 };
    out.as_ptr()
}

#[no_mangle]
pub extern "C" fn av_stats_len() -> u32 {
    STATS_LEN as u32
}

/// Terrain height at a world position, in centimetres.
///
/// The sector generator is the one piece of world maths a physics probe, a
/// ground snap and the renderer all need, so it is in the module rather than
/// only in JavaScript. Same seed and point as `procgen::height_cm` in the SDK →
/// same integer, which is what `scripts/smoke-sdk.mjs` asserts on both sides.
#[no_mangle]
pub extern "C" fn av_height(seed: u32, x: f64, z: f64) -> u32 {
    crate::procgen::height_cm(seed, x, z) as u32
}

/// One sector's summary as a pointer into the module's own float block.
///
/// Deliberately not per frame: this allocates the plan's landmark and prop
/// vectors. It exists so a HUD, a streamer or a bug report can ask the engine
/// what a sector contains without reimplementing the generator.
#[no_mangle]
pub extern "C" fn av_sector(seed: u32, sx: i32, sy: i32, lod: u32) -> *const f32 {
    let landmarks = unsafe { &mut *SECTOR_LANDMARKS.0.get() };
    let props = unsafe { &mut *SECTOR_PROPS.0.get() };
    let plan = crate::procgen::plan_into(seed, sx, sy, lod, landmarks, props);
    let block = unsafe { &mut *SECTOR.0.get() };
    block[0] = plan.origin_m[0] as f32;
    block[1] = plan.origin_m[1] as f32;
    block[2] = plan.min_cm as f32;
    block[3] = plan.max_cm as f32;
    block[4] = plan.mean_cm as f32;
    block[5] = plan.temperature_c as f32;
    block[6] = plan.humidity as f32;
    block[7] = plan.biome_index as f32;
    block[8] = plan.landmarks as f32;
    block[9] = plan.props as f32;
    block[10] = plan.samples as f32;
    block[11] = plan.lod as f32;
    block.as_ptr()
}

/// One sector's summary for the sector a world position falls in.
///
/// `procgen::sector_of` plus [`av_sector`]: a caller holding metres does not do
/// the division, and so cannot get the negative-coordinate rounding wrong.
#[no_mangle]
pub extern "C" fn av_sector_at(seed: u32, x: f64, z: f64, lod: u32) -> *const f32 {
    let (sx, sy) = crate::procgen::sector_of(x, z);
    av_sector(seed, sx, sy, lod)
}

/// A sector's biome as an index into `procgen::BIOMES`.
///
/// A caller that only needs the label should not pay for a plan: no height
/// samples, no scatter, no allocation.
#[no_mangle]
pub extern "C" fn av_biome(seed: u32, sx: i32, sy: i32) -> u32 {
    crate::procgen::biome_index(seed, sx, sy) as u32
}

#[no_mangle]
pub extern "C" fn av_sector_len() -> u32 {
    SECTOR_LEN as u32
}

/// A sector's identity hash. Returned as `u32`, never as a float: the digest is
/// the full 32 bits, and rounding it would let two sectors collide in a cache
/// that keys on it.
#[no_mangle]
pub extern "C" fn av_sector_digest(seed: u32, sx: i32, sy: i32, lod: u32) -> u32 {
    crate::procgen::sector_plan(seed, sx, sy, lod).digest
}

#[no_mangle]
pub extern "C" fn av_json_len() -> u32 {
    let slot = unsafe { &*JSON.0.get() };
    slot.as_ref().map(|json| json.len() as u32).unwrap_or(0)
}

fn state_len() -> u32 {
    STATE_LEN as u32
}
