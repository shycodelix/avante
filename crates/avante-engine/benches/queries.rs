use std::hint::black_box;
use std::time::{Duration, Instant};

use avante_engine::{step_body, Aabb, Ray, World};

const SAMPLES: usize = 5;
const CHECK_BUDGET: usize = 500_000;
const ENTITY_COUNTS: [usize; 4] = [16, 128, 1_024, 4_096];

fn main() {
    for count in ENTITY_COUNTS {
        let ray_world = ray_world(count);
        let ray = Ray {
            origin: [0.0, 1.65, 0.0],
            dir: [0.0, 0.0, -1.0],
            max: 100.0,
        };
        let iterations = (CHECK_BUDGET / count).max(128);

        report("raycast miss", count, iterations, || {
            black_box(black_box(&ray_world).raycast(black_box(&ray)));
        });

        // A ray aimed straight at the first collider: the miss case above skips
        // every narrow phase, so the hit path needs its own number.
        let (target_x, target_z) = collider_position(0);
        let aimed = Ray {
            origin: [target_x, 1.65, target_z + 20.0],
            dir: [0.0, 0.0, -1.0],
            max: 40.0,
        };
        report("raycast hit", count, iterations, || {
            black_box(black_box(&ray_world).raycast(black_box(&aimed)));
        });

        for contact in [false, true] {
            let walls = walls(count, contact);
            let name = if contact {
                "step_body with contact"
            } else {
                "step_body without contact"
            };
            report(name, count, iterations, || {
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
            });
        }
    }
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

fn report(name: &str, count: usize, iterations: usize, mut operation: impl FnMut()) {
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
}
