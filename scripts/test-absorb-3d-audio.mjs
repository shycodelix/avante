#!/usr/bin/env node
/* R-136: audit the 19 game, 3D and audio repos without absorbing any twice. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { isPermissiveAbsorbLicence } from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import { audioCatalog } from "./ava-audio.mjs";
import { readRegistry } from "./vendor-agents.mjs";

const ledger = JSON.parse(readFileSync("registry/absorb-ledger.json", "utf8"));
const licences = JSON.parse(readFileSync("licenses.json", "utf8")).entries;
const { repos } = readRegistry();
const doc = readFileSync("docs/absorb-3d-audio.md", "utf8");

const expected = [
  [52, "nem0/LumixEngine", "b4490031ca9b5e39463a2d86599fec187c60eaff", "MIT", true],
  [53, "armory3d/armory", "b10de73907a785c2be8b8a2d41bad5abe4b8666e", "Zlib", true],
  [54, "PanosK92/SpartanEngine", "dbf75df8a0e3664fa7a604fb4fc41b20b640561f", "LicenseRef-Spartan-Engine-2.0", false],
  [55, "IvanMurzak/Unity-MCP", "24b9bbd810c822295f64349f0c29024b8bb4edf5", "Apache-2.0", true],
  [56, "flopperam/unreal-engine-mcp", "b1b495b7c396002108ecf5fed7853e5799be834c", "NOASSERTION", false],
  [57, "keijiro/AICommand", "047400f5c5714fc7907e423202bbde645ee8ef40", "Unlicense", true],
  [58, "azagaya/laigter", "017467047d0ebcb95f957a44560d88e00bedbc4e", "GPL-3.0", false],
  [59, "Roblox/cube", "3c6d06ddbef3160a1e1950cb13ab63dd12a61e50", "LicenseRef-CUBE3D-Research-Only-RAIL-MS", false],
  [60, "nv-tlabs/LLaMA-Mesh", "82a36bc0bb0bf72259c28747e7e80a4e15122bc7", "LicenseRef-NVIDIA-NonCommercial", false],
  [61, "princeton-vl/infinigen", "3a33ea7191a9cece395eb572ee6136643b3c2a80", "BSD-3-Clause", true],
  [62, "Zylann/godot_voxel", "5c13111d4589f0a2b0ea7fb07837776ab714230b", "MIT", true],
  [63, "marian42/wavefunctioncollapse", "8750c537e6c8f95806ba709e2ae5d940fd51bff3", "MIT", true],
  [64, "suno-ai/bark", "f4f32d4cd480dfec1c245d258174bc9bde3c2148", "MIT", true],
  [65, "BespokeSynth/BespokeSynth", "a2bf4b611381f7c94d5dc37dbdde6d96e30e517d", "GPL-3.0", false],
  [66, "helio-fm/helio-sequencer", "a458d9505bf4b020ded6c21407183bb2fee43fcd", "GPL-3.0", false],
  [67, "riffusion/riffusion-hobby", "94c29abbdc1de60b3e03131715ea8c3da12bd933", "MIT", true],
  [68, "MirrorNetworking/Mirror", "ff17fbdad17dd9229a9fb1e1ffd7ee58ce33e1f8", "MIT", true],
  [69, "FirstGearGames/FishNet", "9de55ee581bffffa08ae91f378b9bc0b08d518d8", "Apache-2.0", true],
  [70, "abarichello/godot-ci", "22a1d65c9eeb61b560cf3b1782a0c8d553d54333", "MIT", true],
];

test("all 19 game, 3D and audio repos are covered once, with no double absorb", () => {
  const rows = ledger.rows.filter((row) => row.link >= 52 && row.link <= 70);
  assert.equal(rows.length, 19);
  assert.equal(new Set(rows.map((row) => row.repo)).size, 19, "each repo appears once");
  assert.equal(rows.filter((row) => row.vendored).length, 12, "12 whole vendor parts");
  assert.equal(rows.filter((row) => !row.vendored).length, 7, "7 reference-only or left-out rows");
  const folderFor = {
    "nem0/LumixEngine": "lumix-engine",
    "armory3d/armory": "armory",
    "IvanMurzak/Unity-MCP": "unity-mcp",
    "keijiro/AICommand": "aicommand",
    "princeton-vl/infinigen": "infinigen",
    "Zylann/godot_voxel": "godot-voxel",
    "marian42/wavefunctioncollapse": "wavefunctioncollapse",
    "suno-ai/bark": "bark",
    "riffusion/riffusion-hobby": "riffusion-hobby",
    "MirrorNetworking/Mirror": "mirror",
    "FirstGearGames/FishNet": "fishnet",
    "abarichello/godot-ci": "godot-ci",
  };
  for (const [link, repo, commit, spdx, whole] of expected) {
    const row = ledger.rows.find((entry) => entry.link === link);
    const url = `https://github.com/${repo}`;
    assert.ok(row, `link ${link} exists`);
    assert.deepEqual([row.repo, row.url, row.commit, row.spdx], [repo, url, commit, spdx], `link ${link} pin`);
    assert.deepEqual(row.copied, [], `link ${link} copies no file into MIT source`);
    assert.match(row.taken, /\S/);
    assert.match(row.skipped, /\S/);
    assert.match(row.speed, /speed/i, `link ${link} states its speed rule`);
    const name = folderFor[repo] || repo.split("/")[1];
    assert.equal(existsSync(`vendor/${name}`), whole, `link ${link} vendor folder presence`);
    if (whole) {
      const part = repos.find((entry) => entry.repo === url);
      const notice = licences.find((entry) => entry.source === url);
      assert.ok(part, `link ${link} has a vendor registry entry`);
      assert.ok(notice, `link ${link} has a licence entry`);
      assert.deepEqual([row.vendored, part.folder, part.commit, part.licence, part.optIn], [`vendor/${name}`, `vendor/${name}`, commit, spdx, true]);
      assert.deepEqual([notice.licence, notice.optIn, notice.paths], [spdx, true, [`vendor/${name}/`]]);
      assert.equal(existsSync(`vendor/${name}/${part.licenseFile}`), true);
    } else {
      assert.equal(row.vendored, undefined, `link ${link} is not vendored`);
      assert.equal(row.optIn, undefined);
      assert.equal(repos.some((entry) => entry.repo === url), false, `link ${link} has no vendor registry entry`);
      assert.equal(licences.some((entry) => entry.source === url), false, `link ${link} has no licence entry`);
    }
  }
});

test("licence gate property (fail-before/pass-after): restricted terms never have a vendor tree, registry row or licence entry", () => {
  for (const row of ledger.rows.filter((entry) => entry.link >= 52 && entry.link <= 70)) {
    if (isPermissiveAbsorbLicence(row.spdx)) continue;
    const url = row.url || `https://github.com/${row.repo}`;
    const name = row.repo.split("/")[1];
    assert.equal(Boolean(row.vendored), false, `link ${row.link} ${row.spdx} must be reference only`);
    assert.equal(existsSync(`vendor/${name}`), false, `link ${row.link} ${row.spdx} must not be in vendor/`);
    assert.equal(existsSync(`vendor/${name.toLowerCase()}`), false, `link ${row.link} ${row.spdx} must not be in vendor/`);
    assert.equal(repos.some((entry) => entry.repo === url), false, `link ${row.link} ${row.spdx} must not be in vendor registry`);
    assert.equal(licences.some((entry) => entry.source === url), false, `link ${row.link} ${row.spdx} must not be in licenses.json`);
  }
});

test("no model weights are downloaded and helio-sequencer has no copied audio data", () => {
  for (const part of ["bark", "riffusion-hobby"]) {
    const files = Object.keys(repos.find((entry) => entry.name === part).files);
    assert.equal(files.some((file) => /\.(?:bin|pt|pth|ckpt|safetensors|gguf)$/i.test(file)), false, `${part} carries no model weights`);
  }
  assert.throws(() => audioCatalog("helio-sequencer"), /Choose one/);
  assert.deepEqual(audioCatalog("bark").length, 271);
  assert.deepEqual(audioCatalog("riffusion-hobby").length, 11);
  assert.equal(existsSync("vendor/helio-sequencer"), false);
});

test("the consolidated absorb doc names every repo and records the GPL correction", () => {
  for (const [, repo] of expected) assert.ok(doc.includes(repo), `doc names ${repo}`);
  assert.match(doc, /12 whole vendor parts/);
  assert.match(doc, /7 reference-only/);
  assert.match(doc, /helio-sequencer[\s\S]*reference only|reference only[\s\S]*helio-sequencer/i);
  assert.match(doc, /No repo was absorbed twice/);
});

test("final licence decisions are recorded: helio reference-only, BespokeSynth link only with no font-free subset", () => {
  const absorb = readFileSync("docs/ABSORB.md", "utf8");
  const roadmap = readFileSync("docs/roadmap.md", "utf8");
  const tracker = readFileSync("docs/WORK-TRACKER.md", "utf8");
  for (const text of [absorb, roadmap, tracker]) {
    assert.match(text, /helio-sequencer[\s\S]{0,120}reference-only|helio-sequencer[^\n]*reference-only/i);
    assert.match(text, /BespokeSynth[\s\S]{0,160}font-free subset/i);
    assert.match(text, /vendor\/pentest-builder[\s\S]{0,200}opt-?in/i);
  }
  assert.equal(existsSync("vendor/BespokeSynth"), false);
  assert.equal(existsSync("vendor/bespokesynth"), false);
  assert.equal(existsSync("vendor/helio-sequencer"), false);
  assert.equal(existsSync("vendor/pentest-builder/LICENSE"), true);
});
