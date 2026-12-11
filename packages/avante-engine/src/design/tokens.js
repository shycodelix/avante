/* ---------------------------------------------------------------------------
   Avante Engine — the design tokens.

   One place for the numbers a screen is built from: colour ramps, the semantic
   roles a page actually uses, type sizes, the spacing scale, radii, shadows and
   the motion scale. A consumer reads these and emits CSS custom properties with
   `cssVariables()`, so the site, the desk, esports and clipfarm cannot drift
   into four slightly different greys.

   The shape follows the shadcn registry convention that Knowns UI and 21st both
   use — primitives, then semantic roles that point at them — because it is the
   one convention every agent already knows how to read.

   Nothing here is copied from a paid source. The values are Shy's own: warm
   paper, one mint signal, amber for warning, red for danger.
   --------------------------------------------------------------------------- */

/** Raw ramps. Nothing on a page references these directly. */
export const PRIMITIVES = Object.freeze({
  neutral: Object.freeze({
    0: "#ffffff",
    50: "#f7f5ef",
    100: "#efece2",
    200: "#ded9cc",
    300: "#bdb7a8",
    400: "#8f8979",
    500: "#6a6558",
    600: "#4b473d",
    700: "#33302a",
    800: "#201e1a",
    850: "#171613",
    900: "#111110",
    950: "#0a0a09",
  }),
  mint: Object.freeze({ 200: "#c9fbe8", 400: "#7cf0c0", 500: "#3ed6a0", 700: "#12836a" }),
  amber: Object.freeze({ 300: "#ffd79a", 400: "#ffc75c", 700: "#9a6412" }),
  red: Object.freeze({ 400: "#ff6b5e", 700: "#a12a22" }),
});

/**
 * Semantic roles. A page uses these names and never a ramp step, so a palette
 * change is one edit here and not a search across four repos.
 */
export const SEMANTIC = Object.freeze({
  paper: "var(--n-900)",
  "paper-raised": "var(--n-850)",
  "paper-sunk": "var(--n-950)",
  ink: "var(--n-50)",
  "ink-dim": "color-mix(in oklab, var(--n-50) 62%, var(--paper))",
  "ink-faint": "color-mix(in oklab, var(--n-50) 38%, var(--paper))",
  line: "color-mix(in oklab, var(--n-50) 14%, var(--paper))",
  "line-strong": "color-mix(in oklab, var(--n-50) 26%, var(--paper))",
  signal: "var(--mint-400)",
  "signal-ink": "#062018",
  warn: "var(--amber-400)",
  danger: "var(--red-400)",
});

/** Type sizes in px. The site's own scale; the engine does not invent a second. */
export const TYPE = Object.freeze({
  "2xs": 10,
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 21,
  xl: 28,
  "2xl": 38,
  "3xl": 52,
});

/** The spacing scale, in px, on a 4 px grid. */
export const SPACE = Object.freeze({
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
});

export const RADIUS = Object.freeze({ none: 0, sm: 4, md: 8, lg: 12, xl: 18, pill: 999 });

export const SHADOW = Object.freeze({
  none: "none",
  sm: "0 1px 2px rgba(0, 0, 0, 0.28)",
  md: "0 6px 18px rgba(0, 0, 0, 0.34)",
  lg: "0 18px 44px rgba(0, 0, 0, 0.42)",
  sheet: "0 28px 70px rgba(0, 0, 0, 0.55)",
});

/**
 * The motion scale. Four durations and four curves is enough for a whole
 * product; a fifth is a decision, not a habit.
 */
export const MOTION = Object.freeze({
  duration: Object.freeze({ instant: 0, fast: 120, base: 180, slow: 320, settle: 420 }),
  easing: Object.freeze({
    standard: "cubic-bezier(0.2, 0, 0, 1)",
    enter: "cubic-bezier(0.16, 1, 0.3, 1)",
    exit: "cubic-bezier(0.4, 0, 1, 1)",
    stepped: "steps(4, end)",
  }),
  stagger: Object.freeze({ tight: 24, base: 40, loose: 72 }),
});

/** The 4 px grid, as a check the lint can call. */
export const GRID = 4;

/** True when a px value sits on the grid. */
export function onGrid(value, grid = GRID) {
  return Number.isFinite(value) && value % grid === 0;
}

/** A token by dotted path: `token("motion.duration.base")` → 180. */
export function token(path) {
  // Both spellings work: `motion.duration.base` for a reader, `MOTION` for code.
  const root = { PRIMITIVES, SEMANTIC, TYPE, SPACE, RADIUS, SHADOW, MOTION, primitives: PRIMITIVES, semantic: SEMANTIC, type: TYPE, space: SPACE, radius: RADIUS, shadow: SHADOW, motion: MOTION };
  return String(path)
    .split(".")
    .reduce((node, key) => (node == null ? undefined : node[key]), root);
}

/**
 * The token layer as CSS custom properties, in the order a stylesheet wants
 * them: primitives, then semantics, then the scales. `prefix` keeps two
 * surfaces on one page from colliding.
 */
export function cssVariables({ prefix = "", selector = ":root" } = {}) {
  const lines = [`${selector} {`];
  const p = (name) => `--${prefix ? `${prefix}-` : ""}${name}`;
  for (const [step, value] of Object.entries(PRIMITIVES.neutral)) lines.push(`  ${p(`n-${step}`)}: ${value};`);
  for (const [name, ramp] of Object.entries(PRIMITIVES)) {
    if (name === "neutral") continue;
    for (const [step, value] of Object.entries(ramp)) lines.push(`  ${p(`${name}-${step}`)}: ${value};`);
  }
  for (const [name, value] of Object.entries(SEMANTIC)) lines.push(`  ${p(name)}: ${value};`);
  for (const [name, value] of Object.entries(TYPE)) lines.push(`  ${p(`text-${name}`)}: ${value}px;`);
  for (const [name, value] of Object.entries(SPACE)) lines.push(`  ${p(`space-${name}`)}: ${value}px;`);
  for (const [name, value] of Object.entries(RADIUS)) lines.push(`  ${p(`radius-${name}`)}: ${value}px;`);
  for (const [name, value] of Object.entries(SHADOW)) lines.push(`  ${p(`shadow-${name}`)}: ${value};`);
  for (const [name, value] of Object.entries(MOTION.duration)) lines.push(`  ${p(`dur-${name}`)}: ${value}ms;`);
  for (const [name, value] of Object.entries(MOTION.easing)) lines.push(`  ${p(`ease-${name}`)}: ${value};`);
  for (const [name, value] of Object.entries(MOTION.stagger)) lines.push(`  ${p(`stagger-${name}`)}: ${value}ms;`);
  lines.push("}");
  return lines.join("\n") + "\n";
}
