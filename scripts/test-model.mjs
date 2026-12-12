#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-model — the JavaScript data model, held to the Rust module's rules.

   The Rust tests are in `crates/avante-engine/src/model.rs`. These assert the
   same four properties from the SDK side: the six roots, a path that resolves
   back, listeners in connection order, and an unsubscribed listener that is
   inert.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";

import { MODEL_ROOTS, createDataModel, createSignal } from "../packages/avante-engine-sdk/src/model.js";
import { ROOTS } from "../packages/avante-engine-sdk/src/core.js";

test("the six roots are the first six nodes and they resolve", () => {
  const model = createDataModel();
  assert.equal(model.size, 6);
  assert.equal(MODEL_ROOTS, ROOTS, "one root list, two readers");
  MODEL_ROOTS.forEach((name, index) => {
    assert.equal(model.get(index).name, name);
    assert.equal(model.path(index), name);
    assert.equal(model.find(name), index);
  });
});

test("a child has a path and the path resolves back", () => {
  const model = createDataModel();
  const workspace = model.root("Workspace");
  const street = model.child(workspace, "Street");
  const car = model.child(street, "Car1");
  assert.equal(model.path(car), "Workspace/Street/Car1");
  assert.equal(model.find("Workspace/Street/Car1"), car);
  assert.equal(model.find("Workspace/Street/Missing"), null);
  assert.deepEqual(model.children(street), [car]);
  assert.deepEqual(model.children(workspace), [street]);
  // A bad parent, a bad name and an empty path are refused, not guessed.
  assert.equal(model.child(999, "Ghost"), null);
  assert.equal(model.child(workspace, ""), null);
  assert.equal(model.find(""), null);
});

test("added fires once per child, in connection order", () => {
  const model = createDataModel();
  const seen = [];
  model.onAdded((event) => seen.push(`a:${event.path}`));
  model.onAdded((event) => seen.push(`b:${event.path}`));
  model.child(model.root("Workspace"), "Street");
  assert.deepEqual(seen, ["a:Workspace/Street", "b:Workspace/Street"]);
});

test("a disconnected listener is inert, and firing reports who ran", () => {
  const signal = createSignal();
  const seen = [];
  const stop = signal.connect((value) => seen.push(value));
  assert.equal(signal.size, 1);
  assert.equal(signal.fire(1), 1);
  assert.equal(stop(), true);
  assert.equal(stop(), false, "a connection is removed once");
  assert.equal(signal.size, 0);
  assert.equal(signal.fire(2), 0);
  assert.deepEqual(seen, [1]);
});

test("a listener that connects during a fire joins the next one", () => {
  const signal = createSignal();
  const seen = [];
  signal.connect((value) => {
    seen.push(`first:${value}`);
    if (value === 1) signal.connect((later) => seen.push(`late:${later}`));
  });
  assert.equal(signal.fire(1), 1);
  assert.equal(signal.fire(2), 2);
  assert.deepEqual(seen, ["first:1", "first:2", "late:2"]);
});
