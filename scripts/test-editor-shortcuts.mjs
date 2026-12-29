#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Editor keyboard shortcuts (R-013 #43): J/K/L, I/O, Space, Cmd/Ctrl+E and
   undo/redo over a real clip plan, plus the typing guard and the hint list.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  EDITOR_MAX_RATE,
  EDITOR_SHORTCUT_HINTS,
  attachEditorKeys,
  createClipEditor,
  editorView,
  isTypingTarget,
} from "../packages/avante-engine-sdk/src/editor-shortcuts.js";
import { createEdlHistory, diffPlans, updateCutRange } from "../packages/avante-engine-sdk/src/edl.js";
import { desktopView } from "../packages/avante-engine-sdk/src/ava-desktop.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function projectPlan() {
  return {
    name: "Podcast",
    media: { duration: 120 },
    clips: [
      { id: "c1", start: 12.4, end: 18.0, title: "One", caption: "cap one", hashtags: ["a"], settings: { quality: "balanced" } },
      { id: "c2", start: 18.0, end: 24.0, title: "Two", caption: "cap two", hashtags: ["b"], settings: { quality: "balanced" } },
      { id: "c3", start: 31.0, end: 38.0, title: "Three", caption: "cap three", hashtags: ["c"], settings: { quality: "balanced" } },
    ],
  };
}

function keyEvent(key, options = {}) {
  return {
    key,
    code: options.code || (key.length === 1 ? `Key${key.toUpperCase()}` : key === " " ? "Space" : ""),
    target: options.target || { tagName: "DIV", isContentEditable: false },
    metaKey: Boolean(options.metaKey),
    ctrlKey: Boolean(options.ctrlKey),
    shiftKey: Boolean(options.shiftKey),
    altKey: Boolean(options.altKey),
    repeat: Boolean(options.repeat),
    isComposing: Boolean(options.isComposing),
    preventDefault() {
      this.prevented = (this.prevented || 0) + 1;
    },
  };
}

function fakeTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, listener) {
      listeners.set(type, [...(listeners.get(type) || []), listener]);
    },
    removeEventListener(type, listener) {
      listeners.set(type, (listeners.get(type) || []).filter((entry) => entry !== listener));
    },
    dispatch(event) {
      let result = null;
      for (const listener of listeners.get("keydown") || []) result = listener(event);
      return result;
    },
    count(type = "keydown") {
      return (listeners.get(type) || []).length;
    },
  };
}

test("what exists today: the vendored Rust app has Cmd/Ctrl+E and undo, but no J/K/L/I/O/Space transport", () => {
  const shortcutsRs = readFileSync(join(ROOT, "vendor/clipfarm/crates/clipfarm-app/src/shortcuts.rs"), "utf8");
  const appRs = readFileSync(join(ROOT, "vendor/clipfarm/crates/clipfarm-app/src/app.rs"), "utf8");
  assert.match(shortcutsRs, /\("⌘\/Ctrl \+ E", "render the selected clip"\)/);
  assert.match(appRs, /input\.modifiers\.command && input\.key_pressed\(egui::Key::E\)/);
  assert.match(appRs, /input\.modifiers\.command && input\.key_pressed\(egui::Key::Z\)/);
  for (const missing of ["J", "L", "I", "O", "Space"]) {
    assert.doesNotMatch(shortcutsRs, new RegExp(`\\("${missing}"[^)]*"`), `shortcuts.rs does not list a ${missing} transport shortcut`);
  }
  assert.doesNotMatch(appRs, /Key::J|Key::L|Key::I|Key::O|Key::Space/, "the Rust app has no J/K/L/I/O/Space key handling");
  assert.match(appRs, /input\.key_pressed\(egui::Key::K\) && !input\.modifiers\.command/, "the Rust app uses K for keep, not pause");
});

