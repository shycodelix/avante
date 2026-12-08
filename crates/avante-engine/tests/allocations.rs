//! The roadmap asked for a number before anything was cached: how much does one
//! fixed step allocate? The answer is in the assertions below, measured by a
//! counting global allocator rather than argued about in a comment.
//!
//! This lives in its own test binary because a global allocator is per binary,
//! and a count taken while other tests allocate on other threads says nothing.
//! It is not a bench: a step that allocates nothing has no nanoseconds per
//! allocation to record, and the number worth failing on is the count.
//!
//! Measured here: a step allocates **zero** in steady state. The only allocation
//! a moving world makes is the broadphase taking a grid cell it has not indexed
//! yet — once per new patch of terrain, not once per step — which is why the
//! second measured window is the one that has to be exactly zero.

use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering};

use avante_engine::{Input, World};

/// Every allocation this binary makes, so a measured window can be a delta.
static ALLOCATIONS: AtomicUsize = AtomicUsize::new(0);

struct Counting;

unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        ALLOCATIONS.fetch_add(1, Ordering::Relaxed);
        unsafe { System.alloc(layout) }
    }

    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }

    unsafe fn realloc(&self, ptr: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
        ALLOCATIONS.fetch_add(1, Ordering::Relaxed);
        unsafe { System.realloc(ptr, layout, new_size) }
    }
}

#[global_allocator]
static ALLOCATOR: Counting = Counting;

fn input() -> Input {
    Input {
        forward: 1.0,
        right: 0.35,
        throttle: 0.0,
        brake: 0.0,
        steer: 0.0,
        jump: false,
        fire: false,
        auto_shift: true,
        handbrake: false,
    }
}

/// A street with a building either side of the walker: enough shapes that the
/// broadphase fills the wall buffer on each step, which is the part a naive
/// implementation would allocate.
fn street() -> World {
    let mut world = World::new(7);
    for block in 0..24 {
        let near = -(block as f32 * 12.0) - 8.0;
        world.spawn_box([-4.5, 0.0, near], [-1.5, 9.0, near + 6.0]);
        world.spawn_box([1.5, 0.0, near], [4.5, 9.0, near + 6.0]);
    }
    world.player = [0.0, 1.65, 0.0];
    world
}

fn measure<F>(world: &mut World, steps: usize, mut step: F) -> usize
where
    F: FnMut(&mut World),
{
    let before = ALLOCATIONS.load(Ordering::SeqCst);
    for _ in 0..steps {
        step(world);
    }
    ALLOCATIONS.load(Ordering::SeqCst) - before
}

#[test]
fn a_walk_step_allocates_nothing_once_it_is_past_the_terrain_it_has_indexed() {
    let mut world = street();
    let input = input();

    // Warm-up: the buffers grow here, and the walk reaches the first terrain.
    let _ = measure(&mut world, 1_000, |world| world.step_walk(&input));
    let first = measure(&mut world, 1_000, |world| world.step_walk(&input));
    let second = measure(&mut world, 1_000, |world| world.step_walk(&input));

    assert!(
        first <= 1,
        "a 1 000-step walk allocated {first} times; only the broadphase taking new \
         terrain may allocate, so a per-step allocation is the finding the roadmap \
         asked for — reuse scratch storage and update docs/PROCEDURAL.md"
    );
    assert_eq!(
        second, 0,
        "a settled 1 000-step walk allocated {second} times; the frame budget is \
         about this number, not the one-off growth above"
    );
}

#[test]
fn a_drive_step_allocates_nothing_inside_terrain_the_grid_already_holds() {
    // A walled arena: the car leaves it at a few metres per second and would
    // keep taking new grid cells for as long as it travelled — that growth is
    // distance, not a step cost. Inside the walls the grid is settled, so any
    // allocation here is the per-step kind the roadmap asked about.
    let mut world = street();
    for (x, z) in [(-14.0, -14.0), (12.0, -14.0), (-14.0, 12.0), (12.0, 12.0)] {
        world.spawn_box([x, 0.0, z], [x + 2.0, 9.0, z + 2.0]);
    }
    let input = input();

    let _ = measure(&mut world, 2_000, |world| world.step_drive(&input));
    let allocated = measure(&mut world, 1_000, |world| world.step_drive(&input));

    assert_eq!(
        allocated, 0,
        "a settled 1 000-step drive allocated {allocated} times; the car is inside \
         terrain the grid already indexed, so this is a per-step allocation"
    );
}
