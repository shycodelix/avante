//! Print what the sector generator produces, as JSON, for the SDK's smoke test.
//!
//! The Rust generator and the JavaScript one have to agree bit for bit; the only
//! way to know that is to run both and compare. This example is the Rust side:
//! `scripts/smoke-sdk.mjs` runs it and diffs the numbers against `procgen.js`, so
//! a port that drifts fails the suite instead of a player's terrain.
//!
//!     cargo run --quiet -p avante-engine --example procgen_dump

use avante_engine::procgen::{biome_at, biome_index, height_cm, sector_plan, BIOMES, HEIGHT_CM};

fn main() {
    let plan = sector_plan(7, 0, 0, 0);
    // A patch of sectors, so the biome distribution is compared too: a seed that
    // quietly becomes one biome passes a single-sector check.
    let mut counts = [0u32; 6];
    for sy in -4..=4 {
        for sx in -4..=4 {
            counts[biome_index(9719, sx, sy)] += 1;
        }
    }
    let heights: Vec<String> = [(0.0, 0.0), (64.0, 64.0), (-13.5, 27.25), (255.0, -64.0)]
        .iter()
        .map(|(x, z)| format!("[{},{},{}]", x, z, height_cm(7, *x, *z)))
        .collect();
    let biome_names: Vec<String> = BIOMES.iter().map(|name| format!("\"{name}\"")).collect();

    println!(
        "{{\"sector\":{{\"digest\":{},\"biome\":\"{}\",\"minCm\":{},\"maxCm\":{},\"meanCm\":{},\
\"temperatureC\":{},\"humidity\":{},\"landmarks\":{},\"props\":{},\"samples\":{},\
\"maxHeightCm\":{}}},\"heights\":[{}],\"biomes\":[{}],\"counts\":[{}]}}",
        plan.digest,
        plan.biome,
        plan.min_cm,
        plan.max_cm,
        plan.mean_cm,
        plan.temperature_c,
        plan.humidity,
        plan.landmarks.len(),
        plan.props.len(),
        plan.samples,
        HEIGHT_CM,
        heights.join(","),
        biome_names.join(","),
        counts.iter().map(u32::to_string).collect::<Vec<_>>().join(","),
    );
    // The generator is deterministic per sector; this line makes a mismatch in
    // the *neighbour* visible when the single sector agrees.
    eprintln!(
        "procgen_dump: sector (0,0) {} / neighbour (1,0) {}",
        biome_at(7, 0, 0),
        biome_at(7, 1, 0)
    );
}
