//! The engine's hot queries, measured rather than argued about.
//!
//! `cargo bench -p avante-engine --bench queries` prints a table; `--baseline`
//! records that table and `--check` gates a later run against it. The harness
//! that does it — best-of-five timing, a calibration row, a three-attempt retry
//! — lives in `support/`, so the media bench is gated exactly like this one.

use std::hint::black_box;

use avante_engine::{step_body, Aabb, Input, Ray, World};

#[path = "support/mod.rs"]
mod support;

use support::{report, Result};

const CHECK_BUDGET: usize = 500_000;
// The last count is a busy arena: 10 000 targets and 10 000 boxes is where a
// broadphase stops being a formality, and a number taken only below it says
// nothing about the scene a real match reaches.
const ENTITY_COUNTS: [usize; 5] = [16, 128, 1_024, 4_096, 10_000];

fn main() {
    support::run(measure);
}

/// One pass over every row: the calibration first, then each query at each size.
fn measure() -> Vec<Result> {
    // One row that does not touch the engine at all, measured the same way as the
    // rest. The check scales every other row by how far this one has moved, so a
    // slower host or a busier container moves the baseline with it instead of
    // failing every query for a reason that is not the engine.
    let mut results = vec![support::calibrate(0)];

    for count in ENTITY_COUNTS {
        let ray_world = ray_world(count);
        let ray = Ray {
            origin: [0.0, 1.65, 0.0],
            dir: [0.0, 0.0, -1.0],
            max: 100.0,
        };
        let iterations = (CHECK_BUDGET / count).max(128);

        results.push(report("raycast miss", count, iterations, || {
            black_box(black_box(&ray_world).raycast(black_box(&ray)));
        }));

        // A ray aimed straight at the first collider. The miss above is a *near*
        // miss, so it still hands the shapes in the cells it crosses to the
        // narrow phase: these two rows compare hit and miss, not walk and
        // broadphase.
        let (target_x, target_z) = collider_position(0);
        let aimed = Ray {
            origin: [target_x, 1.65, target_z + 20.0],
            dir: [0.0, 0.0, -1.0],
            max: 40.0,
        };
        results.push(report("raycast hit", count, iterations, || {
            black_box(black_box(&ray_world).raycast(black_box(&aimed)));
        }));

        // A hundred metres of open ground beside the arena: no collider in any
        // cell the ray crosses. The near miss above still hands its cells to the
        // narrow phase, so it cannot show what walking empty space costs; this
        // row is what the per-axis plane skip exists for.
        let lane = Ray { origin: [400.0, 1.65, 0.0], dir: [-1.0, 0.0, 0.0], max: 100.0 };
        results.push(report("raycast lane miss", count, iterations, || {
            black_box(black_box(&ray_world).raycast(black_box(&lane)));
        }));

        // A street with a building either side of every block, and a ray fired
        // down the middle of it. The façades sit in the ray's own cells, so every
        // shape the walk meets is a narrow-phase miss — but they occupy its x and
        // y coordinates, which is exactly what stops the walk from concluding
        // anything about the way ahead. Only the stretch of z between blocks is
        // free, and that is the case the per-axis skip exists for: the lane above
        // has no shape on any coordinate, so it stops on its first cell.
        let street = street_world(count);
        let middle = Ray {
            origin: [0.0, 1.65, 0.0],
            dir: [0.0, 0.0, -1.0],
            max: 100.0,
        };
        results.push(report("raycast street miss", count, iterations, || {
            black_box(black_box(&street).raycast(black_box(&middle)));
        }));

        // The box query on its own, not the body step that wraps it: the cells a
        // 0.35 m body reaches around the origin of the arena. Every cell the box
        // spans costs one bucket lookup, so this is the row that shows what the
        // cell index is worth — and the only one that isolates it.
        let mut reach = Vec::new();
        let low = [-0.4, 0.75, -0.4];
        let high = [0.4, 2.55, 0.4];
        results.push(report("query_aabb (broadphase)", count, iterations, || {
            let grid = black_box(&ray_world.grid);
            grid.query_aabb(black_box(low), black_box(high), black_box(&mut reach));
            black_box(reach.len());
        }));

        // Re-inserting a shape exactly where it already is: what a body stepping
        // a few centimetres inside its own cell asks for, every fixed tick. The
        // buckets name ids rather than boxes, so this has to cost a comparison
        // per cell and nothing else — it used to cost a full remove and insert.
        let (first_x, first_z) = collider_position(0);
        let grip_low = [first_x - 0.35, 1.3, first_z - 0.35];
        let grip_high = [first_x + 0.35, 2.0, first_z + 0.35];
        let mut moving = crate::ray_world(count);
        results.push(report("grid reinsert (same cell)", count, iterations, || {
            let grid = black_box(&mut moving.grid);
            grid.insert(black_box(0), black_box(grip_low), black_box(grip_high));
            black_box(grid.cells());
        }));

        // Both borrow flavours of both questions. When the shared and the
        // reusing rows differ, the cost is in the query path rather than in the
        // grid, which is the distinction that decides what to fix.
        let mut hot_world = crate::ray_world(count);
        results.push(report("raycast_mut miss", count, iterations, || {
            black_box(black_box(&mut hot_world).raycast_mut(black_box(&ray)));
        }));
        results.push(report("raycast_mut hit", count, iterations, || {
            black_box(black_box(&mut hot_world).raycast_mut(black_box(&aimed)));
        }));

        for contact in [false, true] {
            let walls = walls(count, contact);
            let name = if contact {
                "step_body with contact"
            } else {
                "step_body without contact"
            };
            results.push(report(name, count, iterations, || {
                let mut position = black_box([0.0, 1.65, 0.0]);
                let mut velocity = black_box([0.0, 0.0, 0.0]);
                step_body(
                    &mut position,
                    &mut velocity,
                    1.0 / 120.0,
                    black_box(&walls),
                    0.35,
                    0.0,
                );
                black_box((position, velocity));
            }));
        }

        // The same body step with the grid in front of it: the rows above hand
        // the free function every door in the district, and this one lets the
        // world collect only the cells a body of that reach can touch.
        let mut walk_world = crate::ray_world(count);
        let input = Input {
            forward: 1.0,
            ..Input::default()
        };
        results.push(report("step_walk (broadphase)", count, iterations, || {
            // A step moves the walker; reset it so every iteration asks the same
            // question of the same cells.
            let world = black_box(&mut walk_world);
            world.player = [0.0, 1.65, 0.0];
            world.velocity = [0.0, 0.0, 0.0];
            world.step_walk(black_box(&input));
            black_box(world.player);
        }));

        // The host is sampled through the pass, not only at the start: a
        // container that shares its quota with another build can be fast while
        // the first rows run and slow by the last ones, and a single early sample
        // would blame that on the ten-thousand-shape queries.
        if count == ENTITY_COUNTS[2] {
            results.push(support::calibrate(1));
        }
    }
    results.push(support::calibrate(2));

    results
}

