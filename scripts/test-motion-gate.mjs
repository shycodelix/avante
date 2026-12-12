import test from "node:test";
import assert from "node:assert/strict";
import { RULES, lintSource } from "../packages/avante-engine/src/design/lint.js";
import { MOTION_RULES, lintMotion, lintMotionFiles } from "../packages/avante-engine/src/design/motion-gate.js";

/* ---------------------------------------------------------------------------
   The motion gate's own tests.

   A gate nobody has seen fire is a gate that might be matching nothing: these
   are the four rules, one positive and one negative each, so a regex that
   quietly stopped matching fails here instead of in a build six weeks later.
   --------------------------------------------------------------------------- */

const motion = (source, options = {}) => lintMotion(source, { file: "x.css", ...options });

test("the gate is its own module, and the design lint is untouched by it", () => {
  assert.equal(MOTION_RULES.length, 4);
  assert.equal(new Set(MOTION_RULES.map((rule) => rule.id)).size, 4);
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
  const source = "@keyframes grow {\n  0% { width: 0; }\n  100% { width: 100%; }\n}\n.a {\n  animation: grow 1s ease;\n}\n@media (prefers-reduced-motion: reduce) {\n  .a { animation: none; }\n}";
  const found = motion(source).filter((f) => f.rule === "animated-layout-property");
  assert.deepEqual(found.map((f) => f.line), [2, 3]);
});

test("a keyframe that animates a transform is not a finding", () => {
  const source = "@keyframes rise {\n  0% { transform: translateY(8px); }\n  100% { transform: none; }\n}";
  assert.deepEqual(motion(source).filter((f) => f.rule === "animated-layout-property"), []);
});

test("an animation with no reduced-motion guard is one finding per file", () => {
  const source = ".a {\n  transition: transform 200ms ease;\n}\n.b {\n  transition: opacity 200ms ease;\n}";
  const found = motion(source).filter((f) => f.rule === "animation-without-reduced-motion");
  assert.equal(found.length, 1);
  assert.equal(found[0].line, 2);
});

test("a guard in the file, or a guard stylesheet it imports, settles it", () => {
  const guarded = ".a { transition: transform 200ms ease; }\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; }\n}";
  assert.deepEqual(motion(guarded).filter((f) => f.rule === "animation-without-reduced-motion"), []);

  const imported = 'import "./ui-motion.css";\n.a { transition: transform 200ms ease; }';
  assert.deepEqual(
    motion(imported, { file: "a.js", guards: ["ui-motion.css"] }).filter((f) => f.rule === "animation-without-reduced-motion"),
    []
  );
  assert.equal(
    motion(imported, { file: "a.js" }).filter((f) => f.rule === "animation-without-reduced-motion").length,
    1,
    "without the guard named, the import is not a pass"
  );
});

test("a reduced-motion kill is not an animation: `transition: none` settles nothing and flags nothing", () => {
  // Regression: ANIMATES' lookaheads sat after the consumed whitespace, so
  // `transition: none` matched as animating and every kill was a finding.
  // A file whose only transition is a kill has nothing to guard.
  const killOnly = ".a {\n  transition: none;\n}\n.b { animation: none; }";
  assert.deepEqual(motion(killOnly).filter((f) => f.rule === "animation-without-reduced-motion"), []);
  assert.deepEqual(motion(killOnly).filter((f) => f.rule === "hardcoded-timing"), []);

  // A guard block settles the animation rule for a real animation. The
  // typed `200ms` on line 1 is a hardcoded-timing finding by design —
  // that rule is proven in its own test below, not asserted here.
  const guarded = ".a { transition: transform 200ms ease; }\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; }\n}";
  assert.deepEqual(motion(guarded).filter((f) => f.rule === "animation-without-reduced-motion"), []);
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
    { file: "a.css", source: "@media (prefers-reduced-motion: reduce) { .a { transition: none; } }\n.a { transition: transform 200ms ease; }" },
    { file: "b.css", source: "@media (prefers-reduced-motion: reduce) { .b { transition: none; } }\n.b { transition: width 200ms ease; }" },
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
  const fallback = motion(".a {\n  transition: opacity var(--ed-dur-fast, 200ms) var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1));\n}\n@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; }\n}");
  assert.deepEqual(fallback.filter((f) => f.rule === "hardcoded-timing"), []);

  // The token definition itself is where the number lives.
  const defined = motion(":root {\n  --ed-dur: 400ms;\n}");
  assert.deepEqual(defined.filter((f) => f.rule === "hardcoded-timing"), []);

  // A reduced-motion kill is not a timing.
  const killed = motion("@media (prefers-reduced-motion: reduce) {\n  .a { transition: none; animation: none; }\n}");
  assert.deepEqual(killed.filter((f) => f.rule === "hardcoded-timing"), []);
});
