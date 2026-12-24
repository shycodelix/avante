/* ---------------------------------------------------------------------------
   Avante Engine — the design lint.

   Impeccable's good idea is that taste can be checked: a fixed list of rules
   that catch the tells of a generated screen, run without a model. This is our
   own list, written for our own product, and it is small on purpose. Each rule
   is a line of text in, a finding out, so it runs in a test and in CI with no
   browser and no network.

   A rule that fires on the token file itself is a rule that is wrong: the token
   layer is where a literal is allowed to live.

   The motion gate is not here. It is `motion-gate.js`, beside this file, because
   it is a separate decision: a tree adopts this list once, and adopts the gate
   when it is ready to be held to it.
   --------------------------------------------------------------------------- */

import { GRID } from "./tokens.js";
import { cutTextAt } from "../../../avante-engine-sdk/src/text-cut.js";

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

/**
 * Lint one file's text. Returns `[{ rule, line, text, message }]`, in file order.
 * `file` is used for the rules that only apply to CSS or only to JSX.
 */
export function lintSource(source, { file = "input.css" } = {}) {
  const findings = [];
  const lines = String(source).split("\n");
  for (const rule of RULES) {
    if (!rule.applies(file)) continue;
    lines.forEach((line, index) => {
      if (rule.test(line, source)) {
        findings.push({ rule: rule.id, line: index + 1, text: cutTextAt(line.trim(), 120), message: rule.message });
      }
    });
  }
  return findings;
}

/** Lint many files: `[{ file, findings }]`, only the files that have findings. */
export function lintFiles(files) {
  return files
    .map(({ file, source }) => ({ file, findings: lintSource(source, { file }) }))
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
