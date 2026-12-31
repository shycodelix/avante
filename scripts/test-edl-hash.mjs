#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-585: EDL plan hashing uses the vendored fast-json-stable-stringify adapter.

   Pins two things:
   - edl.js imports the existing MIT adapter and keeps no local stableStringify;
   - the non-JSON rule matches the vendored library: undefined inside an array
     becomes null (valid JSON), top-level undefined stays undefined, and an
     object key whose value is undefined is dropped.
   --------------------------------------------------------------------------- */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = new URL("../", import.meta.url);
const EDL = new URL("../packages/avante-engine-sdk/src/edl.js", import.meta.url);
const ADAPTER = new URL("../packages/avante-engine-sdk/src/fast-json-stable-stringify.js", import.meta.url);
const { stableStringify } = await import(ADAPTER);
const { diffPlans, createEdlHistory } = await import(EDL);

test("R-585 edl.js imports the vendored adapter and defines no local stableStringify", () => {
  const source = readFileSync(EDL, "utf8");
  assert.match(source, /import \{ stableStringify \} from "\.\/fast-json-stable-stringify\.js";/);
  assert.doesNotMatch(source, /function stableStringify\(/);
  assert.doesNotMatch(source, /const stableStringify\s*=/);
  assert.equal((source.match(/fast-json-stable-stringify\.js/g) ?? []).length, 1);
});

test("R-585 non-JSON rule: array undefined is null, top-level undefined stays undefined, undefined keys drop", () => {
  assert.equal(stableStringify([undefined]), "[null]");
  assert.equal(stableStringify({ a: [undefined, 1, undefined] }), '{"a":[null,1,null]}');
  assert.equal(stableStringify(undefined), undefined);
  assert.equal(stableStringify({ b: undefined, a: 1 }), '{"a":1}');
  assert.equal(JSON.parse(stableStringify([undefined])).length, 1);
});

test("R-585 JSON plan diffs and history match the adapter's stable key order", () => {
  const before = { schema: "edit-plan-v1", shots: [{ startS: 0, endS: 2, z: 1, a: 2 }], title: "x" };
  const after = { schema: "edit-plan-v1", shots: [{ startS: 0, endS: 3, z: 1, a: 2 }], title: "x" };
  const diff = diffPlans(before, after);
  assert.equal(diff.hasChanges, true);
  assert.equal(diff.ok, true);
  assert.ok(diff.lines.length > 0);
  const history = createEdlHistory({ initial: before });
  const edited = history.edit("trim", (draft) => { draft.shots[0].endS = 3; });
  assert.equal(edited.changed, true);
  assert.deepEqual(history.undo().plan, before);
  assert.deepEqual(history.redo().plan, after);
});


// Run the real modules in an isolated browser-style ESM graph. Only the four
// existing static CommonJS bundler bridges are supplied; the adapter's dynamic
// CJS load is refused, and no app operation or transport is invoked.
async function browserParityProof() {
  const { SourceTextModule, SyntheticModule, createContext, runInContext } = await import("node:vm");
  const { readFileSync } = await import("node:fs");
  const { pathToFileURL } = await import("node:url");
  const assert = (await import("node:assert/strict")).default;
  const base = pathToFileURL(process.argv[1]);
  const vendor = new URL(process.argv[2], base);
  const sdk = pathToFileURL(process.argv[3]);
  const group = process.argv[4];
  const context = createContext({});
  assert.equal(runInContext("typeof process + ':' + typeof require + ':' + typeof fetch", context), "undefined:undefined:undefined");
  const refused = [];
  const cache = new Map();
  const bridges = new Map();
  for (const name of ["pluralize/pluralize.js", "base64-js/index.js", "querystringify/index.js", "fecha/lib/fecha.umd.js"]) {
    const url = new URL(name, vendor).href;
    bridges.set(url, (await import(url)).default);
  }
  function load(url) {
    if (cache.has(url)) return cache.get(url);
    let mod;
    if (bridges.has(url)) {
      mod = new SyntheticModule(["default"], function () { this.setExport("default", bridges.get(url)); }, { context, identifier: url });
    } else {
      const local = url.startsWith(base.href) && url.endsWith(".js");
      const devalue = url.startsWith(new URL("devalue/src/", vendor).href) && url.endsWith(".js");
      assert.ok(local || devalue, "unexpected browser module: " + url);
      mod = new SourceTextModule(readFileSync(new URL(url), "utf8"), {
        context, identifier: url,
        importModuleDynamically(specifier, from) {
          refused.push(new URL(specifier, from.identifier).href);
          throw new Error("dynamic CommonJS is unavailable in the browser graph");
        },
      });
    }
    cache.set(url, mod);
    return mod;
  }
  const entry = new SourceTextModule([
    'export { normalizePlan, validatePlan, diffPlans, createEdlHistory } from "./edl.js";',
    'export { stableStringify } from "./fast-json-stable-stringify.js";',
    'export { fingerprint } from "./apps.js";',
  ].join("\n"), { context, identifier: new URL("r605-fixture.js", base).href });
  await entry.link((specifier, from) => {
    assert.ok(specifier.startsWith("."), "bare or builtin browser import: " + specifier);
    return load(new URL(specifier, from.identifier).href);
  });
  await entry.evaluate();
  assert.deepEqual(refused, [new URL("fast-json-stable-stringify/index.js", vendor).href], "actual adapter dynamic CJS load refused once");
  const browser = entry.namespace;
  const canonical = (await import(new URL("../../../vendor/fast-json-stable-stringify/index.js", sdk).href)).default;
  const localVendor = (await import(new URL("fast-json-stable-stringify/index.js", vendor).href)).default;
  async function nodeApi(root) {
    return {
      ...await import(new URL("edl.js", root).href),
      stableStringify: (await import(new URL("fast-json-stable-stringify.js", root).href)).stableStringify,
      fingerprint: (await import(new URL("apps.js", root).href)).fingerprint,
    };
  }
  const reference = await nodeApi(sdk);
  const ordinaryNode = await nodeApi(base);
  // Preserve R-585 JSON edge behavior as well as ordinary date/boxed controls.
  const controls = runInContext('[undefined, [undefined, 1, undefined], [, 1], {b:undefined, a:1}, null, true, false, "plain", 7, -0, NaN, Infinity, new Date("2026-12-29T00:00:00Z"), new Number(7), new Boolean(false), new String("abc")]', context);
  for (const value of controls) {
    const expected = canonical(value);
    assert.equal(localVendor(value), expected);
    assert.equal(reference.stableStringify(value), expected);
    assert.equal(ordinaryNode.stableStringify(value), expected);
    assert.equal(browser.stableStringify(value), expected, "ordinary JSON/undefined/scalar control");
  }
  assert.equal(canonical({ a: { 10: "ten", 2: "two" }, z: 0 }), '{"a":{"10":"ten","2":"two"},"z":0}');
  const clone = value => JSON.parse(JSON.stringify(value));
  const limits = { sourceDuration: 5, timelineDuration: 5 };
  function snapshot(api, before, after, key, endKey) {
    const a = canonical(before), b = canonical(after);
    const valid = api.validatePlan(after, limits);
    const diff = api.diffPlans(before, after);
    const history = api.createEdlHistory({ initial: before, ...limits });
    const noop = history.edit("unchanged", () => {});
    const committed = history.commit("add metadata", after);
    const reordered = clone(after);
    reordered[key][0].metadata = Object.fromEntries(Object.entries(reordered[key][0].metadata).reverse());
    const same = history.commit("same metadata", reordered);
    const saved = canonical(history.state());
    const invalid = clone(after);
    invalid[key][0][endKey] = 0;
    assert.throws(() => api.validatePlan(invalid, limits), /inverted source span/);
    assert.throws(() => history.commit("invalid", invalid), /inverted source span/);
    assert.equal(canonical(history.state()), saved);
    const undone = history.undo(), redone = history.redo();
    assert.equal(noop.changed, false);
    assert.equal(same.changed, false);
    assert.equal(committed.changed, true);
    assert.equal(canonical(undone.plan), a);
    assert.equal(canonical(redone.plan), b);
    assert.equal(canonical(history.current()), b);
    assert.equal(canonical(before), a, "input unchanged");
    assert.equal(canonical(after), b, "input unchanged");
    return {
      bytes: api.stableStringify(after),
      normalized: api.stableStringify(api.normalizePlan(after)),
      diffText: canonical(diff.lines),
      historyText: canonical([committed.diffLines, undone.diffLines, redone.diffLines]),
      fingerprint: api.fingerprint(after),
      structure: canonical({ valid, normalized: api.normalizePlan(after), state: history.state(), summary: diff.summary, changes: diff.changes.map(({ line, ...rest }) => rest) }),
    };
  }
  const shapes = [["shots", "startS", "endS"], ["clips", "start", "end"], ["cuts", "sourceIn", "sourceOut"]];
  const matches = { bytes: 0, normalized: 0, diffText: 0, historyText: 0, fingerprint: 0, structure: 0 };
  let total = 0;
  for (const [key, startKey, endKey] of shapes) {
    for (let i = 0; i < 32; i += 1) {
      const before = { schema: "edit-plan-v1", [key]: [{ [startKey]: 0, [endKey]: 2 }] };
      const after = clone(before);
      const names = group === "numeric" ? { 10: "ten", 2: "two", "02": "leading", 4294967294: "index", 4294967295: "non-index" }
        : { ten: "ten", two: "two", leading: "zero", last: "index", ordinary: "key" };
      // Include escaped and Unicode keys and nested arrays/objects in ordinary JSON.
      after[key][0].metadata = { ...names, ["a\"b"]: i, "Ω": [null, [true, { ...names }]] };
      const expected = snapshot(reference, before, after, key, endKey);
      assert.equal(expected.bytes, canonical(after));
      assert.equal(localVendor(after), expected.bytes);
      assert.deepEqual(snapshot(ordinaryNode, before, after, key, endKey), expected, "normal Node SDK/embedded parity");
      const actual = snapshot(browser, before, after, key, endKey);
      for (const prop of Object.keys(matches)) if (actual[prop] === expected[prop]) matches[prop] += 1;
      total += 1;
    }
  }
  console.log(JSON.stringify({ group, total, matches }));
  assert.equal(total, 96);
  assert.deepEqual(matches, Object.fromEntries(Object.keys(matches).map(key => [key, total])), "actual browser-style EDL and pure fingerprint byte parity");
}

for (const [name, path, vendor] of [
  ["SDK", "../packages/avante-engine-sdk/src/", "../../../vendor/"],
  ["embedded", "../packages/avante-embedded/src/", "../vendor/"],
]) {
  for (const group of ["named", "numeric"]) {
    test(`R-605 ${name} ${group} keys: fresh restricted EDL/fingerprint graph agrees with Node`, () => {
      const child = spawnSync(process.execPath, ["--experimental-vm-modules", "--input-type=module", "-e", `await (${browserParityProof.toString()})()`,
        fileURLToPath(new URL(path, import.meta.url)), vendor, fileURLToPath(new URL("../packages/avante-engine-sdk/src/", import.meta.url)), group],
      { encoding: "utf8", timeout: 30_000 });
      assert.equal(child.status, 0, child.stdout + child.stderr);
      assert.equal(JSON.parse(child.stdout).total, 96);
    });
  }
}
