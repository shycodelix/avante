#!/usr/bin/env node
/* R-606: whole MIT devalue v6.0.4 vendor tree, separate adapter, and exact
   equivalence of the EDL JSON snapshot path over all old JSON clone cases. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const ROOT = new URL("../", import.meta.url);
const read = (...parts) => readFileSync(new URL(parts.join("/"), ROOT), "utf8");
const exists = (...parts) => existsSync(new URL(parts.join("/"), ROOT));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const oldClone = (value) => JSON.parse(JSON.stringify(value));

const adapter = await import(new URL("packages/avante-engine-sdk/src/devalue.js", ROOT));
const raw = await import(new URL("vendor/devalue/src/index.js", ROOT));
const edl = await import(new URL("packages/avante-engine-sdk/src/edl.js", ROOT));
const acc = await import(new URL("packages/avante-engine-sdk/src/fast-json-stable-stringify.js", ROOT));

const PIN = "924d7fbc28232196468c80b67a741bfcf79915d4";
const LICENSE_SHA = "e399db7e952e45cae84f1b53d72ba8dbad2daaa7ab8cd1f0ab72fea5ab73b225";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomJson(rand, depth = 0) {
  const pick = Math.floor(rand() * (depth > 3 ? 5 : 7));
  if (pick === 0) return null;
  if (pick === 1) return rand() < 0.5;
  if (pick === 2) return Math.round((rand() * 2000 - 1000) * 10) / 10;
  if (pick === 3 || pick === 4) {
    const chars = ["a", "Z", "0", " ", "\n", "\t", "\"", "\\", "é", "中", "😀", "\u2028", "\u2029"];
    let out = "";
    const length = Math.floor(rand() * 8);
    for (let index = 0; index < length; index += 1) out += chars[Math.floor(rand() * chars.length)];
    return out;
  }
  if (pick === 5) {
    const array = [];
    const length = Math.floor(rand() * 5);
    for (let index = 0; index < length; index += 1) array.push(randomJson(rand, depth + 1));
    return array;
  }
  const object = {};
  const keys = ["a", "b", "01", "02", "2", "10", "4294967294", "4294967295", "é", "__x", "quote\"key"];
  const length = Math.floor(rand() * 6);
  for (let index = 0; index < length; index += 1) object[keys[Math.floor(rand() * keys.length)]] = randomJson(rand, depth + 1);
  return object;
}

test("R-606 vendor: whole pinned MIT devalue, provenance, registry, licence and notices", () => {
  assert.equal(exists("vendor/devalue/LICENSE"), true);
  assert.equal(sha256(read("vendor/devalue/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/devalue/LICENSE"), /Permission is hereby granted/);
  const entry = readRegistry().repos.find((repo) => repo.name === "devalue");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/Rich-Harris/devalue");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "main");
  assert.equal(entry.version, "6.0.4");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.ok(entry.files["src/index.js"], "runtime source is in the pinned manifest");
  assert.ok(entry.files["src/parse.js"] && entry.files["src/stringify.js"], "whole serializer source is in the manifest");
  assert.ok(entry.files["src/types.ts"], "upstream type source is in the manifest");
  assert.ok(entry.files["test/index.test.js"], "upstream test file is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.match(read("vendor/devalue/AVANTE-PROVENANCE.md"), new RegExp(PIN));
  assert.match(read("vendor/devalue/AVANTE-PROVENANCE.md"), /6\.0\.4/);
  const licence = JSON.parse(read("licenses.json")).entries.find((item) => item.id === "devalue");
  assert.ok(licence, "licence entry exists");
  assert.deepEqual(licence.paths, ["vendor/devalue/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /### devalue 6\.0\.4/);
  assert.match(read("lib/licences.generated.js"), /"id": "devalue"/);
});

test("R-606 upstream pin: ESM, zero runtime dependencies, no peers or install hooks", () => {
  const pkg = JSON.parse(read("vendor/devalue/package.json"));
  assert.equal(pkg.name, "devalue");
  assert.equal(pkg.version, "6.0.4");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.exports["."].import || pkg.exports["."], "./src/index.js");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal(pkg.scripts?.[hook], undefined, `no ${hook} hook`);
  assert.ok((pkg.devDependencies && Object.keys(pkg.devDependencies).length) > 0, "upstream devDependencies are recorded");
  assert.equal(adapter.DEALUE_PROVENANCE.version, pkg.version);
  assert.equal(adapter.DEALUE_PROVENANCE.commit, PIN);
  assert.equal(adapter.DEALUE_PROVENANCE.licenseSha256, LICENSE_SHA);
});

test("R-606 adapter: safe transferable state round-trips richer JS values and cycles", () => {
  const shared = { a: 1 };
  const rich = {
    map: new Map([["a", 1], ["b", shared]]),
    set: new Set([1, "x", shared]),
    date: new Date("2026-12-29T00:00:00.000Z"),
    undef: undefined,
    nan: NaN,
    posInf: Infinity,
    negInf: -Infinity,
    negZero: -0,
    big: 12345678901234567890n,
    bytes: new Uint8Array([1, 2, 3, 255]),
    pattern: /x/gi,
    sharedA: shared,
    sharedB: shared,
    arr: [undefined, 2],
  };
  rich.self = rich;
  const text = adapter.stringifyState(rich);
  assert.equal(typeof text, "string");
  const back = adapter.parseState(text);
  assert.equal(back.self, back);
  assert.equal(back.sharedA, back.sharedB);
  assert.equal(back.map.get("b"), back.sharedA);
  assert.ok(back.set.has(back.sharedA));
  assert.equal(back.date.toISOString(), "2026-12-29T00:00:00.000Z");
  assert.equal(back.undef, undefined);
  assert.ok(Number.isNaN(back.nan));
  assert.equal(back.posInf, Infinity);
  assert.equal(back.negInf, -Infinity);
  assert.equal(Object.is(back.negZero, -0), true);
  assert.equal(back.big, 12345678901234567890n);
  assert.deepEqual([...back.bytes], [1, 2, 3, 255]);
  assert.equal(back.pattern.source, "x");
  assert.equal(back.pattern.flags, "gi");
  assert.deepEqual(back.arr, [undefined, 2]);
  assert.throws(() => adapter.parseState("{"), /JSON/);
  assert.throws(() => adapter.parseState("[]"), /Invalid input/);
});

test("R-606 invariant: cloneJsonState equals the old JSON clone on 1000 seeded JSON plans", () => {
  const rand = seeded(0x6062026);
  let checked = 0;
  for (let index = 0; index < 1000; index += 1) {
    const value = randomJson(rand);
    const oldText = JSON.stringify(value);
    const next = adapter.cloneJsonState(value);
    const old = oldClone(value);
    assert.deepEqual(next, old, `deep equality for seed ${index}`);
    assert.equal(JSON.stringify(next), oldText, `JSON text equality for seed ${index}`);
    checked += 1;
  }
  assert.equal(checked, 1000);
});

test("R-606 counterexamples: raw devalue differs, adapter keeps old JSON output or error", () => {
  const cases = [
    ["negative zero", -0, 0],
    ["NaN", NaN, null],
    ["Infinity", Infinity, null],
    ["object undefined key", { a: 1, b: undefined, c: [undefined] }, { a: 1, c: [null] }],
    ["array hole", [1, , 3], [1, null, 3]],
    ["date", new Date(0), "1970-01-01T00:00:00.000Z"],
    ["boxed number", new Number(7), 7],
  ];
  for (const [name, input, expected] of cases) {
    assert.deepEqual(adapter.cloneJsonState(input), expected, `${name} adapter matches old clone`);
    assert.deepEqual(adapter.cloneJsonState(input), oldClone(input), `${name} equals old clone`);
  }
  assert.equal(Object.is(adapter.cloneJsonState(-0), 0), true);
  assert.equal(adapter.cloneJsonState(new Date(0)) instanceof Date, false);
  assert.equal(Object.is(raw.parse(raw.stringify(-0)), -0), true, "raw devalue preserves -0, old JSON clone does not");
  assert.ok(Number.isNaN(raw.parse(raw.stringify(NaN))), "raw devalue preserves NaN");
  assert.equal(raw.parse(raw.stringify(new Date(0))) instanceof Date, true, "raw devalue revives Date objects");
  assert.equal(raw.parse(raw.stringify({ b: undefined, a: 1 })).b, undefined, "raw devalue keeps undefined keys");

  assert.throws(() => adapter.cloneJsonState(1n), /BigInt/);
  assert.throws(() => oldClone(1n), /BigInt/);
  assert.equal(typeof raw.parse(raw.stringify(1n)), "bigint", "raw devalue supports BigInt");

  const proto = JSON.parse('{"__proto__":{"x":1},"a":2}');
  const protoClone = adapter.cloneJsonState(proto);
  assert.equal(Object.getPrototypeOf(protoClone), Object.prototype);
  assert.equal(Object.hasOwn(protoClone, "__proto__"), true);
  assert.deepEqual(protoClone, oldClone(proto));
  assert.throws(() => raw.stringify(proto), /__proto__/);

  const nullProto = Object.assign(Object.create(null), { a: 1 });
  assert.equal(Object.getPrototypeOf(adapter.cloneJsonState(nullProto)), Object.prototype);
  assert.equal(Object.getPrototypeOf(raw.parse(raw.stringify(nullProto))), null);

  const shared = { a: 1 };
  const clonedShared = adapter.cloneJsonState({ a: shared, b: shared });
  assert.notEqual(clonedShared.a, clonedShared.b, "old JSON clone duplicates shared references");
  const rawShared = raw.parse(raw.stringify({ a: shared, b: shared }));
  assert.equal(rawShared.a, rawShared.b, "raw devalue aliases shared references");

  const cycle = {};
  cycle.self = cycle;
  assert.throws(() => adapter.cloneJsonState(cycle), /circular/i);
  assert.throws(() => oldClone(cycle), /circular/i);
  assert.equal(raw.parse(raw.stringify(cycle)).self !== null, true, "raw devalue supports cycles");

  let reads = 0;
  const accessor = { get a() { reads += 1; return 1; } };
  assert.deepEqual(adapter.cloneJsonState(accessor), { a: 1 });
  assert.equal(reads, 1, "old clone getter runs exactly once through the fallback");

  const withExtra = [1, 2];
  withExtra.extra = "dropped";
  assert.deepEqual(adapter.cloneJsonState(withExtra), [1, 2]);
});

test("R-606 wiring: edl.js uses the adapter, and EDL history/fingerprint output stays exact", () => {
  const source = read("packages/avante-engine-sdk/src/edl.js");
  assert.match(source, /import \{ cloneJsonState \} from "\.\/devalue\.js";/);
  assert.doesNotMatch(source, /JSON\.parse\(JSON\.stringify\(value\)\)/);

  const before = {
    schema: "edit-plan-v1",
    shots: [{ clipId: "c1", sourceIn: 0, sourceOut: 2, title: "A" }, { clipId: "c2", sourceIn: 2, sourceOut: 4, title: "B" }],
    captions: { cards: [{ start: 0, end: 1, text: "hello" }], burnIn: false },
    output: { width: 1280, height: 720, fps: 30 },
  };
  const after = {
    schema: "edit-plan-v1",
    shots: [{ clipId: "c1", sourceIn: 0, sourceOut: 1.5, title: "A" }, { clipId: "c2", sourceIn: 2, sourceOut: 4, title: "B" }],
    captions: { cards: [{ start: 0, end: 1, text: "hello" }], burnIn: false },
    output: { width: 1280, height: 720, fps: 30 },
  };
  const history = edl.createEdlHistory({ initial: before });
  const diff = edl.diffPlans(before, after);
  const fingerprintBefore = acc.stableStringify(edl.normalizePlan(before));
  history.commit("trim", after);
  const state = history.state();
  assert.deepEqual(state.present, oldClone(after));
  assert.deepEqual(state.undo[0].plan, oldClone(before));
  assert.deepEqual(state, JSON.parse(JSON.stringify(state)));
  assert.deepEqual(history.undo().plan, oldClone(before));
  assert.deepEqual(history.redo().plan, oldClone(after));
  assert.deepEqual(edl.createEdlHistory({ initial: before }).state(), JSON.parse(JSON.stringify(edl.createEdlHistory({ initial: before }).state())));
  assert.deepEqual(edl.diffPlans(before, after), diff);
  assert.equal(acc.stableStringify(edl.normalizePlan(before)), fingerprintBefore);
  assert.equal(JSON.stringify(history.state()), JSON.stringify({ present: oldClone(after), undo: [{ label: "trim", plan: oldClone(before) }], redo: [] }));
});

/* R-623: native JSON clone observability is part of the EDL snapshot contract. */
const embeddedAdapter = await import(new URL("packages/avante-embedded/src/devalue.js", ROOT));
const embeddedEdl = await import(new URL("packages/avante-embedded/src/edl.js", ROOT));
const cloneGraphs = [["SDK", adapter, edl], ["embedded", embeddedAdapter, embeddedEdl]];