test("J/K/L shuttle at repeated-press speeds, K pauses, Space toggles, ticks advance the real playhead", () => {
  let clock = 1000;
  const editor = createClipEditor({ plan: projectPlan(), now: () => clock });
  assert.equal(editor.snapshot().transportLine, "paused");
  assert.equal(editor.snapshot().playhead, 12.4);
  assert.equal(editor.tick(clock + 1000), false, "a paused editor does not move");

  let out = editor.key(keyEvent("l"));
  assert.equal(out.handled, true);
  assert.equal(out.action, "forward");
  assert.equal(editor.snapshot().rate, 1);
  clock += 1000;
  assert.equal(editor.tick(clock), true);
  assert.equal(editor.snapshot().playhead, 13.4);

  assert.equal(editor.key(keyEvent("l")).state.rate, 2);
  clock += 500;
  editor.tick(clock);
  assert.equal(editor.snapshot().playhead, 14.4);
  assert.equal(editor.key(keyEvent("l")).state.rate, 4);
  assert.equal(editor.key(keyEvent("l")).state.rate, 8);
  assert.equal(editor.key(keyEvent("l")).state.rate, EDITOR_MAX_RATE, "forward speed caps at 8x");

  assert.equal(editor.key(keyEvent("j")).state.rate, -1, "J from forward play starts reverse at 1x");
  assert.equal(editor.key(keyEvent("j")).state.rate, -2);
  assert.equal(editor.key(keyEvent("j")).state.rate, -4);
  assert.equal(editor.key(keyEvent("j")).state.rate, -8);
  assert.equal(editor.key(keyEvent("j")).state.rate, -EDITOR_MAX_RATE, "reverse speed caps at -8x");

  const paused = editor.key(keyEvent("k"));
  assert.equal(paused.action, "pause");
  assert.equal(paused.state.rate, 0);
  assert.equal(paused.state.transportLine, "paused");

  const spacePlay = editor.key(keyEvent(" "));
  assert.equal(spacePlay.action, "forward");
  assert.equal(spacePlay.state.rate, 1);
  const spacePause = editor.key(keyEvent(" "));
  assert.equal(spacePause.action, "pause");
  assert.equal(spacePause.state.rate, 0);

  // Reverse tick moves backward and clamps at the clip start.
  editor.seek(12.8);
  editor.key(keyEvent("j"));
  clock += 1000;
  assert.equal(editor.tick(clock), true);
  assert.equal(editor.snapshot().playhead, 12.4);
  assert.equal(editor.snapshot().rate, 0, "hitting the in point stops playback");

  // Forward tick clamps at the clip out and stops.
  editor.seek(17.8);
  editor.key(keyEvent("l"));
  clock += 1000;
  assert.equal(editor.tick(clock), true);
  assert.equal(editor.snapshot().playhead, 18);
  assert.equal(editor.snapshot().rate, 0, "hitting the out point stops playback");
  clock += 1000;
  assert.equal(editor.tick(clock), false);
  assert.equal(editor.snapshot().playhead, 18);
});

test("property: shuttling stays inside the current clip and uses only the 1x/2x/4x/8x speeds", () => {
  let seed = 430043;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const choices = ["j", "j", "k", "l", "l", "l", " ", " ", "oops"];
  for (let round = 0; round < 80; round += 1) {
    const start = Math.round(rand() * 1000) / 100 + 5;
    const end = start + 2 + Math.round(rand() * 200) / 10;
    const plan = { name: "Property", clips: [{ id: "c1", start, end }] };
    let clock = 5000;
    const editor = createClipEditor({ plan, now: () => clock });
    for (let step = 0; step < 25; step += 1) {
      if (rand() < 0.6) {
        const token = choices[Math.floor(rand() * choices.length)];
        const result = editor.key(keyEvent(token === "oops" ? "x" : token));
        if (token === "oops") assert.equal(result.handled, false);
      } else {
        const dt = Math.floor(rand() * 1200);
        const before = editor.snapshot();
        clock += dt;
        editor.tick(clock);
        const after = editor.snapshot();
        if (!before.playing) {
          assert.equal(after.playhead, before.playhead, "paused tick never moves the playhead");
        } else {
          const expected = Math.min(Math.max(before.playhead + before.rate * (dt / 1000), start), end);
          assert.ok(Math.abs(after.playhead - expected) <= 0.0015, `round ${round}: playhead ${after.playhead} vs ${expected}`);
        }
      }
      const state = editor.snapshot();
      assert.ok([0, 1, -1, 2, -2, 4, -4, 8, -8].includes(state.rate), `round ${round}: bad rate ${state.rate}`);
      assert.ok(state.playhead >= start - 1e-9 && state.playhead <= end + 1e-9, `round ${round}: playhead ${state.playhead} outside ${start}-${end}`);
    }
  }
});

