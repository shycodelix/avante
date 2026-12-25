use avante_engine::{
    ray_aabb, ray_sphere, Aabb, Allocator, Grid, Input, Ray, SceneDocument, SceneError, Sphere,
    Vehicle, World, MAX_SCENE_BYTES, MAX_TARGETS,
};

fn ray(origin: [f32; 3], dir: [f32; 3], max: f32) -> Ray {
    Ray { origin, dir, max }
}

#[test]
fn a_ray_finds_the_sphere_in_front_of_it() {
    let sphere = Sphere { x: 0.0, y: 0.0, z: -10.0, r: 1.0 };
    let t = ray_sphere(&ray([0.0, 0.0, 0.0], [0.0, 0.0, -1.0], 40.0), &sphere);
    assert!(t.is_some(), "a ray down -z must meet a sphere at -10");
    assert!((t.unwrap() - 9.0).abs() < 0.01, "entry is one radius before the centre");
}

#[test]
fn a_ray_past_the_sphere_misses() {
    let sphere = Sphere { x: 0.0, y: 0.0, z: -10.0, r: 1.0 };
    assert!(ray_sphere(&ray([0.0, 0.0, 0.0], [0.0, 0.0, -1.0], 5.0), &sphere).is_none(), "max distance is respected");
    assert!(ray_sphere(&ray([3.0, 0.0, 0.0], [0.0, 0.0, -1.0], 40.0), &sphere).is_none(), "a parallel miss stays a miss");
}

#[test]
fn a_box_stops_a_ray_and_a_body() {
    let aabb = Aabb::new([-1.0, 0.0, -6.0], [1.0, 3.0, -5.0]);
    let t = ray_aabb(&ray([0.0, 1.5, 0.0], [0.0, 0.0, -1.0], 20.0), &aabb);
    assert!((t.unwrap() - 5.0).abs() < 0.01, "the wall's near face is five metres away");

    let out = aabb.push_out([0.0, 1.5, -5.5], 0.35).expect("a body inside the wall is pushed out");
    assert!(out[2] > -5.0 || out[2] < -6.0, "the body leaves the box, not stays in it");
}

#[test]
fn generations_make_a_stale_handle_harmless() {
    let mut allocator = Allocator::new();
    let first = allocator.spawn();
    allocator.despawn(first);
    let second = allocator.spawn();
    assert_eq!(first.index, second.index, "the slot is reused");
    assert_ne!(first.generation, second.generation, "the generation is not");
    assert!(!allocator.is_alive(first), "the old handle is dead");
    assert!(allocator.is_alive(second), "the new handle is alive");
}

#[test]
fn firing_hits_a_target_and_counts_it() {
    let mut world = World::new(7);
    let target = world.spawn_target(0.0, 1.65, -8.0, 0.5);
    let hit = world.fire([0.0, 0.0, -1.0], 50.0, 0.0);
    assert!(hit.is_some(), "a target dead ahead is hit");
    assert_eq!(hit.unwrap().entity, target);
    assert_eq!(world.fired, 1);
    assert_eq!(world.hits, 1);
    assert_eq!(world.alive_targets(), 0, "the target goes down");
}

#[test]
fn a_wall_occludes_a_target_behind_it() {
    let mut world = World::new(7);
    world.spawn_target(0.0, 1.65, -12.0, 0.5);
    world.spawn_box([-3.0, 0.0, -6.1], [3.0, 4.0, -6.0]);
    let hit = world.fire([0.0, 0.0, -1.0], 50.0, 0.0);
    assert!(hit.is_some(), "the ray stops somewhere");
    assert!(!hit.unwrap().target, "and it is the wall, not the target behind it");
    assert_eq!(world.hits, 0, "a blocked shot is not a hit");
}

#[test]
fn the_car_accelerates_shifts_and_keeps_its_boost() {
    let mut car = Vehicle::new(83.0, 9.4, 0.82, 0.7);
    for _ in 0..2400 {
        car.step(1.0, 0.0, 0.0, true);
    }
    assert!(car.speed > 5.0, "a minute of throttle moves the car");
    assert!(car.gear >= 2, "an automatic car climbs out of first");
    assert!(car.boost > 0.5, "the turbo spools under load");
    let before = car.gear;
    assert!(car.shift(true) || before == 6, "a manual shift is accepted");
}

#[test]
fn the_same_inputs_replay_to_the_same_frame() {
    let input = Input { forward: 1.0, right: 0.25, throttle: 1.0, steer: 0.4, auto_shift: true, ..Input::default() };
    let mut a = World::new(99);
    let mut b = World::new(99);
    for _ in 0..120 {
        a.advance(1.0 / 60.0, &input);
        b.advance(1.0 / 60.0, &input);
    }
    assert_eq!(a.ticks, b.ticks);
    assert!((a.player[0] - b.player[0]).abs() < 1e-6, "deterministic walking");
    assert!((a.player[2] - b.player[2]).abs() < 1e-6, "deterministic walking");
}

