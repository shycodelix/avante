# Changelog

Generated from conventional commits by `npm run changelog -- --write`.

## Unreleased

### Features

- preset badges, a plane cache, tier cooldown and framed telemetry (db90577)
- count what the broadphase does and export it as stats (49bc833)
- motion-aware governor, preset resolution bands, coalesced telemetry (a46fc1b)
- add a grid broadphase, bounded channels, priority jobs and SDK batch work (951279a)
- add the dual-target async spine and multi-domain SDK (730a0c8)
- bootstrap standalone Avante Engine (a032f9c)

### Fixes

- join concurrent senders before counting the accepted ones (9c9535b)
- settle bounded sends and async work (c9f49c2)
- launch jumps from the ground only (0ab0b17)
- refresh the Avante source artifact stamp (95356ff)

### Performance

- a two-level ray walk that stops at the nearest hit (2c977df)
- drop the bucket map for a sorted vec and cache ray candidates (8c0c30a)
- benchmark native collision and ray queries (bf0a223)

### Build

- rebuild the avante engine (a89c8b6)
- expose the engine as a Rust workspace (0c6fb35)

### Chores

- restamp avante manifest at ad5e2c8 (152bcea)
- restamp avante manifest at 951279a (ff4719e)
- stamp avante manifest at 730a0c8 (cf6c687)

<!-- 20 commits scanned -->
