#!/usr/bin/env node
/* R-181: local OCR lane — fixture image, fake local tesseract, honest off line. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { NO_OCR_LINE, ocrImage } from "../packages/avante-engine-sdk/src/ocr.js";
import { createBrowseTool } from "../packages/avante-engine-sdk/src/ava-browse.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");
const oneLine = (s) => assert.ok(typeof s === "string" && s.length > 0 && !s.includes("\n"), `one line: ${JSON.stringify(s)}`);

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "ava-ocr-"));
  const png = join(dir, "page.png");
  writeFileSync(png, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]));
  const bin = join(dir, "fake-tesseract");
  writeFileSync(bin, "#!/bin/sh\n[ \"$2\" = \"stdout\" ] || exit 2\nprintf 'NIGHT OWL\\nSTILL OPEN\\n'\n");
  chmodSync(bin, 0o755);
  return { dir, png, bin };
}

test("R-181: a local tesseract reads fixture text without touching the source bytes", () => {
  const { dir, png, bin } = fixture();
  try {
    const before = sha(readFileSync(png));
    const answer = ocrImage({ path: png, bin });
    assert.equal(answer.ok, true);
    assert.equal(answer.text, "NIGHT OWL\nSTILL OPEN");
    assert.equal(sha(readFileSync(png)), before, "the source image is not resized or rewritten");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-181: a missing tesseract binary gives one honest off line, no throw", () => {
  const { dir, png } = fixture();
  try {
    const answer = ocrImage({ path: png, bin: join(dir, "not-installed") });
    assert.equal(answer.ok, false);
    assert.equal(answer.line, NO_OCR_LINE);
    oneLine(answer.line);
    assert.equal(ocrImage({ path: "", bin: "tesseract" }).ok, false);
    oneLine(ocrImage({ path: "" }).line);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-181: browse tool OCR path returns text and stays local", async () => {
  const { dir, png, bin } = fixture();
  const old = process.env.AVA_TESSERACT;
  process.env.AVA_TESSERACT = bin;
  try {
    const page = { goto: async () => {}, title: async () => "", text: async () => "", links: async () => [], screenshot: async () => {}, eval: async () => 1, url: () => "https://example.com/" };
    const tool = createBrowseTool({ pageLike: page });
    const answer = await tool.ocr(png);
    assert.equal(answer.ok, true);
    assert.match(answer.text, /NIGHT OWL/);
    assert.equal(answer.file, png);
    const off = await tool.ocr(png, { bin: join(dir, "missing") });
    assert.equal(off.ok, false);
    assert.equal(off.line, NO_OCR_LINE);
  } finally {
    if (old === undefined) delete process.env.AVA_TESSERACT;
    else process.env.AVA_TESSERACT = old;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("R-181: CLI and worker expose --ocr / op ocr and OCR code has no network call", () => {
  const cli = readFileSync(join(ROOT, "scripts/ava-browse.mjs"), "utf8");
  const worker = readFileSync(join(ROOT, "scripts/ava-browse-worker.mjs"), "utf8");
  const ocr = readFileSync(join(ROOT, "packages/avante-engine-sdk/src/ocr.js"), "utf8");
  assert.match(cli, /if \(has\("ocr"\)\)/);
  assert.match(cli, /--ocr <path>/);
  assert.match(worker, /async ocr\(\{ path \}\)/);
  assert.match(worker, /op\":\"ocr/);
  assert.doesNotMatch(ocr, /fetch\(|https?:\/\/|net\.|node:http|node:https/);
  assert.doesNotMatch(ocr, /sharp|jimp|createCanvas|imagemagick/i, "no image resize library");
  assert.match(ocr, /spawn\(bin, \[source, "stdout", "-l"/);
});