#[test]
fn the_broadphase_agrees_with_a_linear_scan() {
    let mut world = World::new(11);
    for index in 0..40 {
        let x = (index % 8) as f32 * 5.0 - 17.5;
        let y = 1.6 + (index % 3) as f32 * 0.4;
        let z = -6.0 - (index / 8) as f32 * 6.0;
        world.spawn_target(x, y, z, 0.6);
        world.spawn_box([x - 0.8, 0.0, z - 0.8], [x + 0.8, 2.4, z + 0.8]);
    }
    assert!(world.uses_broadphase(), "eighty shapes must take the grid path");

    for angle in 0..24 {
        let radians = angle as f32 / 24.0 * std::f32::consts::TAU;
        let dir = [radians.sin() * 0.4, -0.06, -radians.cos()];
        let length = (dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]).sqrt();
        let ray = Ray {
            origin: [0.0, 1.65, 0.0],
            dir: [dir[0] / length, dir[1] / length, dir[2] / length],
            max: 60.0,
        };

        // The same nearest-hit rule, walked shape by shape.
        let mut linear: Option<(f32, u32, bool)> = None;
        for target in &world.targets {
            if !target.alive {
                continue;
            }
            let sphere = Sphere { x: target.x, y: target.y, z: target.z, r: target.r };
            if let Some(t) = ray_sphere(&ray, &sphere) {
                if linear.map(|(best, _, _)| t < best).unwrap_or(true) {
                    linear = Some((t, target.entity.index, true));
                }
            }
        }
        for body in &world.boxes {
            let aabb = Aabb::new(body.min, body.max);
            if let Some(t) = ray_aabb(&ray, &aabb) {
                if linear.map(|(best, _, _)| t < best).unwrap_or(true) {
                    linear = Some((t, body.entity.index, false));
                }
            }
        }

        match (world.raycast(&ray), linear) {
            (None, None) => {}
            (Some(hit), Some((t, entity, target))) => {
                assert!(
                    (hit.t - t).abs() < 1e-4,
                    "ray {angle}: the grid stopped at {} but a linear scan stops at {t}",
                    hit.t
                );
                assert_eq!(hit.entity.index, entity, "ray {angle}: different entity");
                assert_eq!(hit.target, target, "ray {angle}: different kind");
            }
            (grid, linear) => panic!("ray {angle}: grid {grid:?} disagrees with linear {linear:?}"),
        }
    }

    // Moving a target has to move its cells, or a respawned target is unhittable.
    let moved = world.move_target(0, 0.0, 1.6, -3.0);
    assert!(moved, "move_target accepts a spawned entity");
    assert!(world.raycast(&ray([0.0, 1.65, 0.0], [0.0, 0.0, -1.0], 60.0)).is_some());

    // A small scene must not be sent through the grid at all.
    let mut small = World::new(3);
    small.spawn_target(0.0, 1.65, -8.0, 0.5);
    assert!(!small.uses_broadphase(), "one target is a linear walk");
    assert!(small.fire([0.0, 0.0, -1.0], 50.0, 0.0).is_some());
}

/// The nearest hit walked shape by shape, used as the reference the broadphase
/// has to match.
fn linear_best(world: &World, ray: &Ray) -> Option<(f32, u32, bool)> {
    let mut best: Option<(f32, u32, bool)> = None;
    for target in &world.targets {
        if !target.alive {
            continue;
        }
        let sphere = Sphere { x: target.x, y: target.y, z: target.z, r: target.r };
        if let Some(t) = ray_sphere(ray, &sphere) {
            if best.map(|(near, _, _)| t < near).unwrap_or(true) {
                best = Some((t, target.entity.index, true));
            }
        }
    }
    for body in &world.boxes {
        let aabb = Aabb::new(body.min, body.max);
        if let Some(t) = ray_aabb(ray, &aabb) {
            if best.map(|(near, _, _)| t < near).unwrap_or(true) {
                best = Some((t, body.entity.index, false));
            }
        }
    }
    best
}

