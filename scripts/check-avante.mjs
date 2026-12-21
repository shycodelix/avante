#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   check:avante — the WASM module is a checked-in artifact, so it can drift from
   its Rust source without anything failing. This reads the committed bytes and
   the stamp beside them and refuses three things: a module that is not a module,
   an export list that no longer matches the ABI the SDK calls, and a build that
   has outgrown its budget.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { SOURCES, SRC, sourceDigest, unlistedSources } from "./sources.mjs";

// Folded from scripts/check-datasources.mjs (R-179): the three data packages
// exist, keep their manifests, and datasource exports hasRenderableRows.
async function checkDatasources(root, add) {
  for (const pkg of ["datasource", "feed", "esports"]) {
    const dir = path.join(root, "packages", pkg);
    if (!existsSync(path.join(dir, "index.js"))) {
      add(`${pkg}: index.js missing (data package)`);
      continue;
    }
    if (!existsSync(path.join(dir, "package.json"))) add(`${pkg}: package.json missing (data package)`);
  }
  const entry = path.join(root, "packages", "datasource", "index.js");
  if (!existsSync(entry)) return;
  try {
    const ds = await import(pathToFileURL(path.resolve(entry)).href);
    if (typeof ds.hasRenderableRows !== "function") add("datasource: hasRenderableRows missing");
  } catch (error) {
    add(`datasource: cannot import index.js: ${error.message}`);
  }
}

const argv = process.argv.slice(2);
if (argv.includes("--datasources")) {
  const flag = argv.indexOf("--datasource-root");
  const root = flag === -1 ? "." : argv[flag + 1];
  if (!root) {
    console.error("check:avante — --datasource-root needs a folder");
    process.exit(2);
  }
  const dsProblems = [];
  await checkDatasources(root, (message) => dsProblems.push(message));
  if (dsProblems.length) {
    console.error(`check:avante datasources — ${dsProblems.length} problem(s):`);
    for (const problem of dsProblems) console.error(`  ✖ ${problem}`);
    process.exit(1);
  }
  console.log("check:avante datasources ok: three data packages present and hasRenderableRows exported");
  process.exit(0);
}

