#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-image — the CLI entry for image generation and editing (Ava part 11).

   The shared, tested logic is `packages/avante-engine-sdk/src/image.js`; the
   lane list is `registry/image-lanes.json`. This script is the thin node side:
   plan, and only if a lane is ready, call it. With no lane ready it prints one
   line and exits 0 — "off" is a normal state, not an error.

     node scripts/ava-image.mjs status
     node scripts/ava-image.mjs gen "a quiet harbour at dawn" [out.png]
     node scripts/ava-image.mjs edit <link|file> "make the sky pink" [out.png]
     node scripts/ava-image.mjs --check

   The live call to a local Stable-Diffusion server or the free lane is
   best-effort and has not been run against a model here; any failure falls back
   to one clean line. No key or endpoint is ever printed.
   --------------------------------------------------------------------------- */

import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  IMAGE_LANES_PATH,
  assertLanes,
  readyLane,
  imageStatus,
  planImage,
  planImageEdit,
} from "../packages/avante-engine-sdk/src/image.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function loadImageLanes(root = ROOT) {
  return assertLanes(JSON.parse(readFileSync(join(root, IMAGE_LANES_PATH), "utf8")));
}

async function callLane(doc, env, request, out) {
  const lane = readyLane(doc, env);
  if (lane.type === "local") {
    const base = String(env[lane.endpointEnv]).replace(/\/$/, "");
    const res = await fetch(`${base}/sdapi/v1/txt2img`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: request.prompt }),
    });
    if (!res.ok) throw new Error(`image server said ${res.status}`);
    const data = await res.json();
    const b64 = data.images && data.images[0];
    if (!b64) throw new Error("image server sent no image");
    writeFileSync(out, Buffer.from(b64, "base64"));
    return out;
  }
  // free api lane: a prompt URL
  const url = `${lane.baseUrl.replace(/\/$/, "")}/prompt/${encodeURIComponent(request.prompt)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`free lane said ${res.status}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  return out;
}

async function main(argv) {
  const doc = loadImageLanes();
  const env = process.env;
  const [command, ...rest] = argv;

  if (command === "--check") {
    console.log(`image: ${doc.lanes.length} lanes in the table, valid`);
    return 0;
  }
  if (command === "status" || command === undefined) {
    console.log(imageStatus(doc, env));
    return 0;
  }
  if (command === "gen") {
    const plan = planImage({ prompt: rest.filter((a) => !a.endsWith(".png")).join(" "), doc, env });
    if (!plan.ok) {
      console.log(plan.line);
      return 0;
    }
    const out = rest.find((a) => a.endsWith(".png")) || "image.png";
    try {
      console.log(`made ${await callLane(doc, env, plan.request, out)}`);
      return 0;
    } catch (err) {
      console.log(`Image lane did not answer: ${err.message}`);
      return 0;
    }
  }
  if (command === "edit") {
    const source = rest[0];
    const plan = planImageEdit({ source, prompt: rest.slice(1).filter((a) => !a.endsWith(".png")).join(" "), doc, env });
    if (!plan.ok) {
      console.log(plan.line);
      return 0;
    }
    console.log(`edit planned, original kept at full size: ${plan.request.source}`);
    return 0;
  }

  console.error(`unknown command: ${command}`);
  return 1;
}

main(process.argv.slice(2)).then((code) => process.exit(code));