#[test]
fn the_broadphase_agrees_on_many_pseudo_random_rays() {
    let mut world = World::new(21);
    for index in 0..60 {
        let x = ((index * 13) % 37) as f32 - 18.0;
        let y = 1.0 + ((index * 7) % 5) as f32 * 0.35;
        let z = -(((index * 11) % 41) as f32) - 4.0;
        world.spawn_target(x, y, z, 0.45 + ((index % 3) as f32) * 0.1);
        world.spawn_box([x - 0.6, 0.0, z - 0.6], [x + 0.6, 2.2, z + 0.6]);
    }
    assert!(world.uses_broadphase(), "120 shapes must take the grid path");

    // A deterministic generator: the same 200 rays every run.
    let mut seed = 0x2545_f491u32;
    let mut unit = move || {
        seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        (seed >> 8) as f32 / 16_777_216.0
    };

    // Half the rays are aimed at a real target so the narrow phase is actually
    // exercised; a purely random fan in a sparse scene mostly measures misses.
    let centers: Vec<[f32; 3]> = world.targets.iter().map(|t| [t.x, t.y, t.z]).collect();
    assert!(!centers.is_empty());

    let mut hits = 0;
    for index in 0..200 {
        let origin = [unit() * 40.0 - 20.0, unit() * 3.0, unit() * 20.0 + 6.0];
        let aim = if index % 2 == 0 {
            centers[(index * 7) % centers.len()]
        } else {
            [unit() * 36.0 - 18.0, 1.0 + unit() * 1.4, -(unit() * 41.0 + 4.0)]
        };
        let mut dir = [aim[0] - origin[0], aim[1] - origin[1], aim[2] - origin[2]];
        let length = (dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]).sqrt().max(1e-3);
        dir = [dir[0] / length, dir[1] / length, dir[2] / length];
        let ray = Ray { origin, dir, max: 60.0 };

        match (world.raycast(&ray), linear_best(&world, &ray)) {
            (None, None) => {}
            (Some(hit), Some((t, entity, target))) => {
                assert!((hit.t - t).abs() < 1e-4, "distance drifted: {} vs {t}", hit.t);
                assert_eq!(hit.entity.index, entity, "different entity");
                assert_eq!(hit.target, target, "different kind");
                hits += 1;
            }
            (grid, linear) => panic!("grid {grid:?} disagrees with linear {linear:?}"),
        }
    }
    assert!(hits > 80, "the sample must actually hit things, got {hits}");

    // The reusable-buffer path has to answer identically to the allocating one.
    for _ in 0..50 {
        let origin = [unit() * 40.0 - 20.0, unit() * 3.0, unit() * 20.0 + 6.0];
        let ray = Ray { origin, dir: [0.0, -0.05, -1.0], max: 60.0 };
        let shared = world.raycast(&ray);
        let reused = world.raycast_mut(&ray);
        match (shared, reused) {
            (None, None) => {}
            (Some(a), Some(b)) => {
                assert!((a.t - b.t).abs() < 1e-6, "raycast_mut disagreeed on distance");
                assert_eq!(a.entity, b.entity, "raycast_mut disagreeed on entity");
            }
            (a, b) => panic!("raycast {a:?} and raycast_mut {b:?} disagree"),
        }
    }
}

#[test]
fn stats_report_what_the_broadphase_did() {
    let mut world = World::new(11);
    for index in 0..30 {
        let x = (index % 6) as f32 * 2.0 - 5.0;
        let z = -((index / 6) as f32) * 3.0 - 4.0;
        world.spawn_box([x - 0.5, 0.0, z - 0.5], [x + 0.5, 2.0, z + 0.5]);
    }

    let idle = world.stats();
    assert_eq!(idle.queries, 0, "nothing has been queried yet");
    assert_eq!(idle.shapes, 30);
    assert!(idle.broadphase, "thirty shapes take the grid path");
    assert!(idle.cells > 0, "the grid must be populated");

    // x = 1 is a column of boxes; x = 0 sits in the gap between two of them.
    let ray = Ray { origin: [1.0, 1.0, 6.0], dir: [0.0, 0.0, -1.0], max: 60.0 };
    assert!(world.raycast(&ray).is_some(), "the ray must hit a wall");
    assert!(world.raycast_mut(&ray).is_some(), "the reusing path must agree");

    let after = world.stats();
    assert_eq!(after.queries, 2, "both queries were counted");
    assert_eq!(after.hits, 2, "both queries found something");
    assert!(after.candidates >= 2, "the narrow phase saw candidates");

    let miss = Ray { origin: [1.0, 1.0, 6.0], dir: [0.0, 1.0, 0.0], max: 60.0 };
    assert!(world.raycast(&miss).is_none());
    let missed = world.stats();
    assert_eq!(missed.queries, 3);
    assert_eq!(missed.hits, 2, "a miss does not count as a hit");
}

#[test]
fn the_ray_walk_stops_at_the_nearest_wall() {
    let mut world = World::new(5);
    // One wall two metres ahead, and four hundred targets well behind it.
    world.spawn_box([-4.0, 0.0, -2.1], [4.0, 4.0, -2.0]);
    for index in 0..400 {
        let x = (index % 20) as f32 - 10.0;
        let z = -10.0 - (index / 20) as f32 * 2.0;
        world.spawn_target(x, 1.6, z, 0.4);
    }
    assert!(world.uses_broadphase(), "401 shapes must take the grid path");

    let ray = ray([0.0, 1.65, 0.0], [0.0, 0.0, -1.0], 100.0);
    let hit = world.raycast_mut(&ray).expect("the wall is there");
    assert!(!hit.target, "the wall must be nearer than every target behind it");

    let stats = world.stats();
    assert_eq!(stats.hits, 1);
    assert!(
        stats.candidates <= 8,
        "the walk must stop at the wall, but the narrow phase tested {} candidates",
        stats.candidates
    );
}

