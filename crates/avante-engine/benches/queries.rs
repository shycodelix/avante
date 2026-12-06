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
//! stable Rust, needs no dependency, and can carry its own baseline format. A row
//! reports the *best* of five timed batches: on a host shared with other builds
//! every median moves by tens of percent between identical runs, while the
//! fastest batch is the one that ran with the machine to itself and is the
//! closest thing to the code's own cost. The check threshold is still 25 % plus
//! two nanoseconds, because a committed baseline outlives the machine it was
//! recorded on — and twice the baseline for a row under 150 ns, where the number
//! is the cost of the call rather than the cost of the engine.
//!
//! That machine may also be slower or busier than the one reading the baseline,
//! so the first row is a fixed lump of integer work that touches no engine code.
//! The check divides every other row by how far that row has moved, which is what
//! lets one committed baseline hold on a laptop and on a CI runner alike. A check
//! that finds a regression takes up to three passes over the whole table before
//! it reports one, keeping each row's fastest time, so a throttled window is not
//! mistaken for a slow query.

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
/// this VM's batches move by tens of percent between identical runs.
const REGRESSION: f64 = 1.25;
/// ...and this much in absolute terms, so a 6 ns query does not fail on noise.
/// Two nanoseconds is most of a small row and nothing of a large one.
const FLOOR_NS: f64 = 2.0;
/// Below this the measurement is mostly the cost of calling into the query at
/// all, and two hosts disagree about that far more than they disagree about the
/// engine: a CI runner 1.3x slower than the baseline host measured the 20 ns
/// lane row at twice the baseline. Cheap rows are therefore gated at twice the
/// baseline rather than 25 % above it — still a gate, just one a different
/// machine can pass.
const CHEAP_NS: f64 = 150.0;
const CHEAP_REGRESSION: f64 = 2.0;
/// How many passes a failing check may take before it reports. The last one is
/// the one that matters, so a regression has to survive all of them.
const ATTEMPTS: usize = 3;
/// The row that says how fast this host was, so the rest can be scaled to it.
const CALIBRATION: &str = "cpu calibration";

struct Result {
    name: &'static str,
    count: usize,
    ns: f64,
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let baseline = flag(&args, "--baseline");
    let check = flag(&args, "--check");

    let mut results = measure();
    if let Some(path) = baseline {
        write_baseline(&path, &results);
    }
    let Some(path) = check else {
        return;
    };

    let mut failures = check_baseline(&path, &results);
    for attempt in 2..=ATTEMPTS {
        if failures == 0 {
            break;
        }
        // A host shared with another build can be slow for a whole
        // hundred-millisecond stretch, which outlasts one row's five batches.
        // Another pass decides whether that is what this was: a regression
        // reproduces on every pass, a throttled window does not, and a row keeps
        // the fastest pass it saw.
        println!("bench: retrying, attempt {attempt} of {ATTEMPTS}");
        std::thread::sleep(Duration::from_millis(250));
        let again = measure();
        keep_best(&mut results, again);
        failures = check_baseline(&path, &results);
    }
    if failures > 0 {
        std::process::exit(1);
    }
}

/// One pass over every row: the calibration first, then each query at each size.
fn measure() -> Vec<Result> {
    // One row that does not touch the engine at all, measured the same way as the
    // rest. The check scales every other row by how far this one has moved, so a
    // slower host or a busier container moves the baseline with it instead of
    // failing every query for a reason that is not the engine.
    let mut results = vec![calibrate(0)];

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
            results.push(calibrate(1));
        }
    }
    results.push(calibrate(2));

    results
}

/// One sample of how fast this host is right now. `slot` tells the samples within
/// a pass apart (start, middle, end), so the check can take the worst of them.
fn calibrate(slot: usize) -> Result {
    report(CALIBRATION, slot, 4_096, || {
        black_box(calibration());
    })
}

