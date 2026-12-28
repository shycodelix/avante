import test from "node:test";
import assert from "node:assert/strict";
import { RULES, lintSource } from "../packages/avante-engine/src/design/lint.js";
import {
  MOTION_RULES,
  TOKEN_SOURCE_FILES,
  isTokenSourceFile,
  lintMotion,
  lintMotionFiles,
  stripComments,
} from "../packages/avante-engine/src/design/motion-gate.js";

/* ---------------------------------------------------------------------------
   The motion gate's own tests.

   A gate nobody has seen fire is a gate that might be matching nothing: these
   are the rules, one positive and one negative each, so a regex that
   quietly stopped matching fails here instead of in a build six weeks later.

   Motion policy: motion plays for everyone. There is no
   `animation-without-reduced-motion` rule — a reduced-motion block is
   ordinary CSS, never a violation, and never required.
   --------------------------------------------------------------------------- */

const motion = (source, options = {}) => lintMotion(source, { file: "x.css", ...options });

test("the gate is its own module, and the design lint is untouched by it", () => {
  assert.equal(MOTION_RULES.length, 3);
  assert.equal(new Set(MOTION_RULES.map((rule) => rule.id)).size, 3);
  assert.deepEqual(
    MOTION_RULES.map((rule) => rule.id).sort(),
    ["animated-layout-property", "hardcoded-timing", "media-downscale"]
  );
  assert.ok(!MOTION_RULES.some((rule) => rule.id === "animation-without-reduced-motion"));
  assert.equal(RULES.length, 7);
  // A file the motion set would flag is still clean to the design lint: the two
  // lists are separate on purpose, so a tree adopts them one at a time.
  const source = ".a {\n  transition: width var(--dur-base) var(--ease-standard);\n}";
  assert.deepEqual(lintSource(source, { file: "x.css" }), []);
  assert.ok(motion(source).some((finding) => finding.rule === "animated-layout-property"));
});

test("an animated layout property is a finding, an animated transform is not", () => {
  const layout = motion(".a {\n  transition: width 200ms ease;\n}");
  assert.ok(layout.some((f) => f.rule === "animated-layout-property" && f.line === 2), "width was not caught");

  const cheap = motion(".a {\n  transition: transform 200ms ease;\n  opacity: 0;\n}");
  assert.deepEqual(cheap.filter((f) => f.rule === "animated-layout-property"), []);
});

test("a keyframe that animates a size is caught, including on the step line", () => {
  const source = "@keyframes grow {\n  0% { width: 0; }\n  100% { width: 100%; }\n}\n.a {\n  animation: grow 1s ease;\n}";
  const found = motion(source).filter((f) => f.rule === "animated-layout-property");
  assert.deepEqual(found.map((f) => f.line), [2, 3]);
});

test("a keyframe that animates a transform is not a finding", () => {
  const source = "@keyframes rise {\n  0% { transform: translateY(8px); }\n  100% { transform: none; }\n}";
  assert.deepEqual(motion(source).filter((f) => f.rule === "animated-layout-property"), []);
});

test("a closed one-line keyframes rule flags a layout property in every step, and transform or opacity stay clean", () => {
  const property = (source) => motion(source).filter((f) => f.rule === "animated-layout-property");
  const oneLine = "@keyframes grow { 0% { width: 0; } 100% { width: 100%; } }";
  assert.deepEqual(property(oneLine).map((f) => f.line), [1], "one-line layout keyframes were missed");
  assert.deepEqual(property("@keyframes a { from { left: 0 } to { transform: none } }").map((f) => f.line), [1], "a layout property in the first step was missed");
  assert.deepEqual(property("@keyframes a { from { transform: none } to { inset: 0 } }").map((f) => f.line), [1], "a layout property in the last step was missed");
  assert.deepEqual(property("@-webkit-keyframes a { 0% { top: 0; } 100% { top: 10px; } }").map((f) => f.line), [1], "a prefixed one-line keyframes rule was missed");
  assert.deepEqual(property("@keyframes a {\n  0% { transform: none; }\n  100% { height: 100%; } }" ).map((f) => f.line), [3], "a layout property on the closing keyframes line was missed");
  assert.deepEqual(property("@keyframes rise { 0% { transform: translateY(8px); opacity: 0; } 100% { transform: none; opacity: 1; } }"), [], "one-line transform and opacity were flagged");
  assert.deepEqual(property("@keyframes rise {\n  0% { opacity: 0; transform: scale(0.9); }\n  100% { opacity: 1; transform: none; }\n}"), [], "multiline transform and opacity were flagged");
  assert.deepEqual(property(".still { width: 10px; height: 10px; inset: 0; }"), [], "a static layout declaration outside keyframes was flagged");
});

