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
    const clickPage = fakePage();
    const clickTool = browse.createBrowseTool({ pageLike: clickPage, timeoutMs: ms });
    await clickTool.open("https://fixture.invalid/");
    clickPage.click = () => new Promise(() => {});
    await assert.rejects(
      clickTool.click("#go"),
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
  assert.equal(registry.repos.length, 131);
  assert.equal(licences.entries.length, 192);
  assert.ok(registry.repos.some((entry) => entry.name === "p-timeout" && entry.licence === "MIT"));
});

const embeddedBrowse = await import("../packages/avante-embedded/src/ava-browse.js");
const embeddedPython = await import("../packages/avante-embedded/src/ava-python-browser.js");
const fixtureUrl = "https://fixture.invalid/";
function syncPage() {
  let url = fixtureUrl;
  const calls = [];
  return {
    calls, url: () => url,
    goto: target => { calls.push("goto"); url = target; },
    title: () => "Fixture", text: () => "ordinary fixture text", links: () => [],
    click: () => { calls.push("click"); }, type: () => { calls.push("type"); },
    screenshot: () => { calls.push("screenshot"); }, eval: () => 42,
  };
}
async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("fixture operation did not settle")), 100);
    })]);
  } finally { clearTimeout(timer); }
}
for (const [kind, browsing, pythonTool] of [
  ["SDK", browse, python], ["embedded", embeddedBrowse, embeddedPython],
]) {
  test(`R-575 ${kind}: synchronous page values preserve successfully classified benign results`, async () => {
    const page = syncPage();
    let ocrCalls = 0;
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 20,
      ocr: () => { ocrCalls++; return { ok: true, text: "mock" }; } });
    await assert.rejects(tool.click("#fixture"), /read-only/);
    assert.deepEqual(page.calls, [], "unclassified initial page must not permit an action");
    assert.deepEqual(await tool.open(fixtureUrl), { url: fixtureUrl, title: "Fixture", readOnly: false, pagesRead: 1 });
    assert.deepEqual(await tool.read(), { url: fixtureUrl, title: "Fixture", text: "ordinary fixture text", links: [], readOnly: false });
    assert.deepEqual(await tool.click("#fixture"), { clicked: "#fixture" });
    assert.deepEqual(await tool.type("#fixture", "synthetic"), { typed: "#fixture" });
    assert.deepEqual(await tool.screenshot("mock.png"), { file: "mock.png" });
    assert.deepEqual(await tool.eval("1 + 1"), { value: 42 });
    assert.deepEqual(await tool.ocr("mock.png"), { file: "mock.png", ok: true, text: "mock" });
    assert.deepEqual(page.calls, ["goto", "click", "type", "screenshot"]);
    assert.equal(ocrCalls, 1);
  });

  test(`R-575 ${kind}: incomplete, blocked and failed classification remain read-only`, async () => {
    const page = syncPage();
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 15 });
    await tool.open(fixtureUrl);
    assert.equal(tool.readOnly, false);
    page.text = () => Promise.reject(new Error("mock unavailable"));
    assert.equal((await tool.open(fixtureUrl)).readOnly, true);
    await assert.rejects(tool.read(), /mock unavailable/);
    assert.equal(tool.readOnly, true);
    await assert.rejects(tool.click("#fixture"), /read-only/);
    await assert.rejects(tool.type("#fixture", "synthetic"), /read-only/);
    await assert.rejects(tool.eval("1 + 1"), /read-only/);
    page.text = () => "ordinary fixture text";
    assert.equal((await tool.read()).readOnly, false, "complete benign data may restore classification");
    page.title = () => null;
    assert.equal((await tool.read()).readOnly, true);
    page.title = () => "Fixture";
    page.text = () => "sign in to continue";
    assert.equal((await tool.open(fixtureUrl)).readOnly, true);
    await assert.rejects(tool.click("#fixture"), /read-only/);
    page.text = () => "ordinary fixture text";
    assert.equal((await tool.open(fixtureUrl)).readOnly, false);
    page.goto = () => Promise.reject(new Error("mock navigation failed"));
    await assert.rejects(tool.open(fixtureUrl), /mock navigation failed/);
    assert.equal(tool.readOnly, true);
    await assert.rejects(tool.click("#fixture"), /read-only/);
    assert.ok(!page.calls.includes("click") && !page.calls.includes("type"), "unclassified or protected actions never hit fake transport");
    const noUrl = syncPage();
    delete noUrl.url;
    assert.equal((await browsing.createBrowseTool({ pageLike: noUrl }).open(fixtureUrl)).readOnly, true);
  });

  test(`R-575 ${kind}: pending and stale classification cannot authorize mock actions`, async () => {
    const page = fakePage();
    let reads = 0, finishOlder, announceOlder, clicks = 0;
    const olderStarted = new Promise(resolve => { announceOlder = resolve; });
    page.title = () => ++reads === 1
      ? new Promise(resolve => { finishOlder = resolve; announceOlder(); })
      : Promise.resolve("sign in to continue");
    page.click = () => { clicks++; return Promise.resolve(); };
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 100 });
    const older = tool.open(fixtureUrl);
    await bounded(olderStarted);
    try {
      await assert.rejects(tool.click("#fixture"), /read-only/);
      assert.equal((await tool.open(fixtureUrl)).readOnly, true);
      finishOlder("Fixture");
      assert.equal((await older).readOnly, true);
      assert.equal(tool.readOnly, true);
      await assert.rejects(tool.click("#fixture"), /read-only/);
      assert.equal(clicks, 0);
    } finally {
      finishOlder("Fixture");
      await older.catch(() => {});
    }
  });

  test(`R-575 ${kind}: a newer benign navigation cannot authorize while an older navigation is unresolved`, async () => {
    const olderTarget = fixtureUrl + "older";
    let actual = fixtureUrl, finishOlder, clicks = 0;
    const page = fakePage();
    page.url = () => actual;
    page.goto = target => target === olderTarget
      ? new Promise(resolve => { finishOlder = () => { actual = fixtureUrl + "checkout"; resolve(); }; })
      : Promise.resolve().then(() => { actual = target; });
    page.title = () => Promise.resolve(actual.endsWith("checkout") ? "sign in to continue" : "Fixture");
    page.click = () => { clicks++; return Promise.resolve(); };
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 100 });
    const older = tool.open(olderTarget);
    try {
      const newer = await tool.open(fixtureUrl + "newer");
      assert.equal(newer.readOnly, true, "unresolved old transport keeps newer benign navigation locked");
      assert.equal((await tool.read()).readOnly, true, "a read while navigation is unresolved cannot authorize");
      await assert.rejects(tool.click("#fixture"), /read-only/);
      finishOlder();
      assert.equal((await older).readOnly, true);
      assert.equal(tool.readOnly, true, "stale underlying navigation settling on read-only content stays locked");
      await assert.rejects(tool.click("#fixture"), /read-only/);
      assert.equal(clicks, 0);
      assert.equal((await tool.open(fixtureUrl + "recovery")).readOnly, false, "fresh complete classification can recover");
    } finally { finishOlder(); await older.catch(() => {}); }
  });

  test(`R-575 ${kind}: an underlying landing during newer metadata reads invalidates that classification`, async () => {
    let actual = fixtureUrl, finishOlder, finishTitle, signalTitle;
    const titleStarted = new Promise(resolve => { signalTitle = resolve; });
    const olderTarget = fixtureUrl + "older";
    const newerTarget = fixtureUrl + "newer";
    const page = fakePage();
    page.url = () => actual;
    page.goto = target => target === olderTarget
      ? new Promise(resolve => { finishOlder = () => { actual = fixtureUrl + "checkout"; resolve(); }; })
      : Promise.resolve().then(() => { actual = target; });
    page.title = () => actual === newerTarget
      ? new Promise(resolve => { finishTitle = () => resolve("Fixture"); signalTitle(); })
      : Promise.resolve(actual.endsWith("checkout") ? "sign in to continue" : "Fixture");
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 100 });
    const older = tool.open(olderTarget);
    const newer = tool.open(newerTarget);
    try {
      await bounded(titleStarted);
      finishOlder();
      await older;
      finishTitle();
      assert.equal((await newer).readOnly, true, "older transport changed the page while benign metadata was pending");
      assert.equal(tool.readOnly, true);
      await assert.rejects(tool.click("#fixture"), /read-only/);
      assert.equal((await tool.open(fixtureUrl + "recovery")).readOnly, false);

      // Both raw transports settle in one turn. The newer request must not
      // claim the older request's later landing, even when both pages look benign.
      const land = new Map();
      page.goto = target => new Promise(resolve => {
        land.set(target, () => { actual = target; resolve(); });
      });
      const firstTarget = fixtureUrl + "first-benign";
      const secondTarget = fixtureUrl + "second-benign";
      const first = tool.open(firstTarget);
      const second = tool.open(secondTarget);
      land.get(secondTarget)();
      land.get(firstTarget)();
      const settled = await Promise.all([first, second]);
      assert.equal(settled[1].readOnly, true, "classification must refer to its own last landing");
      assert.equal(tool.readOnly, true);
      page.goto = target => Promise.resolve().then(() => { actual = target; });
      assert.equal((await tool.open(fixtureUrl + "recovered-again")).readOnly, false);
    } finally { finishOlder?.(); finishTitle?.(); await Promise.allSettled([older, newer]); }
  });

  test(`R-575 ${kind}: timed-out navigation stays uncertain until actual late settlement and fresh classification`, async () => {
    for (const [outcome, cancelable] of [["resolve", false], ["reject", false], ["resolve", true], ["reject", true]]) {
      let actual = fixtureUrl, finishOlder, cancels = 0, clicks = 0;
      const olderTarget = fixtureUrl + "older";
      const page = fakePage();
      page.url = () => actual;
      page.goto = target => {
        if (target !== olderTarget) return Promise.resolve().then(() => { actual = target; });
        const transport = new Promise((resolve, reject) => {
          finishOlder = () => {
            actual = fixtureUrl + "checkout";
            outcome === "resolve" ? resolve() : reject(new Error("mock late navigation rejection"));
          };
        });
        if (cancelable) transport.cancel = () => { cancels++; };
        return transport;
      };
      page.title = () => Promise.resolve(actual.endsWith("checkout") ? "sign in to continue" : "Fixture");
      page.click = () => { clicks++; return Promise.resolve(); };
      const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 100 });
      try {
        await assert.rejects(tool.open(olderTarget, { timeout: 10 }), /timed out after 10ms/);
        assert.equal(cancels, cancelable ? 1 : 0, "retain best-effort transport cancellation when offered");
        assert.equal((await tool.open(fixtureUrl + "newer")).readOnly, true, "timeout is not proof underlying navigation settled");
        assert.equal((await tool.read()).readOnly, true);
        finishOlder();
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.equal(tool.readOnly, true);
        await assert.rejects(tool.click("#fixture"), /read-only/);
        assert.equal(clicks, 0);
        assert.equal((await tool.open(fixtureUrl + "recovery")).readOnly, false);
      } finally { finishOlder?.(); }
    }
  });

  test(`R-575 ${kind}: nonsettling asynchronous browse with unsupported bound never starts`, async () => {
    let starts = 0;
    const page = fakePage();
    page.goto = () => { starts++; return new Promise(() => {}); };
    const tool = browsing.createBrowseTool({ pageLike: page });
    for (const timeout of [Infinity, 2147483648]) {
      await assert.rejects(bounded(tool.open(fixtureUrl, { timeout })), /timeout.*1.*2147483647/i);
      assert.equal(starts, 0);
    }
  });

  test(`R-575 ${kind}: nonsettling asynchronous Python worker with unsupported bound never starts`, async () => {
    let starts = 0;
    for (const timeoutMs of [Infinity, 2147483648]) {
      const py = pythonTool.createPythonBrowserTool({ timeoutMs,
        worker: { run: () => { starts++; return new Promise(() => {}); } } });
      const result = await bounded(py.run("synthetic (not executed)"));
      assert.equal(result.ok, false);
      assert.match(result.error, /timeout.*1.*2147483647/i);
      assert.equal(starts, 0);
    }
  });

  test(`R-575 ${kind}: invalid explicit timeout values fail before calls; defaults and supported boundaries work`, async () => {
    const page = syncPage();
    const tool = browsing.createBrowseTool({ pageLike: page });
    await tool.open(fixtureUrl);
    const saved = page.calls.length;
    let invoked = 0;
    page.goto = page.title = page.text = page.links = page.click = page.type = page.screenshot = page.eval =
      () => { invoked++; return Promise.resolve("unexpected"); };
    for (const bad of [Infinity, -Infinity, NaN, 0, -1, 2147483648, "bad", null]) {
      const opts = { timeout: bad };
      for (const call of [
        () => tool.open(fixtureUrl, opts), () => tool.read(opts),
        () => tool.click("#fixture", opts), () => tool.type("#fixture", "synthetic", opts),
        () => tool.screenshot("mock.png", opts), () => tool.eval("1 + 1", opts),
      ]) {
        await assert.rejects(bounded(call()), /timeout.*1.*2147483647/i);
      }
      let ocrCalls = 0;
      const invalidTool = browsing.createBrowseTool({ pageLike: page, timeoutMs: bad,
        ocr: () => { ocrCalls++; return { ok: true, text: "unexpected" }; } });
      await assert.rejects(bounded(invalidTool.ocr("mock.png")), /timeout.*1.*2147483647/i);
      assert.equal(ocrCalls, 0);
      let workerCalls = 0;
      const py = pythonTool.createPythonBrowserTool({ timeoutMs: bad,
        worker: { run: () => { workerCalls++; return new Promise(() => {}); } } });
      const result = await bounded(py.run("synthetic (not executed)"));
      assert.equal(result.ok, false);
      assert.match(result.error, /timeout.*1.*2147483647/i);
      assert.equal(workerCalls, 0, "invalid limit must not schedule worker");
    }
    assert.equal(invoked, 0);
    assert.equal(page.calls.length, saved);
    assert.equal(tool.readOnly, false, "bad options do not invalidate a successfully classified page");
    for (const limit of [1, 2147483647, "12"]) {
      const opened = await bounded(browsing.createBrowseTool({ pageLike: syncPage(), timeoutMs: limit }).open(fixtureUrl));
      assert.equal(opened.readOnly, false);
      const py = pythonTool.createPythonBrowserTool({ timeoutMs: limit, worker: { run: () => ({ ok: true, stdout: "mock" }) } });
      assert.equal((await bounded(py.run("synthetic (not executed)"))).output, "mock");
    }
  });

  test(`R-575 ${kind}: ordinary failures, abort identity, cancelable thenables and late rejection retain timeout semantics`, async () => {
    const page = syncPage();
    const tool = browsing.createBrowseTool({ pageLike: page, timeoutMs: 10 });
    await tool.open(fixtureUrl);
    const abort = Object.assign(new Error("mock abort"), { name: "AbortError" });
    page.click = () => Promise.reject(abort);
    await assert.rejects(tool.click("#fixture"), error => error === abort);
    page.click = () => { throw abort; };
    await assert.rejects(tool.click("#fixture"), error => error === abort);
    let cancels = 0;
    const settled = Promise.resolve();
    settled.cancel = () => { cancels++; };
    page.click = () => settled;
    await tool.click("#fixture");
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(cancels, 0, "early resolution clears pending timer");
    let rejectLate;
    const hanging = new Promise((_, reject) => { rejectLate = reject; });
    hanging.cancel = () => { cancels++; };
    page.click = () => hanging;
    await assert.rejects(tool.click("#fixture"), error => error.message === "browse click #fixture timed out after 10ms");
    assert.equal(cancels, 1, "direct cancelable thenable retains cancellation");
    rejectLate(new Error("mock late rejection"));
    let rejectWorker;
    const hangingWorker = new Promise((_, reject) => { rejectWorker = reject; });
    const py = pythonTool.createPythonBrowserTool({ worker: { run: () => hangingWorker }, timeoutMs: 10 });
    const result = await py.run("synthetic (not executed)");
    assert.equal(result.ok, false);
    assert.equal(result.error, "browser python timed out after 10ms");
    rejectWorker(new Error("mock late worker rejection"));
    await new Promise(resolve => setTimeout(resolve, 0));
  });
}