#[test]
fn an_empty_region_costs_nothing_to_cross() {
    // Shapes every fifty metres along the ray's path but off to the side: the
    // walk must never hand one to the narrow phase, and the empty regions in
    // between must not be visited cell by cell.
    let mut world = World::new(13);
    for index in 0..40 {
        let z = -10.0 - index as f32 * 50.0;
        world.spawn_box([8.0, 0.0, z - 1.0], [10.0, 3.0, z + 1.0]);
    }
    assert!(world.uses_broadphase());

    let ray = ray([0.0, 1.65, 0.0], [0.0, 0.0, -1.0], 2_000.0);
    assert!(world.raycast_mut(&ray).is_none(), "the ray runs down empty ground");
    assert_eq!(world.stats().candidates, 0, "an empty corridor has no candidates");
    assert!(world.stats().cells > 0, "the scene is still indexed");
}

#[test]
fn an_empty_lane_still_finds_the_wall_at_its_end() {
    // The per-axis skip jumps to the next plane that holds a bucket, so the case
    // that proves it lands where it says is a wall a kilometre down a lane with
    // nothing anywhere near it: an overshoot would step straight past it.
    let mut world = World::new(23);
    for index in 0..30 {
        let z = -1_000.0 - index as f32 * 50.0;
        world.spawn_box([-3.0, 0.0, z - 0.5], [3.0, 4.0, z + 0.5]);
    }
    assert!(world.uses_broadphase(), "thirty walls take the grid path");

    let ray = ray([0.0, 1.65, 0.0], [0.0, 0.0, -1.0], 2_000.0);
    let hit = world.raycast(&ray).expect("the first wall down the lane is there");
    assert!(!hit.target);
    assert!(
        (hit.t - 999.5).abs() < 1.0,
        "the nearest wall is at 999.5 m, the walk reported {}",
        hit.t
    );
    assert_eq!(world.stats().candidates, 1, "the walk must not test the other twenty-nine");
}

#[test]
fn a_cartridge_says_what_it_holds() {
    let mut world = World::new(3);
    world.spawn_target(1.0, 1.2, -4.0, 0.4);
    world.spawn_box([-2.0, 0.0, -9.0], [2.0, 3.0, -8.0]);
    let json = world.to_json();
    assert!(json.contains("\"format\":\"avante.cartridge\""));
    assert!(json.contains("Workspace"));
    assert_eq!(json.matches("\"entity\"").count(), 2, "one per spawn");
    assert!(json.contains("\"alive\":true"));
}

#[test]
fn holding_jump_in_the_air_does_not_climb() {
    let mut world = World::new(5);
    let jump = Input { jump: true, ..Input::default() };
    let mut highest = 0.0f32;
    for _ in 0..600 {
        world.step_walk(&jump);
        highest = highest.max(world.player[1]);
    }
    // One arc is v²/2g = 81/44 ≈ 1.84 m above the 0.35 m body centre.
    assert!(highest < 0.35 + 2.0, "a jump is an arc, not a climb: reached {highest}");
}
#[test]
fn a_ray_down_a_street_only_tests_the_facades_it_passes() {
    // The plane skip's real case: a street with a building either side of every
    // block, so the ray's own x and y coordinates are occupied and it may not
    // conclude anything from them. Only the stretch of z between blocks is free.
    // The façades sit in the ray's cells, so each one is a narrow-phase miss —
    // the walk passes them, it does not stop at them.
    let mut world = World::new(29);
    for block in 0..20 {
        let near = -(block as f32 * 24.0 + 16.0);
        for side in [-1.0f32, 1.0] {
            world.spawn_box(
                [side * 4.5 - 3.0, 0.0, near],
                [side * 4.5 + 3.0, 9.0, near + 12.0],
            );
        }
    }
    assert!(world.uses_broadphase(), "forty buildings take the grid path");

    let ray = ray([0.0, 1.65, 0.0], [0.0, 0.0, -1.0], 90.0);
    assert!(world.raycast(&ray).is_none(), "the middle of the street is clear");
    // Four blocks inside ninety metres, one façade in the ray's cells per block.
    // A walk that stepped cell by cell would hand over far more than that, and a
    // skip that overshot the occupied planes would hand over none.
    assert_eq!(world.stats().candidates, 4, "one façade per block, not one per cell");
}

#[test]
fn a_reversed_street_ray_does_not_skip_a_facade() {
    // The same street, walked the other way. The plane cursor only ever advances
    // in the direction of the ray; a walk that advanced it forward regardless
    // would carry a stale cursor from the start of the ray, prove the gaps empty
    // on the strength of it, and hand over none of the façades on the way back.
    let mut world = World::new(37);
    for block in 0..20 {
        let near = block as f32 * 24.0 + 16.0;
        for side in [-1.0f32, 1.0] {
            world.spawn_box(
                [side * 4.5 - 3.0, 0.0, near],
                [side * 4.5 + 3.0, 9.0, near + 12.0],
            );
        }
    }
    assert!(world.uses_broadphase(), "forty buildings take the grid path");

    let ray = ray([0.0, 1.65, 0.0], [0.0, 0.0, 1.0], 90.0);
    assert!(world.raycast(&ray).is_none(), "the middle of the street is clear");
    assert_eq!(world.stats().candidates, 4, "one façade per block, not one per cell");
}

