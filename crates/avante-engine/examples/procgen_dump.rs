//! Print what the sector generator produces, as JSON, for the SDK's smoke test.
//!
//! The Rust generator and the JavaScript one have to agree bit for bit; the only
//! way to know that is to run both and compare. This example is the Rust side:
//! `scripts/smoke-sdk.mjs` runs it and diffs the numbers against `procgen.js`, so
//! a port that drifts fails the suite instead of a player's terrain.
//!
//!     cargo run --quiet -p avante-engine --example procgen_dump

use avante_engine::procgen::{
    biome_at, biome_index, height_cm, nearest_prop, prop_aabb, sector_plan, BIOMES, HEIGHT_CM,
};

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

    // Fractional points on purpose: the fixed-point height has to round the same
    // way on both sides, and an integer-only check would not notice if it did not.
    let heights: Vec<String> = [(0.0, 0.0), (64.0, 64.0), (-13.5, 27.25), (255.0, -64.0)]
        .iter()
        .map(|(x, z)| format!("[{},{},{}]", x, z, height_cm(7, *x, *z)))
        .collect();
    let biome_names: Vec<String> = BIOMES.iter().map(|name| format!("\"{name}\"")).collect();
    // Every prop box in one sector, to three decimals: the browser builds the
    // same boxes with `propAabb`, and a footprint that drifted would be a prop a
    // player can see and cannot hit.
    let aabbs: Vec<String> = sector_plan(424_242, 0, 0, 0)
        .props
        .iter()
        .map(|prop| {
            let [min, max] = prop_aabb(prop);
            format!(
                "[{:.3},{:.3},{:.3},{:.3},{:.3},{:.3}]",
                min[0], min[1], min[2], max[0], max[1], max[2]
            )
        })
        .collect();
    let nearest = match nearest_prop(7, 0, 0, 0, 16.0, 16.0) {
        Some((index, prop)) => format!("[{},{},{}]", index, prop.x, prop.z),
        None => "null".to_string(),
    };

    let sector = [
        format!("\"digest\":{}", plan.digest),
        format!("\"biome\":\"{}\"", plan.biome),
        format!("\"biomeIndex\":{}", plan.biome_index),
        format!("\"minCm\":{}", plan.min_cm),
        format!("\"maxCm\":{}", plan.max_cm),
        format!("\"meanCm\":{}", plan.mean_cm),
        format!("\"temperatureC\":{}", plan.temperature_c),
        format!("\"humidity\":{}", plan.humidity),
        format!("\"landmarks\":{}", plan.landmarks.len()),
        format!("\"props\":{}", plan.props.len()),
        format!("\"samples\":{}", plan.samples),
        format!("\"maxHeightCm\":{HEIGHT_CM}"),
        format!("\"nearest\":{nearest}"),
    ]
    .join(",");

    println!(
        "{{\"sector\":{{{sector}}},\"heights\":[{}],\"biomes\":[{}],\"counts\":[{}],\"aabbs\":[{}]}}",
        heights.join(","),
        biome_names.join(","),
        counts.iter().map(u32::to_string).collect::<Vec<_>>().join(","),
        aabbs.join(","),
    );

    // The generator is deterministic per sector; this line makes a mismatch in
    // the *neighbour* visible when the single sector agrees.
    eprintln!(
        "procgen_dump: sector (0,0) {} / neighbour (1,0) {}",
        biome_at(7, 0, 0),
        biome_at(7, 1, 0)
    );
}
