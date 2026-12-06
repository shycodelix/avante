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
   --------------------------------------------------------------------------- */

import {
  BIOMES,
  SECTOR_M,
  describeStreamPlan,
  planStream,
  sectorPlan,
} from "../packages/avante-engine-sdk/src/procgen.js";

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

const seed = Number(argument("seed", 0x5eed));
const radius = Number(argument("radius", 8));
const asJson = process.argv.includes("--json");
const asCsv = process.argv.includes("--csv");

if (!Number.isInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
  console.error("procgen-report: --seed must be an unsigned 32-bit integer");
  process.exit(2);
}
if (!Number.isInteger(radius) || radius < 0 || radius > 32) {
  console.error("procgen-report: --radius must be an integer 0..32");
  process.exit(2);
}

const biomes = new Map(BIOMES.map((biome) => [biome, { sectors: 0, props: 0, landmarks: 0 }]));
const sides = radius * 2 + 1;
let sectors = 0;
let props = 0;
let landmarks = 0;
let minCm = Number.POSITIVE_INFINITY;
let maxCm = Number.NEGATIVE_INFINITY;
let sumCm = 0;

for (let sy = -radius; sy <= radius; sy += 1) {
  for (let sx = -radius; sx <= radius; sx += 1) {
    const plan = sectorPlan(seed, sx, sy, 0);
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

const summary = {
  seed,
  radius,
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

if (asCsv) {
  // One row per biome, no prose: the shape a spreadsheet or a diff of two seeds
  // wants. Shares are fractions so a chart can read them without parsing `%`.
  console.log("biome,sectors,share,props,landmarks,mean_props");
  for (const row of rows) {
    console.log(`${row.biome},${row.sectors},${row.share.toFixed(4)},${row.props},${row.landmarks},${row.meanProps.toFixed(3)}`);
  }
} else if (asJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `procgen-report — seed ${seed}, ${sectors} sectors (${summary.patchKm} km square), ` +
      `heights ${summary.heightCm.min}..${summary.heightCm.max} cm mean ${summary.heightCm.mean}`,
  );
  console.log(
    `  ${props} props (${summary.propsPerSector}/sector), ${landmarks} landmarks ` +
      `(${summary.landmarksPerSector}/sector), stream: ${summary.stream}`,
  );
  console.log("");
  console.log("  biome       sectors  share   props/sector  landmarks");
  for (const row of rows) {
    const share = `${(row.share * 100).toFixed(1)}%`.padStart(6);
    console.log(
      `  ${row.biome.padEnd(11)} ${String(row.sectors).padStart(7)}  ${share}` +
        `  ${row.meanProps.toFixed(2).padStart(13)}  ${String(row.landmarks).padStart(9)}`,
    );
  }
  if (empty.length) console.log(`\n  ! no sector reaches: ${empty.join(", ")}`);
  if (rare.length) console.log(`  ! under 5% of sectors: ${rare.join(", ")}`);
}