#[test]
fn re_inserting_a_shape_where_it_already_is_changes_nothing() {
    // The in-place path: a body jittering inside its own cell must stay indexed
    // exactly once, and must not grow the grid or move another shape's entry.
    let mut grid = Grid::new(4.0);
    grid.insert(7, [0.5, 0.5, 0.5], [1.0, 1.0, 1.0]);
    let cells = grid.cells();
    let mut found = Vec::new();

    for _ in 0..8 {
        grid.insert(7, [0.5, 0.5, 0.5], [1.0, 1.0, 1.0]);
    }
    assert_eq!(grid.cells(), cells, "an in-place re-insert must not grow the grid");
    grid.query_aabb([0.0, 0.0, 0.0], [2.0, 2.0, 2.0], &mut found);
    assert_eq!(found, vec![7], "and the shape is still handed over exactly once");

    // A move that leaves the cell still has to move it, or the fast path would
    // be a way to lose a collider.
    grid.insert(7, [30.0, 0.5, 0.5], [31.0, 1.0, 1.0]);
    grid.query_aabb([0.0, 0.0, 0.0], [2.0, 2.0, 2.0], &mut found);
    assert!(found.is_empty(), "the old cells must be empty, got {found:?}");
    grid.query_aabb([29.0, 0.0, 0.0], [32.0, 2.0, 2.0], &mut found);
    assert_eq!(found, vec![7], "and the new cell must hold it");

    // A shape growing past the bucket limit becomes scene-wide, and shrinking
    // back has to restore its cells instead of leaving it in `overflow`.
    grid.insert(7, [-50.0, -50.0, -50.0], [50.0, 50.0, 50.0]);
    grid.query_aabb([0.0, 0.0, 0.0], [0.0, 0.0, 0.0], &mut found);
    assert_eq!(found, vec![7], "a scene-sized shape is in every query");
    grid.insert(7, [30.0, 0.5, 0.5], [31.0, 1.0, 1.0]);
    grid.query_aabb([0.0, 0.0, 0.0], [0.0, 0.0, 0.0], &mut found);
    assert!(found.is_empty(), "shrinking back must drop the scene-wide entry");
    grid.query_aabb([29.0, 0.0, 0.0], [32.0, 2.0, 2.0], &mut found);
    assert_eq!(found, vec![7], "and restore the buckets");
}

#[test]
fn a_churned_scene_still_answers_like_a_linear_walk() {
    // Both kinds of edit, interleaved: nudges that stay in the cell (the fast
    // path) and jumps across the district (the full re-insert). If the fast path
    // ever kept a stale cell entry, or dropped one, a ray would find a target
    // where the linear walk says empty — or miss one it says is there.
    let mut world = World::new(47);
    for index in 0..50 {
        let x = (index % 10) as f32 * 3.0 - 13.5;
        let z = -((index / 10) as f32) * 4.0 - 5.0;
        world.spawn_target(x, 1.6, z, 0.45);
        world.spawn_box([x - 0.7, 0.0, z - 0.7], [x + 0.7, 2.2, z + 0.7]);
    }
    assert!(world.uses_broadphase(), "a hundred shapes take the grid path");

    for index in 0..50usize {
        let target = world.targets[index];
        let (dx, dz) = if index % 7 == 0 { (1.5, -1.5) } else { (0.02, -0.02) };
        assert!(
            world.move_target(target.entity.index, target.x + dx, target.y, target.z + dz),
            "the target is spawned and can be moved"
        );
    }

    let mut seed = 0x9e37_79b9u32;
    let mut unit = move || {
        seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        (seed >> 8) as f32 / 16_777_216.0
    };
    for index in 0..60 {
        let origin = [unit() * 30.0 - 15.0, unit() * 3.0, unit() * 12.0 + 4.0];
        // A unit direction, because `ray_sphere`'s discriminant assumes one: it
        // solves `t² + 2bt + c = 0`, which is only the sphere's quadratic when
        // |d| is 1. An unnormalised dir hands the reference a phantom hit that the
        // grid is right to miss.
        let tilt = -0.05f32;
        let length = (1.0 + tilt * tilt).sqrt();
        let ray = Ray { origin, dir: [0.0, tilt / length, -1.0 / length], max: 60.0 };
        match (world.raycast(&ray), linear_best(&world, &ray)) {
            (None, None) => {}
            (Some(hit), Some((t, entity, target))) => {
                assert!(
                    (hit.t - t).abs() < 1e-4,
                    "after churn, ray {index}: grid {} vs linear {t}",
                    hit.t
                );
                assert_eq!(hit.entity.index, entity, "after churn, ray {index}");
                assert_eq!(hit.target, target, "after churn, ray {index}");
            }
            (grid, linear) => {
                panic!("after churn, ray {index}: grid {grid:?} disagrees with linear {linear:?}")
            }
        }
    }
}

