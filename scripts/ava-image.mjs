#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-image — generate and edit images at full size, on free lanes only.

     node scripts/ava-image.mjs status
     node scripts/ava-image.mjs generate "a quiet sea at dusk" [--size 512x512] [--seed 7] [--lane auto|engine|local-openai]
     node scripts/ava-image.mjs edit img-000001 flip-h [rotate invert crop=0,0,256,256]
     node scripts/ava-image.mjs list
     node scripts/ava-image.mjs show img-000001
     node scripts/ava-image.mjs copy img-000001 ./out.png
     node scripts/ava-image.mjs check
     node scripts/ava-image.mjs "/image a red fox in the snow"

   Store: ~/.avante/images (AVANTE_IMAGE_HOME moves it), outside the repo.
   No paid lane, no key, no card: the engine lane is MIT and offline, and the
   local lane is an OpenAI-compatible server on 127.0.0.1 only.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describeImageLanes, imageCommand } from "../packages/avante-engine-sdk/src/images.js";
import { assertImageHomeOutsideRepo, createImages, imageHome, IMAGE_INDEX } from "./lib/image-store.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const VALUE_FLAGS = new Set(["size", "width", "height", "seed", "lane", "model", "revision", "home", "file"]);
const BOOL_FLAGS = new Set(["json", "check", "help"]);

function flag(args, name) {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = args[at + 1];
  return next && !next.startsWith("--") ? next : true;
}
function freeArgs(args) {
  const out = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith("--")) {
      if (VALUE_FLAGS.has(args[i].slice(2))) i += 1;
      continue;
    }
    out.push(args[i]);
  }
  return out;
}
function printImage(record, { json = false, stdout = console.log } = {}) {
  if (json) {
    stdout(JSON.stringify(record, null, 2));
    return;
  }
  const note = record.note ? `\nnote: ${record.note}` : "";
  stdout(`image ${record.id} r${record.revision}: ${record.width}x${record.height}, ${record.lane} lane, ${record.bytes} bytes — ${record.file}${note}`);
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || flag(args, "help")) {
    console.log('usage: ava-image status | generate "<prompt>" [--size WxH] [--seed N] [--lane auto|engine|local-openai] | edit <id> <ops...> | list | show <id> | copy <id> <path> | check | "/image <prompt>"');
    return 0;
  }
  const homeFlag = flag(args, "home");
  const home = typeof homeFlag === "string" ? resolve(homeFlag) : imageHome();
  assertImageHomeOutsideRepo(home, ROOT);
  const store = createImages({ home, root: ROOT });
  const json = Boolean(flag(args, "json"));

  if (flag(args, "check") || args[0] === "check") {
    const problems = store.check();
    if (problems.length) {
      for (const problem of problems) console.error(`ava-image: ${problem}`);
      return 1;
    }
    const status = store.status();
    console.log(`ava-image: ${IMAGE_INDEX} is well-formed — ${status.images} image(s), ${status.revisions} revision(s), full size, no secret and no paid lane; ${status.home}`);
    return 0;
  }

  const command = args[0];
  if (command === "status") {
    const status = store.status();
    const local = await store.localProbe();
    console.log(`store: ${status.home} — ${status.images} image(s), ${status.revisions} revision(s)`);
    console.log(describeImageLanes(local));
    return 0;
  }

  if (command === "generate") {
    const prompt = freeArgs(args.slice(1)).join(" ");
    if (!prompt) {
      console.error("ava-image: generate needs a prompt");
      return 2;
    }
    const size = flag(args, "size");
    const width = flag(args, "width");
    const height = flag(args, "height");
    const seed = Number(flag(args, "seed") || 0);
    const lane = flag(args, "lane") || "auto";
    const model = flag(args, "model") || "local";
    const record = await store.generate({
      prompt,
      size: typeof size === "string" ? size : undefined,
      width: typeof width === "string" ? Number(width) : undefined,
      height: typeof height === "string" ? Number(height) : undefined,
      seed: Number.isFinite(seed) ? seed : 0,
      lane,
      model: typeof model === "string" ? model : "local",
    });
    printImage(record, { json });
    return 0;
  }

  if (command === "edit") {
    const [id, ...tokens] = freeArgs(args.slice(1));
    if (!id || !tokens.length) {
      console.error("ava-image: edit needs an id and at least one op (flip-h, flip-v, rotate, invert, grayscale, posterize=N, brightness=N, tint=#hex,0.3, crop=x,y,w,h)");
      return 2;
    }
    const { parseImageOps } = await import("../packages/avante-engine-sdk/src/images.js");
    const record = store.edit(id, parseImageOps(tokens));
    printImage(record, { json });
    return 0;
  }

  if (command === "list") {
    const rows = store.list();
    if (json) {
      console.log(JSON.stringify(rows, null, 2));
      return 0;
    }
    if (!rows.length) {
      console.log("no images yet");
      return 0;
    }
    for (const record of rows) {
      console.log(`${record.id} r${record.revision} ${record.width}x${record.height} ${record.lane} ${record.file} — ${String(record.prompt || "").slice(0, 60)}`);
    }
    return 0;
  }

  if (command === "show") {
    const id = freeArgs(args.slice(1))[0];
    if (!id) {
      console.error("ava-image: show needs an id");
      return 2;
    }
    const revision = flag(args, "revision");
    const record = revision ? store.recordsOf(id).find((row) => row.revision === Number(revision)) : store.latestRecord(id);
    if (!record) {
      console.error(`ava-image: no image ${id}${revision ? ` revision ${revision}` : ""}`);
      return 1;
    }
    if (json) console.log(JSON.stringify({ ...record, path: join(store.home, record.file) }, null, 2));
    else {
      console.log(`${record.id} r${record.revision}: ${record.width}x${record.height} (${record.bytes} bytes, sha256 ${record.sha256.slice(0, 12)})`);
      console.log(`lane: ${record.lane} · seed: ${record.seed} · created: ${record.created}`);
      console.log(`file: ${join(store.home, record.file)}`);
      if (record.prompt) console.log(`prompt: ${record.prompt}`);
    }
    return 0;
  }

  if (command === "copy") {
    const [id, out] = freeArgs(args.slice(1));
    if (!id || !out) {
      console.error("ava-image: copy needs an id and an output path");
      return 2;
    }
    const record = store.latestRecord(id);
    const bytes = store.readBytes(id);
    const target = resolve(out);
    if (existsSync(target)) {
      console.error(`ava-image: refusing to overwrite ${target}`);
      return 1;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { mode: 0o600 });
    console.log(`copied ${record.id} r${record.revision} (${record.width}x${record.height}) to ${target}`);
    return 0;
  }

  if (/^\/image\b/i.test(args.join(" "))) {
    const out = await imageCommand(args.join(" "), {
      generate: (options) => store.generate(options),
      edit: async (id, ops) => store.edit(id, ops),
      list: async () => store.list(),
    });
    console.log(out.reply);
    return out.image || /^(no images|image stopped|say |image generation|image editing)/i.test(out.reply) ? 0 : 1;
  }

  console.error(`ava-image: unknown command ${command}`);
  return 2;
}

main().then((code) => process.exit(code)).catch((error) => {
  console.error(`ava-image: ${String(error.message || error)}`);
  process.exit(1);
});
