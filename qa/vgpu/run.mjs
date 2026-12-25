#!/usr/bin/env node
/* R-485 optional QA-only vgpu 0.7.1 check.
   Real Dawn-backed readback proves the repaired dusk-fog gradient passes the
   six-point golden and the inverted gradient fails it. The separate mock run
   proves resource lifecycle and negative validation only; mock pixels are
   never visual proof. Run with --report <path> to write the JSON report. */

import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { prepareShader } from "@vgpu/wgsl/prepare";
import { init, effect, target } from "vgpu/node";
import { init as initMock, effect as effectMock, target as targetMock } from "vgpu/mock";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const root = join(HERE, "..", "..");
const golden = JSON.parse(readFileSync(join(HERE, "golden.json"), "utf8"));
const readShader = (name) => readFileSync(join(HERE, "shaders", name), "utf8");
const pkg = JSON.parse(readFileSync(join(HERE, "node_modules", "vgpu", "package.json"), "utf8"));
const [width, height] = golden.target;
const failures = [];

const sampleAt = (pixels, x, y) => {
  const offset = (y * width + x) * 4;
  return Array.from(pixels.slice(offset, offset + 4));
};
const compare = (pixels) => golden.samples.map((sample) => {
  const actual = sampleAt(pixels, sample.x, sample.y);
  const delta = actual.map((value, channel) => Math.abs(value - sample.rgba[channel]));
  return { ...sample, actual, delta, maxDelta: Math.max(...delta), pass: Math.max(...delta) <= golden.tolerance };
});
const check = (condition, message) => {
  if (!condition) failures.push(message);
  return Boolean(condition);
};

const report = {
  task: "R-485",
  vgpu: pkg.version,
  node: process.version,
  golden: { target: golden.target, format: golden.format, tolerance: golden.tolerance, samples: golden.samples.length },
  dawn: null,
  cli: null,
  mock: null,
  failures,
};

async function runDawn() {
  const gpu = await init();
  const out = { adapter: gpu.adapter, shaders: {} };
  let colorTarget;
  try {
    colorTarget = target(gpu, { size: [width, height], format: golden.format });
    for (const name of ["dusk-fog.wgsl", "dusk-fog-inverted.wgsl"]) {
      const shader = effect(gpu, prepareShader(readShader(name), name), { label: `qa-${name}` });
      try {
        shader.draw({ target: colorTarget });
        const pixels = await colorTarget.color.read({ mipLevel: 0, region: "all" });
        const samples = compare(pixels);
        out.shaders[name] = {
          accepted: samples.every((sample) => sample.pass),
          mismatches: samples.filter((sample) => !sample.pass).length,
          samples,
        };
      } finally {
        shader.dispose();
      }
    }
  } finally {
    colorTarget?.destroy();
    gpu.dispose();
  }
  report.dawn = out;
  check(out.shaders["dusk-fog.wgsl"].accepted, "real Dawn repaired gradient was not accepted by the golden");
  check(out.shaders["dusk-fog.wgsl"].mismatches === 0, "real Dawn repaired gradient has golden mismatches");
  check(!out.shaders["dusk-fog-inverted.wgsl"].accepted, "real Dawn inverted gradient was not rejected (fail-before missing)");
  check(out.shaders["dusk-fog-inverted.wgsl"].mismatches > 0, "real Dawn inverted gradient has no golden mismatch");
}

function runCli() {
  const bin = join(HERE, "node_modules", "vgpu", "bin", "vgpu.js");
  const run = (...args) => {
    const result = spawnSync(process.execPath, [bin, ...args], { cwd: HERE, encoding: "utf8" });
    let json = null;
    try { json = JSON.parse(result.stdout); } catch {}
    return { status: result.status, json, stderr: result.stderr };
  };
  const version = spawnSync(process.execPath, [bin, "--version"], { cwd: HERE, encoding: "utf8" }).stdout.trim();
  const good = run("check", "--require-validation", "shaders/dusk-fog.wgsl");
  const bad = run("check", "--require-validation", "shaders/invalid.wgsl");
  report.cli = {
    version,
    repaired: { status: good.status, validation: good.json?.validation ?? null, entry: good.json?.entry ?? null },
    invalid: { status: bad.status, validation: bad.json?.validation ?? null },
  };
  check(version === pkg.version, `CLI version ${version} does not match package ${pkg.version}`);
  check(good.status === 0 && good.json?.validation?.mode === "require" &&
    good.json?.validation?.attempted === true && good.json?.validation?.ok === true,
  "vgpu check --require-validation did not run device validation on the repaired shader");
  check(bad.status !== 0 && bad.json?.validation?.ok === false && Boolean(bad.json?.validation?.error?.code),
    "vgpu check --require-validation did not fail closed on the invalid shader");
}

