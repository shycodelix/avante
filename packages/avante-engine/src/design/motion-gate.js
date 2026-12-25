/* ---------------------------------------------------------------------------
   Avante Engine — the motion gate.

   Three rules that are not about taste but about cost, kept beside the design
   lint and deliberately not inside it. The design lint already runs on every
   consumer; these are rules a tree adopts when it is ready to be held to them,
   which is why they are a module of their own and a set of their own.

   Motion policy: motion plays for everyone — no reduced-motion downgrade, no
   auto-lowered scale. There is therefore no `animation-without-reduced-motion`
   rule; a `prefers-reduced-motion` block is ordinary CSS, not a violation.

   `scripts/check-motion.mjs` is the walk and the exit code; this is the rules.
   A consumer that vendors this file and that script runs exactly this list.
   --------------------------------------------------------------------------- */

import { formatFindings } from "./lint.js";
import { cutTextAt } from "../../../avante-engine-sdk/src/text-cut.js";

/**
 * Files that define the motion tokens. The numbers in them are the source of
 * truth, so `hardcoded-timing` never fires there; every other file is held
 * strict, and a number typed in a component still fails.
 */
export const TOKEN_SOURCE_FILES = Object.freeze([
  "packages/avante-motion/src/easing.js",
  "packages/avante-engine/src/design/tokens.js",
  "packages/avante-engine/src/design/motion.js",
]);