test("I and O set in/out at the real playhead on the current clip and go through the EDL history with diff lines", () => {
  const editor = createClipEditor({ plan: projectPlan(), now: () => 1000 });
  editor.seek(13.5);
  const inResult = editor.key(keyEvent("i"));
  assert.equal(inResult.handled, true);
  assert.equal(inResult.action, "in");
  assert.equal(inResult.ok, true);
  assert.equal(inResult.state.plan.clips[0].start, 13.5);
  assert.equal(inResult.state.plan.clips[0].end, 18);
  assert.equal(inResult.state.plan.clips[1].start, 18, "another clip is untouched");
  assert.ok(inResult.diffLines.includes("cut 1: 00:12.4-00:18.0 -> 00:13.5-00:18.0"), inResult.diffLines.join("\n"));
  assert.equal(inResult.state.undoDepth, 1);
  assert.equal(inResult.state.undoLabel, "in-point");

  const noOp = editor.key(keyEvent("i"));
  assert.equal(noOp.ok, false);
  assert.equal(noOp.state.undoDepth, 1, "setting the same in point adds no history step");
  assert.deepEqual(noOp.diffLines, ["no changes"]);

  editor.seek(16.9);
  const outResult = editor.key(keyEvent("o"));
  assert.equal(outResult.ok, true);
  assert.equal(outResult.state.plan.clips[0].end, 16.9);
  assert.ok(outResult.diffLines.includes("cut 1: 00:13.5-00:18.0 -> 00:13.5-00:16.9"), outResult.diffLines.join("\n"));
  assert.equal(outResult.state.undoDepth, 2);
  assert.equal(outResult.state.undoLabel, "out-point");

  const undo1 = editor.key(keyEvent("z", { ctrlKey: true }));
  assert.equal(undo1.action, "undo");
  assert.equal(undo1.state.plan.clips[0].end, 18);
  assert.equal(undo1.state.redoDepth, 1);
  assert.equal(undo1.state.undoDepth, 1);
  const redo1 = editor.key(keyEvent("z", { metaKey: true, shiftKey: true }));
  assert.equal(redo1.action, "redo");
  assert.equal(redo1.state.plan.clips[0].end, 16.9);
  const undo2 = editor.key(keyEvent("z", { metaKey: true }));
  const undo3 = editor.key(keyEvent("z", { metaKey: true }));
  assert.equal(undo2.state.plan.clips[0].start, 13.5);
  assert.equal(undo3.state.plan.clips[0].start, 12.4);
  assert.deepEqual(undo3.state.plan, projectPlan(), "undo returns to the original plan exactly");
  const nothing = editor.key(keyEvent("z", { metaKey: true }));
  assert.equal(nothing.ok, false);
  assert.equal(nothing.line, "nothing to undo");
  // Ctrl+Y is a redo alias.
  assert.equal(editor.key(keyEvent("y", { ctrlKey: true })).state.plan.clips[0].start, 13.5);
});

test("I/O clamp to keep a valid clip and update edit-plan-v1 and cuts[] shapes", () => {
  const project = createClipEditor({ plan: projectPlan() });
  project.seek(100);
  const atOut = project.snapshot();
  assert.equal(atOut.playhead, 18, "seek clamps to the clip out");
  project.seek(18);
  const clampedIn = project.key(keyEvent("i"));
  assert.ok(clampedIn.state.plan.clips[0].start < clampedIn.state.plan.clips[0].end, "in stays before out");
  assert.equal(clampedIn.state.plan.clips[0].start, 17.9);
  project.seek(12.4);
  project.selectCut(2);
  project.seek(18.5);
  const editPlan = {
    schema: "edit-plan-v1",
    source: { path: "/tmp/a.mp4", durationS: 60 },
    profile: { name: "High-Retention Zoom", cutEveryS: 3.5, ceilingS: 20, hookCadenceS: 0, captionWords: { chunk: 2 } },
    shots: [
      { startS: 12.4, endS: 18.0, reason: "hook" },
      { startS: 20.0, endS: 25.0, reason: "pacing" },
    ],
  };
  const shotsEditor = createClipEditor({ plan: editPlan });
  shotsEditor.seek(13.0);
  assert.equal(shotsEditor.key(keyEvent("i")).state.plan.shots[0].startS, 13);
  shotsEditor.seek(16.9);
  assert.equal(shotsEditor.key(keyEvent("o")).state.plan.shots[0].endS, 16.9);
  assert.equal(shotsEditor.snapshot().plan.shots[0].reason, "hook", "other shot fields stay");

  const cutsPlan = { cuts: [{ sourceIn: 1, sourceOut: 5 }, { sourceIn: 6, sourceOut: 9 }] };
  const cutsEditor = createClipEditor({ plan: cutsPlan });
  cutsEditor.seek(2);
  assert.equal(cutsEditor.key(keyEvent("i")).state.plan.cuts[0].sourceIn, 2);
  cutsEditor.seek(4.5);
  assert.equal(cutsEditor.key(keyEvent("o")).state.plan.cuts[0].sourceOut, 4.5);
  assert.deepEqual(cutsEditor.snapshot().plan.cuts[1], { sourceIn: 6, sourceOut: 9 });
  assert.equal(updateCutRange(cutsPlan, 2, { start: 6.2, end: 8.5 }).cuts[1].sourceOut, 8.5);
  assert.throws(() => updateCutRange(cutsPlan, 3, { start: 1 }), /out of range/);
  assert.throws(() => updateCutRange(cutsPlan, 1, { start: -1 }), /non-negative/);
});

