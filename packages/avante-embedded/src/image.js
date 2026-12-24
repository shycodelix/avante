/* ---------------------------------------------------------------------------
   Image generation and editing (Ava part 11).

   Ava makes and edits images through a lane that is off until a free or local
   image model is installed. With no lane ready she says so in one line and makes
   nothing — no paid API, no silent failure, no half-made file. An edit keeps the
   original at full size: this repo never downscales an asset, and an edit is an
   asset.

   The lane list is data — `registry/image-lanes.json`. A `local` lane runs on
   the person's own computer and is ready when its endpoint env is set; an `api`
   lane is a free, no-card lane and is ready only when its enable env is set, so
   it is off by default. One shared, file-free module every entry point imports;
   the thin node runner that actually calls a lane is `scripts/ava-image.mjs`.
   --------------------------------------------------------------------------- */

import { isHttpUrl } from "./is-url-superb.js";

/** Where the lane list lives, relative to the repo root. */
export const IMAGE_LANES_PATH = "registry/image-lanes.json";

/** The kinds of lane. A lane of any other type is a broken table. */
export const IMAGE_LANE_TYPES = Object.freeze(["local", "api"]);

/** The one line Ava says when no lane is ready. Exactly one line, no secret. */
export const NO_IMAGE_LANE_LINE =
  "Image generation is off: no free or local image model is installed. Set AVANTE_IMAGE_BASE_URL to a local image server, or AVANTE_IMAGE_FREE_LANE=1 for a free lane.";

/** The one line when an edit was asked for with nothing to edit. */
export const NO_SOURCE_LINE = "Image edit needs a link or a file to edit.";

/** A table the module does not understand is broken, not a quiet default. */
export function assertLanes(doc) {
  if (!doc || !Array.isArray(doc.lanes) || !doc.lanes.length) throw new Error("image: the lane list is empty");
  const seen = new Set();
  for (const lane of doc.lanes) {
    if (!lane.id) throw new Error("image: a lane has no id");
    if (seen.has(lane.id)) throw new Error(`image: two lanes share the id ${lane.id}`);
    seen.add(lane.id);
    if (!IMAGE_LANE_TYPES.includes(lane.type)) throw new Error(`image: ${lane.id} has an unknown type ${lane.type}`);
    if (lane.type === "local" && !lane.endpointEnv) throw new Error(`image: local lane ${lane.id} names no endpoint env`);
    if (lane.type === "api" && !lane.enableEnv && !lane.keyEnv) throw new Error(`image: api lane ${lane.id} names no enable or key env`);
  }
  return doc;
}

/**
 * Whether one lane is ready: a `local` lane when its endpoint env is set, an
 * `api` lane when its key env is set, or when its enable env is set for a free
 * lane. Nothing is ready by default — a lane with no env is off, which is the
 * whole point.
 */
export function laneReady(lane, env = {}) {
  if (!lane || lane.enabled === false) return false;
  if (lane.type === "local") return Boolean(env[lane.endpointEnv]);
  if (lane.type === "api") {
    if (lane.keyEnv) return Boolean(env[lane.keyEnv]);
    return Boolean(lane.enableEnv && env[lane.enableEnv]);
  }
  return false;
}

/** The first ready lane in table order, or null when none is. */
export function readyLane(doc, env = {}) {
  return doc.lanes.find((lane) => laneReady(lane, env)) || null;
}

function cleanPrompt(prompt) {
  return String(prompt || "").replace(/\s+/g, " ").trim();
}

/**
 * Plan an image. A ready lane gives `{ ok: true, lane, request }`; no lane gives
 * `{ ok: false, line }` — one honest line, no throw, no half-made file. It is a
 * plan, not a call: the runner posts it to the lane.
 */
export function planImage({ prompt, doc, env = {} } = {}) {
  const text = cleanPrompt(prompt);
  if (!text) return { ok: false, line: "Image generation needs a prompt." };
  const lane = readyLane(doc, env);
  if (!lane) return { ok: false, line: NO_IMAGE_LANE_LINE };
  return { ok: true, lane: lane.id, type: lane.type, request: { prompt: text } };
}

/**
 * Plan an image edit. The source is a link or a local file; the plan always
 * carries `keepOriginal: true` and never a width, height, scale or resize, so an
 * edit cannot downscale the original — native resolution is the contract. No
 * source is one line; no lane is one line.
 */
export function planImageEdit({ source, prompt, doc, env = {} } = {}) {
  const from = String(source || "").trim();
  if (!from) return { ok: false, line: NO_SOURCE_LINE };
  const isLink = isHttpUrl(from);
  const isFile = !isLink && /[^\s]/.test(from);
  if (!isLink && !isFile) return { ok: false, line: NO_SOURCE_LINE };
  const lane = readyLane(doc, env);
  if (!lane) return { ok: false, line: NO_IMAGE_LANE_LINE };
  return {
    ok: true,
    lane: lane.id,
    type: lane.type,
    request: { source: from, sourceKind: isLink ? "link" : "file", prompt: cleanPrompt(prompt), keepOriginal: true },
  };
}

/** The one-line status a surface shows for the image lane. */
export function imageStatus(doc, env = {}) {
  const lane = readyLane(doc, env);
  return lane ? `Image lane: ${lane.name || lane.id} (${lane.type})` : NO_IMAGE_LANE_LINE;
}
