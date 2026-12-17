import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { audioCatalog } from "./ava-audio.mjs";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const ledger = JSON.parse(readFileSync("registry/absorb-ledger.json")).rows;
const licences = JSON.parse(readFileSync("licenses.json")).entries;
const { repos } = readRegistry();
const pins = [
  [64, "suno-ai/bark", "f4f32d4cd480dfec1c245d258174bc9bde3c2148", "MIT", 289],
  [65, "BespokeSynth/BespokeSynth", "a2bf4b611381f7c94d5dc37dbdde6d96e30e517d", "GPL-3.0", 0],
  [66, "helio-fm/helio-sequencer", "a458d9505bf4b020ded6c21407183bb2fee43fcd", "GPL-3.0", 0],
  [67, "riffusion/riffusion-hobby", "94c29abbdc1de60b3e03131715ea8c3da12bd933", "MIT", 79],
];

test("links 64–67 keep exact pins, own licences and no copies in MIT files", () => {
  for (const [link, repo, commit, spdx, files] of pins) {
    const row = ledger[link - 1];
    const url = `https://github.com/${repo}`;
    const name = repo.split("/")[1];
    assert.deepEqual([row.link, row.repo, row.url, row.commit, row.spdx, row.copied], [link, repo, url, commit, spdx, []]);
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${repo}/${commit}/LICENSE`);
    const part = repos.find((entry) => entry.repo === url);
    const notice = licences.find((entry) => entry.source === url);
    if (!files) {
      assert.deepEqual([part, notice, row.vendored], [undefined, undefined, undefined]);
      assert.equal(existsSync(`vendor/${name}`), false);
      if (link === 65) {
        assert.match(row.skipped, /Franklin Gothic/);
        assert.deepEqual([row.licenseBytes, row.licenseSha256], [35141, "589ed823e9a84c56feb95ac58e7cf384626b9cbf4fda2a907bc36e103de1bad2"]);
      } else {
        assert.match(row.taken, /Reference only/);
        assert.match(row.skipped, /GPL-3.0 is reference only/);
        assert.deepEqual([row.licenseBytes, row.licenseSha256], [32472, "c61f12da7cdad526bdcbed47a4c0a603e60dbbfdaf8b66933cd088e9132c303f"]);
      }
      continue;
    }
    assert.equal(row.vendored, `vendor/${name}`);
    assert.deepEqual([row.optIn, part.optIn, notice.optIn], [true, true, true]);
    assert.deepEqual([part.folder, part.commit, part.licence, part.count], [row.vendored, commit, spdx, files + 1]);
    assert.deepEqual([notice.licence, notice.licenceUrl, notice.paths], [spdx, row.licenseUrl, [`${part.folder}/`]]);
    assert.equal(part.licenseSha256, row.licenseSha256);
    assert.equal(readFileSync(`${part.folder}/LICENSE`).length, row.licenseBytes);
    assert.deepEqual(verifyRepo({ entry: part }), []);
  }
  assert.equal(repos.some((part) => part.name === "helio-sequencer"), false, "GPL-3.0 helio stays reference only");
  const track = licences.find((entry) => entry.id === "riffusion-tired-traveler");
  assert.equal(track.licence, "CC-BY-3.0");
  assert.match(track.copyright, /Andrew Codeman/);
});

function catalog(name, count) {
  const rows = audioCatalog(name);
  assert.equal(rows.length, count);
  assert.equal(new Set(rows.map((row) => row.id)).size, count);
  return rows;
}

test("every Bark preset points at an in-place archive with all three prompt arrays", () => {
  for (const row of catalog("bark", 271)) {
    assert.equal(row.file, `vendor/bark/bark/assets/prompts/${row.history_prompt}.npz`);
    const data = readFileSync(row.file);
    for (const key of ["semantic", "coarse", "fine"]) assert.ok(data.includes(`${key}_prompt.npy`));
  }
});

test("helio-sequencer is reference only: no GPL data catalog and no copied tree", () => {
  assert.throws(() => audioCatalog("helio-sequencer"), /Choose one/);
  assert.equal(existsSync("vendor/helio-sequencer"), false);
  assert.equal(licences.some((entry) => entry.id === "helio-sequencer"), false);
});

test("all Riffusion seeds and masks retain their native size and type", () => {
  const images = catalog("riffusion-hobby", 11);
  assert.equal(images.filter((item) => item.kind === "mask").length, 6);
  for (const item of images) {
    assert.equal(item.file, `vendor/riffusion-hobby/seed_images/${item.id}.png`);
    assert.deepEqual([item.width, item.height], [512, 512]);
    assert.equal(item.kind, item.id.startsWith("mask_") ? "mask" : "seed");
  }
});

test("CLI requires explicit part selection and resolves only known IDs", () => {
  const run = (...args) => spawnSync(process.execPath, ["scripts/ava-audio.mjs", ...args], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(run().stdout), ["bark", "riffusion-hobby"]);
  for (const [name, id] of [["bark", "v2/en_speaker_1"], ["riffusion-hobby", "agile"]]) {
    assert.equal(JSON.parse(run(name, id).stdout).id, id);
    assert.match(run(name, "../../licenses.json").stderr, /Unknown preset/);
  }
  for (const name of ["helio-sequencer", "BespokeSynth", "../", "constructor", "clipfarm"]) assert.throws(() => audioCatalog(name), /Choose one/);
});
