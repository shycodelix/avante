import assert from "node:assert/strict";
import test from "node:test";

import { clipInset, revealVars, splitText } from "../dist/index.js";

test("splitText keeps words and characters in order", () => {
  assert.deepEqual(splitText("Make it move"), [
    { value: "Make", chars: ["M", "a", "k", "e"] },
    { value: "it", chars: ["i", "t"] },
    { value: "move", chars: ["m", "o", "v", "e"] },
  ]);
  assert.deepEqual(splitText("  "), []);
});

test("clipInset maps progress to the correct fixed edge", () => {
  assert.equal(clipInset("up", 0), "inset(100% 0 0 0)");
  assert.equal(clipInset("up", 1), "inset(0% 0 0 0)");
  assert.equal(clipInset("down", 0), "inset(0 0 100% 0)");
  assert.equal(clipInset("left", 0), "inset(0 100% 0 0)");
  assert.equal(clipInset("right", 0), "inset(0 0 0 100%)");
  assert.equal(clipInset("up", 2), "inset(0% 0 0 0)");
});

test("revealVars encodes direction, delay and duration", () => {
  const vars = revealVars("left", 24, 100, 800);
  assert.equal(vars["--hf-x"], "24px");
  assert.equal(vars["--hf-y"], "0px");
  assert.equal(vars["--hf-delay"], "100ms");
  assert.equal(vars["--hf-duration"], "800ms");

  assert.equal(revealVars("right", "2rem", 0, 700)["--hf-x"], "-2rem");
  assert.equal(revealVars("scale", 0, 0, 700)["--hf-scale"], "0.92");
  assert.equal(revealVars("fade", 0, 0, 700)["--hf-blur"], "6px");
});