#[test]
fn a_box_query_hands_a_spanning_wall_over_once() {
    // A wall long enough to sit in a dozen cells must come back once: the step
    // no longer sorts and dedups its candidate list, so the query has to.
    let mut world = World::new(31);
    world.spawn_box([-20.0, 0.0, -4.0], [20.0, 2.0, 4.0]);

    let mut found = Vec::new();
    world
        .grid
        .query_aabb([-1.0, -1.0, -1.0], [1.0, 10.0, 1.0], &mut found);
    assert_eq!(found.len(), 1, "one wall, however many cells it spans: {found:?}");
}


#[test]
fn driving_moves_the_body_along_its_heading() {
    let mut world = World::new(4);
    world.driving = true;
    world.player = [0.0, 0.7, 0.0];
    let straight = Input { throttle: 1.0, auto_shift: true, ..Input::default() };
    for _ in 0..240 {
        world.step_drive(&straight);
    }
    // A speedometer that never moves the chassis is the bug this holds shut.
    assert!(world.player[2] < -2.0, "a car with the wheel straight drives forward: {}", world.player[2]);
    assert_eq!(world.car.heading, 0.0, "and points straight down the road");

    let mut turning = World::new(4);
    turning.driving = true;
    turning.player = [0.0, 0.7, 0.0];
    let right = Input { throttle: 1.0, steer: 1.0, auto_shift: true, ..Input::default() };
    for _ in 0..240 {
        turning.step_drive(&right);
    }
    assert!(turning.car.heading > 0.05, "the wheel turns the nose: {}", turning.car.heading);
    // A full lock scrubs the speed the model is proud of, so how *far* it goes
    // is not the assertion here; the next test points the nose by hand and
    // checks which way the chassis goes.
}

#[test]
fn the_chassis_moves_where_the_nose_points() {
    let mut world = World::new(4);
    world.driving = true;
    world.player = [0.0, 0.7, 0.0];
    // Nose down +x at twelve metres a second, with no wheel and no throttle
    // so nothing but the heading decides the direction.
    world.car.heading = std::f32::consts::FRAC_PI_2;
    world.car.speed = 12.0;
    world.step_drive(&Input { auto_shift: true, ..Input::default() });
    assert!(world.player[0] > 0.05, "the chassis went where the nose points: {}", world.player[0]);
    assert!(world.player[2].abs() < 0.02, "and not where the road used to point: {}", world.player[2]);
}

#[test]
fn a_wall_stops_the_car() {
    let mut world = World::new(3);
    world.driving = true;
    world.player = [0.0, 0.7, 0.0];
    // A wall nine metres down the road, and nothing else in the district.
    world.spawn_box([-6.0, 0.0, -9.0], [6.0, 3.0, -8.2]);
    let throttle = Input { throttle: 1.0, auto_shift: true, ..Input::default() };

    let mut nose = 0.0f32;
    for _ in 0..1200 {
        world.step_drive(&throttle);
        nose = nose.min(world.player[2]);
    }
    assert!(nose < -6.0, "the car reached the wall, it stopped at {nose}");
    // The chassis centre stays a car radius clear of the face, not the walker's
    // 0.35 m: the near face is -8.2 and the body is 1.05 wide.
    assert!(nose > -8.2, "the car's body stopped outside the wall, not in it: {nose}");
    assert!(world.car.speed < 5.0, "a wall costs the speed that ran into it: {}", world.car.speed);
}

#[test]
fn a_cartridge_carries_the_chassis() {
    let mut world = World::new(3);
    world.driving = true;
    let right = Input { throttle: 1.0, steer: 1.0, auto_shift: true, ..Input::default() };
    for _ in 0..120 {
        world.step_drive(&right);
    }
    let json = world.to_json();
    assert!(json.contains("\"car\":{\"speed\":"), "the cartridge lost the car");
    assert!(json.contains("\"heading\":"), "the cartridge lost the heading");
    // Throttle in, brake off: the flag is not a constant, and a HUD that reads
    // it must not light a reversing lamp under power.
    assert!(json.contains("\"reverse\":false"), "a car under throttle is not reversing");
    assert_eq!(json.matches("\"entity\"").count(), 0, "the car is not an entity");
}


