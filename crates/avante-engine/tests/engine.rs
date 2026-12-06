use avante_engine::{
    ray_aabb, ray_sphere, Aabb, Allocator, Input, Ray, Sphere, Vehicle, World,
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