function observeClone(makeFixture, clone) {
  const { input, trace } = makeFixture();
  try {
    return { value: clone(input), trace };
  } catch (error) {
    return { error: { name: error.name, message: error.message }, trace };
  }
}

function getterFixture(mode, enumerable, wrap) {
  const trace = [];
  let reads = 0;
  const subject = { a: 1 };
  Object.defineProperty(subject, "toJSON", {
    enumerable,
    get() {
      const read = ++reads;
      trace.push(["get", read, this === subject]);
      if (mode === "throw-first" || ((mode === "throw-second" || mode === "scalar-throw-second") && read === 2)) {
        throw new RangeError("snapshot getter " + read);
      }
      if (mode === "callable" || mode === "throw-second") {
        return function (key) {
          trace.push(["call", read, key, this === subject]);
          return { picked: read, key };
        };
      }
      return read;
    },
  });
  return { input: wrap(subject), trace };
}

const hookWrappers = [
  ["root", (value) => value],
  ["object", (value) => ({ metadata: value })],
  ["array", (value) => [value]],
  ["nested", (value) => ({ layers: [{ metadata: value }] })],
];

function compareFixtures(clone, modes) {
  const mismatches = [];
  let checked = 0;
  for (const [name, wrap] of hookWrappers) {
    for (const enumerable of [false, true]) {
      for (const mode of modes) {
        const make = () => getterFixture(mode, enumerable, wrap);
        const expected = observeClone(make, oldClone);
        const actual = observeClone(make, clone);
        checked += 1;
        try {
          assert.deepEqual(actual, expected);
        } catch {
          mismatches.push({ name, enumerable, mode, expected, actual });
        }
      }
    }
  }
  assert.equal(checked, hookWrappers.length * 2 * modes.length);
  assert.equal(mismatches.length, 0, JSON.stringify(mismatches.slice(0, 3)));
}