#[test]
fn a_spawn_sorts_the_corners_once() {
    let mut world = World::new(7);
    // Corners handed in the other order: the step and the cartridge both read
    // the normalised box, so the spawn is where the two corners are sorted.
    world.spawn_box([3.0, 2.0, 1.0], [-1.0, 0.0, -2.0]);
    assert_eq!(world.wall_bounds[0], Aabb::new([-1.0, 0.0, -2.0], [3.0, 2.0, 1.0]));
    assert_eq!(world.wall_bounds.len(), world.boxes.len(), "one cached wall per box");

    // The cartridge reads the same corners, so a spawn handed in the other
    // order does not print a box a studio would have to sort itself.
    let json = world.to_json();
    assert!(json.contains("\"min\":[-1,0,-2]"), "the cartridge prints the sorted corner: {json}");
    assert!(json.contains("\"max\":[3,2,1]"), "and the corner opposite it: {json}");

    // The step copies the ready-made box out of the cache: a reallocation here
    // is a step that went back to normalising corners.
    let bounds = world.wall_bounds.as_ptr() as usize;
    for _ in 0..120 {
        world.step_walk(&Input::default());
    }
    assert_eq!(world.wall_bounds.as_ptr() as usize, bounds, "a step reallocated the box bounds");
}


#[test]
fn the_car_backs_out_of_a_corner() {
    let mut world = World::new(8);
    world.driving = true;
    world.player = [0.0, 0.7, 0.0];
    // Brake from rest. A car whose speed was clamped at zero stayed where it
    // was, which is the corner a driver could not leave.
    let reverse = Input { brake: 1.0, auto_shift: true, ..Input::default() };
    for _ in 0..240 {
        world.step_drive(&reverse);
    }
    assert!(world.car.speed < -0.5, "brake from rest backs the car out: {}", world.car.speed);
    assert!(world.car.speed >= -8.0, "and reverse is not a second top speed: {}", world.car.speed);
    // A HUD draws a reversing light from the flag, not from the sign of a speed.
    assert!(world.car.reverse(), "the car says it is going backwards");
    assert!(world.to_json().contains("\"reverse\":true"), "and the cartridge says the same");
    // Heading zero points down -z, so reversing travels up +z.
    assert!(world.player[2] > 0.5, "the body backed away: {}", world.player[2]);
}

#[test]
fn reverse_steering_mirrors_without_turning_at_rest_or_leaving_a_wall() {
    fn drive(steer: f32, brake: f32, wall: bool) -> World {
        let mut world = World::new(8);
        world.driving = true;
        world.player = [0.0, 0.7, 0.0];
        if wall {
            world.spawn_box([-10.0, 0.0, 3.0], [10.0, 2.0, 3.5]);
        }
        let input = Input {
            steer,
            brake,
            auto_shift: true,
            ..Input::default()
        };
        for _ in 0..240 {
            world.step_drive(&input);
        }
        world
    }

    let (left, right) = (drive(-1.0, 1.0, false), drive(1.0, 1.0, false));
    assert!(
        left.car.heading > 0.05 && right.car.heading < -0.05,
        "opposite reverse yaw: {}, {}",
        left.car.heading,
        right.car.heading
    );
    assert!(
        left.player[0] < -0.04 && right.player[0] > 0.04,
        "the chassis follows the reverse yaw"
    );
    assert!((left.car.heading + right.car.heading).abs() < 1e-5);
    assert!((left.player[0] + right.player[0]).abs() < 1e-5);
    for world in [left, right] {
        assert!((-8.0..-0.5).contains(&world.car.speed));
        assert!(world.player[2] > 0.5);
    }
    let straight = drive(0.0, 1.0, false);
    assert_eq!((straight.car.heading, straight.player[0]), (0.0, 0.0));
    let parked = drive(1.0, 0.0, false);
    assert_eq!((parked.car.heading, parked.player), (0.0, [0.0, 0.7, 0.0]));
    let blocked = drive(1.0, 1.0, true);
    assert!(blocked.player[2] <= 3.0 - blocked.car_radius + 1e-5);
}

/* ---------- the `.avante.json` input schema ---------- */

/// A minimal valid input document. Every refusal test below is this string with
/// one thing changed, so a failure names the change rather than a missing field.
const SCENE: &str = r#"{
  "format": "avante.scene",
  "version": 1,
  "fixed": 0.008,
  "player": [0.0, 0.35, 0.0],
  "driving": false,
  "targets": [{"p": [1.0, 1.2, -4.0], "r": 0.4}],
  "boxes": [{"min": [-2.0, 0.0, -9.0], "max": [2.0, 3.0, -8.0]}]
}"#;

#[test]
fn a_scene_document_describes_the_world_it_builds() {
    let scene = SceneDocument::parse(SCENE).expect("the fixture is a valid v1 scene");
    assert!((scene.fixed - 0.008).abs() < 1e-6, "the step survives the document");
    assert_eq!(scene.player, [0.0, 0.35, 0.0]);
    assert!(!scene.driving);
    assert_eq!(scene.targets.len(), 1);
    assert_eq!(scene.boxes.len(), 1);

    // The schema is an input, not a second serializer: the same values spelled
    // in Rust and spelled in JSON have to produce the same cartridge, because
    // the cartridge is read by a studio and the document by a loader.
    let mut loaded = World::new(3);
    loaded.fixed = scene.fixed;
    loaded.player = scene.player;
    loaded.driving = scene.driving;
    for target in &scene.targets {
        loaded.spawn_target(target.x, target.y, target.z, target.r);
    }
    for body in &scene.boxes {
        loaded.spawn_box(body.min, body.max);
    }

    let mut by_hand = World::new(3);
    by_hand.fixed = scene.fixed;
    by_hand.player = scene.player;
    by_hand.driving = scene.driving;
    by_hand.spawn_target(1.0, 1.2, -4.0, 0.4);
    by_hand.spawn_box([-2.0, 0.0, -9.0], [2.0, 3.0, -8.0]);

    assert_eq!(
        loaded.to_json(),
        by_hand.to_json(),
        "a document and the same scene written by hand must agree"
    );
}

