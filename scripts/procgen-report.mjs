#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   procgen-report — what a seed actually generates.

   A deterministic generator has a failure mode that is invisible in tests: a
   seed whose sectors are 92% one biome, or a biome no sector ever reaches. This
   walks a patch of sectors and prints the distribution, the height envelope and
   the landmark rate, so a tuning change is reviewed as numbers rather than as a
   screenshot.

   Deterministic by construction: the same arguments print the same report.

     node scripts/procgen-report.mjs --seed 24301 --radius 8
     node scripts/procgen-report.mjs --json
     node scripts/procgen-report.mjs --compare 9719
     node scripts/procgen-report.mjs --seed 24301 --radius 4 --write
     node scripts/procgen-report.mjs --seed 24301 --radius 4 --check
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync } from "node:fs";
import {
  BIOMES,
  SECTOR_M,
  describeStreamPlan,
  planStream,
  sectorPlan,
} from "../packages/avante-engine-sdk/src/procgen.js";

const GOLDEN = "docs/procgen-golden.json";

function argument(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  if (value === undefined) {
    console.error(`procgen-report: --${name} needs a value`);
    process.exit(2);
  }
  return value;
}

function seedArgument(raw, label) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 0xffff_ffff) {
    console.error(`procgen-report: ${label} must be an unsigned 32-bit integer`);
    process.exit(2);
  }
  return value;
}

const seed = seedArgument(argument("seed", 0x5eed), "--seed");
const radius = Number(argument("radius", 8));
const compareRaw = argument("compare", null);
const asJson = process.argv.includes("--json");
const asCsv = process.argv.includes("--csv");
const write = process.argv.includes("--write");
const verify = process.argv.includes("--check");

if (!Number.isInteger(radius) || radius < 0 || radius > 32) {
  console.error("procgen-report: --radius must be an integer 0..32");
  process.exit(2);
}

/**
 * One seed's patch, as numbers. Everything below reads this and nothing else, so
 * `--json`, `--csv`, `--write` and `--compare` cannot disagree about a seed.
 */
function report(patchSeed, patchRadius) {
  const biomes = new Map(BIOMES.map((biome) => [biome, { sectors: 0, props: 0, landmarks: 0 }]));
  const sides = patchRadius * 2 + 1;
  let sectors = 0;
  let props = 0;
  let landmarks = 0;
  let minCm = Number.POSITIVE_INFINITY;
  let maxCm = Number.NEGATIVE_INFINITY;
  let sumCm = 0;

  for (let sy = -patchRadius; sy <= patchRadius; sy += 1) {
    for (let sx = -patchRadius; sx <= patchRadius; sx += 1) {
      const plan = sectorPlan(patchSeed, sx, sy, 0);
      const bucket = biomes.get(plan.biome);
      bucket.sectors += 1;
      bucket.props += plan.props.length;
      bucket.landmarks += plan.landmarks.length;
      sectors += 1;
      props += plan.props.length;
      landmarks += plan.landmarks.length;
      minCm = Math.min(minCm, plan.height.minCm);
      maxCm = Math.max(maxCm, plan.height.maxCm);
      sumCm += plan.height.meanCm;
    }
  }

  const rows = [...biomes].map(([biome, bucket]) => ({
    biome,
    sectors: bucket.sectors,
    share: sectors ? bucket.sectors / sectors : 0,
    props: bucket.props,
    landmarks: bucket.landmarks,
    meanProps: bucket.sectors ? bucket.props / bucket.sectors : 0,
  }));
  rows.sort((a, b) => b.sectors - a.sectors);

  const empty = rows.filter((row) => row.sectors === 0).map((row) => row.biome);
  const rare = rows.filter((row) => row.sectors > 0 && row.share < 0.05).map((row) => row.biome);
  const stream = planStream({ camera: { x: 0, z: 0 }, velocity: { x: 40, z: 6 }, budget: 4 });

  return {
    seed: patchSeed,
    radius: patchRadius,
    sectors,
    patchKm: Number(((sides * SECTOR_M) / 1000).toFixed(2)),
    heightCm: {
      min: minCm === Number.POSITIVE_INFINITY ? 0 : minCm,
      max: maxCm === Number.NEGATIVE_INFINITY ? 0 : maxCm,
      mean: sectors ? Math.round(sumCm / sectors) : 0,
    },
    props,
    propsPerSector: sectors ? Number((props / sectors).toFixed(2)) : 0,
    landmarks,
    landmarksPerSector: sectors ? Number((landmarks / sectors).toFixed(3)) : 0,
    biomes: rows,
    emptyBiomes: empty,
    rareBiomes: rare,
    stream: describeStreamPlan(stream),
  };
}