for (const [name, graphAdapter, graphEdl] of cloneGraphs) {
  test("R-623 " + name + ": callable and scalar own toJSON getters preserve native reads, receiver, key and result", () => {
    compareFixtures(graphAdapter.cloneJsonState, ["callable", "scalar", "throw-second"]);
    const ordinal = getterFixture("scalar", true, (value) => value);
    assert.deepEqual(graphAdapter.cloneJsonState(ordinal.input), { a: 1, toJSON: 2 });
    assert.deepEqual(ordinal.trace, [["get", 1, true], ["get", 2, true]]);
  });

  test("R-623 " + name + ": a native getter exception retains its exact error and observation trace", () => {
    compareFixtures(graphAdapter.cloneJsonState, ["throw-first", "scalar-throw-second"]);
    const make = () => {
      const trace = [];
      let reads = 0;
      const subject = {
        get earlier() { trace.push(["earlier"]); return true; },
        get toJSON() {
          trace.push(["get", ++reads]);
          if (reads === 2) throw new RangeError("snapshot getter 2");
          return null;
        },
      };
      return { input: { metadata: subject }, trace };
    };
    assert.deepEqual(observeClone(make, graphAdapter.cloneJsonState), observeClone(make, oldClone));
  });

  test("R-623 " + name + ": literal toJSON fields and own data-function hooks retain JSON behavior", () => {
    for (const value of [null, false, 17, "plain", [1, 2], { literal: true }]) {
      const input = { metadata: { a: 1, toJSON: value, "10": "ten", "2": "two" } };
      assert.deepEqual(graphAdapter.cloneJsonState(input), oldClone(input));
      assert.equal(JSON.stringify(graphAdapter.cloneJsonState(input)), JSON.stringify(input));
    }
    for (const enumerable of [false, true]) {
      for (const [, wrap] of hookWrappers) {
        const make = () => {
          const trace = [];
          const subject = { a: 1 };
          Object.defineProperty(subject, "toJSON", {
            enumerable,
            value(key) {
              trace.push(["call", key, this === subject]);
              return { key, picked: "data-function" };
            },
          });
          return { input: wrap(subject), trace };
        };
        assert.deepEqual(observeClone(make, graphAdapter.cloneJsonState), observeClone(make, oldClone));
      }
    }
  });

  test("R-623 " + name + ": EDL initial and reset snapshot valid plans without another source getter read", () => {
    const plan = (metadata) => ({
      schema: "edit-plan-v1",
      shots: [{ clipId: "c1", sourceIn: 0, sourceOut: 2, title: "A" }],
      captions: { cards: [{ start: 0, end: 1, text: "hello" }], burnIn: false },
      output: { width: 1280, height: 720, fps: 30 },
      metadata: { layers: [metadata] },
    });
    const cloneHistory = (input, reset) => {
      const history = reset
        ? graphEdl.createEdlHistory({ initial: plan({ original: true }) })
        : graphEdl.createEdlHistory({ initial: input });
      if (reset) {
        history.commit("trim", { ...plan({ original: true }), shots: [{ clipId: "c1", sourceIn: 0, sourceOut: 1, title: "A" }] });
        assert.equal(history.canUndo(), true);
        history.reset(input);
      }
      const snapshot = history.state();
      assert.deepEqual(history.current(), snapshot.present);
      assert.deepEqual(history.state(), snapshot);
      return snapshot;
    };
    const mismatches = [];
    let checked = 0;
    for (const enumerable of [false, true]) {
      for (const mode of ["callable", "scalar", "throw-second"]) {
        for (const reset of [false, true]) {
          const make = () => getterFixture(mode, enumerable, plan);
          const expected = observeClone(make, (input) => ({ present: oldClone(input), undo: [], redo: [] }));
          assert.doesNotThrow(() => graphEdl.validatePlan(expected.value.present));
          const actual = observeClone(make, (input) => cloneHistory(input, reset));
          checked += 1;
          try {
            assert.deepEqual(actual, expected);
          } catch {
            mismatches.push({ enumerable, mode, reset, expected, actual });
          }
        }
      }
    }
    assert.equal(checked, 12);
    assert.equal(mismatches.length, 0, JSON.stringify(mismatches.slice(0, 2)));
  });
}