test("seeded property: one-line and multiline keyframe steps flag every layout property and keep transform/opacity clean", () => {
  let seed = 586;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const layout = ["left", "top", "width", "height", "inset"];
  const steps = [["from", "to"], ["0%", "100%"], ["0%", "50%", "100%"]];
  const safe = ["transform: translateY(8px)", "opacity: 0.5"];
  for (let round = 0; round < 60; round += 1) {
    const group = steps[Math.floor(random() * steps.length)];
    const prop = layout[Math.floor(random() * layout.length)];
    const value = round % 2 ? "10px" : "0";
    const oneLine = `@keyframes move { ${group.map((step) => `${step} { ${prop}: ${value}; }`).join(" ")} }`;
    const found = motion(oneLine).filter((f) => f.rule === "animated-layout-property");
    assert.deepEqual(found.map((f) => f.line), [1], `missed one-line ${prop} with ${group.join("/")}`);
    const multiline = `@keyframes move {\n${group.map((step) => `  ${step} { ${prop}: ${value}; }`).join("\n")}\n}`;
    const lines = group.map((_, index) => index + 2);
    assert.deepEqual(motion(multiline).filter((f) => f.rule === "animated-layout-property").map((f) => f.line), lines, `missed multiline ${prop} with ${group.join("/")}`);
    const safeBody = safe[Math.floor(random() * safe.length)];
    const safeOneLine = `@keyframes safe { ${group.map((step) => `${step} { ${safeBody}; }`).join(" ")} }`;
    assert.deepEqual(motion(safeOneLine).filter((f) => f.rule === "animated-layout-property"), [], `flagged one-line ${safeBody}`);
    const safeMultiline = `@keyframes safe {\n${group.map((step) => `  ${step} { ${safeBody}; }`).join("\n")}\n}`;
    assert.deepEqual(motion(safeMultiline).filter((f) => f.rule === "animated-layout-property"), [], `flagged multiline ${safeBody}`);
  }
});

test("motion is never reduced: no reduced-motion rule, guard or finding", () => {
  assert.ok(!MOTION_RULES.some((rule) => rule.id === "animation-without-reduced-motion"));
  // Animating with no @media block at all is not a finding under any rule id.
  const plain = motion(".a {\n  transition: transform var(--ed-dur) var(--ed-ease);\n}");
  assert.deepEqual(plain.filter((f) => f.rule === "animation-without-reduced-motion"), []);
  // A reduced-motion block is ordinary CSS: it neither creates nor cures one.
  const guarded = ".a { transition: transform var(--ed-dur) var(--ed-ease); }\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; }\n}";
  assert.deepEqual(motion(guarded), []);
  const imported = 'import "./ui-motion.css";\n.a { transition: transform var(--ed-dur) var(--ed-ease); }';
  assert.deepEqual(motion(imported, { file: "a.js", guards: ["ui-motion.css"] }), []);
  assert.deepEqual(motion(imported, { file: "a.js" }).filter((f) => f.rule === "animation-without-reduced-motion"), []);
});

