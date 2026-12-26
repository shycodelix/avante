/* Adapter for the whole BSD-3-Clause jsdiff part in vendor/jsdiff. */
import JsDiff from "../../../vendor/jsdiff/diff.js";

// Unified hunks split only on LF (including the LF in CRLF). Keep all other
// characters and the original terminators in each token instead of using
// diffLines' JavaScript multiline boundaries.
const hunkLineDiff = new JsDiff.Diff();
hunkLineDiff.tokenize = (value) => value.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/** Ordered line diff counts from the vendored Myers line diff. */
export function lineDiff(before = "", after = "") {
  const chunks = hunkLineDiff.diff(String(before ?? ""), String(after ?? ""));
  let additions = 0;
  let deletions = 0;
  for (const chunk of chunks) {
    const value = String(chunk.value ?? "");
    const lines = value ? value.split("\n").length - (value.endsWith("\n") ? 1 : 0) : 0;
    if (chunk.added) additions += lines;
    else if (chunk.removed) deletions += lines;
  }
  return { additions, deletions, chunks };
}

/** Unified diff hunks only, without Index or ---/+++ file headers. */
export function patchHunks(name = "", before = "", after = "") {
  const full = JsDiff.createTwoFilesPatch(String(name ?? ""), String(name ?? ""), String(before ?? ""), String(after ?? ""));
  const lines = full.split("\n");
  const at = lines.findIndex((line) => line.startsWith("@@"));
  if (at < 0) return "";
  return lines.slice(at).join("\n").replace(/\n+$/, "");
}
