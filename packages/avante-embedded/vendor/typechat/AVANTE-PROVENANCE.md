# Provenance

This folder holds the whole `typescript/` component of https://github.com/microsoft/TypeChat at pinned commit `1d86acc1c0579197487588f9823b81a75d56588d` on `main`, kept as its own separate part of Avante Engine. The core ESM build in `dist/esm` was compiled from the pinned `src/` files with the repository's TypeScript 5.9.3 (`tsc --noCheck --target es2021 --module es2022 --moduleResolution bundler`) because the 0.3.0 npm package is not published yet; no source file was edited.

- Repo: https://github.com/microsoft/TypeChat
- Branch: main
- Pinned commit: 1d86acc1c0579197487588f9823b81a75d56588d
- Component: `typescript/` (package name `typechat`, version 0.3.0 in its package.json)
- Licence: MIT (LICENSE)
- Licence sha256: c2cfccb812fe482101a8f04597dfc5a9991a6b2748266c47ac91b6a5aae15383
- Date: 2026-12-22
- Used by: `packages/avante-engine-sdk/src/typed-action.js` (`createJsonTranslator`, `success`, `error` from `dist/esm/index.js`) on the CLI agent path in `scripts/ava-agent.mjs`. No file is copied into Avante MIT source.
