/* ---------------------------------------------------------------------------
   Avante Engine — the design lint.

   Impeccable's good idea is that taste can be checked: a fixed list of rules
   that catch the tells of a generated screen, run without a model. This is our
   own list, written for our own product, and it is small on purpose. Each rule
   is a line of text in, a finding out, so it runs in a test and in CI with no
   browser and no network.

   A rule that fires on the token file itself is a rule that is wrong: the token
   layer is where a literal is allowed to live.
   --------------------------------------------------------------------------- */

import { GRID } from "./tokens.js";

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

/** Files where a colour literal or a raw duration is the point. */
export function isTokenFile(file = "") {
  return /(^|\/)(tokens|rune-tokens|design-tokens)\.css$/.test(file) || /design\/tokens\.js$/.test(file);
}

export const RULES = Object.freeze([
  {
    id: "no-pure-black-white",
    message: "use a token (--paper, --ink, --n-*) instead of pure black or white",
    applies: (file) => !isTokenFile(file),
    test: (line) => /#(000000|000|ffffff|fff)\b/i.test(line),
  },
  {
    id: "no-transition-all",
    message: "name the property; animating every property costs frames",
    applies: () => true,
    test: (line) => /transition\s*:\s*all\b/i.test(line),
  },
  {
    id: "no-gradient-text",
    message: "gradient text is the house style of a generated page; use a solid ink",
    applies: () => true,
    test: (line) => /background-clip\s*:\s*text/i.test(line),
  },
  {
    id: "no-emoji-label",
    message: "an emoji is not an icon; use the sprite or a Spotkit SVG",
    applies: (file) => /\.(jsx?|tsx?)$/.test(file),
    test: (line) => EMOJI.test(line) && /(aria-label|alt=|>\s*[^<{]*[\u{1F300}-\u{1FAFF}])/u.test(line),
  },
  {
    id: "raw-duration",
    message: "a duration comes from --dur-* (or MOTION.duration), not a number typed here",
    applies: (file) => /\.css$/.test(file) && !isTokenFile(file),
    test: (line) => /transition\s*:[^;]*\b\d*\.?\d+m?s\b/i.test(line) && !/var\(--dur-/.test(line),
  },
  {
    id: "off-grid-spacing",
    message: `spacing sits on the ${GRID}px grid`,
    applies: (file) => /\.css$/.test(file) && !isTokenFile(file),
    test: (line) => {
      const match = /(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*([^;]+);/i.exec(line);
      if (!match) return false;
      // Hairlines and optical nudges of 1 to 3 px are allowed; anything larger
      // has to be on the grid.
      return match[1]
        .split(/\s+/)
        .map((part) => /^(-?\d+(?:\.\d+)?)px$/.exec(part))
        .filter(Boolean)
        .some(([, value]) => Math.abs(Number(value)) > 3 && Number(value) % GRID !== 0);
    },
  },
  {
    id: "idle-animation",
    message: "no infinite animation without a prefers-reduced-motion guard in the same file",
    applies: (file) => /\.css$/.test(file),
    test: (line, source) => /animation[^;]*\binfinite\b/i.test(line) && !/prefers-reduced-motion/.test(source),
  },
]);

/* ---------- the motion gate ----------

   Three rules that are not about taste but about cost, kept in their own set so
   a tree that predates them can adopt them one directory at a time. The design
   lint above runs everywhere; these run where a tree has signed up, which is
   `scripts/check-motion.mjs` here and in every consumer that pins this file.

   The cost of `transition: width` is a reflow per frame, on the main thread, in
   the one code path a reader notices. There is no small version of that bug. */

/** The properties whose animation forces layout; the whole first rule. */
const LAYOUT_PROPERTY = /(?:^|[\s,;(])(?:width|height|min-width|max-width|min-height|max-height|inline-size|block-size|inset(?:-[a-z]+)?|top|right|bottom|left|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|row-gap|column-gap|font-size|line-height|border-width|grid-template(?:-[a-z]+)?|flex-basis)(?=$|[\s,;):])/i;

/** A transition or animation declaration that names properties on its own line. */
const TRANSITION_DECL = /(?:^|[\s;{])(?:transition|transition-property)\s*:\s*([^;\n]*)/i;

/** Any declaration that animates something at all, `none` and `0s` excepted. */
const ANIMATES = /(?:^|[\s;{])(?:transition|transition-property|animation|animation-name)\s*:\s*(?!none\b)(?!0s\b)[^;\n]+/i;

/** A reduced-motion guard, written as CSS or taken from `@avante/motion`. */
const MOTION_GUARD = /prefers-reduced-motion|motionAllowed\s*\(|prefersReduced\s*\(|prefersReducedMotion|data-ed-motion|data-motion-scale/;

/** A pixel ratio capped by hand: the downscale the site may never do. */
const DPR_CAP = /Math\.min\(\s*(?:window\.)?devicePixelRatio\b|devicePixelRatio\s*[><]=?\s*\d+\s*\?\s*\d+\s*:/;

const SCALED_MEDIA = /\b(img|picture|video|canvas|figure|media|plate|shot|photo|thumb|still)\b/i;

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
]);

/**
 * Lint one file's text. Returns `[{ rule, line, text, message }]`, in file order.
 * `file` is used for the rules that only apply to CSS or only to JSX; `rules`
 * picks the set (the design lint by default, the motion gate on request);
 * `guards` names stylesheets whose reduced-motion block covers a file that
 * imports them.
 */
export function lintSource(source, { file = "input.css", rules = RULES, guards = [] } = {}) {
  const findings = [];
  const text = String(source);
  const lines = text.split("\n");
  const guarded = new Set(guards);
  for (const rule of rules) {
    if (!rule.applies(file)) continue;
    lines.forEach((line, index) => {
      if (rule.test(line, text, index)) {
        findings.push({ rule: rule.id, line: index + 1, text: line.trim().slice(0, 120), message: rule.message });
      }
    });
  }
  // A guard stylesheet is a pass only for the file that imports it: the block is
  // in the guard, and the import is the proof the two travel together.
  if (guarded.size && findings.some((finding) => finding.rule === "animation-without-reduced-motion")) {
    const imported = [...guarded].some((guard) => text.includes(guard));
    if (imported) {
      return findings.filter((finding) => finding.rule !== "animation-without-reduced-motion");
    }
  }
  return findings;
}

/** Lint many files: `[{ file, findings }]`, only the files that have findings. */
export function lintFiles(files, options = {}) {
  return files
    .map(({ file, source }) => ({ file, findings: lintSource(source, { ...options, file }) }))
    .filter((entry) => entry.findings.length > 0);
}

/** One line per finding, the shape a terminal and a CI log both want. */
export function formatFindings(results) {
  const lines = [];
  for (const { file, findings } of results) {
    for (const finding of findings) lines.push(`${file}:${finding.line}  ${finding.rule}  ${finding.message}`);
  }
  return lines.join("\n");
}
