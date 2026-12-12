/* ---------------------------------------------------------------------------
   Avante Engine — the motion gate.

   Three rules that are not about taste but about cost, kept beside the design
   lint and deliberately not inside it. The design lint already runs on every
   consumer; these are rules a tree adopts when it is ready to be held to them,
   which is why they are a module of their own and a set of their own.

   `scripts/check-motion.mjs` is the walk and the exit code; this is the rules.
   A consumer that vendors this file and that script runs exactly this list.
   --------------------------------------------------------------------------- */

import { formatFindings } from "./lint.js";

/** The properties whose animation forces layout; the whole first rule. */
const LAYOUT_PROPERTY = /(?:^|[\s,;(])(?:width|height|min-width|max-width|min-height|max-height|inline-size|block-size|inset(?:-[a-z]+)?|top|right|bottom|left|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap|font-size|line-height|border-width|grid-template(?:-[a-z]+)?|flex-basis)(?=$|[\s,;):])/i;

/** A transition or animation declaration that names properties on its own line. */
const TRANSITION_DECL = /(?:^|[\s;{])(?:transition|transition-property)\s*:\s*([^;\n]*)/i;

/** Any declaration that animates something at all, `none` and `0s` excepted. */
const ANIMATES = /(?:^|[\s;{])(?:transition|transition-property|animation|animation-name)\s*:\s*(?!none\b)(?!0s\b)[^;\n]+/i;

/** A CSS custom-property *definition*: where a number is allowed to live. */
const TOKEN_DEFINITION = /^\s*--[\w-]+\s*:/;

/** A token reference with a fallback: `var(--ed-dur, 400ms)`. */
const TOKEN_FALLBACK = /var\(\s*--[\w-]+\s*,/;

/** A reduced-motion guard, written as CSS or taken from `@avante/motion`. */
const MOTION_GUARD = /prefers-reduced-motion|motionAllowed\s*\(|prefersReduced\s*\(|prefersReducedMotion|data-ed-motion|data-motion-scale/;

/** A pixel ratio capped by hand: the downscale the site may never do. */
const DPR_CAP = /Math\.min\(\s*(?:window\.)?devicePixelRatio\b|devicePixelRatio\s*[><]=?\s*\d+\s*\?\s*\d+\s*:/;

const SCALED_MEDIA = /\b(img|picture|video|canvas|figure|media|plate|shot|photo|thumb|still)\b/i;

/** A hardcoded timing: a duration or delay typed as a number, not read from a token. */
const HARDCODED_TIMING = /(?:transition|animation|duration|delay)\s*[:=]\s*(?:[^;\n]*?\b\d+(?:\.\d+)?(?:ms|s)\b|[^;\n]*?\b\d{2,4}\b\s*(?:[,)\n]|$))/i;

/** A timing read from the tokens: a custom property, a scaled spring, or the engine's own tables. */
const TOKEN_TIMING = /var\(--|scaledSpring|springCss|springTokens|REFERENCE_DURATIONS|REFERENCE_EASE|REFERENCE_SPRINGS|motionAllowed|data-motion-scale|data-ed-motion|reducedMotion|--motion-factor|--reveal-|--word-|--mark-|--route-/;

/** The selector a declaration at `index` sits under: the nearest line that opened a block. */
function enclosingSelector(source, index) {
  const lines = source.split("\n");
  for (let i = Math.min(index, lines.length - 1); i >= 0; i -= 1) {
    if (lines[i].includes("{")) return lines[i];
  }
  return "";
}

/** True when the line at `index` sits inside an `@keyframes` block. */
function insideKeyframes(source, index) {
  const lines = source.split("\n");
  let depth = 0;
  let open = null;
  for (let i = 0; i <= Math.min(index, lines.length - 1); i += 1) {
    const line = lines[i];
    if (open === null && /@(?:-webkit-)?keyframes\b/.test(line)) open = depth + 1;
    depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (open !== null && depth < open) open = null;
  }
  return open !== null;
}

/** The first line in `source` that animates, 1-based, or 0 for a still file. */
function firstAnimatingLine(lines) {
  const at = lines.findIndex((line) => ANIMATES.test(line));
  return at < 0 ? 0 : at + 1;
}

/**
 * The declaration a line belongs to, read across line breaks to the closing
 * semicolon: a value split over lines (`transition:` then
 * `opacity var(--x, 420ms),`) still carries its timing on the following
 * lines, and a token reference on the first line still covers a fallback on
 * the next. The token checks below read the whole declaration — from the
 * property name to its semicolon — not one line, in both directions.
 */
function declarationAt(source, index) {
  const lines = source.split("\n");
  let start = index;
  // Walk up through continuation lines (indented, no declaration of their
  // own) to the line that names the property.
  while (start > 0 && !/(?:transition|animation|duration|delay)\s*[:=]/i.test(lines[start])) {
    if (!/^\s/.test(lines[start])) break;
    if (/^\s*(?:[.#\[]|@media|@keyframes|\})/.test(lines[start])) break;
    start -= 1;
    if (index - start > 6) break;
  }
  // And down to the semicolon that ends this declaration, so a token on a
  // following line covers the first.
  let end = index;
  while (end < lines.length - 1 && !lines[end].includes(";")) {
    end += 1;
    if (end - index > 6) break;
  }
  return lines.slice(start, end + 1).join(" ");
}

export const MOTION_RULES = Object.freeze([
  {
    id: "animated-layout-property",
    message: "animate transform and opacity; width, height, top, margin and the rest cost a reflow per frame",
    applies: (file) => /\.(css|jsx?|tsx?)$/.test(file),
    test: (line, source, index) => {
      // Inside a keyframe the animated property is the declaration's own name.
      // A step is often written on one line (`0% { width: 0; }`), so each
      // declaration in the line is read on its own, after the block's brace.
      if (insideKeyframes(source, index)) {
        return line.split(";").some((part) => {
          const body = part.slice(part.lastIndexOf("{") + 1);
          const property = /^\s*(?:-webkit-)?([a-z-]+)\s*:/i.exec(body);
          return !!property && LAYOUT_PROPERTY.test(`${property[1]}:`);
        });
      }
      const declared = TRANSITION_DECL.exec(line);
      return !!declared && LAYOUT_PROPERTY.test(declared[1]);
    },
  },
  {
    id: "animation-without-reduced-motion",
    message: "a file that animates needs a prefers-reduced-motion block (or a guard imported from @avante/motion)",
    applies: (file) => /\.(css|jsx?|tsx?)$/.test(file),
    // One finding per file, on the first line that animates: a reader of the log
    // wants the file, and eight findings for one missing block is noise.
    test: (line, source) => {
      const lines = source.split("\n");
      if (lines.indexOf(line) + 1 !== firstAnimatingLine(lines)) return false;
      if (MOTION_GUARD.test(source)) return false;
      return ANIMATES.test(line);
    },
  },
  {
    id: "media-downscale",
    message: "no downscale: a pixel ratio is never capped and a picture is never scaled below its own resolution",
    applies: (file) => /\.(css|jsx?|tsx?)$/.test(file),
    test: (line, source, index) => {
      if (DPR_CAP.test(line)) return true;
      const scale = /scale(?:3d)?\(\s*(0?\.\d+)/.exec(line);
      if (!scale || Number(scale[1]) >= 1) return false;
      return SCALED_MEDIA.test(enclosingSelector(source, index)) || SCALED_MEDIA.test(line);
    },
  },
  {
    id: "hardcoded-timing",
    message: "a duration or delay typed as a number does not come from the tokens file; read it from REFERENCE_DURATIONS / --ed-dur* / scaledSpring",
    applies: (file) => /\.(css|jsx?|tsx?)$/.test(file),
    // Token definitions themselves are exempt: the file that declares
    // --ed-dur-fast is where the number lives. So is a declaration whose whole
    // value is a token reference.
    test: (line, source, index) => {
      if (TOKEN_DEFINITION.test(line)) return false;
      // A token fallback `var(--ed-dur, 400ms)` reads its timing from the token
      // file first; the number after the comma is only the no-token default,
      // so the whole declaration is a token read, not a typed duration.
      const decl = declarationAt(source, index);
      if (TOKEN_FALLBACK.test(decl)) return false;
      if (TOKEN_TIMING.test(decl)) return false;
      if (!HARDCODED_TIMING.test(decl)) return false;
      // A `transition: none` / `animation: none` reduced-motion kill is not a timing.
      if (/:\s*(?:none|0s|0ms)\b/.test(line) && !/\b\d+(?:\.\d+)?(?:ms|s)\b/.test(line.replace(/:\s*(?:none|0s|0ms)\b/, ""))) return false;
      return true;
    },
  },
]);

/**
 * The gate, for one file: `[{ rule, line, text, message }]`. `guards` names a
 * stylesheet whose `prefers-reduced-motion` block covers a file that imports it,
 * so a shared motion sheet is a pass only where the import is real.
 */
export function lintMotion(source, { file = "input.css", guards = [] } = {}) {
  const findings = [];
  const text = String(source);
  const lines = text.split("\n");
  for (const rule of MOTION_RULES) {
    if (!rule.applies(file)) continue;
    lines.forEach((line, index) => {
      if (rule.test(line, text, index)) {
        findings.push({ rule: rule.id, line: index + 1, text: line.trim().slice(0, 120), message: rule.message });
      }
    });
  }
  const imported = guards.length > 0 && guards.some((guard) => text.includes(guard));
  if (!imported) return findings;
  return findings.filter((finding) => finding.rule !== "animation-without-reduced-motion");
}

/** The gate, for many files: `[{ file, findings }]`, only the files with findings. */
export function lintMotionFiles(files, options = {}) {
  return files
    .map(({ file, source }) => ({ file, findings: lintMotion(source, { ...options, file }) }))
    .filter((entry) => entry.findings.length > 0);
}

export { formatFindings };