test("shortcuts share an existing EDL history: a plan edit is undone/redone by keyboard", () => {
  const initial = projectPlan();
  const history = createEdlHistory({ limit: 20, initial });
  const editor = createClipEditor({ plan: initial, history });
  const edit = history.edit("title", (draft) => { draft.clips[0].title = "One fixed"; });
  assert.equal(edit.changed, true);
  const undone = editor.key(keyEvent("z", { metaKey: true }));
  assert.equal(undone.state.plan.clips[0].title, "One");
  assert.ok(undone.diffLines.includes("cut 1 title: \"One fixed\" -> \"One\""), undone.diffLines.join("\n"));
  const redone = editor.key(keyEvent("z", { metaKey: true, shiftKey: true }));
  assert.equal(redone.state.plan.clips[0].title, "One fixed");
  assert.equal(history.current().clips[0].title, "One fixed", "the shared history sees the keyboard edits");
});

test("Cmd/Ctrl+E runs the export handler with the current clip, playhead and range; no handler says so plainly", () => {
  const calls = [];
  const editor = createClipEditor({
    plan: projectPlan(),
    onExport: (payload) => {
      calls.push(payload);
      return { ok: true, line: `export requested: cut ${payload.cutIndex} ${payload.range}` };
    },
  });
  editor.seek(14.2);
  const result = editor.key(keyEvent("e", { metaKey: true }));
  assert.equal(result.handled, true);
  assert.equal(result.action, "export");
  assert.equal(result.ok, true);
  assert.equal(result.line, "export requested: cut 1 00:12.4-00:18.0");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cutIndex, 1);
  assert.equal(calls[0].playhead, 14.2);
  assert.equal(calls[0].inPoint, 12.4);
  assert.equal(calls[0].outPoint, 18);
  assert.equal(calls[0].range, "00:12.4-00:18.0");
  assert.equal(calls[0].source, "Podcast");
  assert.deepEqual(calls[0].plan, projectPlan());
  assert.equal(editor.snapshot().exportRequests, 1);

  const ctrl = editor.key(keyEvent("e", { ctrlKey: true }));
  assert.equal(ctrl.ok, true);
  assert.equal(calls.length, 2, "Ctrl+E works like Cmd+E");

  const noHandler = createClipEditor({ plan: projectPlan() });
  const missing = noHandler.key(keyEvent("e", { metaKey: true }));
  assert.equal(missing.handled, true);
  assert.equal(missing.ok, false);
  assert.match(missing.line, /export: no export handler connected for cut 1 00:12\.4-00:18\.0/);

  const throwing = createClipEditor({ plan: projectPlan(), onExport: () => { throw new Error("disk full"); } });
  const failed = throwing.key(keyEvent("e", { metaKey: true }));
  assert.equal(failed.ok, false);
  assert.match(failed.line, /export failed: disk full/);
});

test("typing guard: shortcuts never fire in input, textarea, select or contenteditable fields", () => {
  for (const target of [
    { tagName: "INPUT" },
    { tagName: "input" },
    { tagName: "TEXTAREA" },
    { tagName: "SELECT" },
    { tagName: "DIV", isContentEditable: true },
    { tagName: "DIV", getAttribute: (name) => (name === "contenteditable" ? "" : null) },
    { tagName: "SPAN", contentEditable: "true" },
  ]) {
    assert.equal(isTypingTarget(target), true, `${target.tagName} is a typing target`);
    const editor = createClipEditor({ plan: projectPlan(), onExport: () => ({ ok: true, line: "should not run" }) });
    for (const event of [keyEvent("l"), keyEvent("i"), keyEvent(" "), keyEvent("e", { metaKey: true, target }), keyEvent("z", { metaKey: true, target })]) {
      event.target = target;
      const result = editor.key(event);
      assert.equal(result.handled, false);
      assert.equal(result.action, "typing");
      assert.equal(event.prevented || 0, 0);
    }
    assert.equal(editor.snapshot().rate, 0);
    assert.equal(editor.snapshot().exportRequests, 0);
    assert.deepEqual(editor.snapshot().plan, projectPlan());
  }
  assert.equal(isTypingTarget({ tagName: "BUTTON" }), false);
  assert.equal(isTypingTarget({ tagName: "DIV", isContentEditable: false }), false);
  assert.equal(isTypingTarget({ tagName: "DIV", getAttribute: () => "false" }), false);
  assert.equal(isTypingTarget(null), false);
});

