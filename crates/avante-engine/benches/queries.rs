//! The engine's hot queries, measured rather than argued about.
//!
//! `cargo bench -p avante-engine --bench queries` prints a table. Two flags make
//! it useful on a machine that has run it before:
//!
//! ```text
//! --baseline <path>   record this run as a baseline (one TSV row per query)
//! --check <path>      compare against a baseline and fail on a real regression
//! ```
//!
//! There is no cargo benchmark harness here on purpose: a plain `main` runs on
//! stable Rust, needs no dependency, and can carry its own baseline format. The
//! numbers are medians of five timed batches, so one descheduled run cannot move
//! them much — but this host is still noisy, so the check threshold is 25 % plus
//! half a nanosecond rather than a single-digit percentage.

use std::collections::HashMap;
use std::hint::black_box;
use std::time::{Duration, Instant};

use avante_engine::{step_body, Aabb, Input, Ray, World};

const SAMPLES: usize = 5;
const CHECK_BUDGET: usize = 500_000;
// The last count is a busy arena: 10 000 targets and 10 000 boxes is where a
// broadphase stops being a formality, and a number taken only below it says
// nothing about the scene a real match reaches.
const ENTITY_COUNTS: [usize; 5] = [16, 128, 1_024, 4_096, 10_000];

/// A regression has to be this much slower than the baseline before it fails:
/// this VM's measurements move by a few percent between identical runs.
const REGRESSION: f64 = 1.25;
/// ...and this much in absolute terms, so a 0.4 ns query does not fail on noise.
const FLOOR_NS: f64 = 0.5;

struct Result {
    name: &'static str,
    count: usize,
    ns: f64,
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let baseline = flag(&args, "--baseline");
    let check = flag(&args, "--check");

    let mut results = Vec::new();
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
    }

    if let Some(path) = baseline {
        write_baseline(&path, &results);
    }
    if let Some(path) = check {
        check_baseline(&path, &results);
    }
}

fn flag(args: &[String], name: &str) -> Option<String> {
    let index = args.iter().position(|arg| arg == name)?;
    args.get(index + 1).cloned()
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

fn report(name: &'static str, count: usize, iterations: usize, mut operation: impl FnMut()) -> Result {
    for _ in 0..(iterations / 10).max(32) {
        operation();
    }

    let mut samples = [Duration::ZERO; SAMPLES];
    for sample in &mut samples {
        let started = Instant::now();
        for _ in 0..iterations {
            operation();
        }
        *sample = started.elapsed();
    }
    samples.sort_unstable();

    let ns_per_query = samples[SAMPLES / 2].as_nanos() as f64 / iterations as f64;
    println!(
        "{name}: per_kind={count}, iterations={iterations}, median={ns_per_query:.1} ns/query, throughput={:.0} queries/s",
        1_000_000_000.0 / ns_per_query
    );
    Result { name, count, ns: ns_per_query }
}

/// Rows are `name<TAB>count<TAB>nanoseconds`. A `#` line is a comment, so the
/// file is readable in a diff and impossible to mistake for a binary.
fn write_baseline(path: &str, results: &[Result]) {
    let mut text = String::from("# avante-engine benchmark baseline\n# name\tcount\tns_per_query\n");
    for result in results {
        text.push_str(&format!("{}\t{}\t{:.3}\n", result.name, result.count, result.ns));
    }
    if let Err(error) = std::fs::write(path, text) {
        eprintln!("bench: cannot write {path}: {error}");
        std::process::exit(1);
    }
    println!("\nbench: recorded {} results in {path}", results.len());
}

fn check_baseline(path: &str, results: &[Result]) {
    let text = match std::fs::read_to_string(path) {
        Ok(text) => text,
        Err(error) => {
            eprintln!("bench: cannot read {path}: {error}");
            std::process::exit(1);
        }
    };

    let mut baseline = HashMap::new();
    for line in text.lines() {
        if line.starts_with('#') || line.trim().is_empty() {
            continue;
        }
        let mut fields = line.split('\t');
        let (Some(name), Some(count), Some(ns)) = (fields.next(), fields.next(), fields.next()) else {
            continue;
        };
        if let (Ok(count), Ok(ns)) = (count.parse::<usize>(), ns.parse::<f64>()) {
            baseline.insert((name.to_string(), count), ns);
        }
    }

    let mut failures = 0;
    let mut compared = 0;
    for result in results {
        let Some(previous) = baseline.get(&(result.name.to_string(), result.count)) else {
            println!("bench: {} @ {} has no baseline row", result.name, result.count);
            continue;
        };
        compared += 1;
        let allowed = previous * REGRESSION + FLOOR_NS;
        let delta = (result.ns - previous) / previous * 100.0;
        if result.ns > allowed {
            failures += 1;
            println!(
                "bench: ✖ {} @ {} is {delta:+.1}% ({:.1} ns, baseline {:.1} ns)",
                result.name, result.count, result.ns, previous
            );
        } else {
            println!(
                "bench: {} @ {} is {delta:+.1}% ({:.1} ns, baseline {:.1} ns)",
                result.name, result.count, result.ns, previous
            );
        }
    }

    if compared == 0 {
        eprintln!("bench: {path} has no row that matches this run; record it with --baseline");
        std::process::exit(1);
    }
    if failures > 0 {
        eprintln!("bench: {failures} of {compared} queries regressed against {path}");
        std::process::exit(1);
    }
    println!("bench: {compared} queries within {:.0}% of {path}", (REGRESSION - 1.0) * 100.0);
}
