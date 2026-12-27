#!/usr/bin/env node
/* R-572: the engine build must fail loudly when the installed wasm-bindgen CLI
   does not match the version pinned in crates/avante-engine/Cargo.toml, and both
   cargo build calls must be locked to the committed Cargo.lock. The property
   below fails before the compare helper exists and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");

function fakeCli(versionOutput) {
  const dir = mkdtempSync(join(tmpdir(), "avante-bindgen-pin-"));
  const bin = join(dir, "wasm-bindgen");
  writeFileSync(bin, `#!/bin/sh\nprintf '%s\\n' ${JSON.stringify(versionOutput)}\n`);
  chmodSync(bin, 0o755);
  return dir;
}

function check(versionOutput) {
  const dir = fakeCli(versionOutput);
  try {
    return spawnSync("bash", ["scripts/build-avante.sh", "--check-wasm-bindgen"], {
      cwd: ROOT,
      encoding: "utf8",
      // The build prepends $HOME/.cargo/bin. Keep a runner's real CLI
      // from shadowing the deliberately mismatched version on PATH.
      env: { ...process.env, HOME: dir, PATH: `${dir}${delimiter}${process.env.PATH}` },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const pinned = read("crates", "avante-engine", "Cargo.toml").match(
  /wasm-bindgen = \{ version = "([0-9.]+)"/,
)?.[1];

test("R-572 pinned wasm-bindgen version is the reviewed 0.2.130", () => {
  assert.equal(pinned, "0.2.130", "Cargo.toml still pins wasm-bindgen 0.2.130");
});

test("R-572 fail-before/pass-after: a mismatched CLI exits 1 with the install line", () => {
  const result = check("wasm-bindgen 0.2.131");
  assert.equal(result.status, 1, "a drifted wasm-bindgen CLI must fail the build");
  assert.match(result.stderr, /does not match/, "the error names the mismatch");
  assert.match(
    result.stderr,
    /cargo install wasm-bindgen-cli --version 0\.2\.130 --locked/,
    "the error prints the exact install line for the pinned version",
  );
});

test("R-572 property: only the exact pinned version passes; every other installed version fails", () => {
  const matching = check("wasm-bindgen 0.2.130");
  assert.equal(matching.status, 0, `matching CLI must pass: ${matching.stderr}`);

  for (const output of [
    "wasm-bindgen 0.2.131",
    "wasm-bindgen 0.2.12",
    "wasm-bindgen 0.2.1300",
    "wasm-bindgen 0.2.130-alpha.1",
    "not a version",
    "",
  ]) {
    const result = check(output);
    assert.equal(result.status, 1, `${JSON.stringify(output)} must fail`);
    assert.match(
      result.stderr,
      /cargo install wasm-bindgen-cli --version 0\.2\.130 --locked/,
      `${JSON.stringify(output)} must print the pinned install line`,
    );
  }
});

test("R-572 call site: both cargo build calls in build-avante.sh pass --locked", () => {
  const script = read("scripts", "build-avante.sh");
  const builds = script.split("\n").filter((line) => line.includes("cargo build "));
  assert.equal(builds.length, 2, "there are two cargo build calls");
  for (const line of builds) {
    assert.match(line, /--locked\b/, `cargo build call must be locked: ${line.trim()}`);
  }
});