test("attachEditorKeys prevents default only on handled keys, respects the typing guard and detaches", () => {
  const target = fakeTarget();
  const editor = createClipEditor({ plan: projectPlan() });
  let changes = 0;
  const detach = attachEditorKeys(editor, target, { onChange: () => { changes += 1; } });
  assert.equal(target.count(), 1);

  const typing = keyEvent("l", { target: { tagName: "INPUT" } });
  const typingResult = target.dispatch(typing);
  assert.equal(typingResult.handled, false);
  assert.equal(typing.prevented || 0, 0);
  assert.equal(changes, 0);
  assert.equal(editor.snapshot().rate, 0);

  const repeat = keyEvent("l", { repeat: true });
  assert.equal(target.dispatch(repeat).handled, false);
  assert.equal(repeat.prevented || 0, 0);

  const composing = keyEvent("l", { isComposing: true });
  assert.equal(target.dispatch(composing).action, "composing");

  const unknown = keyEvent("x");
  assert.equal(target.dispatch(unknown).handled, false);
  assert.equal(unknown.prevented || 0, 0);

  const alt = keyEvent("e", { metaKey: true, altKey: true });
  assert.equal(target.dispatch(alt).handled, false);

  const play = keyEvent("l", { target: { tagName: "BUTTON" } });
  const result = target.dispatch(play);
  assert.equal(result.handled, true);
  assert.equal(result.action, "forward");
  assert.equal(play.prevented, 1);
  assert.equal(changes, 1);
  assert.equal(editor.snapshot().rate, 1);

  detach();
  assert.equal(target.count(), 0);
  const after = keyEvent("k");
  assert.equal(target.dispatch(after), null);
});