const WASM = "public/avante/avante_engine.wasm";
const STAMP = "public/avante/build.json";
const BIND_WASM = "public/avante/pkg/avante_engine_bg.wasm";
const BIND_GLUE = "public/avante/pkg/avante_engine.js";
const SDK = "packages/avante-engine-sdk/src/engine.js";
const FACADE = "packages/avante-engine-sdk/src/facade.js";
const SDK_DIR = "packages/avante-engine-sdk/src";
const SDK_PACKAGE = "packages/avante-engine-sdk/package.json";
// The subpaths the SDK publishes, read from its own `exports` map rather than
// kept here: a hand-kept copy is a second list to update, and the failure it
// hides is the one this check exists for — a module published with no shim.
// The root barrel is not a subpath: a surface imports a module, not everything.
let MODULES = [];
try {
  const sdk = JSON.parse(readFileSync(SDK_PACKAGE, "utf8"));
  MODULES = Object.keys(sdk.exports || {})
    .filter((key) => key !== ".")
    .map((key) => key.replace(/^\.\//, ""));
} catch {
  MODULES = [];
}

const ABI = [
  "av_init",
  "av_state",
  "av_state_len",
  "av_spawn_target",
  "av_spawn_box",
  "av_respawn_target",
  "av_ray",
  "av_query",
  "av_last_hit",
  "av_last_hit_target",
  "av_advance",
  "av_set_driving",
  "av_shift",
  "av_move_target",
  "av_json",
  "av_json_len",
  "av_stats",
  "av_stats_len",
  "av_height",
  "av_biome",
  "av_sector",
  "av_sector_at",
  "av_sector_len",
  "av_sector_digest",
];

const problems = [];
const note = (message) => problems.push(message);

let wasm;
try {
  wasm = readFileSync(WASM);
} catch {
  console.error(`check:avante — ${WASM} is missing. Run: cargo build --release --target wasm32-unknown-unknown`);
  process.exit(1);
}

if (wasm.length < 8 || wasm.readUInt32LE(0) !== 0x6d736100) note(`${WASM} does not start with the wasm magic number`);
else {
  const version = wasm.readUInt32LE(4);
  if (version !== 1) note(`${WASM} is module version ${version}, expected 1`);
}

let exports = [];
try {
  exports = WebAssembly.Module.exports(new WebAssembly.Module(wasm)).map((entry) => entry.name);
} catch (error) {
  note(`${WASM} does not compile: ${error.message}`);
}

for (const name of ABI) {
  if (!exports.includes(name)) note(`ABI export missing: ${name}`);
}
if (!exports.includes("memory")) note("ABI export missing: memory");

// The digest only guards the files it is handed, so a source file that is not in
// `SOURCES` is Rust that can change without anything demanding a rebuild:
// `broadphase.rs` and `procgen.rs` were both added to that list by hand, and the
// next one would be forgotten the same way. This makes the list self-checking.
try {
  for (const file of unlistedSources(readdirSync(SRC))) {
    note(`${file} is not in SOURCES, so the digest cannot catch it changing`);
  }
  for (const file of SOURCES) {
    if (!existsSync(file)) note(`SOURCES lists ${file}, which does not exist`);
  }
} catch (error) {
  note(`the source list could not be checked: ${error.message}`);
}

// The float block is a contract between two languages and both sides live in this
// repository: the module says how long it is, and the SDK's `STATE` says what
// each index means. A Rust build that added a float without the SDK, or an SDK
// that read past the end of the block, is a wrong eye height in a browser and a
// blank canvas nowhere near the line that caused it.
try {
  const instance = new WebAssembly.Instance(new WebAssembly.Module(wasm), {});
  const length = instance.exports.av_state_len();
  const block = readFileSync(SDK, "utf8").match(/export const STATE = \{([\s\S]*?)\};/);
  if (!block) {
    note(`${SDK} has no STATE table`);
  } else {
    const indices = [...block[1].matchAll(/[A-Za-z]+:\s*(\d+)/g)].map((match) => Number(match[1]));
    if (indices.length !== length) {
      note(`${SDK} STATE lists ${indices.length} floats, the module returns ${length}`);
    }
    const sorted = [...indices].sort((a, b) => a - b);
    for (let index = 0; index < sorted.length; index += 1) {
      if (sorted[index] !== index) {
        note(`${SDK} STATE is not a layout: ${sorted.join(", ")}`);
        break;
      }
    }
  }
} catch (error) {
  note(`the raw module could not be instantiated: ${error.message}`);
}

let stamp = null;
try {
  stamp = JSON.parse(readFileSync(STAMP, "utf8"));
} catch {
  note(`${STAMP} is missing or not JSON`);
}

// `--fresh` is the engine workflow's early exit: "does the committed module
// already match this crate", as an exit code, so a run that changed only a
// test or a script does not rebuild a module that comes out byte-identical.
// Nothing else reads it this way, and it answers on the sources alone: the
// byte and export checks below still run in a full check.
if (process.argv.includes("--fresh")) {
  const current = sourceDigest();
  // The typed artifact is a pair, and a wasm-bindgen bump moves it without
  // moving the Rust: a fresh source digest alone would skip that build, so the
  // bindings' digest is part of the answer.
  let bindings = null;
  try {
    bindings = createHash("sha256").update(readFileSync(BIND_WASM)).digest("hex");
  } catch {
    bindings = null;
  }
  const fresh = Boolean(
    stamp && stamp.sources === current && stamp.bindings && stamp.bindings.sha256 === bindings,
  );
  console.log(
    fresh
      ? `check:avante — the stamp already matches ${current}`
      : `check:avante — stale: the stamp is ${stamp ? stamp.sources : "missing"}, the crate is ${current}`,
  );
  process.exit(fresh ? 0 : 1);
}

if (stamp) {
  const bytes = statSync(WASM).size;
  if (stamp.bytes !== bytes) note(`${STAMP} says ${stamp.bytes} bytes, the module is ${bytes}`);
  const digest = createHash("sha256").update(wasm).digest("hex");
  if (stamp.sha256 && stamp.sha256 !== digest) note(`${STAMP} sha256 does not match the module`);
  if (!Number.isFinite(stamp.budgetKb) || stamp.budgetKb <= 0) note(`${STAMP} has no usable budgetKb`);
  else if (bytes / 1024 > stamp.budgetKb) note(`module is ${Math.round(bytes / 1024)} kB, over its ${stamp.budgetKb} kB budget`);
  if (Array.isArray(stamp.exports) && stamp.exports.length && stamp.exports.length !== exports.length) {
    note(`${STAMP} lists ${stamp.exports.length} exports, the module has ${exports.length}`);
  }
  // The source hash is what catches the dangerous case: Rust edited, module not
  // rebuilt. Byte and digest checks pass happily in that world.
  // `#[cfg(test)]` code is not in the module, so it is not in this digest
  // either: a new test must not demand a rebuild that changes nothing.
  const current = sourceDigest();
  if (stamp.sources && stamp.sources !== current) {
    note(`${STAMP} was built from other sources (${stamp.sources} ≠ ${current}) — run scripts/build-avante.sh`);
  }
}

// The SDK must be able to fall back, and the fallback must be a real engine.
try {
  const sdk = readFileSync(SDK, "utf8");
  for (const token of ["createEngine", "tierOptions", "Mirror", "avante_engine.wasm"]) {
    if (!sdk.includes(token)) note(`${SDK} no longer mentions ${token}`);
  }
  for (const tier of ["ultra", "high", "performance", "potato"]) {
    // Tiers are object keys, so they are unquoted in the source.
    if (!new RegExp(`\\b${tier}\\b`).test(sdk)) note(`${SDK} is missing the ${tier} quality tier`);
  }
} catch {
  note(`${SDK} is missing`);
}

// The facade is the part a surface imports; it must keep detecting devices and
// governing frames rather than being inlined back into a component.
try {
  const facade = readFileSync(FACADE, "utf8");
  for (const token of ["detectTier", "createGovernor", "createAvante", "dispose"]) {
    if (!facade.includes(token)) note(`${FACADE} no longer exports ${token}`);
  }
} catch {
  note(`${FACADE} is missing`);
}

// The site kept its old import path as a shim, so nothing had to be rewritten.
// One shim per module: a surface that reached for `web`, `app` or `ui-rune`
// through `../lib/avante/` used to find nothing there, which is not an error
// any build reports — it is an import the next release quietly cannot make.
if (MODULES.length === 0) note(`${SDK_PACKAGE} publishes no subpath; the shim check verified nothing`);
for (const module of MODULES) {
  const shim = `lib/avante/${module}.js`;
  try {
    const text = readFileSync(shim, "utf8");
    if (!text.includes("export *")) note(`${shim} is no longer a re-export shim`);
    else if (!text.includes(`${SDK_DIR}/${module}.js`)) {
      note(`${shim} no longer re-exports ${SDK_DIR}/${module}.js`);
    }
  } catch {
    note(`${shim} is missing`);
  }
  try {
    readFileSync(`${SDK_DIR}/${module}.js`);
  } catch {
    note(`${SDK_DIR}/${module}.js is missing but still listed as a module`);
  }
}

// The bindings artifact: a typed module plus the glue that carries it. The raw
// module must stay import-free and the typed one must not, or the two artifacts
// have been confused and the fallback chain is lying.
try {
  const bytes = readFileSync(BIND_WASM);
  const module = new WebAssembly.Module(bytes);
  const imported = WebAssembly.Module.imports(module).length;
  const exported = WebAssembly.Module.exports(module).map((entry) => entry.name);
  if (!imported) note(`${BIND_WASM} has no imports; that is the raw module, not the bindings one`);
  for (const name of ["__wbg_avante_free"]) {
    if (!exported.includes(name)) note(`${BIND_WASM} is missing the generated ${name}`);
  }
  if (!exported.includes("av_state")) note(`${BIND_WASM} lost the raw ABI exports`);
  // The typed module must publish the generator too, or a surface that loaded
  // the bindings pair would silently lose `engine.heightCm` to the fallback.
  for (const name of ["av_height", "av_sector_digest"]) {
    if (!exported.includes(name)) note(`${BIND_WASM} is missing the generator export ${name}`);
  }
  const glue = readFileSync(BIND_GLUE, "utf8");
  for (const token of ["export class Avante", "avante_engine_bg.wasm", "function __wbg_init"]) {
    if (!glue.includes(token)) note(`${BIND_GLUE} no longer contains ${token}`);
  }
  if (stamp && (!stamp.bindings || stamp.bindings.sha256 !== createHash("sha256").update(bytes).digest("hex"))) {
    note(`${STAMP} does not describe the current bindings module — rerun scripts/build-avante.sh`);
  }
} catch (error) {
  note(`bindings artifact unreadable: ${error.message}`);
}

// Data packages (@avante/datasource, /feed, /esports): folded in from the
// old standalone datasource gate (R-179).
await checkDatasources(".", note);

if (problems.length) {
  console.error(`check:avante — ${problems.length} problem${problems.length === 1 ? "" : "s"}:`);
  for (const problem of problems) console.error(`  ✖ ${problem}`);
  process.exit(1);
}

console.log(
  `check:avante ok: ${exports.length} exports, ${Math.round(wasm.length / 1024)} kB of ${stamp.budgetKb} kB, ` +
    `${ABI.length} ABI calls, four quality tiers, ${SOURCES.length} sources`,
);
