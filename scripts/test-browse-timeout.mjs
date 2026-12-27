#!/usr/bin/env node
/* R-570 (pass 87): route the remaining hand-written browse and Python-browser
   timeout races through the already-vendored MIT p-timeout adapter. The call
   site check fails before the change and passes after; the property checks
   keep exact timeout messages and early settlement behavior. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(ROOT, ...parts), "utf8");
const browse = await import("../packages/avante-engine-sdk/src/ava-browse.js");
const python = await import("../packages/avante-engine-sdk/src/ava-python-browser.js");

function fakePage({ hang = false, error = null, value = "ok" } = {}) {
  const answer = () => (error ? Promise.reject(error) : Promise.resolve(value));
  const maybeHang = () => (hang ? new Promise(() => {}) : answer());
  return {
    url: () => "https://example.test/",
    goto: () => maybeHang(),
    title: () => maybeHang(),
    text: () => maybeHang(),
    links: () => maybeHang(),
    click: () => maybeHang(),
    type: () => maybeHang(),
    screenshot: () => maybeHang(),
    eval: () => maybeHang(),
  };
}

test("R-570 call site: browse modules use p-timeout and delete both hand-written timer races", () => {
  for (const rel of ["ava-browse.js", "ava-python-browser.js"]) {
    const source = read("packages", "avante-engine-sdk", "src", rel);
    assert.ok(source.includes('import { withTimeout } from "./p-timeout.js";'), `${rel} imports the p-timeout adapter`);
    assert.ok(!source.includes("function withTimeout"), `${rel} hand-written withTimeout helper is deleted`);
    assert.ok(!source.includes("Promise.race"), `${rel} hand-written Promise.race is deleted`);
    assert.ok(!source.includes("new Promise((_, reject) =>"), `${rel} hand-written timeout promise is deleted`);
    const embedded = read("packages", "avante-embedded", "src", rel);
    assert.ok(embedded.includes('import { withTimeout } from "./p-timeout.js";'), `embedded ${rel} imports the adapter`);
    assert.ok(!embedded.includes("function withTimeout"), `embedded ${rel} hand-written helper is deleted`);
  }
});

test("R-570 property: browse and Python-browser timeouts keep their exact messages on seeded cases", async () => {
  for (const ms of [12, 20, 35]) {
    const tool = browse.createBrowseTool({ pageLike: fakePage({ hang: true }), timeoutMs: ms });
    await assert.rejects(
      tool.open("https://slow.test/page"),
      (error) => error instanceof Error && error.message === `browse open https://slow.test/page timed out after ${ms}ms`,
      `browse open message for ${ms}ms`,
    );
    await assert.rejects(
      tool.click("#go"),
      (error) => error instanceof Error && error.message === `browse click #go timed out after ${ms}ms`,
      `browse click message for ${ms}ms`,
    );
    const py = python.createPythonBrowserTool({ worker: { run: () => new Promise(() => {}) }, timeoutMs: ms });
    const stopped = await py.run("print(1)");
    assert.equal(stopped.ok, false, `python timeout is not ok for ${ms}ms`);
    assert.equal(stopped.error, `browser python timed out after ${ms}ms`, `python timeout message for ${ms}ms`);
  }
});

test("R-570 invariants: early values and errors pass through, and settled calls do not fire a later timeout", async () => {
  const page = fakePage();
  const tool = browse.createBrowseTool({ pageLike: page, timeoutMs: 25 });
  const opened = await tool.open("https://example.test/");
  assert.equal(opened.url, "https://example.test/", "fast browse open returns the page URL");
  assert.equal(opened.pagesRead, 1, "fast browse open counts the page");
  await new Promise((resolve) => setTimeout(resolve, 40));
  const page2 = fakePage({ error: new Error("page failed") });
  const tool2 = browse.createBrowseTool({ pageLike: page2, timeoutMs: 25 });
  await assert.rejects(tool2.open("https://example.test/"), (error) => error.message === "page failed", "page rejection passes through unchanged");
  const py = python.createPythonBrowserTool({
    worker: { run: async () => ({ ok: true, stdout: "hello\n", stderr: "", state: { a: 1 } }) },
    timeoutMs: 25,
  });
  const answered = await py.run("print('hello')");
  assert.equal(answered.ok, true, "fast Python run succeeds");
  assert.equal(answered.output, "hello\n", "fast Python output is preserved");
  assert.deepEqual(answered.state, { a: 1 }, "worker state is preserved");
});

test("R-570 boundary: vendored p-timeout inventory is unchanged and still the source", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const licences = JSON.parse(read("licenses.json"));
  assert.equal(registry.repos.length, 120);
  assert.equal(licences.entries.length, 169);
  assert.ok(registry.repos.some((entry) => entry.name === "p-timeout" && entry.licence === "MIT"));
});
