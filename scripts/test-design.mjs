import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readSkillRegistry, skillBlocksFor } from "../packages/avante-engine-sdk/src/skill-load.js";
import { PRIMITIVES, SEMANTIC, TYPE, SPACE, RADIUS, SHADOW, MOTION, GRID, onGrid, token, cssVariables } from "../packages/avante-engine/src/design/tokens.js";
import { DURATION, EASING, STAGGER, transition, staggerDelay, reduced, isSafeTransition, SAFE_PROPERTIES } from "../packages/avante-engine/src/design/motion.js";
import { RULES, lintSource, lintFiles, formatFindings, isTokenFile } from "../packages/avante-engine/src/design/lint.js";

/* ---------- tokens ---------- */

test("the spacing scale is on the 4 px grid", () => {
  for (const [name, value] of Object.entries(SPACE)) assert.ok(onGrid(value), `space-${name} is ${value}`);
  assert.equal(GRID, 4);
});

test("type sizes climb and never repeat", () => {
  const sizes = Object.values(TYPE);
  assert.deepEqual(sizes, [...sizes].sort((a, b) => a - b));
  assert.equal(new Set(sizes).size, sizes.length);
});

test("every semantic role points at a primitive or a mix, never a stray hex", () => {
  for (const [name, value] of Object.entries(SEMANTIC)) {
    assert.match(value, /^(var\(--|color-mix\(|#[0-9a-f]{6}$)/i, `${name}: ${value}`);
  }
});

test("token() reads a dotted path and returns undefined for a miss", () => {
  assert.equal(token("motion.duration.base"), 180);
  assert.equal(token("space.4"), 16);
  assert.equal(token("nope.nope"), undefined);
});

test("cssVariables emits every group, with a prefix when asked", () => {
  const css = cssVariables({ prefix: "shy" });
  for (const needle of ["--shy-n-900:", "--shy-paper:", "--shy-text-base:", "--shy-space-4:", "--shy-radius-md:", "--shy-shadow-lg:", "--shy-dur-base:", "--shy-ease-enter:"]) {
    assert.ok(css.includes(needle), `missing ${needle}`);
  }
  assert.ok(css.startsWith(":root {") && css.trimEnd().endsWith("}"));
  assert.equal(cssVariables({ selector: ".room" }).split("\n")[0], ".room {");
});

test("the ramps are complete and ordered", () => {
  const steps = Object.keys(PRIMITIVES.neutral).map(Number);
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  assert.equal(Object.keys(RADIUS).length, 6);
  assert.equal(Object.keys(SHADOW).length, 5);
});

/* ---------- motion ---------- */

test("a transition is built from tokens, not typed", () => {
  assert.equal(transition("transform", "base", "standard"), "transform 180ms cubic-bezier(0.2, 0, 0, 1)");
  assert.equal(transition("opacity", "fast", "enter", 40), "opacity 120ms cubic-bezier(0.16, 1, 0.3, 1) 40ms");
});

test("an unknown duration or easing is an error, not a silent default", () => {
  assert.throws(() => transition("transform", "quick"), /no duration/);
  assert.throws(() => transition("transform", "base", "bouncy"), /no easing/);
  assert.throws(() => staggerDelay(1, "wide"), /no stagger/);
});

test("the stagger grows with the index and starts at zero", () => {
  assert.equal(staggerDelay(0), 0);
  assert.equal(staggerDelay(3), 120);
  assert.equal(staggerDelay(3, "tight"), 72);
  assert.equal(staggerDelay(-2), 0);
});

test("reduced motion removes the movement and keeps the state change", () => {
  assert.equal(reduced(true).transition, "none");
  assert.equal(reduced(true).duration, 0);
  assert.equal(reduced(false).duration, DURATION.base);
});

test("only cheap properties count as safe", () => {
  assert.ok(isSafeTransition("transform 180ms ease"));
  assert.ok(isSafeTransition("opacity 120ms linear"));
  assert.ok(!isSafeTransition("width 180ms ease"));
  assert.ok(!isSafeTransition("all 180ms ease"));
  assert.ok(SAFE_PROPERTIES.includes("transform"));
});

test("the motion scale is four of each, and the curves are real curves", () => {
  assert.equal(Object.keys(DURATION).length, 5);
  assert.equal(Object.keys(EASING).length, 4);
  assert.equal(Object.keys(STAGGER).length, 3);
  for (const curve of Object.values(EASING)) assert.match(curve, /^(cubic-bezier\(|steps\()/);
  assert.equal(MOTION.duration.instant, 0);
});

/* ---------- lint ---------- */

test("a clean file has no findings", () => {
  const css = ".a { color: var(--ink); padding: 16px; transition: transform var(--dur-base) var(--ease-standard); }";
  assert.deepEqual(lintSource(css, { file: "clean.css" }), []);
});

test("the token file is allowed the literals every other file is not", () => {
  assert.ok(isTokenFile("app/tokens.css"));
  assert.ok(isTokenFile("app/design-tokens.css"));
  assert.ok(!isTokenFile("app/shy-ui.css"));
  assert.deepEqual(lintSource(".a { color: #ffffff; }", { file: "app/tokens.css" }), []);
  assert.equal(lintSource(".a { color: #ffffff; }", { file: "app/shy-ui.css" })[0].rule, "no-pure-black-white");
});

test("each rule fires on its own tell, with a line number", () => {
  const cases = [
    [".a {\n  transition: all 200ms ease;\n}", "no-transition-all", 2],
    [".a {\n  background-clip: text;\n}", "no-gradient-text", 2],
    [".a {\n  transition: transform 300ms ease;\n}", "raw-duration", 2],
    [".a {\n  padding: 13px;\n}", "off-grid-spacing", 2],
    [".a {\n  animation: spin 2s linear infinite;\n}", "idle-animation", 2],
  ];
  for (const [source, rule, line] of cases) {
    const found = lintSource(source, { file: "x.css" });
    assert.ok(found.some((f) => f.rule === rule && f.line === line), `${rule} did not fire on ${JSON.stringify(source)}`);
  }
});

test("a hairline is not an off-grid spacing finding", () => {
  assert.deepEqual(lintSource(".a { padding: 1px 2px; margin: 0 3px; }", { file: "x.css" }), []);
});

test("an infinite animation is fine once the file guards reduced motion", () => {
  const source = "@media (prefers-reduced-motion: reduce) { .a { animation: none; } }\n.a { animation: spin 2s linear infinite; }";
  assert.deepEqual(lintSource(source, { file: "x.css" }).filter((f) => f.rule === "idle-animation"), []);
});

test("an emoji label is a finding, an emoji in a comment is not", () => {
  assert.equal(lintSource('const a = <button aria-label="🔇 mute" />;', { file: "a.jsx" })[0]?.rule, "no-emoji-label");
  assert.deepEqual(lintSource("// the mute glyph used to be an emoji\nconst a = 1;", { file: "a.js" }), []);
});

test("lintFiles keeps only the files that have findings, and formats one line each", () => {
  const results = lintFiles([
    { file: "a.css", source: ".a { color: var(--ink); }" },
    { file: "b.css", source: ".b { transition: all 1s; }" },
  ]);
  assert.equal(results.length, 1);
  assert.equal(results[0].file, "b.css");
  const text = formatFindings(results);
  assert.match(text, /^b\.css:1 {2}no-transition-all {2}/);
});

test("every rule has an id, a message and a test", () => {
  for (const rule of RULES) {
    assert.ok(rule.id && rule.message && typeof rule.test === "function");
    assert.ok(typeof rule.applies === "function");
  }
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
});

/* ---------- Tobi's design method checklist ---------- */

const DESIGN_ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHECKLIST_PATH = "docs/design-taste-tobi.md";

test("the design checklist is short, names all four looks and the three moves, and invokes no paid asset", () => {
  const path = `${DESIGN_ROOT}${CHECKLIST_PATH}`;
  assert.ok(existsSync(path), "docs/design-taste-tobi.md exists");
  const text = readFileSync(path, "utf8");
  const words = text.replace(/[#*_`>-]/g, " ").trim().split(/\s+/).filter(Boolean);
  assert.ok(words.length < 400, `checklist is ${words.length} words`);
  for (const phrase of [
    "Paper edition",
    "serif headline",
    "italic word",
    "mono labels",
    "lisbon / new york",
    "Launch page",
    "purple glow",
    "tilted screenshot",
    "Dashboard",
    "four KPI cards",
    "sparklines",
    "Dark dev tool",
    "three features",
    "signature move",
    "Fade-up on scroll and hover lift do not count",
    "swap test",
    "competitor's logo",
    "overcorrection",
    "studio portfolio look",
    "off-white",
    "giant headline",
    "numbered mono labels",
    "clock in the header",
    "slop usually is not ugly, it is every choice left on the default",
    "prompt that rebuilds it",
    "colour",
    "word",
    "light",
    "easy to change before use",
  ]) {
    assert.ok(text.includes(phrase), `checklist is missing: ${phrase}`);
  }
  assert.ok(text.includes("x.com/tobiadonadon_/status/2124269680122638822"), "checklist cites the source article");
  assert.ok(text.includes("2026-11-21"), "checklist keeps the article date");
  assert.match(text, /free method only/i, "checklist takes the free method only");
  assert.ok(!/construct design|\bmcp\b|paid (?:library|asset|service)|api key|subscription/i.test(text), "no paid asset or external MCP is named");
  assert.ok(!/tobiadonadon\.com\/api\/mcp|https?:\/\/[^\s]*\/mcp|api[_-]?key|x-api-key|external (?:mcp|call)/i.test(text), "no external MCP endpoint or key");
});

test("every design skill that builds UI points at the checklist and the loader adds it to the prompt", () => {
  const registry = readSkillRegistry(DESIGN_ROOT);
  const names = [
    "frontend-design", "impeccable", "unslop", "make-interfaces-feel-better", "better-design",
    "design-taste-frontend", "extract-design-system", "ui-ux-pro-max", "replica-design",
    "scrolltide-ai-studio", "design-critique", "design-system", "frontend-ui-engineering",
    "kpi-dashboard-design", "data-visualization", "styleseed", "mengto-web-design", "game-studio",
  ];
  for (const name of names) {
    const skill = registry.skills.find((entry) => entry.name === name);
    assert.ok(skill, `${name} is registered`);
    assert.equal(skill.checklist, CHECKLIST_PATH, `${name} points at the checklist`);
  }
  const taste = registry.skills.find((entry) => entry.name === "design-taste-frontend");
  assert.ok(taste.scope.includes("avante"), "design-taste-frontend runs for engine and Ava");
  const critique = registry.skills.find((entry) => entry.name === "design-critique");
  assert.ok(critique.aliases.includes("critique"), "the shared critique skill keeps its short alias");
  const checklist = readFileSync(`${DESIGN_ROOT}${CHECKLIST_PATH}`, "utf8");
  const blocks = skillBlocksFor(DESIGN_ROOT, registry, [{ name: "frontend-design" }, { name: "styleseed" }]);
  assert.equal(blocks.filter((block) => block.startsWith("Skill ")).length, 2, "both picked skills are loaded");
  const checklistBlocks = blocks.filter((block) => block.startsWith(`Design checklist (${CHECKLIST_PATH})`));
  assert.equal(checklistBlocks.length, 1, "a shared checklist is loaded once for two picked skills");
  assert.ok(checklistBlocks[0].includes(checklist.trim().split("\n")[0]), "the checklist text is read while the skill is loaded");
  for (const file of ["skills/absorbed/styleseed/SKILL.md", "skills/absorbed/mengto-web-design/SKILL.md", "skills/absorbed/game-studio/SKILL.md"]) {
    const skillDoc = readFileSync(`${DESIGN_ROOT}${file}`, "utf8");
    assert.ok(skillDoc.includes(CHECKLIST_PATH), `${file} points at the checklist`);
    assert.match(skillDoc, /four default looks.*signature move.*swap test.*overcorrection/i, `${file} names the short method`);
    assert.match(skillDoc, /prompt that rebuilds it/i, `${file} keeps the ship rule`);
  }
  for (const file of ["docs/design-taste-tobi.md", "skills/absorbed/styleseed/SKILL.md", "skills/absorbed/mengto-web-design/SKILL.md", "skills/absorbed/game-studio/SKILL.md"]) {
    assert.ok(!/construct design|\bmcp\b|paid (?:library|asset|service)|api key/i.test(readFileSync(`${DESIGN_ROOT}${file}`, "utf8")), `${file} names no paid asset or external MCP`);
  }
  for (const skill of registry.skills.filter((entry) => entry.checklist)) {
    assert.equal(skill.checklist, CHECKLIST_PATH);
    assert.ok(existsSync(`${DESIGN_ROOT}${skill.checklist}`), `${skill.name} checklist file exists`);
    assert.ok(!/construct design|\bmcp\b|paid (?:library|asset|service)|api key/i.test(JSON.stringify(skill)), `${skill.name} names no paid asset or external MCP`);
  }
});
