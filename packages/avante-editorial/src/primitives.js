/* ---------------------------------------------------------------------------
   @avante/editorial — the primitives.

   Three shapes, and everything the site's editorial rebuild is built from:
   the work row, the case page's ghost title, and the numbered pillar. Each one
   is a class and a data attribute, not a component, so a React page, a plain
   template and a test all read the same contract. The functions here build the
   props; `PRIMITIVES_CSS` is the only stylesheet that styles them.

   Nothing in this file animates a size. The row's hover is a parenthesis that
   slides and an underline that draws, both `transform`; the ghost never moves.
   --------------------------------------------------------------------------- */

/** The class names. Read them, do not type them. */
export const CLASS = Object.freeze({
  row: "ed-row",
  rowN: "ed-row-n",
  rowName: "ed-row-name",
  rowClient: "ed-row-client",
  rowTags: "ed-row-tags",
  rowGo: "ed-row-go",
  ghost: "ed-ghost",
  caseCode: "ed-case-code",
  pillar: "ed-pillar",
  pillarN: "ed-pillar-n",
});

/** `3` → `03`. The index is a two-digit number everywhere, or it is not an index. */
export function pad2(value) {
  const n = Math.trunc(Number(value));
  return String(Number.isFinite(n) ? Math.max(0, n) : 0).padStart(2, "0");
}

/** The reference's only punctuation: `(PM01)`, `(03)`. */
export function parenthetical(value) {
  return `(${value})`;
}

/**
 * The anchor of one work row. Spread it:
 * `workRow({ index, href: "/work/x/" })` → `<a {...props}>`.
 *
 * The number is in `data-ed-n` as well as in the class, because the CSS numbers
 * with `content: attr(data-ed-n)` and a screen reader reads the row's name, not
 * a counter.
 */
export function workRow({ index = 0, code, lanes = [], href } = {}) {
  return {
    className: CLASS.row,
    "data-ed-n": pad2(index + 1),
    ...(code ? { "data-ed-code": code } : {}),
    ...(lanes.length ? { "data-ed-lanes": lanes.join(" ") } : {}),
    ...(href ? { href } : {}),
  };
}

/**
 * The title repeated behind itself, at 1.6× the display size, outlined and
 * `aria-hidden`. The parent must be positioned; the span sits behind it.
 *
 * `text` is carried twice on purpose: as the child the CSS does not need, and
 * as `data-ed-ghost`, so a test can assert the ghost is the same string as the
 * `h1` rather than a paraphrase of it.
 */
export function ghostTitle({ text = "", code } = {}) {
  return {
    className: CLASS.ghost,
    "aria-hidden": "true",
    "data-ed-ghost": text,
    ...(code ? { "data-ed-code": code } : {}),
  };
}

/** The `(PM01)` chip: the project code in mono, above the title. */
export function caseCode(code) {
  return { className: CLASS.caseCode, "data-ed-code": code };
}

/**
 * One numbered section of a case page: the `(03)` in the margin, the heading and
 * body beside it. `of` prints `(03/07)` when a page wants the total.
 */
export function numberedPillar({ n = 1, of } = {}) {
  return {
    className: CLASS.pillar,
    "data-ed-n": pad2(n),
    ...(of ? { "data-ed-of": pad2(of) } : {}),
  };
}

/**
 * The stylesheet. Import `tokens.css` first: every value here is a token, and a
 * page that skips the tokens gets the geometry with no ink.
 */
export const PRIMITIVES_CSS = `
/* ---------- the work row ---------- */

.ed-row {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr) auto auto;
  align-items: baseline;
  gap: var(--ed-gutter);
  padding: 20px 0;
  border-top: 1px solid var(--ed-line);
  color: var(--ed-ink);
  text-decoration: none;
  transition: color var(--ed-dur) var(--ed-ease);
}

.ed-row:hover,
.ed-row:focus-visible {
  color: var(--ed-ink);
}

.ed-row:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 6px;
}

.ed-row-n {
  font-family: var(--ed-mono);
  font-size: var(--ed-label-size);
  letter-spacing: var(--ed-label-tracking);
  color: var(--ed-faint);
  font-variant-numeric: tabular-nums;
}

.ed-row-name {
  position: relative;
  display: inline-block;
  font-family: var(--ed-display);
  font-size: var(--ed-title-size);
  letter-spacing: var(--ed-display-tracking);
  line-height: 1.05;
}

/* The underline draws from the left: a scaled 1 px rule, never a width. */
.ed-row-name::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.06em;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--ed-dur-slow) var(--ed-ease);
}

.ed-row:hover .ed-row-name::after,
.ed-row:focus-visible .ed-row-name::after {
  transform: scaleX(1);
}

.ed-row-client,
.ed-row-tags {
  display: block;
  font-family: var(--ed-text);
  font-size: var(--ed-body-size);
  color: var(--ed-faint);
}

.ed-row-tags {
  font-family: var(--ed-mono);
  font-size: var(--ed-label-size);
  letter-spacing: var(--ed-label-tracking);
  text-align: right;
}

/* The parenthesis slides out and the label closes on it. */
.ed-row-go {
  font-family: var(--ed-mono);
  font-size: var(--ed-label-size);
  letter-spacing: var(--ed-label-tracking);
  text-transform: uppercase;
  white-space: nowrap;
}

.ed-row-go::before,
.ed-row-go::after {
  display: inline-block;
  transition: transform var(--ed-dur) var(--ed-ease);
}

.ed-row-go::before {
  content: "(";
  margin-inline-end: 0.15em;
}

.ed-row-go::after {
  content: ")";
  margin-inline-start: 0.15em;
}

.ed-row:hover .ed-row-go::before,
.ed-row:focus-visible .ed-row-go::before {
  transform: translateX(-0.25em);
}

.ed-row:hover .ed-row-go::after,
.ed-row:focus-visible .ed-row-go::after {
  transform: translateX(0.25em);
}

/* ---------- the case page ---------- */

.ed-ghost {
  position: absolute;
  inset-inline-start: 0;
  top: -0.4em;
  z-index: 0;
  font-family: var(--ed-display);
  font-size: calc(var(--ed-display-size) * 1.6);
  line-height: 0.78;
  letter-spacing: var(--ed-display-tracking);
  font-weight: 650;
  white-space: nowrap;
  color: transparent;
  -webkit-text-stroke: 1px var(--ed-line);
  pointer-events: none;
  user-select: none;
}

.ed-case-code {
  font-family: var(--ed-mono);
  font-size: var(--ed-label-size);
  letter-spacing: var(--ed-label-tracking);
  color: var(--ed-faint);
  font-variant-numeric: tabular-nums;
}

.ed-pillar {
  display: grid;
  grid-template-columns: 3.25rem minmax(0, 1fr);
  gap: var(--ed-gutter);
  padding: 28px 0;
  border-top: 1px solid var(--ed-line);
}

.ed-pillar-n {
  font-family: var(--ed-mono);
  font-size: var(--ed-label-size);
  letter-spacing: var(--ed-label-tracking);
  color: var(--ed-faint);
  font-variant-numeric: tabular-nums;
}

/* ---------- reduced motion: the state arrives, the travel does not ---------- */

@media (prefers-reduced-motion: reduce) {
  .ed-row,
  .ed-row-name::after,
  .ed-row-go::before,
  .ed-row-go::after {
    transition: none;
  }
}
`;
