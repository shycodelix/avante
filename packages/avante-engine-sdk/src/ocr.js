/* ---------------------------------------------------------------------------
   Local OCR lane — read text inside a screenshot or image artifact.

   It runs a local `tesseract` binary (Apache-2.0) and nothing else: no
   network, no paid API and no resize of the source image. When the binary is
   not installed the answer is one honest line, not a throw. The source file
   is passed to tesseract exactly as given.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { cutTextAt } from "./text-cut.js";
import { normalizeNewline } from "./normalize-newline.js";

export const NO_OCR_LINE = "OCR is off: no local tesseract binary was found.";

/**
 * Run local OCR on one image path.
 *
 * Returns `{ ok: true, text }` when tesseract reads text, otherwise
 * `{ ok: false, line }` with one plain line. `spawn` is injectable for tests.
 */
export function ocrImage({ path, bin = process.env.AVA_TESSERACT || "tesseract", lang = "eng", timeoutMs = 30000, spawn = spawnSync } = {}) {
  const source = String(path || "").trim();
  if (!source) return { ok: false, line: "OCR needs an image path." };
  let result;
  try {
    result = spawn(bin, [source, "stdout", "-l", String(lang || "eng")], { encoding: "utf8", timeout: timeoutMs });
  } catch (error) {
    if (error && (error.code === "ENOENT" || error.code === "EACCES")) return { ok: false, line: NO_OCR_LINE };
    const first = cutTextAt(String(error?.message || error).split("\n")[0], 160);
    return { ok: false, line: `OCR failed: ${first}` };
  }
  if (result?.error && (result.error.code === "ENOENT" || result.error.code === "EACCES")) {
    return { ok: false, line: NO_OCR_LINE };
  }
  if (result?.error) {
    const first = cutTextAt(String(result.error.message || result.error).split("\n")[0], 160);
    return { ok: false, line: `OCR failed: ${first}` };
  }
  if (result.status !== 0) {
    const why = cutTextAt(String(result.stderr || "").trim().split("\n")[0], 160) || `exit ${result.status}`;
    return { ok: false, line: `OCR failed: ${why}` };
  }
  const text = normalizeNewline(String(result.stdout || "")).trim();
  if (!text) return { ok: false, line: "OCR found no text in the image." };
  return { ok: true, text };
}
