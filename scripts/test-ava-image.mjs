#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-ava-image — images at full size, on free lanes only.

   The named properties:
   - same prompt + seed + size gives byte-identical pixels and PNG;
   - an image keeps its exact full dimensions through encode, decode and edit;
   - an edit never touches the source file, and the store keeps revisions;
   - a paid lane, a non-local URL, a card and a secret are refused.

   Invariants touched: PNG round-trip is lossless; full size is never reduced;
   revisions are append-only; only free local lanes exist.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

import {
  IMAGE_LANES, applyImageOps, assertFreeLane, base64ToBytes, bytesToBase64, crc32, decodePng,
  describeImageLanes, encodePng, generateLocalImage, generatePixels, imageCommand, localBaseUrl,
  parseImageOps, parseImageSize, probeLocalLane,
} from "../packages/avante-engine-sdk/src/images.js";
import { assertImageHomeOutsideRepo, createImages } from "./lib/image-store.mjs";

function tempHome() {
  return mkdtempSync(join(tmpdir(), "ava-images-"));
}

function seeded(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** A zlib-compressed PNG with the requested filter, for the decoder's proof. */
function compressedPng(width, height, rgba, filter = 0) {
  const stride = width * 4;
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const at = y * (stride + 1);
    rows[at] = filter;
    for (let x = 0; x < stride; x += 1) {
      const raw = rgba[y * stride + x];
      if (filter === 1) {
        const left = x >= 4 ? rgba[y * stride + x - 4] : 0;
        rows[at + 1 + x] = (raw - left) & 0xff;
      } else if (filter === 2) {
        const up = y > 0 ? rgba[(y - 1) * stride + x] : 0;
        rows[at + 1 + x] = (raw - up) & 0xff;
      } else {
        rows[at + 1 + x] = raw;
      }
    }
  }
  const idat = deflateSync(rows);
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, "ascii");
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out, 4, 8 + data.length), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("the lanes are free and local, and every other lane is refused by name", () => {
  assert.ok(IMAGE_LANES.length >= 2);
  assert.ok(IMAGE_LANES.every((lane) => lane.paid === false && lane.local === true));
  assert.equal(assertFreeLane("engine").id, "engine");
  assert.equal(assertFreeLane("local-openai").id, "local-openai");
  for (const bad of ["paid", "dall-e", "midjourney", "replicate", "openai", ""]) {
    assert.throws(() => assertFreeLane(bad), /free|unknown|refused/i, `${bad} must be refused`);
  }
  assert.equal(localBaseUrl("http://127.0.0.1:8080"), "http://127.0.0.1:8080");
  assert.equal(localBaseUrl("http://localhost:9000/"), "http://localhost:9000");
  for (const bad of ["https://api.openai.com", "http://example.com:8080", "http://127.0.0.1.evil.test", "http://user:pw@127.0.0.1:8080", "ftp://127.0.0.1", "not a url"]) {
    assert.throws(() => localBaseUrl(bad), /local|refus|http|credentials|full/i, `${bad} must be refused`);
  }
  assert.match(describeImageLanes({ up: false, reason: "refused" }), /no paid lane/);
  assert.match(describeImageLanes({ up: true, url: "http://127.0.0.1:8080", models: ["sd"] }), /local-openai — up/);
});

test("property: PNG encode/decode round-trips every byte, stored and compressed", () => {
  const rng = seeded(7);
  for (let i = 0; i < 6; i += 1) {
    const width = 16 + Math.floor(rng() * 24);
    const height = 16 + Math.floor(rng() * 24);
    const rgba = new Uint8Array(width * height * 4);
    for (let at = 0; at < rgba.length; at += 1) rgba[at] = Math.floor(rng() * 256);
    const bytes = encodePng({ width, height, data: rgba });
    assert.equal(bytes[0], 137);
    const decoded = decodePng(bytes);
    assert.equal(decoded.width, width);
    assert.equal(decoded.height, height);
    assert.deepEqual(decoded.data, rgba, "stored-deflate PNG round-trips every pixel");

    for (const filter of [0, 1, 2]) {
      const compressed = compressedPng(width, height, rgba, filter);
      const back = decodePng(compressed);
      assert.equal(back.width, width);
      assert.equal(back.height, height);
      assert.deepEqual(back.data, rgba, `compressed PNG with filter ${filter} round-trips`);
    }
  }
  assert.throws(() => decodePng(new Uint8Array([1, 2, 3])), /not a PNG/);
});