test("a reduced-motion kill is not an animation: `transition: none` settles nothing and flags nothing", () => {
  // Regression: ANIMATES' lookaheads sat after the consumed whitespace, so
  // `transition: none` matched as animating and every kill was a finding.
  // A file whose only transition is a kill has nothing to guard.
  const killOnly = ".a {\n  transition: none;\n}\n.b { animation: none; }";
  assert.deepEqual(motion(killOnly).filter((f) => f.rule === "animation-without-reduced-motion"), []);
  assert.deepEqual(motion(killOnly).filter((f) => f.rule === "hardcoded-timing"), []);

  // A guard block settles the animation rule for a real animation. The
  // real animation reads its timing from the token, so the only numbers
  // left to judge are the kill's own — this test is about the kill, not them.
  const guarded = ".a { transition: transform var(--ed-dur) var(--ed-ease); }\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; animation-duration: 0s; }\n}";
  assert.deepEqual(motion(guarded).filter((f) => f.rule === "animation-without-reduced-motion"), []);

  // Regression: a lone kill on its own line under its own rule (`follower.js`'s
  // `animation-duration: 0s;`) must settle too — the downward join continues
  // for a lone kill, so its `0s` is not left standing as a typed duration.
  const loneKill = ".a {\n  transition: transform var(--ed-dur) var(--ed-ease);\n}\n@media (prefers-reduced-motion: reduce) {\n  .a {\n    animation-duration: 0s;\n  }\n}";
  assert.deepEqual(motion(loneKill).filter((f) => f.rule === "hardcoded-timing"), [], "a lone animation-duration: 0s kill stood as a typed duration");

  // Regression: a selector line that opens a block must not pull the
  // declaration below it into its own read — the downward join stops at a
  // block opener and at a closed declaration (`;`).
  const selectorAbove = ".a {\n  transition: transform 240ms ease;\n}";
  const found = motion(selectorAbove).filter((f) => f.rule === "hardcoded-timing");
  assert.deepEqual(found.map((f) => f.line), [2], "the selector line pulled the declaration below it, or the declaration was missed");
});

test("a capped pixel ratio is a downscale", () => {
  for (const line of ["const r = Math.min(window.devicePixelRatio, 2);", "const r = Math.min(devicePixelRatio, 1.5);"]) {
    const found = motion(line, { file: "a.js" }).filter((f) => f.rule === "media-downscale");
    assert.equal(found.length, 1, `${line} was not caught`);
  }
  assert.deepEqual(motion("renderer.setPixelRatio(devicePixelRatio);", { file: "a.js" }), []);
});

test("a picture drawn below its own resolution is a downscale, a scaled-up one is not", () => {
  const down = ".st-media img {\n  transform: scale(0.5);\n}";
  assert.equal(motion(down).filter((f) => f.rule === "media-downscale").length, 1);

  const up = ".st-media img {\n  transform: scale(1.02);\n}";
  assert.deepEqual(motion(up).filter((f) => f.rule === "media-downscale"), []);

  // An underline that draws with `scaleX(0)` is not a picture, and must not be.
  const rule = ".ed-row-name::after {\n  transform: scaleX(0);\n}";
  assert.deepEqual(motion(rule).filter((f) => f.rule === "media-downscale"), []);
});

test("lintMotionFiles keeps the files that have findings, and only those", () => {
  const results = lintMotionFiles([
    { file: "a.css", source: ".a { transition: transform var(--ed-dur) var(--ed-ease); }" },
    { file: "b.css", source: ".b { transition: width 200ms ease; }" },
  ]);
  assert.equal(results.length, 1);
  assert.equal(results[0].file, "b.css");
  assert.equal(results[0].findings[0].rule, "animated-layout-property");
});

test("a hardcoded timing is a finding, a token timing is not", () => {
  const typed = motion(".a {\n  transition: transform 240ms ease;\n}");
  assert.ok(typed.some((f) => f.rule === "hardcoded-timing"), "240ms typed inline was not caught");

  const tokened = motion(".a {\n  transition: transform var(--ed-dur) var(--ed-ease);\n}");
  assert.deepEqual(tokened.filter((f) => f.rule === "hardcoded-timing"), []);

  // A token fallback reads its timing from the token file first; the number
  // after the comma is only the no-token default, not a typed duration.
  const fallback = motion(".a {\n  transition: opacity var(--ed-dur-fast, 200ms) var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1));\n}");
  assert.deepEqual(fallback.filter((f) => f.rule === "hardcoded-timing"), []);

  // A declaration split over lines (`transition:` then a token on line one,
  // a fallback on line two) still reads as one token timing — the gate joins
  // the whole declaration, down to its semicolon.
  const split = motion(".a {\n  transition:\n    opacity var(--av-reveal-duration, 420ms) var(--av-reveal-ease, cubic-bezier(0.22, 1, 0.36, 1)),\n    transform var(--av-reveal-duration, 420ms) var(--av-reveal-ease, cubic-bezier(0.22, 1, 0.36, 1));\n}\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; }\n}");
  assert.deepEqual(split.filter((f) => f.rule === "hardcoded-timing"), []);

  // The token definition itself is where the number lives.
  const defined = motion(":root {\n  --ed-dur: 400ms;\n}");
  assert.deepEqual(defined.filter((f) => f.rule === "hardcoded-timing"), []);

  // A reduced-motion kill is not a timing.
  const killed = motion("@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; animation: none; }\n}");
  assert.deepEqual(killed.filter((f) => f.rule === "hardcoded-timing"), []);
});