async function runMock() {
  const out = { steps: [], pixelsAreProof: false };
  const gpu = await initMock();
  let colorTarget;
  let shader;
  try {
    colorTarget = targetMock(gpu, { size: [width, height], format: golden.format });
    shader = effectMock(gpu, prepareShader(readShader("dusk-fog.wgsl"), "mock.wgsl"), { label: "qa-mock" });
    shader.draw({ target: colorTarget });
    out.steps.push("init, target, effect, draw");
    let negative = null;
    try {
      targetMock(gpu, { size: [0, 0], format: golden.format });
    } catch (error) {
      negative = { code: error?.code ?? null, message: String(error?.message ?? error) };
    }
    out.invalidTarget = negative;
    check(Boolean(negative), "mock did not reject a zero-size target");
    let unprepared = null;
    try {
      effectMock(gpu, readShader("dusk-fog.wgsl"));
    } catch (error) {
      unprepared = { code: error?.code ?? null, message: String(error?.message ?? error) };
    }
    out.unpreparedShader = unprepared;
    check(unprepared?.code === "VGPU-SHADER-SOURCE-UPREPARED" || unprepared?.code === "VGPU-SHADER-SOURCE-UNPREPARED",
      "mock did not reject an unprepared raw WGSL string");
  } finally {
    shader?.dispose();
    colorTarget?.destroy();
    gpu.dispose();
    out.steps.push("effect.dispose, target.destroy, gpu.dispose");
  }
  let afterDispose = null;
  try {
    effectMock(gpu, prepareShader(readShader("dusk-fog.wgsl"), "mock-after.wgsl"));
  } catch (error) {
    afterDispose = { code: error?.code ?? null, message: String(error?.message ?? error) };
  }
  out.afterDispose = afterDispose;
  check(Boolean(afterDispose), "mock accepted a new effect after gpu.dispose()");
  report.mock = out;
}

try {
  await runDawn();
  runCli();
  await runMock();
} catch (error) {
  failures.push(`unexpected error: ${error?.stack ?? error}`);
}

const reportAt = process.argv.indexOf("--report");
if (reportAt >= 0) writeFileSync(process.argv[reportAt + 1], `${JSON.stringify(report, null, 2)}\n`);

console.log(`vgpu ${report.vgpu} | node ${report.node} | dawn backend ${report.dawn?.adapter?.name ?? "unavailable"} (${report.dawn?.adapter?.type ?? "unknown"})`);
for (const [name, result] of Object.entries(report.dawn?.shaders ?? {})) {
  console.log(`${name}: ${result.accepted ? "ACCEPTED" : "REJECTED"} (${result.mismatches}/${result.samples.length} golden mismatches, tolerance <= ${golden.tolerance}/channel)`);
  for (const sample of result.samples) {
    console.log(`  ${sample.name} (${sample.x},${sample.y}) actual [${sample.actual.join(",")}] expected [${sample.rgba.join(",")}] maxDelta ${sample.maxDelta}`);
  }
}
console.log(`vgpu check repaired exit ${report.cli?.repaired?.status} validation ${JSON.stringify(report.cli?.repaired?.validation)}`);
console.log(`vgpu check invalid exit ${report.cli?.invalid?.status} validation ${JSON.stringify(report.cli?.invalid?.validation)}`);
console.log(`mock lifecycle: ${report.mock?.steps?.join("; ")}; invalid target ${JSON.stringify(report.mock?.invalidTarget?.code)}; after dispose ${JSON.stringify(report.mock?.afterDispose?.code)}; pixels are proof: ${report.mock?.pixelsAreProof}`);
if (failures.length) {
  console.error(`FAILURES (${failures.length}):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log("PASS: real Dawn readback accepted the repaired gradient and rejected the inverted one; CLI validation fail-closed; mock lifecycle clean.");