const summary = report(seed, radius);

if (write) {
  // One pinned seed, as a checked-in snapshot: a tuning change then shows up as a
  // diff in review instead of as a screenshot somebody has to remember.
  writeFileSync(GOLDEN, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`procgen-report: wrote ${GOLDEN} (seed ${seed}, radius ${radius})`);
  process.exit(0);
}

if (verify) {
  let golden = null;
  try {
    golden = JSON.parse(readFileSync(GOLDEN, "utf8"));
  } catch {
    console.error(`procgen-report: ${GOLDEN} is missing or not JSON — run with --write`);
    process.exit(1);
  }
  const current = JSON.stringify(summary);
  const expected = JSON.stringify(golden);
  if (current !== expected) {
    const first = [...current].findIndex((char, index) => char !== expected[index]);
    const at = first < 0 ? Math.min(current.length, expected.length) : first;
    console.error(
      `procgen-report: seed ${seed} no longer matches ${GOLDEN} at character ${at}:\n` +
        `  recorded: ...${expected.slice(Math.max(0, at - 60), at + 60)}...\n` +
        `  current:  ...${current.slice(Math.max(0, at - 60), at + 60)}...\n` +
        `  If the change was intended, rerun with --write and review the diff.`,
    );
    process.exit(1);
  }
  console.log(`procgen-report: seed ${seed} still matches ${GOLDEN}`);
  process.exit(0);
}

if (compareRaw !== null) {
  const other = report(seedArgument(compareRaw, "--compare"), radius);
  const delta = (a, b) => {
    const difference = Number((b - a).toFixed(3));
    return `${difference >= 0 ? "+" : ""}${difference}`;
  };
  console.log(
    `procgen-report — seed ${seed} vs ${other.seed}, ${summary.sectors} sectors each, ` +
      `heights ${summary.heightCm.min}..${summary.heightCm.max} vs ${other.heightCm.min}..${other.heightCm.max}`,
  );
  console.log(`  props/sector ${summary.propsPerSector} vs ${other.propsPerSector} (${delta(summary.propsPerSector, other.propsPerSector)})`);
  console.log(`  landmarks/sector ${summary.landmarksPerSector} vs ${other.landmarksPerSector} (${delta(summary.landmarksPerSector, other.landmarksPerSector)})`);
  console.log("");
  console.log("  biome       sectors (Δ)   share (Δpp)  props/sector (Δ)");
  const byBiome = new Map(other.biomes.map((row) => [row.biome, row]));
  for (const row of summary.biomes) {
    const peer = byBiome.get(row.biome);
    console.log(
      `  ${row.biome.padEnd(11)} ${String(row.sectors).padStart(4)} (${delta(row.sectors, peer.sectors).padStart(6)})` +
        `  ${(row.share * 100).toFixed(1).padStart(5)}% (${delta(row.share * 100, peer.share * 100).padStart(6)})` +
        `  ${row.meanProps.toFixed(2).padStart(6)} (${delta(row.meanProps, peer.meanProps).padStart(6)})`,
    );
  }
} else if (asCsv) {
  // One row per biome, no prose: the shape a spreadsheet or a diff of two seeds
  // wants. Shares are fractions so a chart can read them without parsing `%`.
  console.log("biome,sectors,share,props,landmarks,mean_props");
  for (const row of summary.biomes) {
    console.log(`${row.biome},${row.sectors},${row.share.toFixed(4)},${row.props},${row.landmarks},${row.meanProps.toFixed(3)}`);
  }
} else if (asJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `procgen-report — seed ${seed}, ${summary.sectors} sectors (${summary.patchKm} km square), ` +
      `heights ${summary.heightCm.min}..${summary.heightCm.max} cm mean ${summary.heightCm.mean}`,
  );
  console.log(
    `  ${summary.props} props (${summary.propsPerSector}/sector), ${summary.landmarks} landmarks ` +
      `(${summary.landmarksPerSector}/sector), stream: ${summary.stream}`,
  );
  console.log("");
  console.log("  biome       sectors  share   props/sector  landmarks");
  for (const row of summary.biomes) {
    const share = `${(row.share * 100).toFixed(1)}%`.padStart(6);
    console.log(
      `  ${row.biome.padEnd(11)} ${String(row.sectors).padStart(7)}  ${share}` +
        `  ${row.meanProps.toFixed(2).padStart(13)}  ${String(row.landmarks).padStart(9)}`,
    );
  }
  if (summary.emptyBiomes.length) console.log(`\n  ! no sector reaches: ${summary.emptyBiomes.join(", ")}`);
  if (summary.rareBiomes.length) console.log(`  ! under 5% of sectors: ${summary.rareBiomes.join(", ")}`);
}
