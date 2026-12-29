# Provenance

This folder holds the whole `https://github.com/broofa/mime` repository at pinned commit `f2e2240c96e64ea60dcbfb9cff54aeda24126b2b` on `main` (tag `v4.1.2`), plus the 12 published `dist/` files from the `mime@4.1.2` npm tarball. The upstream git tree omits `dist/` because prepack builds it from the pinned TypeScript source; the 10 other published tarball files have identical sha256 hashes to the pinned repository files. It is kept as its own separate part of Avante Engine.

- Repo: https://github.com/broofa/mime
- Branch: main
- Pinned commit: f2e2240c96e64ea60dcbfb9cff54aeda24126b2b
- Version: 4.1.2
- Package: mime@4.1.2, npm tarball https://registry.npmjs.org/mime/-/mime-4.1.2.tgz
- Licence: MIT (LICENSE)
- Licence sha256: 68e28d2ab9d180b8fc3d93fac0cc3e5275e4d19a23ab3dcf5458cf4e31e2233b
- Vendored date: 2026-12-29
- Manifest: registry/vendor-repos.json
- Used by: `packages/avante-engine-sdk/src/mime.js`, a separate adapter for deterministic MIME type lookup. No file is copied into Avante MIT source.

Do not edit files here. Re-vendor at a new pinned commit instead.
No file under vendor/ may be copied into Avante's MIT source tree.