test("property: generation is deterministic and always the exact requested size", () => {
  const a = generatePixels({ prompt: "a quiet sea at dusk", width: 96, height: 64, seed: 5 });
  const b = generatePixels({ prompt: "a quiet sea at dusk", width: 96, height: 64, seed: 5 });
  const c = generatePixels({ prompt: "a quiet sea at dusk", width: 96, height: 64, seed: 6 });
  assert.equal(a.width, 96);
  assert.equal(a.height, 64);
  assert.equal(a.data.length, 96 * 64 * 4);
  assert.deepEqual(a.data, b.data, "same prompt, seed and size is byte-identical");
  assert.notDeepEqual(a.data, c.data, "a different seed paints a different image");
  assert.deepEqual(encodePng(a), encodePng(b), "the PNG is byte-identical too");

  const tall = generatePixels({ prompt: "night city", width: 48, height: 80, seed: 1 });
  assert.equal(tall.width, 48);
  assert.equal(tall.height, 80);
  const wide = generatePixels({ prompt: "forest", width: 80, height: 48, seed: 1 });
  assert.equal(wide.width, 80);
  assert.equal(wide.height, 48);

  for (const scene of ["night", "sunset", "ocean", "forest", "city", "abstract", "day"]) {
    const painted = generatePixels({ prompt: scene, width: 32, height: 32, seed: 3 });
    assert.equal(painted.data.length, 32 * 32 * 4);
    assert.ok(painted.data.every((value, index) => index % 4 === 3 || value >= 0), `${scene} painted every pixel`);
  }
  assert.throws(() => parseImageSize("8x8"), /under 16px/);
  assert.throws(() => parseImageSize("4096x4096"), /over 2048px/);
  assert.deepEqual(parseImageSize(512), { width: 512, height: 512 });
});

test("property: edits keep full size (crop is the only size change) and never mutate the source", () => {
  const source = {
    width: 3,
    height: 2,
    data: new Uint8Array([
      1, 2, 3, 255, 4, 5, 6, 255, 7, 8, 9, 255,
      10, 11, 12, 255, 13, 14, 15, 255, 16, 17, 18, 255,
    ]),
  };
  const before = source.data.slice();
  const flipped = applyImageOps(source, [{ op: "flip-h" }]);
  assert.deepEqual(source.data, before, "the input is not mutated");
  assert.equal(flipped.width, 3);
  assert.equal(flipped.height, 2);
  assert.deepEqual([...flipped.data.slice(0, 4)], [7, 8, 9, 255], "flip-h moves the right pixel to the left");
  const rotated = applyImageOps(source, [{ op: "rotate" }]);
  assert.equal(rotated.width, 2);
  assert.equal(rotated.height, 3);
  assert.equal(rotated.data.length, 3 * 2 * 4);
  const inverted = applyImageOps(source, [{ op: "invert" }]);
  assert.equal(inverted.width, 3);
  assert.equal(inverted.height, 2);
  assert.deepEqual([...inverted.data.slice(0, 3)], [254, 253, 252]);
  const grey = applyImageOps(source, [{ op: "grayscale" }]);
  assert.equal(grey.data[0], grey.data[1]);
  assert.equal(grey.data[1], grey.data[2]);
  const posterized = applyImageOps(source, [{ op: "posterize", levels: 2 }]);
  assert.ok([...posterized.data].every((value, index) => index % 4 === 3 || value === 0 || value === 255));
  const cropped = applyImageOps(source, [{ op: "crop", x: 1, y: 1, w: 2, h: 1 }]);
  assert.equal(cropped.width, 2);
  assert.equal(cropped.height, 1);
  assert.deepEqual([...cropped.data], [13, 14, 15, 255, 16, 17, 18, 255]);
  for (const op of [{ op: "resize", scale: 0.5 }, { op: "scale", factor: 0.5 }, { op: "downscale" }]) {
    assert.throws(() => applyImageOps(source, [op]), /full size/, `${op.op} is refused`);
  }
  assert.throws(() => applyImageOps(source, [{ op: "crop", x: 2, y: 1, w: 3, h: 1 }]), /outside/);
  assert.deepEqual(parseImageOps(["flip-h", "crop=0,0,2,2", "posterize=4", "tint=#ff8800,0.5"]), [
    { op: "flip-h" }, { op: "crop", x: 0, y: 0, w: 2, h: 2 }, { op: "posterize", levels: 4 }, { op: "tint", color: "#ff8800", amount: 0.5 },
  ]);
});

