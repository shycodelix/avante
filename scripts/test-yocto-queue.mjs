/* R-534 (pass 99): the vendored MIT yocto-queue part backs the telemetry socket FIFO queue. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import Queue from "../vendor/yocto-queue/index.js";
import { createQueue } from "../packages/avante-engine-sdk/src/yocto-queue.js";
import { createTelemetrySocket } from "../packages/avante-engine-sdk/src/async-io.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const registry = JSON.parse(read("registry", "vendor-repos.json"));
const licences = JSON.parse(read("licenses.json"));

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

/** The exact old array-queue behaviour, kept as the comparison oracle. */
function arrayQueue() {
  const items = [];
  return {
    enqueue(value) { items.push(value); },
    dequeue() { return items.shift(); },
    peek() { return items[0]; },
    clear() { items.length = 0; },
    get size() { return items.length; },
    values() { return [...items]; },
    drain() { return items.splice(0); },
  };
}

test("R-534 absorb: yocto-queue is whole at the pinned MIT commit and licence", () => {
  const entry = registry.repos.find((repo) => repo.name === "yocto-queue");
  assert.ok(entry, "registry has yocto-queue");
  assert.equal(entry.repo, "https://github.com/sindresorhus/yocto-queue");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "b07eac099753833b29d06c614149904445739776");
  assert.equal(entry.version, "1.2.2");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/yocto-queue");
  assert.equal(entry.count, 14);
  assert.equal(entry.bytes, 11513);
  assert.ok(existsSync(join(root, "vendor", "yocto-queue", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "yocto-queue", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "yocto-queue", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "yocto-queue", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "yocto-queue", "package.json"));
  assert.equal(pkg.name, "yocto-queue");
  assert.equal(pkg.version, "1.2.2");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.postinstall, undefined);
  const provenance = read("vendor", "yocto-queue", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "yocto-queue", file))), digest, `${file} hash`);
  }
  assert.ok(licences.entries.some((item) => item.id === "yocto-queue" && item.licence === "MIT" && item.paths.includes("vendor/yocto-queue/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("yocto-queue 1.2.2"));
  assert.ok(read("docs", "absorb-yocto-queue.md").includes("vendor/yocto-queue"));
});

test("R-534 invariant: the adapter equals the old array queue over 1200 seeded operations", () => {
  const rng = seeded(534);
  const queue = createQueue();
  const oracle = arrayQueue();
  assert.ok(queue instanceof Queue);
  for (let i = 0; i < 1200; i += 1) {
    const op = Math.floor(rng() * 5);
    if (op <= 1) {
      const value = Math.floor(rng() * 1000);
      queue.enqueue(value);
      oracle.enqueue(value);
    } else if (op === 2) {
      assert.equal(queue.dequeue(), oracle.dequeue(), `sample ${i} dequeue`);
    } else if (op === 3) {
      assert.equal(queue.peek(), oracle.peek(), `sample ${i} peek`);
    } else if (rng() < 0.1) {
      queue.clear();
      oracle.clear();
    } else {
      assert.deepEqual([...queue], oracle.values(), `sample ${i} iteration`);
    }
    assert.equal(queue.size, oracle.size, `sample ${i} size`);
    assert.ok(queue.size >= 0, `sample ${i} size stays non-negative`);
  }
  assert.deepEqual([...queue.drain()], oracle.drain(), "drain keeps FIFO order");
  assert.equal(queue.size, 0);
  assert.equal(queue.dequeue(), undefined, "dequeue on empty is undefined");
  assert.equal(queue.peek(), undefined, "peek on empty is undefined");
});

test("R-534 socket property: bound 64, FIFO flush on open, close clears queued frames", () => {
  class FakeSocket {
    static instances = [];
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      FakeSocket.instances.push(this);
    }
    send(payload) { this.sent.push(payload); }
    close() {
      this.readyState = 3;
      this.onclose?.({});
    }
  }

  FakeSocket.instances.length = 0;
  const socket = createTelemetrySocket({ url: "ws://telemetry.test", WebSocketImpl: FakeSocket });
  socket.open();
  const wire = FakeSocket.instances.at(-1);
  const expected = [];
  for (let i = 0; i < 100; i += 1) {
    const payload = { i };
    expected.push(payload);
    assert.equal(socket.send(payload), false, `send ${i} before open is queued or dropped`);
  }
  assert.equal(socket.queued, 64, "queue holds at most 64 frames before open");
  assert.equal(wire.sent.length, 0, "nothing is sent before open");
  wire.readyState = 1;
  wire.onopen();
  assert.equal(socket.queued, 0, "open drains the queue");
  assert.deepEqual(wire.sent, expected.slice(0, 64).map((payload) => JSON.stringify(payload)), "first 64 frames flush in FIFO order");
  assert.equal(socket.send({ after: "open" }), true, "send after open goes straight out");
  assert.equal(wire.sent.at(-1), JSON.stringify({ after: "open" }));
  assert.equal(wire.sent.length, 65);
  socket.close();
  assert.equal(socket.queued, 0);

  FakeSocket.instances.length = 0;
  const closing = createTelemetrySocket({ url: "ws://telemetry.test", WebSocketImpl: FakeSocket });
  closing.open();
  closing.send("a");
  closing.send("b");
  assert.equal(closing.queued, 2, "two frames wait before open");
  closing.close();
  assert.equal(closing.queued, 0, "close clears every queued frame");
});

test("R-534 call site: async-io.js uses the adapter and has no hand-written array queue", () => {
  const source = read("packages", "avante-engine-sdk", "src", "async-io.js");
  const adapter = read("packages", "avante-engine-sdk", "src", "yocto-queue.js");
  assert.match(source, /import \{ createQueue \} from "\.\/yocto-queue\.js";/);
  assert.match(source, /const queue = createQueue\(\);/);
  assert.match(source, /while \(queue\.size\) socket\.send\(queue\.dequeue\(\)\);/);
  assert.match(source, /if \(queue\.size < 64\) queue\.enqueue\(payload\);/);
  assert.match(source, /queue\.clear\(\);/);
  assert.match(source, /get queued\(\) \{\s*return queue\.size;/);
  assert.doesNotMatch(source, /const queue = \[\];/);
  assert.doesNotMatch(source, /queue\.shift\(\)/);
  assert.doesNotMatch(source, /queue\.push\(/);
  assert.doesNotMatch(source, /queue\.length/);
  assert.match(adapter, /import Queue from "\.\.\/\.\.\/\.\.\/vendor\/yocto-queue\/index\.js";/);
});
