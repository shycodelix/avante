/* ---------------------------------------------------------------------------
   Image store: full-size PNGs on the engine's own disk, outside the repo.

   Default home: `~/.avante/images/` (AVANTE_IMAGE_HOME moves it).

     <home>/index.jsonl        append-only list of images and edits
     <home>/img-000001.png     revision 1, never overwritten
     <home>/img-000001-r000002.png  one file per edit

   A generation writes one image at the exact size it was made. An edit reads
   the latest revision, applies the ops in memory, and writes the next revision
   number with `wx`. A crop is the only op that changes dimensions; every other
   edit keeps the exact width and height. `resize` is refused by the SDK.

   No paid lane, no key, no upload: the engine lane is offline and a local lane
   is probed only on 127.0.0.1 and only when asked or present.
   --------------------------------------------------------------------------- */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";

import {
  DEFAULT_IMAGE_SIZE, ENGINE_LANE, IMAGE_LANES, LOCAL_LANE_ID, MAX_IMAGE_DIMENSION,
  applyImageOps, assertFreeLane, decodePng, encodePng, generateLocalImage, generatePixels, parseImageSize, probeLocalLane,
} from "../../packages/avante-engine-sdk/src/images.js";
import { redactText } from "../../packages/avante-engine-sdk/src/apps.js";
import { cardShaped, CARD_REFUSAL } from "../../packages/avante-engine-sdk/src/shops.js";

export const IMAGE_INDEX = "index.jsonl";
const MAX_PROMPT = 2000;

export function imageHome(env = process.env) {
  if (env.AVANTE_IMAGE_HOME) return resolve(env.AVANTE_IMAGE_HOME);
  return join(env.HOME || homedir(), ".avante", "images");
}

export function assertImageHomeOutsideRepo(home, root) {
  const target = resolve(home);
  const rel = relative(resolve(root), target);
  if (!rel || (!rel.startsWith("..") && !isAbsolute(rel))) {
    throw new Error(`images: refusing ${target} because it is inside the repository; use the store outside the repo`);
  }
  return target;
}

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const revisionFile = (id, revision) => (revision <= 1 ? `${id}.png` : `${id}-r${String(revision).padStart(6, "0")}.png`);