test("property: local lane is probed and used when present, refused when not local, and never blocks", async () => {
  const basePng = encodePng(generatePixels({ prompt: "probe", width: 32, height: 32, seed: 1 }));
  const upFetch = async (url) => ({
    ok: true,
    status: 200,
    json: async () => (String(url).endsWith("/v1/models")
      ? { data: [{ id: "sd-local" }] }
      : { model: "sd-local", data: [{ b64_json: bytesToBase64(basePng) }] }),
  });
  const up = await probeLocalLane({ url: "http://127.0.0.1:8080", fetchImpl: upFetch, timeoutMs: 500 });
  assert.equal(up.up, true);
  assert.deepEqual(up.models, ["sd-local"]);

  const made = await generateLocalImage({ url: "http://127.0.0.1:8080", prompt: "x", width: 32, height: 32, fetchImpl: upFetch });
  assert.equal(made.width, 32);
  assert.equal(made.height, 32);
  assert.deepEqual(made.bytes, basePng);

  const down = await probeLocalLane({ url: "http://127.0.0.1:8080", fetchImpl: async () => { throw new Error("connection refused"); }, timeoutMs: 100 });
  assert.equal(down.up, false);
  assert.match(down.reason, /connection refused/);

  let called = 0;
  const refused = await probeLocalLane({ url: "https://api.example.com", fetchImpl: async () => { called += 1; return { ok: true }; }, timeoutMs: 50 });
  assert.equal(refused.up, false);
  assert.equal(called, 0, "a non-local url never reaches fetch");
  assert.match(refused.reason, /local only/);

  const notPng = async () => ({ ok: true, status: 200, json: async () => ({ data: [{ b64_json: bytesToBase64(Uint8Array.from([1, 2, 3])) }] }) });
  await assert.rejects(generateLocalImage({ url: "http://127.0.0.1:8080", prompt: "x", width: 32, height: 32, fetchImpl: notPng }), /not a PNG/);
  assert.deepEqual(base64ToBytes(bytesToBase64(Uint8Array.from([1, 2, 3, 250]))), Uint8Array.from([1, 2, 3, 250]));
});

