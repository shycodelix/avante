#!/usr/bin/env node
/* R-552 (pass 75): absorb the whole MIT sindresorhus/hex-rgb 5.0.0 repository
   and replace the hand-written hex channel parsing in render.js and
   video-brief.js with one adapter. Fails before the absorb and passes after. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { luminance } from "../packages/avante-engine-sdk/src/render.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(join(ROOT, path))).digest("hex");
const seeded = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const adapter = await import("../packages/avante-engine-sdk/src/hex-rgb.js").catch(() => null);
const vendor = await import("../vendor/hex-rgb/index.js").catch(() => null);

function oldLuminance(hex) {
  const value = String(hex).replace("#", "");
  if (value.length !== 6 || /[^0-9a-f]/i.test(value)) return null;
  const channel = (part) => {
    const unit = parseInt(part, 16) / 255;
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(value.slice(0, 2)) + 0.7152 * channel(value.slice(2, 4)) + 0.0722 * channel(value.slice(4, 6));
}

function oldChannels(hex) {
  const value = hex.replace(/^#/, "");
  return {
    red: parseInt(value.slice(0, 2), 16),
    green: parseInt(value.slice(2, 4), 16),
    blue: parseInt(value.slice(4, 6), 16),
  };
}

test("R-552 vendor: hex-rgb whole tree, MIT licence, provenance, registry and notices match", () => {
  assert.ok(vendor && typeof vendor.default === "function", "hex-rgb vendor module imports");
  assert.ok(adapter && typeof adapter.hexRgb === "function", "hex-rgb adapter imports");
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((item) => item.name === "hex-rgb");
  assert.ok(entry, "hex-rgb is registered");
  assert.equal(entry.repo, "https://github.com/sindresorhus/hex-rgb");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "4d8758e16dad74874722a98752c13317cfb09b3e");
  assert.equal(entry.version, "5.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, sha256("vendor/hex-rgb/license"));
  assert.equal(entry.folder, "vendor/hex-rgb");
  assert.equal(entry.date, "2026-12-27");
  assert.equal(entry.count, 15);
  assert.equal(entry.count, Object.keys(entry.files).length);
  for (const file of ["index.js", "package.json", "license", "readme.md", "AVANTE-PROVENANCE.md"]) {
    assert.ok(existsSync(join(ROOT, "vendor", "hex-rgb", file)), `${file} exists`);
  }
  const pkg = JSON.parse(read("vendor", "hex-rgb", "package.json"));
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) {
    assert.equal(pkg.scripts[hook], undefined, `hex-rgb has no ${hook} hook`);
  }
  const provenance = read("vendor", "hex-rgb", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(join("vendor", "hex-rgb", file)), digest, `${file} hash`);
  }
  const licences = JSON.parse(read("licenses.json"));
  assert.ok(licences.entries.some((item) => item.id === "hex-rgb" && item.licence === "MIT" && item.paths.includes("vendor/hex-rgb/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("hex-rgb 5.0.0"));
  assert.ok(read("docs", "absorb-hex-rgb.md").includes("vendor/hex-rgb"));
});

test("R-552 property: adapter channels equal hand-written hex parsing on 600 seeded colours", () => {
  assert.ok(adapter && typeof adapter.hexRgb === "function", "adapter exists");
  const rng = seeded(552);
  for (let i = 0; i < 600; i += 1) {
    const value = Math.floor(rng() * 0x1000000);
    const hex = `#${value.toString(16).padStart(6, "0")}`;
    const got = adapter.hexRgb(hex);
    const want = oldChannels(hex);
    assert.deepEqual({ red: got.red, green: got.green, blue: got.blue }, want, `${hex} channels`);
    assert.equal(got.alpha, 1, `${hex} alpha`);
    assert.deepEqual(vendor.default(hex), got, `${hex} raw vendor equals adapter`);
  }
  const short = adapter.hexRgb("#abc");
  assert.deepEqual({ red: short.red, green: short.green, blue: short.blue, alpha: short.alpha }, { red: 170, green: 187, blue: 204, alpha: 1 });
  assert.equal(adapter.hexRgb("#11223380").alpha, Number.parseInt("80", 16) / 255);
});

test("R-552 call sites: video-brief.js imports hex-rgb and R-784 render.js imports tinycolor2; hand-written channel parse is gone", () => {
  const render = read("packages", "avante-engine-sdk", "src", "render.js");
  const brief = read("packages", "avante-engine-sdk", "src", "video-brief.js");
  const adapterSource = read("packages", "avante-engine-sdk", "src", "hex-rgb.js");
  assert.match(render, /import \{ tinycolor \} from "\.\/tinycolor2\.js";/);
  assert.doesNotMatch(render, /hexRgb|channelLuminance/);
  assert.match(brief, /import \{ hexRgb \} from "\.\/hex-rgb\.js";/);
  assert.doesNotMatch(brief, /parseInt\(hex\.slice\(start,start\+2\),16\)/);
  assert.match(adapterSource, /import hexRgb from "\.\.\/\.\.\/\.\.\/vendor\/hex-rgb\/index\.js";/);
  assert.match(brief, /hexRgb\(hex\)/);

  const rng = seeded(5520);
  for (let i = 0; i < 600; i += 1) {
    const value = Math.floor(rng() * 0x1000000);
    const hex = `#${value.toString(16).padStart(6, "0")}`;
    assert.equal(luminance(hex), oldLuminance(hex), `${hex} luminance`);
    assert.equal(luminance(hex.toUpperCase()), oldLuminance(hex.toUpperCase()), `${hex} uppercase luminance`);
  }
  for (const good of ["#abc", "red", "rgb(255, 0, 0)", " #123456"]) {
    assert.equal(typeof luminance(good), "number", `${JSON.stringify(good)} is a valid CSS colour`);
  }
  for (const bad of ["", "#1234567", "##123456", "#12345g", null, undefined, 123]) {
    assert.equal(luminance(bad), null, `${JSON.stringify(bad)} is not a CSS colour`);
  }
  assert.equal(luminance("#000000"), 0);
  assert.equal(luminance("#ffffff"), oldLuminance("#ffffff"));
});