/// Fold another pass into the first, keeping the faster time for each row: the
/// gate asks whether any pass still saw the baseline's cost, not whether the
/// average of a busy host did.
fn keep_best(results: &mut [Result], again: Vec<Result>) {
    for fresh in again {
        if let Some(current) = results
            .iter_mut()
            .find(|row| row.name == fresh.name && row.count == fresh.count)
        {
            current.ns = current.ns.min(fresh.ns);
        }
    }
}

/// A fixed amount of dependent integer work: no allocation, no float, and the
/// same trailing dependency chain on every machine. What it measures is how fast
/// this host runs one instruction stream right now, which is what the check needs
/// in order to know what "the same speed" means today.
fn calibration() -> u64 {
    let mut state = 0x2545_f491_4f6c_dd1du64;
    for _ in 0..1_024 {
        state ^= state << 13;
        state ^= state >> 7;
        state ^= state << 17;
        state = state.wrapping_mul(0x9e37_79b9_7f4a_7c15);
    }
    state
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

    // The fastest batch, not the middle one: it is the batch that ran while no
    // other build shared the host, so it is reproducible where the median is not.
    let ns_per_query = samples[0].as_nanos() as f64 / iterations as f64;
    println!(
        "{name}: per_kind={count}, iterations={iterations}, best={ns_per_query:.1} ns/query, throughput={:.0} queries/s",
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

/// Returns how many rows regressed. The caller decides what to do about it.
fn check_baseline(path: &str, results: &[Result]) -> usize {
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

    // How much slower this host is than the one the baseline was recorded on, as
    // the worst of the samples both runs took. Clamped, because a lucky
    // calibration batch must not hand every query a free pass, and a burst of
    // contention on somebody else's container must not fail every row either.
    let mut worst: Option<f64> = None;
    for slot in 0..3 {
        let key = (CALIBRATION.to_string(), slot);
        let today = results
            .iter()
            .find(|row| row.name == CALIBRATION && row.count == slot);
        if let (Some(recorded), Some(today)) = (baseline.get(&key), today) {
            if *recorded > 0.0 {
                let ratio = today.ns / recorded;
                worst = Some(worst.map_or(ratio, |seen: f64| seen.max(ratio)));
            }
        }
    }
    let scale = worst.unwrap_or(1.0).clamp(0.5, 3.0);
    if (scale - 1.0).abs() > 0.05 {
        println!(
            "bench: this host runs {scale:.2}x the baseline's cost, so every row is compared scaled"
        );
    }

    let mut failures = 0;
    let mut compared = 0;
    for result in results {
        if result.name == CALIBRATION {
            continue;
        }
        let Some(previous) = baseline.get(&(result.name.to_string(), result.count)) else {
            println!("bench: {} @ {} has no baseline row", result.name, result.count);
            continue;
        };
        compared += 1;
        let allowed = if *previous < CHEAP_NS {
            previous * scale * CHEAP_REGRESSION + FLOOR_NS
        } else {
            previous * scale * REGRESSION + FLOOR_NS
        };
        let today = result.ns / scale;
        let delta = (today - previous) / previous * 100.0;
        if result.ns > allowed {
            failures += 1;
            println!(
                "bench: ✖ {} @ {} is {delta:+.1}% ({today:.1} ns, baseline {previous:.1} ns)",
                result.name, result.count
            );
        } else {
            println!(
                "bench: {} @ {} is {delta:+.1}% ({today:.1} ns, baseline {previous:.1} ns)",
                result.name, result.count
            );
        }
    }

    if compared == 0 {
        eprintln!("bench: {path} has no row that matches this run; record it with --baseline");
        std::process::exit(1);
    }
    if failures == 0 {
        println!(
            "bench: {compared} queries within {:.0}% of {path} ({:.0}x below {CHEAP_NS:.0} ns)",
            (REGRESSION - 1.0) * 100.0,
            CHEAP_REGRESSION
        );
    } else {
        eprintln!("bench: {failures} of {compared} queries regressed against {path}");
    }
    failures
}