fn ray_world(count: usize) -> World {
    let mut world = World::new(1);
    for index in 0..count {
        let (x, z) = collider_position(index);
        world.spawn_target(x, 1.65, z, 0.35);
        world.spawn_box([x - 0.25, 1.0, z - 0.25], [x + 0.25, 2.0, z + 0.25]);
    }
    world
}

/// A street with a building either side of every block. Blocks are `PITCH` apart
/// and `DEPTH` deep, so each one fills two fine cells and leaves the third free:
/// the walk can only cross a gap between blocks by proving that plane empty.
/// The façades are `SETBACK` from the middle of the street, which puts them in
/// the ray's own cells — the ray passes them, it does not stop at them.
fn street_world(count: usize) -> World {
    const PITCH: f32 = 24.0;
    const DEPTH: f32 = 12.0;
    const TOP: f32 = 16.0;
    const HALF: f32 = 3.0;
    const SETBACK: f32 = 4.5;

    let mut world = World::new(1);
    for index in 0..count {
        let block = (index / 2) as f32;
        let side = if index % 2 == 0 { -1.0 } else { 1.0 };
        let near = -(block * PITCH + TOP);
        let x = side * SETBACK;
        world.spawn_box([x - HALF, 0.0, near], [x + HALF, 9.0, near + DEPTH]);
    }
    world
}

fn walls(count: usize, contact: bool) -> Vec<Aabb> {
    let mut walls = Vec::with_capacity(count);
    if contact {
        walls.push(Aabb::new([-0.5, 1.0, -0.5], [0.5, 2.0, 0.5]));
    }
    while walls.len() < count {
        let (x, z) = collider_position(walls.len());
        walls.push(Aabb::new(
            [x - 0.25, 1.0, z - 0.25],
            [x + 0.25, 2.0, z + 0.25],
        ));
    }
    walls
}

fn collider_position(index: usize) -> (f32, f32) {
    let x = (index % 32) as f32 * 2.0 - 31.0 + 0.37;
    let z = -10.0 - (index / 32) as f32 * 2.0;
    (x, z)
}