test("editor view and Desktop OS model show the shortcut hint list and state where the user edits", () => {
  const editor = createClipEditor({ plan: projectPlan(), onExport: () => ({ ok: true, line: "export requested" }) });
  editor.seek(13.5);
  editor.key(keyEvent("i"));
  const view = editorView(editor);
  assert.equal(view.title, "Clip editor");
  assert.match(view.line, /cut 1\/3: 00:13\.5-00:18\.0 · paused · playhead 00:13\.5 · undo: in-point \(1 step\) · redo: none/);
  assert.match(view.rangeLine, /in 00:13\.5 · out 00:18\.0/);
  assert.deepEqual(view.diffLines, ["cut 1: 00:12.4-00:18.0 -> 00:13.5-00:18.0"]);
  assert.equal(view.exportLine, "no export yet");
  const keys = view.shortcuts.map((entry) => entry.keys);
  for (const expected of ["J", "K", "L", "I", "O", "Space", "Cmd/Ctrl+E", "Cmd/Ctrl+Z", "Shift+Cmd/Ctrl+Z"]) {
    assert.ok(keys.includes(expected), `hint list includes ${expected}`);
  }
  assert.equal(EDITOR_SHORTCUT_HINTS.length, 9);

  const desktop = desktopView({});
  assert.equal(desktop.editorShortcuts.length, 9);
  assert.deepEqual(desktop.editorShortcuts.map((entry) => entry.keys), keys);

  const html = readFileSync(join(ROOT, "examples/ava-desktop/index.html"), "utf8");
  const js = readFileSync(join(ROOT, "examples/ava-desktop/ava-desktop.js"), "utf8");
  const css = readFileSync(join(ROOT, "examples/ava-desktop/ava-desktop.css"), "utf8");
  assert.match(html, /id="clip-editor"/);
  assert.match(html, /id="editor-shortcuts"/);
  assert.match(html, /aria-label="Editor shortcuts"/);
  assert.match(html, /id="editor-range"/);
  assert.match(html, /id="editor-export"/);
  assert.match(js, /createClipEditor/);
  assert.match(js, /attachEditorKeys\(EDITOR, document/);
  assert.match(js, /editorShortcuts/);
  assert.match(js, /EDITOR\.tick\(\)/);
  assert.match(js, /editor-shortcuts/);
  assert.match(css, /\.ava-editor-shortcuts/);
});

/* R-630: a sole complete numeric timing pair is already part of the EDL's
   public JSON shape. Trimming must update that pair, not introduce aliases. */
const r630Pairs = [
  ["sourceIn", "sourceOut"],
  ["inS", "outS"],
  ["startS", "endS"],
  ["start", "end"],
  ["in", "out"],
];
const r630Lists = ["shots", "clips", "cuts"];
const r630Graphs = [
  ["SDK", await import("../packages/avante-engine-sdk/src/edl.js"), { createClipEditor }],
  ["embedded", await import("../packages/avante-embedded/src/edl.js"), await import("../packages/avante-embedded/src/editor-shortcuts.js")],
];
const r630Patches = [{ start: 13 }, { end: 16.9 }, { start: 13, end: 16.9 }];

function r630Plan(list, timing) {
  return {
    ...(list === "shots" ? { schema: "edit-plan-v1" } : list === "clips" ? { schema_version: 1 } : { schema: "edl" }),
    source: { path: "fixture.mp4", durationS: 60 },
    media: { duration: 60 },
    metadata: { author: "fixture", tags: ["keep"] },
    [list]: [
      { id: "c1", ...timing, title: "One", settings: { quality: "balanced" }, timelineIn: 0, timelineOut: 6 },
      { id: "c2", ...timing, title: "Two", settings: { quality: "fast" }, timelineIn: 6, timelineOut: 12 },
    ],
  };
}

function r630Expected(plan, list, [a, b], { start, end }) {
  const next = JSON.parse(JSON.stringify(plan));
  if (start !== undefined) next[list][0][a] = start;
  if (end !== undefined) next[list][0][b] = end;
  return next;
}

function r630Cases(run) {
  const failed = [];
  let checked = 0;
  for (const list of r630Lists) {
    for (const pair of r630Pairs) {
      const [a, b] = pair;
      const plan = r630Plan(list, { [a]: 12.4, [b]: 18 });
      checked += 1;
      try {
        run(plan, list, pair);
      } catch (error) {
        failed.push({ list, pair: pair.join("/"), message: error.message });
      }
    }
  }
  assert.equal(checked, 15);
  assert.equal(failed.length, 0, JSON.stringify(failed.slice(0, 3)));
}

for (const [name, graph, shortcuts] of r630Graphs) {
  test("R-630 " + name + ": direct start/end/both trims preserve each complete sole numeric timing pair", () => {
    r630Cases((plan, list, pair) => {
      const original = JSON.parse(JSON.stringify(plan));
      assert.equal(graph.validatePlan(plan, { sourceDuration: 60, timelineDuration: 12 }).ok, true);
      for (const patch of r630Patches) {
        const actual = graph.updateCutRange(plan, 1, patch);
        const expected = r630Expected(original, list, pair, patch);
        assert.deepEqual(actual, expected);
        assert.deepEqual(graph.normalizePlan(actual), graph.normalizePlan(expected));
        const range = graph.normalizePlan(actual).cuts[0];
        assert.equal(range.sourceIn, patch.start ?? 12.4);
        assert.equal(range.sourceOut, patch.end ?? 18);
        assert.equal(graph.validatePlan(actual, { sourceDuration: 60, timelineDuration: 12 }).ok, true);
        assert.deepEqual(graph.diffPlans(original, actual).lines, ["cut 1: 00:12.4-00:18.0 -> " + range.range]);
        assert.deepEqual(plan, original);
      }
    });
  });

  test("R-630 " + name + ": real I/O, undo/redo and inert export retain the raw and normalized cut", () => {
    r630Cases((plan, list, pair) => {
      const original = JSON.parse(JSON.stringify(plan));
      const inPlan = r630Expected(original, list, pair, { start: 13 });
      const bothPlan = r630Expected(original, list, pair, { start: 13, end: 16.9 });
      const history = graph.createEdlHistory({ initial: plan, sourceDuration: 60, timelineDuration: 12 });
      const exports = [];
      const editor = shortcuts.createClipEditor({
        plan, history, now: () => 0,
        onExport(payload) { exports.push(payload); return { ok: true, line: "in-memory callback only" }; },
      });
      editor.seek(13);
      const inResult = editor.key(keyEvent("i"));
      assert.equal(inResult.ok, true);
      assert.deepEqual(inResult.diffLines, ["cut 1: 00:12.4-00:18.0 -> 00:13.0-00:18.0"]);
      assert.deepEqual(history.current(), inPlan);
      editor.seek(16.9);
      const outResult = editor.key(keyEvent("o"));
      assert.equal(outResult.ok, true);
      assert.deepEqual(outResult.diffLines, ["cut 1: 00:13.0-00:18.0 -> 00:13.0-00:16.9"]);
      assert.deepEqual(history.current(), bothPlan);
      assert.equal(history.depth().undo, 2);
      assert.equal(editor.key(keyEvent("o")).ok, false);
      assert.equal(history.depth().undo, 2);
      assert.equal(editor.key(keyEvent("e", { metaKey: true })).ok, true);
      assert.equal(exports.length, 1);
      assert.deepEqual(exports[0].plan, bothPlan);
      assert.equal(exports[0].inPoint, 13);
      assert.equal(exports[0].outPoint, 16.9);
      assert.equal(exports[0].range, "00:13.0-00:16.9");
      assert.equal(graph.frameTimeForClip(bothPlan, { clipId: "c1", asset: "fixture.mp4", sourceTime: 13.5, timeAxis: "source" }), 0.5);
      assert.equal(editor.key(keyEvent("z", { metaKey: true })).ok, true);
      assert.deepEqual(history.current(), inPlan);
      assert.equal(editor.key(keyEvent("z", { metaKey: true })).ok, true);
      assert.deepEqual(history.current(), original);
      assert.equal(editor.key(keyEvent("z", { metaKey: true, shiftKey: true })).ok, true);
      assert.deepEqual(history.current(), inPlan);
      assert.equal(editor.key(keyEvent("z", { metaKey: true, shiftKey: true })).ok, true);
      assert.deepEqual(history.current(), bothPlan);
      assert.deepEqual(plan, original);
    });
  });

  test("R-630 " + name + ": a no-op preserves the raw plan and its history fingerprint", () => {
    r630Cases((plan) => {
      const original = JSON.parse(JSON.stringify(plan));
      const history = graph.createEdlHistory({ initial: plan });
      for (const patch of [{}, { start: 12.4 }, { end: 18 }, { start: 12.4, end: 18 }]) {
        const same = graph.updateCutRange(plan, 1, patch);
        assert.deepEqual(same, original);
        assert.deepEqual(graph.diffPlans(original, same).lines, ["no changes"]);
        assert.equal(history.commit("same", same).changed, false);
        assert.equal(history.depth().undo, 0);
        assert.deepEqual(history.current(), original);
      }
    });
  });

  test("R-630 " + name + ": preserve legacy fallback for mixed, partial, malformed, string and absent timing pairs", () => {
    const cases = [
      ["mixed complete", { sourceIn: 12.4, sourceOut: 18, startS: 12.4, endS: 18 }, [12.4, 18], ["sourceIn", "sourceOut"]],
      ["mixed partial", { sourceIn: 12.4, endS: 18 }, [12.4, 18], ["sourceIn", "sourceOut"]],
      ["partial", { sourceIn: 12.4 }, [12.4, null], ["sourceIn", "sourceOut"]],
      ["partial alternate", { inS: 12.4 }, [12.4, null], ["inS", "outS"]],
      ["numeric string", { sourceIn: "12.4", sourceOut: "18" }, [12.4, 18], ["sourceIn", "sourceOut"]],
      ["numeric string alternate", { inS: "12.4", outS: "18" }, [12.4, 18], ["inS", "outS"]],
      ["inverted", { sourceIn: 18, sourceOut: 12.4 }, [18, 12.4], ["sourceIn", "sourceOut"]],
      ["zero duration", { sourceIn: 12.4, sourceOut: 12.4 }, [12.4, 12.4], ["sourceIn", "sourceOut"]],
      ["negative", { sourceIn: -1, sourceOut: 18 }, [-1, 18], ["sourceIn", "sourceOut"]],
      ["null", { sourceIn: null, sourceOut: 18 }, [null, 18], ["sourceIn", "sourceOut"]],
      ["boolean", { sourceIn: true, sourceOut: 18 }, [1, 18], ["sourceIn", "sourceOut"]],
      ["absent", {}, [null, null], ["sourceIn", "sourceOut"]],
    ];
    let checked = 0;
    for (const list of r630Lists) {
      for (const [label, timing, span, cutsPair] of cases) {
        const plan = r630Plan(list, timing);
        const original = JSON.parse(JSON.stringify(plan));
        // Explicit legacy fallback names and normalized spans for these fixtures.
        const [a, b] = list === "shots" ? ["startS", "endS"] : list === "clips" ? ["start", "end"] : cutsPair;
        for (const patch of r630Patches) {
          const expected = JSON.parse(JSON.stringify(plan));
          const cut = expected[list][0];
          if (patch.start !== undefined) cut[a] = patch.start;
          else if (!Object.hasOwn(cut, a) && span[0] !== null) cut[a] = span[0];
          if (patch.end !== undefined) cut[b] = patch.end;
          else if (!Object.hasOwn(cut, b) && span[1] !== null) cut[b] = span[1];
          assert.deepEqual(graph.updateCutRange(plan, 1, patch), expected, list + "/" + label);
          assert.deepEqual(plan, original);
          checked += 1;
        }
      }
    }
    assert.equal(checked, 108);
    const good = r630Plan("shots", { startS: 12.4, endS: 18 });
    assert.throws(() => graph.updateCutRange(good, 3, { start: 1 }), /out of range/);
    assert.throws(() => graph.updateCutRange(good, 1, { start: -1 }), /non-negative number/);
    assert.throws(() => graph.updateCutRange(good, 1, { end: Infinity }), /non-negative number/);
    assert.throws(() => graph.validatePlan(graph.updateCutRange(good, 1, { end: 12.3 })), /inverted source span/);
    assert.throws(() => graph.validatePlan(graph.updateCutRange(good, 1, { end: 61 }), { sourceDuration: 60 }), /past source duration/);
    assert.throws(() => graph.validatePlan(good, { timelineDuration: 11 }), /past timeline duration/);
  });
}

/* R-637: real keyboard edits below one display tenth must reach lastDiffLines. */
for (const [name, edlGraph, editorGraph] of [
  ["SDK", await import("../packages/avante-engine-sdk/src/edl.js"), { createClipEditor }],
  ["embedded", await import("../packages/avante-embedded/src/edl.js"), await import("../packages/avante-embedded/src/editor-shortcuts.js")],
]) {
  test("R-637 " + name + ": fine I/O, undo and redo report distinct precise ranges in editor state", () => {
    const failures = [];
    for (const [list, a, b] of [["shots", "startS", "endS"], ["clips", "start", "end"], ["cuts", "sourceIn", "sourceOut"]]) {
      const plan = { source: { path: "fixture.mp4", durationS: 120 }, media: { duration: 120 }, [list]: [{ id: "c1", [a]: 12.41, [b]: 18.04, title: "One", metadata: { keep: true } }] };
      const original = JSON.parse(JSON.stringify(plan));
      const afterIn = JSON.parse(JSON.stringify(plan)); afterIn[list][0][a] = 12.44;
      const afterOut = JSON.parse(JSON.stringify(afterIn)); afterOut[list][0][b] = 18.01;
      const history = edlGraph.createEdlHistory({ initial: plan, sourceDuration: 120 });
      const editor = editorGraph.createClipEditor({ plan, history, now: () => 0 });
      const check = (result, line, expected) => {
        assert.equal(result.ok, true);
        assert.deepEqual(result.diffLines, [line]);
        assert.deepEqual(result.state.lastDiffLines, [line]);
        assert.deepEqual(editor.snapshot().lastDiffLines, [line]);
        assert.deepEqual(history.current(), expected);
        assert.equal(result.state.range, "00:12.4-00:18.0");
      };
      try {
        editor.seek(12.44);
        const i = editor.key(keyEvent("i"));
        check(i, "cut 1: 12.41s-18.04s -> 12.44s-18.04s", afterIn);
        assert.equal(i.line, "in point 00:12.4");
        editor.seek(18.01);
        const o = editor.key(keyEvent("o"));
        check(o, "cut 1: 12.44s-18.04s -> 12.44s-18.01s", afterOut);
        assert.equal(o.line, "out point 00:18.0");
        assert.equal(history.depth().undo, 2);
        const noop = editor.key(keyEvent("o"));
        assert.equal(noop.ok, false);
        assert.deepEqual(noop.diffLines, ["no changes"]);
        assert.equal(history.depth().undo, 2);
        check(editor.key(keyEvent("z", { metaKey: true })), "cut 1: 12.44s-18.01s -> 12.44s-18.04s", afterIn);
        check(editor.key(keyEvent("z", { metaKey: true })), "cut 1: 12.44s-18.04s -> 12.41s-18.04s", original);
        assert.equal(history.depth().redo, 2);
        check(editor.key(keyEvent("z", { metaKey: true, shiftKey: true })), "cut 1: 12.41s-18.04s -> 12.44s-18.04s", afterIn);
        check(editor.key(keyEvent("z", { metaKey: true, shiftKey: true })), "cut 1: 12.44s-18.04s -> 12.44s-18.01s", afterOut);
        assert.deepEqual(plan, original);
      } catch (error) {
        failures.push({ list, message: error.message });
      }
    }
    assert.equal(failures.length, 0, JSON.stringify(failures));
  });
}
