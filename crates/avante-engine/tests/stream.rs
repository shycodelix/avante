//! The sector streamer against the shared fixture.
//!
//! `tests/fixtures/stream-golden.json` is read by this test *and* by the SDK's
//! `scripts/test-sim.mjs`. One file, two ports: the JavaScript mirror cannot
//! quietly disagree with the Rust module about where a building goes, because
//! both are held to numbers baked from the Rust side.

use avante_engine::stream::{place, placement_hash, RingLoader, SectorCoord, SlotKind};

fn fixture() -> serde_json::Value {
    let text = std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/fixtures/stream-golden.json"
    ))
    .expect("stream-golden.json is checked in");
    serde_json::from_str(&text).expect("stream-golden.json is valid JSON")
}

#[test]
fn the_placement_matches_the_baked_fixture() {
    let fixture = fixture();
    let seed = fixture["seed"].as_u64().unwrap();
    let sector_x = fixture["sector"][0].as_i64().unwrap() as i32;
    let sector_z = fixture["sector"][1].as_i64().unwrap() as i32;
    let slot = fixture["slot"].as_u64().unwrap() as u32;

    let expected_hash: u64 = fixture["hash"].as_str().unwrap().parse().unwrap();
    assert_eq!(
        placement_hash(seed, sector_x, sector_z, slot),
        expected_hash,
        "the placement hash is the frozen cross-language contract"
    );

    let placement = place(seed, SectorCoord::new(sector_x, sector_z), slot, SlotKind::Building);
    let expected = fixture["placement"].as_array().unwrap();
    let kind = match placement.kind {
        SlotKind::Building => 0.0,
        SlotKind::Prop => 1.0,
        SlotKind::Vehicle => 2.0,
    };
    let actual = [
        kind,
        placement.position[0],
        placement.position[1],
        placement.position[2],
        placement.yaw,
        placement.scale,
        placement.variant as f32,
    ];
    for (index, value) in actual.iter().enumerate() {
        let want = expected[index].as_f64().unwrap() as f32;
        assert!(
            (value - want).abs() < 1e-3,
            "component {index}: {value} != {want}"
        );
    }
}

#[test]
fn the_ring_counts_match_the_baked_fixture() {
    let fixture = fixture();
    let seed = fixture["seed"].as_u64().unwrap();
    let ring = &fixture["ring"];
    let mut loader = RingLoader::new(seed, 1);

    let first = loader.update(SectorCoord::new(0, 0));
    assert_eq!(first.instantiate.len() as u64, ring["first_instantiate"].as_u64().unwrap());
    assert_eq!(first.live as u64, ring["first_live"].as_u64().unwrap());

    let moved = loader.update(SectorCoord::new(1, 0));
    assert_eq!(moved.instantiate.len() as u64, ring["moved_instantiate"].as_u64().unwrap());
    assert_eq!(moved.recycle.len() as u64, ring["moved_recycle"].as_u64().unwrap());
    assert_eq!(
        moved.recycled_instances,
        ring["moved_recycled"].as_u64().unwrap(),
        "the counter check:crowd reads"
    );
}

#[test]
fn a_streamed_ring_never_instantiate_the_same_slot_twice() {
    let mut loader = RingLoader::new(99, 2);
    loader.update(SectorCoord::new(0, 0));
    let plan = loader.update(SectorCoord::new(1, 1));
    let mut seen = std::collections::BTreeSet::new();
    for placement in &plan.instantiate {
        assert!(
            seen.insert((placement.sector.x, placement.sector.z, placement.slot)),
            "duplicate instantiate at {:?} slot {}",
            placement.sector,
            placement.slot
        );
    }
    // And after moving, the live set has no duplicates either.
    let mut live = std::collections::BTreeSet::new();
    for instance in loader.loaded() {
        assert!(live.insert((instance.sector.x, instance.sector.z, instance.slot)));
    }
    assert_eq!(live.len(), loader.live());
}