export function createImages({
  home = imageHome(),
  root = undefined,
  now = () => Date.now(),
  env = process.env,
  fetchImpl = globalThis.fetch,
  probeTimeoutMs = 250,
} = {}) {
  const storeHome = root ? assertImageHomeOutsideRepo(home, root) : resolve(home);
  const indexPath = join(storeHome, IMAGE_INDEX);
  mkdirSync(storeHome, { recursive: true, mode: 0o700 });

  function readIndexText() {
    return existsSync(indexPath) ? readFileSync(indexPath, "utf8") : "";
  }
  function recordList() {
    const out = [];
    for (const line of readIndexText().split("\n")) {
      if (!line) continue;
      let record;
      try {
        record = JSON.parse(line);
      } catch {
        throw new Error("images: a line in index.jsonl is not JSON");
      }
      if (record.kind !== "image") throw new Error("images: index.jsonl has a line that is not an image");
      out.push(record);
    }
    return out;
  }
  function appendRecord(record) {
    const line = JSON.stringify(record);
    appendFileSync(indexPath, `${line}\n`, { encoding: "utf8", mode: 0o600 });
  }
  function nextId(records) {
    const top = records.reduce((max, record) => Math.max(max, Number(/^img-(\d+)$/.exec(record.id || "")?.[1] || 0)), 0);
    return `img-${String(top + 1).padStart(6, "0")}`;
  }
  function recordsOf(id) {
    return recordList().filter((record) => record.id === id).sort((a, b) => a.revision - b.revision);
  }
  function latestRecord(id) {
    const rows = recordsOf(id);
    if (!rows.length) throw new Error(`images: no image ${id}`);
    return rows[rows.length - 1];
  }
  function fileOf(id, revision = null) {
    const record = revision === null ? latestRecord(id) : recordsOf(id).find((row) => row.revision === Number(revision));
    if (!record) throw new Error(`images: ${id} has no revision ${revision}`);
    return join(storeHome, record.file);
  }
  function readBytes(id, revision = null) {
    return readFileSync(fileOf(id, revision));
  }

  function localUrl() {
    return env.AVANTE_IMAGE_LOCAL_URL || "http://127.0.0.1:8080";
  }

  async function localProbe() {
    return probeLocalLane({ url: localUrl(), fetchImpl, timeoutMs: probeTimeoutMs });
  }

  /** Make one image at full size. Local lane when present; engine lane otherwise. */
  async function generate({ prompt = "", width = DEFAULT_IMAGE_SIZE, height = DEFAULT_IMAGE_SIZE, size = undefined, seed = 0, lane = "auto", model = "local" } = {}) {
    const text = String(prompt ?? "").replace(/\s+/g, " ").trim();
    if (!text) throw new Error("images: a prompt is required");
    if (text.length > MAX_PROMPT) throw new Error(`images: the prompt is over ${MAX_PROMPT} characters`);
    if (cardShaped(text)) throw new Error(`images: ${CARD_REFUSAL}`);
    const dims = parseImageSize(size !== undefined ? size : { width, height });
    const wanted = String(lane || "auto");
    if (wanted !== "auto") assertFreeLane(wanted);

    let bytes;
    let usedLane = ENGINE_LANE;
    let actualWidth = dims.width;
    let actualHeight = dims.height;
    let note = "";

    const wantsLocal = wanted === LOCAL_LANE_ID || wanted === "auto";
    if (wantsLocal) {
      const probe = await localProbe();
      if (probe.up) {
        try {
          const out = await generateLocalImage({
            url: probe.url,
            prompt: text,
            width: dims.width,
            height: dims.height,
            model,
            fetchImpl,
          });
          bytes = out.bytes;
          usedLane = LOCAL_LANE_ID;
          actualWidth = out.width;
          actualHeight = out.height;
          if (actualWidth !== dims.width || actualHeight !== dims.height) {
            note = `local lane returned ${actualWidth}x${actualHeight} (asked ${dims.width}x${dims.height}); kept at its full size`;
          }
        } catch (error) {
          note = `local lane unavailable: ${String(error.message || error).slice(0, 120)}; used the engine lane`;
        }
      } else if (wanted === LOCAL_LANE_ID) {
        note = `local lane not found${probe.reason ? ` (${probe.reason})` : ""}; used the engine lane`;
      }
    }

    if (!bytes) {
      const pixels = generatePixels({ prompt: text, width: dims.width, height: dims.height, seed });
      bytes = encodePng(pixels);
      usedLane = ENGINE_LANE;
      actualWidth = pixels.width;
      actualHeight = pixels.height;
    }

    const records = recordList();
    const id = nextId(records);
    const file = revisionFile(id, 1);
    const path = join(storeHome, file);
    writeFileSync(path, bytes, { flag: "wx", mode: 0o600 });
    const record = {
      kind: "image",
      id,
      revision: 1,
      file,
      width: actualWidth,
      height: actualHeight,
      bytes: bytes.length,
      sha256: sha256(bytes),
      lane: usedLane,
      prompt: redactText(text),
      seed: Math.trunc(Number(seed) || 0),
      of: null,
      ops: [],
      created: new Date(now()).toISOString(),
    };
    appendRecord(record);
    return note ? { ...record, note } : record;
  }

  /** Apply edit ops to a copy of the latest revision and write the next one. */
  function edit(id, ops) {
    const source = latestRecord(id);
    const sourcePath = join(storeHome, source.file);
    if (!existsSync(sourcePath)) throw new Error(`images: ${source.file} is missing from the store`);
    const decoded = decodePng(readFileSync(sourcePath));
    const next = applyImageOps(decoded, ops);
    const bytes = encodePng(next);
    const rows = recordsOf(id);
    const revision = Math.max(...rows.map((row) => row.revision)) + 1;
    const file = revisionFile(id, revision);
    writeFileSync(join(storeHome, file), bytes, { flag: "wx", mode: 0o600 });
    const record = {
      kind: "image",
      id,
      revision,
      file,
      width: next.width,
      height: next.height,
      bytes: bytes.length,
      sha256: sha256(bytes),
      lane: source.lane,
      prompt: source.prompt,
      seed: source.seed,
      of: source.revision,
      ops: JSON.parse(JSON.stringify(ops)),
      created: new Date(now()).toISOString(),
    };
    appendRecord(record);
    return record;
  }

  function list() {
    return recordList();
  }

  function status() {
    const records = recordList();
    const ids = new Set(records.map((record) => record.id));
    return {
      home: storeHome,
      images: ids.size,
      revisions: records.length,
      lanes: IMAGE_LANES,
    };
  }

  /** Everything wrong with the store, or none. `--check` is this. */
  function check() {
    const problems = [];
    let records;
    try {
      records = recordList();
    } catch (error) {
      return [String(error.message || error)];
    }
    const seen = new Set();
    const byId = new Map();
    for (const record of records) {
      if (!/^img-\d{6}$/.test(record.id || "")) problems.push(`${record.id || "(no id)"}: bad id`);
      if (!Number.isInteger(record.revision) || record.revision < 1) problems.push(`${record.id}: bad revision ${record.revision}`);
      const key = `${record.id}|${record.revision}`;
      if (seen.has(key)) problems.push(`${key}: appears twice in the index`);
      seen.add(key);
      if (record.file !== revisionFile(record.id, record.revision)) problems.push(`${key}: file name ${record.file} does not match the revision`);
      if (record.lane !== ENGINE_LANE && record.lane !== LOCAL_LANE_ID) problems.push(`${key}: lane ${record.lane} is not a free lane`);
      if (record.lane === "paid" || /paid|dall|midjourney|stability|replicate|fal/i.test(String(record.lane))) problems.push(`${key}: a paid lane was recorded`);
      const path = join(storeHome, record.file);
      if (!existsSync(path)) {
        problems.push(`${key}: ${record.file} is missing`);
        continue;
      }
      const bytes = readFileSync(path);
      if (bytes.length !== record.bytes) problems.push(`${key}: bytes ${record.bytes} != file ${bytes.length}`);
      if (sha256(bytes) !== record.sha256) problems.push(`${key}: sha256 does not match the file`);
      if (!Number.isInteger(record.width) || !Number.isInteger(record.height) || record.width < 1 || record.height < 1 || record.width > MAX_IMAGE_DIMENSION || record.height > MAX_IMAGE_DIMENSION) {
        problems.push(`${key}: bad size ${record.width}x${record.height}`);
      }
      try {
        const decoded = decodePng(bytes);
        if (decoded.width !== record.width || decoded.height !== record.height) {
          problems.push(`${key}: PNG is ${decoded.width}x${decoded.height}, index says ${record.width}x${record.height}`);
        }
      } catch (error) {
        problems.push(`${key}: PNG does not decode (${String(error.message || error)})`);
      }
      const rows = byId.get(record.id) || [];
      rows.push(record);
      byId.set(record.id, rows);
    }
    for (const [id, rows] of byId) {
      rows.sort((a, b) => a.revision - b.revision);
      for (let i = 0; i < rows.length; i += 1) {
        const record = rows[i];
        if (i === 0) {
          if (record.revision !== 1) problems.push(`${id}: first revision is ${record.revision}, not 1`);
          if (record.of !== null) problems.push(`${id}: revision 1 should not name a parent`);
          continue;
        }
        const parent = rows[i - 1];
        if (record.revision !== parent.revision + 1) problems.push(`${id}: revision ${record.revision} skips ${parent.revision}`);
        if (record.of !== parent.revision) problems.push(`${id} r${record.revision}: parent ${record.of} is not ${parent.revision}`);
        const ops = Array.isArray(record.ops) ? record.ops : [];
        if (!ops.length) problems.push(`${id} r${record.revision}: an edit has no ops`);
        if (ops.some((op) => ["resize", "scale", "downscale", "shrink"].includes(op?.op))) problems.push(`${id} r${record.revision}: a resize op is recorded`);
        const crop = ops.some((op) => op?.op === "crop");
        if (!crop && (record.width !== parent.width || record.height !== parent.height)) {
          problems.push(`${id} r${record.revision}: ${record.width}x${record.height} shrank from ${parent.width}x${parent.height} with no crop`);
        }
        if (crop && (record.width > parent.width || record.height > parent.height)) {
          problems.push(`${id} r${record.revision}: crop grew the image`);
        }
      }
    }
    const indexText = readIndexText();
    if (redactText(indexText) !== indexText) problems.push("index.jsonl holds a secret-shaped value");
    return problems;
  }

  return { home: storeHome, generate, edit, list, status, check, recordsOf, latestRecord, fileOf, readBytes, localProbe };
}