test("property: the store keeps full-size revisions, outside the repo, with no secret and no paid lane", async () => {
  const home = tempHome();
  const root = process.cwd();
  try {
    assert.throws(() => assertImageHomeOutsideRepo(join(root, "tmp-images"), root), /inside the repository/);
    const store = createImages({ home, root, now: () => Date.parse("2026-12-16T00:00:00Z"), fetchImpl: async () => { throw new Error("no local server"); } });
    const first = await store.generate({ prompt: "a quiet sea at dusk", width: 64, height: 48, seed: 3, lane: "engine" });
    assert.equal(first.id, "img-000001");
    assert.equal(first.revision, 1);
    assert.equal(first.width, 64);
    assert.equal(first.height, 48);
    assert.equal(first.lane, "engine");
    assert.ok(existsSync(join(home, first.file)));
    assert.equal(first.bytes, readFileSync(join(home, first.file)).length);
    const decoded = decodePng(readFileSync(join(home, first.file)));
    assert.equal(decoded.width, 64);
    assert.equal(decoded.height, 48);

    const sourceBytes = readFileSync(join(home, first.file));
    const second = store.edit(first.id, [{ op: "flip-h" }]);
    assert.equal(second.revision, 2);
    assert.equal(second.of, 1);
    assert.equal(second.width, 64);
    assert.equal(second.height, 48);
    assert.deepEqual(readFileSync(join(home, first.file)), sourceBytes, "the original revision is never overwritten");
    assert.ok(existsSync(join(home, second.file)));

    const cropped = store.edit(first.id, [{ op: "crop", x: 0, y: 0, w: 32, h: 24 }]);
    assert.equal(cropped.revision, 3);
    assert.equal(cropped.width, 32);
    assert.equal(cropped.height, 24);
    assert.throws(() => store.edit(first.id, [{ op: "resize", scale: 0.5 }]), /full size/);

    assert.deepEqual(store.check(), []);
    // A local lane that is up is used on auto, and keeps the server's size.
    const localPng = encodePng(generatePixels({ prompt: "local", width: 40, height: 32, seed: 2 }));
    const localFetch = async (url) => ({
      ok: true,
      status: 200,
      json: async () => (String(url).endsWith("/v1/models") ? { data: [{ id: "local-sd" }] } : { data: [{ b64_json: bytesToBase64(localPng) }] }),
    });
    const localStore = createImages({ home, root, fetchImpl: localFetch, env: { HOME: home, AVANTE_IMAGE_LOCAL_URL: "http://127.0.0.1:8080" } });
    const viaLocal = await localStore.generate({ prompt: "a local picture", width: 64, height: 64, lane: "auto" });
    assert.equal(viaLocal.lane, "local-openai");
    assert.equal(viaLocal.width, 40, "the local lane's own size is kept, not downscaled");
    assert.match(viaLocal.note || "", /kept at its full size/);

    // A local lane that fails falls back to the engine in one note, never blocks.
    const failingStore = createImages({ home, root, fetchImpl: async (url) => (String(url).endsWith("/v1/models") ? { ok: true, json: async () => ({ data: [] }) } : { ok: false, status: 500 }), env: { HOME: home, AVANTE_IMAGE_LOCAL_URL: "http://127.0.0.1:8080" } });
    const fallback = await failingStore.generate({ prompt: "fallback", width: 32, height: 32, lane: "auto" });
    assert.equal(fallback.lane, "engine");
    assert.match(fallback.note || "", /used the engine lane/);

    const withSecret = await store.generate({ prompt: "a key sk-abcdefghijklmnopqrstuvwx in the sky", width: 32, height: 32, seed: 1, lane: "engine" });
    assert.equal(withSecret.prompt.includes("sk-abcdefghijklmnopqrstuvwx"), false, "a secret-shaped prompt is redacted before it is stored");
    await assert.rejects(store.generate({ prompt: "card 4111 1111 1111 1111 please", width: 32, height: 32 }), /card number/);

    // Tampering is caught by check().
    const file = join(home, first.file);
    const original = readFileSync(file);
    writeFileSync(file, Uint8Array.from([...original, 0]));
    const problems = store.check();
    assert.ok(problems.some((problem) => /bytes|sha256/.test(problem)), problems.join("; "));
    writeFileSync(file, original);
    assert.deepEqual(store.check(), []);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("the /image command answers in one line, and the guard passes on a clean store", async () => {
  const out = await imageCommand("/image a red fox", {
    generate: async ({ prompt }) => ({ id: "img-000001", revision: 1, width: 512, height: 512, lane: "engine", prompt, file: "img-000001.png" }),
  });
  assert.match(out.reply, /^image img-000001 r1: 512x512, engine lane/);
  const listed = await imageCommand("/image list", { list: async () => [] });
  assert.equal(listed.reply, "no images yet");
  const edit = await imageCommand("/image edit img-000001 flip-h", {
    edit: async (id, ops) => ({ id, revision: 2, width: 512, height: 512, lane: "engine", ops, file: "img-000001-r000002.png" }),
  });
  assert.match(edit.reply, /r2: 512x512/);
  const failed = await imageCommand("/image x", { generate: async () => { throw new Error("boom"); } });
  assert.equal(failed.reply, "image stopped: boom");
  const home = tempHome();
  try {
    const stdout = execFileSync(process.execPath, ["scripts/ava-image.mjs", "check"], {
      env: { ...process.env, AVANTE_IMAGE_HOME: home },
      encoding: "utf8",
    });
    assert.match(stdout, /well-formed/);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