#[test]
fn a_cartridge_is_not_an_input_document() {
    // The two formats share a repository and a vocabulary, which is exactly why
    // loading a state dump as a scene has to fail loudly instead of producing a
    // world that happens to have the right shape.
    let mut world = World::new(3);
    world.spawn_target(1.0, 1.2, -4.0, 0.4);
    match SceneDocument::parse(&world.to_json()) {
        Err(SceneError::Malformed(reason)) => {
            assert!(reason.contains("avante.cartridge"), "the refusal names the format it got: {reason}");
        }
        other => panic!("a cartridge was accepted as a scene: {other:?}"),
    }
}

#[test]
fn a_malformed_scene_is_refused() {
    let cartridge = World::new(1).to_json();
    let cases: Vec<(String, &str)> = vec![
        ("not json".into(), "the bytes are not JSON"),
        ("{}".into(), "an empty object has no format"),
        (SCENE.replace("\"avante.scene\"", "\"avante.cartridge\""), "the wrong format tag"),
        (SCENE.replace("\"version\": 1", "\"version\": \"1\""), "a version that is a string"),
        (SCENE.replace("\"fixed\": 0.008", "\"fixed\": 0"), "a zero step"),
        (SCENE.replace("\"fixed\": 0.008", "\"fixed\": 0.5"), "a step past the accumulator's clamp"),
        (SCENE.replace("\"player\": [0.0, 0.35, 0.0]", "\"player\": [0.0, 0.35]"), "a two-coordinate player"),
        (SCENE.replace("\"driving\": false", "\"driving\": 0"), "a driving flag that is not a boolean"),
        (SCENE.replace("\"r\": 0.4}", "}"), "a target with no radius"),
        (SCENE.replace("\"r\": 0.4", "\"r\": -0.4"), "a negative radius"),
        (SCENE.replace("\"min\": [-2.0, 0.0, -9.0]", "\"min\": [3.0, 0.0, -9.0]"), "an inverted box"),
        (SCENE.replace("\"boxes\"", "\"boxs\""), "a misspelt field"),
        (SCENE.replace("\"r\": 0.4", "\"r\": 0.4, \"alive\": true"), "a field the schema does not have"),
        (cartridge, "a cartridge"),
    ];
    for (text, why) in cases {
        match SceneDocument::parse(&text) {
            Err(SceneError::Malformed(_)) => {}
            other => panic!("{why} was accepted: {other:?}"),
        }
    }
}

#[test]
fn a_scene_from_another_schema_version_names_that_version() {
    for version in [0u32, 2, 7] {
        let text = SCENE.replace("\"version\": 1", &format!("\"version\": {version}"));
        match SceneDocument::parse(&text) {
            Err(SceneError::UnsupportedVersion(found)) => {
                assert_eq!(found, version, "the refusal reports the version it was handed");
            }
            other => panic!("schema version {version} was accepted: {other:?}"),
        }
    }
}

#[test]
fn an_oversized_scene_is_refused_before_it_is_read() {
    // The byte budget is checked before parsing, so a document that is only
    // whitespace is refused just as firmly as one full of shapes.
    let padding = " ".repeat(MAX_SCENE_BYTES + 1);
    match SceneDocument::parse(&padding) {
        Err(SceneError::TooLarge { what, .. }) => assert_eq!(what, "bytes"),
        other => panic!("a document over the byte budget was accepted: {other:?}"),
    }

    // The count budget has to fire on its own too: this document is inside the
    // byte budget and still declares one target more than the schema allows.
    let mut targets = String::new();
    for index in 0..=MAX_TARGETS {
        if index > 0 {
            targets.push(',');
        }
        targets.push_str("{\"p\":[0,0,0],\"r\":1}");
    }
    let text = format!(
        "{{\"format\":\"avante.scene\",\"version\":1,\"fixed\":0.008,\"player\":[0,0,0],\
         \"driving\":false,\"targets\":[{targets}],\"boxes\":[]}}"
    );
    assert!(
        text.len() <= MAX_SCENE_BYTES,
        "the count limit must be what refuses this, not the byte cap ({} bytes)",
        text.len()
    );
    match SceneDocument::parse(&text) {
        Err(SceneError::TooLarge { what, limit }) => {
            assert_eq!((what, limit), ("targets", MAX_TARGETS));
        }
        other => panic!("a document over the target budget was accepted: {other:?}"),
    }
}
