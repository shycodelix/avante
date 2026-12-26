/* R-535 (pass 66): smoke:sdk tells the truth when cargo is missing and still fails on a Rust mismatch. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as procgen from "../packages/avante-engine-sdk/src/procgen.js";
import * as media from "../packages/avante-engine-sdk/src/media-compute.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function runSmoke(pathValue) {
  return spawnSync(process.execPath, ["scripts/smoke-sdk.mjs"], {
    cwd: root,
    env: { ...process.env, PATH: pathValue },
    encoding: "utf8",
  });
}

function fakeDumps() {
  const plan = procgen.sectorPlan(7, 0, 0, 0);
  const nearest = procgen.nearestProp(7, 0, 0, 0, 16, 16);
  const rustPlan = procgen.sectorPlan(424242, 0, 0, 0);
  const heights = [[0, 0], [64, 64], [-13.5, 27.25], [255, -64]].map(([x, z]) => [
    x,
    z,
    procgen.heightCm(7, Math.fround(x), Math.fround(z)),
  ]);
  const counts = procgen.BIOMES.map((biome) => {
    let sectors = 0;
    for (let sy = -4; sy <= 4; sy += 1) {
      for (let sx = -4; sx <= 4; sx += 1) if (procgen.biomeAt(9719, sx, sy) === biome) sectors += 1;
    }
    return sectors;
  });
  const procgenDump = {
    sector: {
      digest: plan.digest,
      biome: plan.biome,
      biomeIndex: procgen.BIOMES.indexOf(plan.biome),
      minCm: plan.height.minCm,
      maxCm: plan.height.maxCm,
      meanCm: plan.height.meanCm,
      temperatureC: plan.temperatureC,
      humidity: plan.humidity,
      landmarks: plan.landmarks.length,
      props: plan.props.length,
      nearest: nearest ? [nearest[0], nearest[1].x, nearest[1].z] : null,
    },
    heights,
    aabbs: rustPlan.props.map((prop) => {
      const [min, max] = procgen.propAabb(prop);
      return [min[0], min[1], min[2], max[0], max[1], max[2]];
    }),
    counts,
  };

  const samples = Array.from({ length: 64 }, (_, index) => ((((index * 37 + 11) % 101) - 50) / 50));
  const luma = Array.from({ length: 48 }, (_, index) => (Math.floor(index / 16) % 2 === 0 ? 0.2 : 0.9));
  const mediaDump = {
    peaks: [...media.peaks(samples, 8)],
    rms: media.rms(samples),
    downmix: [...media.downmix(samples, 2)],
    cuts: media.sceneCuts(luma, 0.2).map(Number),
  };
  return { procgenDump, mediaDump };
}

function fakeBin(dir) {
  const { procgenDump, mediaDump } = fakeDumps();
  const procgenPath = join(dir, "procgen.json");
  const mediaPath = join(dir, "media.json");
  writeFileSync(procgenPath, `${JSON.stringify(procgenDump)}\n`);
  writeFileSync(mediaPath, `${JSON.stringify(mediaDump)}\n`);
  const cargoPath = join(dir, "cargo");
  writeFileSync(
    cargoPath,
    `#!/bin/sh\ncase "$*" in\n  *procgen_dump*) /bin/cat "${procgenPath}" ;;\n  *media_dump*) /bin/cat "${mediaPath}" ;;\n  *) echo "cargo 0.0-fake" ;;\nesac\n`,
    { mode: 0o755 },
  );
  return { procgenPath };
}

test("R-535 cargo absent: smoke:sdk exits 0 with 17 Rust golden checks skipped and a stated reason", () => {
  const dir = mkdtempSync(join(tmpdir(), "smoke-no-cargo-"));
  try {
    const result = runSmoke(dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /skipped 17 Rust golden check\(s\): cargo is not installed or not on PATH/);
    assert.match(result.stdout, /smoke-sdk ok: checked 501, skipped 17, failed 0 of 518 checks/);
    assert.doesNotMatch(`${result.stdout}${result.stderr}`, /✖/);
    assert.doesNotMatch(result.stdout, /2 check\(s\) disappeared/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-535 cargo faked: correct Rust output passes, one wrong Rust golden value fails, restore passes", () => {
  const dir = mkdtempSync(join(tmpdir(), "smoke-fake-cargo-"));
  try {
    const { procgenPath } = fakeBin(dir);
    const green = runSmoke(dir);
    assert.equal(green.status, 0, green.stderr || green.stdout);
    assert.match(green.stdout, /smoke-sdk ok: checked 518, skipped 0, failed 0 of 518 checks/);
    assert.doesNotMatch(green.stdout, /skipped 17 Rust golden/);

    const original = JSON.parse(readFileSync(procgenPath, "utf8").toString());
    const wrong = JSON.parse(JSON.stringify(original));
    wrong.sector.digest += 1;
    writeFileSync(procgenPath, `${JSON.stringify(wrong)}\n`);
    const red = runSmoke(dir);
    assert.equal(red.status, 1);
    assert.match(red.stderr, /1 of 518 checks failed \(checked 518, skipped 0, failed 1\)/);
    assert.match(red.stderr, /the Rust generator produces the SDK's sector digest/);
    assert.doesNotMatch(red.stderr, /check\(s\) disappeared/);

    writeFileSync(procgenPath, `${JSON.stringify(original)}\n`);
    const restored = runSmoke(dir);
    assert.equal(restored.status, 0, restored.stderr || restored.stdout);
    assert.match(restored.stdout, /smoke-sdk ok: checked 518, skipped 0, failed 0 of 518 checks/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-535 cargo present but dump fails: smoke:sdk exits 1, not a skip", () => {
  const dir = mkdtempSync(join(tmpdir(), "smoke-broken-cargo-"));
  try {
    const cargoPath = join(dir, "cargo");
    writeFileSync(cargoPath, `#!/bin/sh\ncase "$*" in\n  *procgen_dump*|*media_dump*) echo "fake cargo dump failed" >&2; exit 2 ;;\n  *) echo "cargo 0.0-fake" ;;\nesac\n`, { mode: 0o755 });
    const result = runSmoke(dir);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /17 of 518 checks failed \(checked 518, skipped 0, failed 17\)/);
    assert.match(result.stderr, /cargo procgen_dump could not run/);
    assert.match(result.stderr, /cargo media_dump could not run/);
    assert.doesNotMatch(result.stdout, /skipped 17 Rust golden/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