const normalizePath = (file) => String(file).replace(/\\/g, "/").replace(/^\.\//, "");

export function isTokenSourceFile(file) {
  const path = normalizePath(file);
  return TOKEN_SOURCE_FILES.some((source) => path === source || path.endsWith(`/${source}`));
}

/**
 * The `source` with comments blanked out (same length, line structure kept),
 * so a quoted anti-pattern in a doc comment is never read as a declaration.
 * Handles `//`, `/* … *\/` and CSS `/* … *\/`; string contents are left alone.
 */
export function stripComments(source) {
  const text = String(source);
  let out = "";
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1] ?? "";
    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < text.length) {
        out += text[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") {
        out += " ";
        i += 1;
      }
      continue;
    }
    if (ch === "/" && next === "*") {
      out += "  ";
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) {
        out += text[i] === "\n" ? "\n" : " ";
        i += 1;
      }
      if (i < text.length) {
        out += "  ";
        i += 2;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** The properties whose animation forces layout; the whole first rule. */
const LAYOUT_PROPERTY = /(?:^|[\s,;(])(?:width|height|min-width|max-width|min-height|max-height|inline-size|block-size|inset(?:-[a-z]+)?|top|right|bottom|left|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap|font-size|line-height|border-width|grid-template(?:-[a-z]+)?|flex-basis)(?=$|[\s,;):])/i;

/** A transition or animation declaration that names properties on its own line. */
const TRANSITION_DECL = /(?:^|[\s;{])(?:transition|transition-property)\s*:\s*([^;\n]*)/i;

/** Any declaration that animates something at all, `none` and `0s` excepted.
 *  The lookahead must sit after the whitespace it skips: `(?!none\b)` placed
 *  after `\s*` never fires (the space is already consumed), so `transition:
 *  none` matched as animating — every reduced-motion kill in the motion
 *  packages read as a finding. Assert the whole value is not a bare kill. */
const ANIMATES = /(?:^|[\s;{])(?:transition|transition-property|animation|animation-name)\s*:\s*(?![\s]*(?:none|0s|0ms)(?:\s*[;}]|$))[^;\n]+/i;

/** A CSS custom-property *definition*: where a number is allowed to live. */
const TOKEN_DEFINITION = /^\s*--[\w-]+\s*:/;

/** A token reference with a fallback: `var(--ed-dur, 400ms)`. */
const TOKEN_FALLBACK = /var\(\s*--[\w-]+\s*,/;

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
  // own) to the line that names the property. A line that ends with `;` has
  // already closed its declaration, so the walk stops there: joining across
  // it would marry a kill to the real declaration above it and leave the
  // kill's `0s` standing beside a typed duration it never had.
  while (start > 0 && !/(?:transition|animation|duration|delay)\s*[:=]/i.test(lines[start])) {
    if (!/^\s/.test(lines[start])) break;
    if (/^\s*(?:[.#\[]|@media|@keyframes|\})/.test(lines[start])) break;
    if (/;\s*$/.test(lines[start - 1])) break;
    start -= 1;
    if (index - start > 6) break;
  }
  // Only a line that sits inside a declaration which started at or above it
  // expands: a selector or block opener above the declaration must not pull
  // the next declaration in and fire on its own line.
  if (!/(?:transition|animation|duration|delay)\s*[:=]/i.test(lines[start])) return lines[index];
  // And down to the semicolon that ends this declaration, so a token on a
  // following line covers the first. The walk stops at a line that opens a
  // new block or a new declaration: from a selector line (`{`) the next `;`
  // belongs to a *different* declaration below, and joining through it would
  // read that declaration's timing (or kill) as this line's own.
  let end = index;
  while (end < lines.length - 1 && !lines[end].includes(";")) {
    const next = lines[end + 1];
    if (/^\s*(?:[.#\[]|@media|@keyframes|\})/.test(next)) break;
    // A fresh property name starts a new declaration — unless this line is
    // itself the property name awaiting its value (`transition:` then a
    // token), or the next line is a lone kill (`animation-duration: 0s;`)
    // under a rule whose own line carries no value of its own. A selector
    // line (`{`) above a declaration must never pull it in, so the walk
    // stops at a block opener or a closed declaration either way.
    const hereIsPropertyName = /(?:transition|animation|duration|delay)\s*[:=]\s*$/.test(lines[end].trimEnd());
    const nextIsLoneKill = /^\s*(?:transition|animation|duration|delay)[a-z-]*\s*:\s*(?:none|0s|0ms)\s*;\s*$/.test(next);
    const opensBlock = lines[end].includes("{") && !/[a-z-]+(?:-[a-z]+)*\s*[:=]/i.test(lines[end].slice(lines[end].lastIndexOf("{") + 1));
    const closedAbove = /;\s*$/.test(lines[end]);
    // A lone kill settles only the rule it sits in: when it is reached from a
    // selector line above a *different* declaration, joining would read the
    // kill as that declaration's own. It joins only from a line that is
    // itself inside the same declaration (property name awaiting value, or
    // an unfinished continuation) — never from a block opener, and never
    // when the current line already opened a block.
    const killJoins = nextIsLoneKill && !opensBlock && !lines[end].includes("{");
    if (!hereIsPropertyName && !killJoins && /^\s*[a-z-]+(?:-[a-z]+)*\s*[:=]/i.test(next)) break;
    if (opensBlock || closedAbove) break;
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
    // value is a token reference. Token-source files (the allowlist above)
    // are exempt on every rule: their numbers are the source of truth.
    test: (line, source, index, file) => {
      if (file && isTokenSourceFile(file)) return false;
      if (TOKEN_DEFINITION.test(line)) return false;
      // A reduced-motion kill is not a timing, and must be settled before the
      // hardcoded check: `animation: none` / `: 0s` carry no typed duration —
      // the `0s` in a kill is the absence of motion, not a timing someone
      // typed. Checking it after HARDCODED_TIMING flagged every kill.
      // Every kill on the line is stripped, not just the first: a kill block
      // written on one line (`transition: none; animation-duration: 0s;`)
      // otherwise leaves the second `0s` standing as a typed duration.
      // The whole declaration is read (see `declarationAt`), so the kill
      // check runs on it too: a kill split over lines still settles.
      const decl = declarationAt(source, index);
      const withoutKills = decl.replace(/:\s*(?:none|0s|0ms)\b/g, ":");
      if (withoutKills !== decl && !/\b\d+(?:\.\d+)?(?:ms|s)\b/.test(withoutKills)) return false;
      // A token fallback `var(--ed-dur, 400ms)` reads its timing from the token
      // file first; the number after the comma is only the no-token default,
      // so the whole declaration is a token read, not a typed duration.
      if (TOKEN_FALLBACK.test(decl)) return false;
      if (TOKEN_TIMING.test(decl)) return false;
      if (!HARDCODED_TIMING.test(decl)) return false;
      return true;
    },
  },
]);

/**
 * The gate, for one file: `[{ rule, line, text, message }]`.
 *
 * Motion policy: motion plays for everyone, so there is no reduced-motion
 * rule and no guard-import exemption. `guards` is accepted for call-site
 * compatibility and ignored.
 */
export function lintMotion(source, { file = "input.css", guards = [] } = {}) {
  void guards;
  const findings = [];
  const text = stripComments(String(source));
  const lines = text.split("\n");
  const clean = String(source).split("\n");
  for (const rule of MOTION_RULES) {
    if (!rule.applies(file)) continue;
    lines.forEach((line, index) => {
      if (rule.test(line, text, index, file)) {
        findings.push({ rule: rule.id, line: index + 1, text: cutTextAt(clean[index].trim(), 120), message: rule.message });
      }
    });
  }
  return findings;
}

/** The gate, for many files: `[{ file, findings }]`, only the files with findings. */
export function lintMotionFiles(files, options = {}) {
  return files
    .map(({ file, source }) => ({ file, findings: lintMotion(source, { ...options, file }) }))
    .filter((entry) => entry.findings.length > 0);
}

export { formatFindings };