test("token-source files are the source of truth, not violations; components stay strict", () => {
  assert.deepEqual(TOKEN_SOURCE_FILES, [
    "packages/avante-motion/src/easing.js",
    "packages/avante-engine/src/design/tokens.js",
    "packages/avante-engine/src/design/motion.js",
  ]);
  assert.ok(isTokenSourceFile("packages/avante-motion/src/easing.js"));
  assert.ok(isTokenSourceFile("packages/avante-engine/src/design/tokens.js"));
  assert.ok(isTokenSourceFile("./packages/avante-engine/src/design/motion.js"));
  assert.ok(isTokenSourceFile("/checkout/avante-engine/packages/avante-motion/src/easing.js"));
  assert.ok(!isTokenSourceFile("packages/avante-motion/src/reveal.js"));
  assert.ok(!isTokenSourceFile("src/Button.js"));

  const springTable = "export const REFERENCE_SPRINGS = Object.freeze({ quick: Object.freeze({ duration: 0.2, bounce: 0 }) });";
  assert.deepEqual(
    lintMotion(springTable, { file: "packages/avante-motion/src/easing.js" }).filter((f) => f.rule === "hardcoded-timing"),
    []
  );
  const tokenTable = "export const MOTION = Object.freeze({ duration: Object.freeze({ fast: 120, base: 180 }) });";
  assert.deepEqual(
    lintMotion(tokenTable, { file: "packages/avante-engine/src/design/tokens.js" }).filter((f) => f.rule === "hardcoded-timing"),
    []
  );
  // The same number typed in a component still fails.
  const component = lintMotion(".a {\n  transition: transform 180ms ease;\n}", { file: "src/Button.js" });
  assert.ok(component.some((f) => f.rule === "hardcoded-timing"), "180ms typed in a component was not caught");
});

test("comments are ignored: a quoted anti-pattern is not a declaration", () => {
  const doc = "/*\n   A component that types `transition: 0.3s ease` fails.\n*/\n.a { transition: transform var(--ed-dur) var(--ed-ease); }";
  assert.deepEqual(motion(doc).filter((f) => f.rule === "hardcoded-timing"), []);
  const line = "// transition: width 200ms ease;\n.a { transition: transform var(--ed-dur) var(--ed-ease); }";
  assert.deepEqual(motion(line).filter((f) => f.rule === "animated-layout-property"), []);
  // Stripping keeps line numbers: the real declaration after a block comment
  // is still caught, on its own line.
  const after = "/* one\ntwo */\n.a {\n  transition: transform 240ms ease;\n}";
  const found = motion(after).filter((f) => f.rule === "hardcoded-timing");
  assert.deepEqual(found.map((f) => f.line), [4]);
  assert.equal(stripComments("a /* x\ny */ b").split("\n").length, 2);
});


test("the scan roots lint clean under their own paths", async () => {
  // The three roots `check-motion` is wired to run over, linted under the
  // paths `check-motion.mjs` hands the gate (repo-relative), so a finding
  // here names its file and line in the test output instead of scrolling
  // past inside the scan's own log.
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const roots = ["packages/avante-motion", "packages/avante-editorial", "packages/avante-engine/src/design"];
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(css|js|jsx|ts|tsx)$/.test(name)) files.push(full.split("\\").join("/"));
    }
  };
  for (const root of roots) walk(root);
  const results = lintMotionFiles(files.map((file) => ({ file, source: readFileSync(file, "utf8") })));
  const summary = results.flatMap((entry) => entry.findings.map((f) => `${entry.file}:${f.line} ${f.rule} ${f.text}`));
  assert.deepEqual(summary, [], `the scan roots are not clean:\n${summary.join("\n")}`);
});
