//! The engine's own golden scenario, replayed on the Rust side.
//!
//! `tests/fixtures/engine-golden.json` is one scripted world — two targets, a
//! wall, a walk, three shots, a jump, a landing, a lap of throttle and a reverse
//! — and one recorded snapshot per phase. `scripts/test-engine-golden.mjs`
//! replays the same file through `packages/avante-engine-sdk/src/engine.js`, the
//! JavaScript mirror a browser falls back to when the module will not load.
//!
//! That mirror exists so a game never has to care which runtime answered, which
//! is only true while both answer the same numbers. Keeping the numbers in one
//! JSON file rather than one copy per language is what makes the promise
//! testable: a rule that lives on one side and not the other fails a build on
//! the other, instead of turning into a different world on somebody's laptop.
//!
//! Two things are deliberately not compared. `stats().cells` counts grid cells
//! and the mirror has no grid, so it is omitted rather than faked. Float
//! positions are compared with a tolerance because the module runs `f32` and the
//! mirror `f64`; the counters and `alive` are exact.

use avante_engine::{Input, World};
use serde_json::Value;

/// The fixture both this test and the SDK's golden test read.
const GOLDEN: &str = include_str!("fixtures/engine-golden.json");

/// How far a recorded number may move before it is a divergence and not the
/// difference between `f32` and `f64`. The cartridge rounds to three decimals,
/// so this covers that rounding as well.
const ATOL: f64 = 2e-3;
const RTOL: f64 = 1e-3;

fn number(value: &Value, key: &str) -> f32 {
    value.get(key).and_then(Value::as_f64).unwrap_or(0.0) as f32
}

fn vec3(value: &Value) -> [f32; 3] {
    let array = value.as_array().expect("a vector is an array");
    [
        array[0].as_f64().expect("x") as f32,
        array[1].as_f64().expect("y") as f32,
        array[2].as_f64().expect("z") as f32,
    ]
}

fn flag(value: &Value, key: &str, default: bool) -> bool {
    value.get(key).and_then(Value::as_bool).unwrap_or(default)
}

fn input(value: &Value) -> Input {
    Input {
        forward: number(value, "forward"),
        right: number(value, "right"),
        throttle: number(value, "throttle"),
        brake: number(value, "brake"),
        steer: number(value, "steer"),
        jump: flag(value, "jump", false),
        fire: flag(value, "fire", false),
        auto_shift: flag(value, "auto_shift", true),
        handbrake: flag(value, "handbrake", false),
    }
}

/// What both ports report after a phase: the state block, the broadphase
/// counters and the cartridge. The shape matches `snapshot()` in
/// `scripts/test-engine-golden.mjs` key for key.
fn snapshot(world: &World) -> Value {
    let stats = world.stats();
    serde_json::json!({
        "state": {
            "px": world.player[0],
            "py": world.player[1],
            "pz": world.player[2],
            "vx": world.velocity[0],
            "vy": world.velocity[1],
            "vz": world.velocity[2],
            "ticks": world.ticks,
            "fired": world.fired,
            "hits": world.hits,
            "headshots": world.headshots,
            "alive": world.alive_targets(),
            "distance": world.distance,
            "speed": world.car.speed,
            "gear": world.car.gear,
            "rpm": world.car.rpm,
            "boost": world.car.boost,
            "driving": world.driving,
            "drift": world.car.drift,
            "handbrake": world.car.handbrake,
        },
        "stats": {
            "queries": stats.queries,
            "candidates": stats.candidates,
            "hits": stats.hits,
            "shapes": stats.shapes,
            "broadphase": stats.broadphase,
        },
        "cartridge": serde_json::from_str::<Value>(&world.to_json()).expect("the cartridge is JSON"),
    })
}

/// Compares only the keys the fixture records, so the mirror is free to carry
/// extra fields (`backend`, for one) that the module does not.
fn compare(path: &str, want: &Value, got: &Value, problems: &mut Vec<String>) {
    match (want, got) {
        (Value::Object(want), Value::Object(got)) => {
            for (key, want) in want {
                match got.get(key) {
                    Some(got) => compare(&format!("{path}.{key}"), want, got, problems),
                    None => problems.push(format!("{path}.{key} is missing")),
                }
            }
        }
        (Value::Array(want), Value::Array(got)) => {
            if want.len() != got.len() {
                problems.push(format!(
                    "{path} has {} entries, expected {}",
                    got.len(),
                    want.len()
                ));
                return;
            }
            for (index, (want, got)) in want.iter().zip(got).enumerate() {
                compare(&format!("{path}[{index}]"), want, got, problems);
            }
        }
        (Value::Number(want), Value::Number(got)) => {
            let (want, got) = (want.as_f64().unwrap_or_default(), got.as_f64().unwrap_or_default());
            let tolerance = ATOL + want.abs() * RTOL;
            if (got - want).abs() > tolerance {
                problems.push(format!("{path} is {got}, expected {want}"));
            }
        }
        (Value::Null, Value::Null) => {}
        (want, got) if want == got => {}
        (want, got) => problems.push(format!("{path} is {got}, expected {want}")),
    }
}

#[test]
fn the_engine_replays_the_shared_golden_scenario() {
    let fixture: Value = serde_json::from_str(GOLDEN).expect("engine-golden.json is valid JSON");
    let seed = fixture["seed"].as_u64().expect("a seed");
    let mut world = World::new(seed);

    for target in fixture["targets"].as_array().expect("targets") {
        world.spawn_target(
            number(target, "x"),
            number(target, "y"),
            number(target, "z"),
            number(target, "r"),
        );
    }
    for body in fixture["boxes"].as_array().expect("boxes") {
        world.spawn_box(vec3(&body["min"]), vec3(&body["max"]));
    }

    let mut problems = Vec::new();
    for phase in fixture["phases"].as_array().expect("phases") {
        let name = phase["name"].as_str().unwrap_or("phase");
        if let Some(driving) = phase.get("driving").and_then(Value::as_bool) {
            world.driving = driving;
            world.player[1] = if driving { 0.7 } else { 1.65 };
        }
        for step in phase.get("steps").and_then(Value::as_array).into_iter().flatten() {
            let dt = number(step, "dt");
            let input = input(&step["input"]);
            for _ in 0..step["frames"].as_u64().expect("frames") {
                world.advance(dt, &input);
            }
        }

        let mut shots: Vec<Value> = Vec::new();
        if let Some(fires) = phase.get("fire").and_then(Value::as_array) {
            for fire in fires {
                match world.fire(vec3(&fire["dir"]), number(fire, "max"), 0.22) {
                    Some(hit) => shots.push(serde_json::json!({
                        "t": hit.t,
                        "id": hit.entity.index,
                        "target": hit.target,
                    })),
                    None => shots.push(Value::Null),
                }
            }
        }

        let mut actual = snapshot(&world);
        if !shots.is_empty() {
            actual["hits"] = Value::Array(shots);
        }
        compare(name, &phase["expect"], &actual, &mut problems);
    }

    assert!(
        problems.is_empty(),
        "the Rust engine no longer matches tests/fixtures/engine-golden.json:\n  {}",
        problems.join("\n  ")
    );
}
