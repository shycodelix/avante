# Changelog

Generated from conventional commits by `npm run changelog -- --write`.

## Unreleased

### Features

- give the car a body, and check the source list and state block (ecb973a)
- keep every module reachable from the site path (ead7cb9)
- dispatch each consumer's own pin workflow (8fedc17)
- give the web, app and ui-rune surfaces their own entry points (508e722)
- measure pin distance, gate same-engine drift, and memoise sector() (9d94faf)
- fall back to a full fetch, and say how far behind a pin is (3d78f6e)
- tell a missing commit from an invented one (7939f1a)
- say when an older pin ships the same engine (70bc5a6)
- keep `--root` inside the root, and give the scan a JSON form (1b6b2b1)
- ask for a sector by position, and sweep its props by box (c08aeb3)
- name a sector from a position, and box its props on both sides (d554432)
- query a sector without allocating, and pin the patch (62d1a00)
- the sector generator in the module, with a pinned Rust twin (7fb691c)
- batch-level culling, mesh cache slots and fade hints (2d7a49c)
- per-frame LOD bias, mesh reuse and licence honesty (67fe4f3)
- sampler, stream commit and honest streaming pressure (14af7dd)
- cache, mesh and instancing for streamed sectors (d706c33)
- generate sectors from a seed and stream free assets (7dddd19)
- sync consumers by their real pins, with an emit path (a7c773a)
- preset badges, a plane cache, tier cooldown and framed telemetry (db90577)
- count what the broadphase does and export it as stats (49bc833)
- motion-aware governor, preset resolution bands, coalesced telemetry (a46fc1b)
- add a grid broadphase, bounded channels, priority jobs and SDK batch work (951279a)
- add the dual-target async spine and multi-domain SDK (730a0c8)
- bootstrap standalone Avante Engine (a032f9c)

### Fixes

- judge engine identity by what compiles, not the whole crate tree (b30bb6f)
- create `.consumers/` before a fixture needs it (0ae835c)
- fetch the ref before calling a pin unreachable (bb2b452)
- refuse to write a pin git cannot resolve (e97c563)
- treat a pin as current while the engine bytes are unchanged (685bca7)
- emit before commit, stage only engine paths, stamp alone (47d814a)
- join concurrent senders before counting the accepted ones (717bd7d)
- unblock engine runtime checks (b7fa9ad)
- settle bounded sends and async work (c9f49c2)
- launch jumps from the ground only (0ab0b17)
- refresh the Avante source artifact stamp (95356ff)

### Performance

- leave a shape alone when it stays in its cell (4d0f700)
- index the grid's cells instead of searching for them (212a251)
- look up the planes a box query can reach, and drop the per-step sort (5ae8045)
- one ray walk for both borrows, and skip the empty lane (25cd365)
- interleave the shared raycast instead of sorting candidates (cfa015f)
- reuse the last sector plan in propAt, and test the digest stripper (6bfa654)
- a two-level ray walk that stops at the nearest hit (8edd81b)
- drop the bucket map for a sorted vec and cache ray candidates (8c0c30a)
- benchmark native collision and ray queries (bf0a223)

### Refactors

- read the shim list from the SDK's exports (89127f8)
- route the host over the SDK's own bus, drop the offline manifest (3144b28)

### Build

- rebuild the avante engine (0ecba13)
- rebuild the avante engine (5352cee)
- rebuild the avante engine (2e202aa)
- rebuild the avante engine (07beb5e)
- rebuild the avante engine (fb4065e)
- restamp the manifest after the rebase (696c7f0)
- restamp the manifest against the host rewrite (2d949fe)
- rebuild the avante engine (3c6bc00)
- rebuild the avante engine (c11fb47)
- rebuild the avante engine (81402f2)
- rebuild the avante engine (ed1794a)
- rebuild the avante engine (8db7a7f)
- rebuild the avante engine (65b7def)
- rebuild the avante engine (496351c)
- rebuild the avante engine (35bc8a6)
- rebuild the avante engine (b14ae8b)
- rebuild the avante engine (9e59f6e)
- rebuild the avante engine (9022d00)
- rebuild the avante engine (31cac16)
- rebuild the avante engine (464c358)
- rebuild the avante engine (5e2c85f)
- rebuild the avante engine (6d202d9)
- rebuild the avante engine (7ebbf2a)
- rebuild the avante engine (fe84981)
- rebuild the avante engine (44a81c7)
- hash only the code that compiles, and make CI dispatchable (a3266c0)
- rebuild the avante engine (649d838)
- rebuild the avante engine (c2336f9)
- rebuild the avante engine (d7aad7c)
- rebuild the avante engine (2dea049)
- rebuild the avante engine (a7e8f75)
- rebuild the avante engine (118e295)
- rebuild the avante engine (4adcf97)
- rebuild the avante engine (f3e316b)
- rebuild the avante engine (d92a46a)
- rebuild the avante engine (4e3edd3)
- rebuild the avante engine (12df294)
- rebuild the avante engine (947470a)
- rebuild the avante engine (b528f34)
- rebuild the avante engine (18d591b)
- rebuild the avante engine (b768fee)
- rebuild the avante engine (88e2495)
- rebuild the avante engine (48f7459)
- rebuild the avante engine (83fd8bd)
- rebuild the avante engine (34a4f8f)
- rebuild the avante engine (6ccafd8)
- rebuild the avante engine (b3d7188)
- rebuild the avante engine (a89c8b6)
- expose the engine as a Rust workspace (0c6fb35)

### Documentation

- record the upstream head the shapes were read from (f9ffbf2)
- refresh the generated changelog (8fa21f8)
- refresh the generated changelog (08a24fa)
- refresh the generated changelog (69e1e6e)
- refresh the generated changelog (20913a5)
- refresh the generated changelog (38be249)
- refresh the generated changelog (24f05a4)
- refresh generated changelog (3411c00)
- refresh generated changelog (db8a524)

### Tests

- point the nose by hand instead of turning into the scrub (c3b31c5)
- skip the history-dependent cases in a shallow checkout (483ed74)
- a coarse ring may not invent a prop (b2b51a5)
- pin a commit the remote serves, not HEAD (66198f2)
- stop running the guard suite twice (bed29e2)
- run the pin-guard suite from the quick check (440ced2)
- drive the pin commands themselves, not just the guard (3fd9182)
- prove the pin guard refuses a pin git cannot resolve (e962972)

### Chores

- keep internal handover notes out of the public repository (9ab1600)
- restamp the manifest over the new ABI (5c9beb0)
- restamp the manifest over the new ABI (90a085a)
- restamp the manifest over the rebased history (caf8a7c)
- restamp the manifest over the rebased history (c2693b2)
- restamp the manifest over the new SDK tree (56b2b14)
- restamp the manifest over the rebased history (1e6caf9)
- restamp the manifest over the rebased history (0b6735e)
- restamp the manifest over the rebased history (fb41fc8)
- point the manifest and changelog at the rebased history (c4c705c)
- record the seven checks upstream added (b0dc4f3)
- restamp the manifest after the rebase (b4327a2)
- restamp avante manifest at ad5e2c8 (30148b3)
- restamp avante manifest at 951279a (ff4719e)
- stamp avante manifest at 730a0c8 (cf6c687)

<!-- 138 commits scanned -->
