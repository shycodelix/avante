#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   test-absorb-chunk-c — links 68–70: Mirror, FishNet and godot-ci.

   Licence gate, whole vendor manifests, optIn notes, git-tracked vendor
   files, opt-in netcode module with server tick, framing, lag compensation,
   interest and snapshot interpolation, and the Godot CI checklist. Default
   world behaviour stays unchanged.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  ABSORB_LINK_COUNT, isPermissiveAbsorbLicence, validateAbsorbLedger,
} from "../packages/avante-engine-sdk/src/absorb-ledger.js";
import { renderLedgerDoc } from "./absorb-ledger.mjs";
import { checkAbsorb } from "./check-absorb.mjs";
import { validateVendorRegistry, verifyRepo, verifyVendorRepos } from "./vendor-agents.mjs";
import { createWorld } from "../packages/avante-engine-sdk/src/sandbox.js";
import {
  NETCODE_FLAG, NETCODE_PROTOCOL, MESSAGE_TYPES, NETCODE_LIMITS,
  isNetcodeEnabled, encodeMessage, decodeMessage, createFrameDecoder,
  createTickClock, createServerAuthority, interpolateSnapshots,
  createSnapshotBuffer, createLagCompensator, createInterestManager, createNetcodeSession,
} from "../packages/avante-engine-sdk/src/netcode.js";
import {
  parseExportPresets, parseProjectGodot, exportArtifactName, planHeadlessExport,
  checkGodotProject,
} from "./godot-ci-check.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const ledger = readJson("registry/absorb-ledger.json");
const vendorRegistry = readJson("registry/vendor-repos.json");
const licences = readJson("licenses.json");
const sceneDoc = readJson("examples/sandbox-space/scene.json");

const CHUNK = [
  [68, "MirrorNetworking/Mirror", "ff17fbdad17dd9229a9fb1e1ffd7ee58ce33e1f8", "MIT", "LICENSE", 1149, "74819ab7f08d5e3b91f0392fc41a3146e27bbefe4af90dfafbf71b9c470a9560", "mirror", 3086, 29592931],
  [69, "FirstGearGames/FishNet", "9de55ee581bffffa08ae91f378b9bc0b08d518d8", "Apache-2.0", "LICENSE.md", 11358, "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30", "fishnet", 1812, 7509173],
  [70, "abarichello/godot-ci", "22a1d65c9eeb61b560cf3b1782a0c8d553d54333", "MIT", "LICENSE", 1067, "969b7d5c6ba457cdd78412d39f14b39688183ef6184c7da09af13a370d5d634a", "godot-ci", 62, 216776],
];

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("licence gate: chunk C URLs, full commits and pinned licences verify offline", () => {
  validateAbsorbLedger(ledger);
  assert.equal(ABSORB_LINK_COUNT, 111);
  assert.equal(ledger.rows.length, ABSORB_LINK_COUNT);
  assert.match(ledger.brief, /R-128/);
  assert.match(ledger.brief, /chunk C, links 68–70/);
  for (const [link, repo, commit, spdx, licenseFile, bytes, hash, name] of CHUNK) {
    const row = ledger.rows.find((entry) => entry.link === link);
    assert.ok(row, `link ${link} is in the ledger`);
    assert.deepEqual([row.link, row.repo, row.url, row.commit, row.spdx, row.copied], [
      link, repo, `https://github.com/${repo}`, commit, spdx, [],
    ]);
    assert.ok(isPermissiveAbsorbLicence(spdx), `${repo} is permissive`);
    assert.equal(row.licenseFile, licenseFile);
    assert.equal(row.licenseUrl, `https://raw.githubusercontent.com/${repo}/${commit}/${licenseFile}`);
    assert.deepEqual([row.licenseBytes, row.licenseSha256], [bytes, hash]);
    assert.equal(row.vendored, `vendor/${name}`);
    assert.equal(row.optIn, true);
    assert.match(row.build, /not installed|toolchain|needs/i);
    assert.match(row.taken, /no vendor code copied into Avante MIT files/i);
    assert.equal(row.speed, "Not about speed; no before/after claim.");
    const raw = readFileSync(join(ROOT, row.vendored, row.licenseFile));
    assert.equal(raw.length, bytes);
    assert.equal(sha256(raw), hash);
  }
  const generated = renderLedgerDoc(ledger);
  assert.equal(generated, readFileSync("docs/ABSORB-LEDGER.md", "utf8"));
  for (const [, repo, commit] of CHUNK) {
    assert.ok(generated.includes(`https://github.com/${repo}`), `${repo} URL is in the generated doc`);
    assert.ok(generated.includes(commit), `${repo} full commit is in the generated doc`);
  }
});

test("whole vendor trees: Mirror, FishNet and godot-ci keep own licences, provenance and notices", () => {
  validateVendorRegistry(vendorRegistry);
<<<<<<< HEAD
  assert.equal(vendorRegistry.repos.length, 55);
=======
  assert.equal(vendorRegistry.repos.length, 56);
>>>>>>> 0d8067a03 (feat(engine): road studs, transliterate absorb, Ava unknowns proof close, restore greet cycle invariant)
  for (const [link, repo, commit, spdx, licenseFile, bytes, hash, name, count, totalBytes] of CHUNK) {
    const entry = vendorRegistry.repos.find((item) => item.name === name);
    const row = ledger.rows.find((item) => item.link === link);
    assert.ok(entry, `${name} is in the vendor registry`);
    assert.deepEqual([entry.repo, entry.folder, entry.commit, entry.licence, entry.licenseFile], [
      `https://github.com/${repo}`, `vendor/${name}`, commit, spdx, licenseFile,
    ]);
    assert.deepEqual([entry.optIn, entry.count, entry.bytes], [true, count, totalBytes]);
    assert.equal(entry.licenseSha256, hash);
    assert.match(entry.buildNote, /not installed|toolchain|needs/i);
    assert.ok(existsSync(join(ROOT, entry.folder, "AVANTE-PROVENANCE.md")), `${name} has provenance`);
    assert.equal(readFileSync(join(ROOT, entry.folder, licenseFile)).length, bytes);
    assert.deepEqual(verifyRepo({ root: ROOT, entry }), []);
    const notice = licences.entries.find((item) => item.id === name);
    assert.ok(notice, `${name} has a licenses.json entry`);
    assert.deepEqual([notice.optIn, notice.licence, notice.licenceUrl, notice.paths, notice.modified], [
      true, spdx, row.licenseUrl, [`vendor/${name}/`], false,
    ]);
    assert.ok(existsSync(join(ROOT, entry.folder, ".gitignore")), `${name} keeps its upstream .gitignore`);
  }
  const fishnet = vendorRegistry.repos.find((item) => item.name === "fishnet");
  assert.ok(existsSync(join(ROOT, fishnet.folder, "NOTICE")), "FishNet NOTICE stays in the tree");
  assert.ok(existsSync(join(ROOT, fishnet.folder, "THIRD PARTY NOTICE.md")), "FishNet third-party notice stays in the tree");
  assert.match(licences.entries.find((item) => item.id === "fishnet").note, /NOTICE and THIRD PARTY NOTICE\.md/);
  assert.deepEqual(verifyVendorRepos({ root: ROOT, registry: vendorRegistry }), []);
  assert.deepEqual(checkAbsorb(), []);
});

test("every chunk C vendor manifest file is tracked in git, including ignored upstream paths (regression)", () => {
  for (const [, , , , , , , name] of CHUNK) {
    const entry = vendorRegistry.repos.find((item) => item.name === name);
    const listed = spawnSync("git", ["ls-files", "--", entry.folder], { cwd: ROOT, encoding: "utf8" });
    assert.equal(listed.status, 0, listed.stderr);
    const tracked = new Set(listed.stdout.split("\n").filter(Boolean).map((file) => file.slice(entry.folder.length + 1)));
    const missing = Object.keys(entry.files).filter((file) => !tracked.has(file));
    assert.deepEqual(missing, [], `${name} has manifest files that are not tracked in git`);
    // Two Mirror files match upstream .gitignore rules; they must never be left ignored.
    const ignored = spawnSync("git", ["status", "--porcelain", "--ignored", "--", entry.folder], { cwd: ROOT, encoding: "utf8" });
    assert.equal(ignored.status, 0, ignored.stderr);
    assert.ok(!/^!!/m.test(ignored.stdout), `${name} leaves ignored files outside git`);
  }
  const mirror = vendorRegistry.repos.find((item) => item.name === "mirror");
  assert.ok(Object.keys(mirror.files).includes("Packages/packages-lock.json"));
  assert.ok(Object.keys(mirror.files).includes("ProjectSettings/SceneTemplateSettings.json"));
});

/* --------------------------------- netcode --------------------------------- */

test("netcode: flag is off by default and opt-in leaves default world and save unchanged", () => {
  assert.equal(NETCODE_FLAG, "AVANTE_NETCODE");
  assert.equal(NETCODE_PROTOCOL, 1);
  assert.deepEqual(MESSAGE_TYPES, ["input", "snapshot", "ping", "pong", "spawn", "despawn", "event"]);
  assert.equal(isNetcodeEnabled({}), false);
  assert.equal(isNetcodeEnabled({ AVANTE_NETCODE: "0" }), false);
  assert.equal(isNetcodeEnabled({ AVANTE_NETCODE: "1" }), true);
  assert.equal(isNetcodeEnabled({ AVANTE_NETCODE: "true" }), true);
  assert.equal(isNetcodeEnabled({ AVANTE_NETCODE: "on" }), true);

  const off = createWorld(sceneDoc);
  assert.equal(off.netcode, null);
  assert.equal(off.createNetcode(), null);
  assert.equal(off.save(), createWorld(sceneDoc, { netcode: false, env: { AVANTE_NETCODE: "1" } }).save());
  assert.equal(JSON.parse(off.save()).format, "avante.space");
  // The environment turns the session on without touching the scene or its file.
  const on = createWorld(sceneDoc, { env: { [NETCODE_FLAG]: "1" } });
  assert.ok(on.netcode);
  assert.equal(on.netcode.protocol, NETCODE_PROTOCOL);
  assert.equal(on.save(), off.save(), "scene serialization is unchanged by netcode");
  const explicit = createWorld(sceneDoc, { netcode: true, netcodeOptions: { tickRate: 60, interestRadius: 12 } });
  assert.equal(explicit.netcode.tickRate, 60);
  assert.equal(explicit.netcode.interest.radius, 12);
  assert.equal(explicit.save(), off.save());
  const session = createNetcodeSession({ tickRate: 20, snapshotRate: 10, interpolationDelayTicks: 3 });
  assert.equal(session.tickRate, 20);
  assert.equal(session.snapshotEveryTicks, 2);
  assert.equal(session.isSnapshotTick(0), true);
  assert.equal(session.isSnapshotTick(2), true);
  assert.equal(session.isSnapshotTick(1), false);
  assert.equal(session.snapshots.delayTicks, 3);
  assert.throws(() => createNetcodeSession({ snapshotRate: 0 }), /snapshotRate/);
  assert.throws(() => createNetcodeSession({ tickRate: 0 }), /tickRate/);
  assert.throws(() => createTickClock({ tickRate: NETCODE_LIMITS.maxTickRate + 1 }), /tickRate/);
});

test("netcode: server-authoritative fixed ticks, sorted inputs, stale sequence refused (property)", () => {
  const clock = createTickClock({ tickRate: 30, maxCatchUp: 3 });
  assert.equal(clock.tick, 0);
  assert.equal(clock.advance(0), 0);
  assert.equal(clock.advance(2 / 30), 2);
  assert.equal(clock.tick, 2);
  assert.equal(clock.advance(0.1), 3, "catch-up capped at 3");
  assert.equal(clock.tick, 5);
  assert.equal(clock.advance(10), 3, "huge elapsed cannot spiral the clock");
  assert.equal(clock.tick, 8);
  assert.throws(() => clock.advance(-1), /elapsedSeconds/);
  assert.throws(() => createTickClock({ maxCatchUp: 0 }), /maxCatchUp/);

  const authority = createServerAuthority({ tickRate: 30, maxCatchUp: 2 });
  assert.deepEqual(authority.setInput("b", 1, { move: 1 }), { ok: true, seq: 1 });
  assert.deepEqual(authority.setInput("a", 1, { move: 2 }), { ok: true, seq: 1 });
  assert.equal(authority.setInput("a", 1, { move: 2 }).error, "stale input");
  assert.equal(authority.setInput("a", 0, { move: 2 }).error, "stale input");
  const seen = [];
  const results = authority.step(2 / 30, ({ tick, inputs }) => { seen.push({ tick, inputs }); return inputs.length; });
  assert.equal(results.length, 2);
  assert.equal(results[0].tick, 1);
  assert.deepEqual(results[0].inputs.map((item) => item.clientId), ["a", "b"]);
  assert.deepEqual(results[1].inputs, []);
  assert.equal(authority.tick, 2);
  assert.equal(authority.setInput("a", 2, { move: 3 }).ok, true);
  assert.equal(authority.setInput("a", 1, { move: 3 }).error, "stale input");
  assert.ok(authority.setInput("c", 99, { pad: "x".repeat(600) }).error === "input too large");

  // Property: 120 random confirmations never accept a duplicate or older sequence.
  const auth = createServerAuthority({ tickRate: 60, maxCatchUp: 4 });
  const rng = seeded(41);
  let lastTick = 0;
  let accepted = 0;
  for (let i = 0; i < 120; i += 1) {
    const client = ["p1", "p2", "p3"][Math.floor(rng() * 3)];
    const seq = Math.floor(rng() * 200);
    const result = auth.setInput(client, seq, { n: i });
    if (result.ok) accepted += 1;
    if (result.error) assert.equal(result.error, "stale input");
    const ticks = auth.step(rng() * 0.05, ({ tick }) => tick);
    assert.ok(ticks.length <= 4);
    for (const row of ticks) {
      assert.ok(row.tick > lastTick);
      lastTick = row.tick;
    }
  }
  assert.ok(accepted > 0);
  assert.equal(auth.tick, lastTick);
});

test("netcode: framing round-trips, rejects corruption and buffers partial chunks (property)", () => {
  const frame = encodeMessage({ type: "snapshot", seq: 7, ack: 5, payload: { tick: 12, entities: [{ id: "a", x: 1 }] } });
  const decoded = decodeMessage(frame);
  assert.deepEqual([decoded.type, decoded.protocol, decoded.seq, decoded.ack], ["snapshot", 1, 7, 5]);
  assert.deepEqual(decoded.payload, { tick: 12, entities: [{ id: "a", x: 1 }] });

  const rng = seeded(97);
  for (let i = 0; i < 120; i += 1) {
    const type = MESSAGE_TYPES[Math.floor(rng() * MESSAGE_TYPES.length)];
    const seq = Math.floor(rng() * 0xffffffff);
    const ack = Math.floor(rng() * 0xffffffff);
    const payload = { n: Math.floor(rng() * 1e6), text: "x".repeat(Math.floor(rng() * 80)), nested: { ok: rng() < 0.5, list: [1, 2, 3] } };
    const bytes = encodeMessage({ type, seq, ack, payload });
    assert.ok(bytes.length <= 18 + NETCODE_LIMITS.maxMessageBytes);
    const back = decodeMessage(bytes);
    assert.deepEqual([back.type, back.seq, back.ack, back.payload], [type, seq, ack, payload]);
    const corrupted = bytes.slice();
    corrupted[corrupted.length - 1] ^= 0x01;
    assert.throws(() => decodeMessage(corrupted), /checksum mismatch|not JSON/);
  }
  assert.throws(() => encodeMessage({ type: "nope", payload: {} }), /unknown message type/);
  assert.throws(() => encodeMessage({ type: "ping", seq: -1 }), /uint32/);
  assert.throws(() => encodeMessage({ type: "event", payload: "y".repeat(1300), maxBytes: 1200 }), /over 1200/);
  assert.throws(() => decodeMessage(frame.slice(0, 10)), /shorter than the header/);
  const tooLong = frame.slice(0, -1);
  assert.throws(() => decodeMessage(tooLong), /length does not match/);
  const badMagic = frame.slice();
  badMagic[0] = 0x42;
  assert.throws(() => decodeMessage(badMagic), /bad frame magic/);
  const badType = frame.slice();
  badType[3] = 99;
  assert.throws(() => decodeMessage(badType), /unknown message code/);

  // Stream decoder: byte-by-byte and random chunk splits deliver every frame in order.
  const frames = [1, 2, 3].map((n) => encodeMessage({ type: "event", seq: n, payload: { n } }));
  const all = new Uint8Array(frames.reduce((sum, f) => sum + f.length, 0));
  let offset = 0;
  for (const f of frames) { all.set(f, offset); offset += f.length; }
  for (const chunkSize of [1, 3, 7, 64]) {
    const decoder = createFrameDecoder();
    const out = [];
    for (let i = 0; i < all.length; i += chunkSize) out.push(...decoder.push(all.slice(i, i + chunkSize)));
    assert.deepEqual(out.map((item) => item.seq), [1, 2, 3], `chunk size ${chunkSize}`);
    assert.equal(decoder.bufferedBytes, 0);
  }
  const buffered = createFrameDecoder();
  const first = buffered.push(frames[0].slice(0, 9));
  assert.deepEqual(first, []);
  assert.equal(buffered.bufferedBytes, 9);
  assert.equal(buffered.push(frames[0].slice(9)).length, 1);
  buffered.reset();
  assert.equal(buffered.bufferedBytes, 0);
  const oversize = createFrameDecoder({ maxBytes: 4 });
  assert.throws(() => oversize.push(frames[0]), /over 4/);
  const bad = new Uint8Array(18).fill(0);
  bad[0] = 0x41; bad[1] = 0x56; bad[2] = 1;
  assert.throws(() => createFrameDecoder().push(bad), /unknown message code/);
});

test("netcode: snapshot buffer interpolates, clamps and caps history (property)", () => {
  const buffer = createSnapshotBuffer({ capacity: 3, delayTicks: 2 });
  assert.equal(buffer.push(0, { a: { x: 0, y: 0, z: 0 } }), true);
  assert.equal(buffer.push(0, { a: { x: 9, y: 0, z: 0 } }), false, "duplicate tick ignored");
  assert.equal(buffer.push(1, { a: { x: 10, y: 20, z: -10 } }), true);
  assert.equal(buffer.push(2, { a: { x: 20, y: 40, z: -20 } }), true);
  assert.equal(buffer.size, 3);
  assert.deepEqual(buffer.sample(0.5).a, { x: 5, y: 10, z: -5 });
  assert.deepEqual(buffer.sample(1.5).a, { x: 15, y: 30, z: -15 });
  assert.deepEqual(buffer.sample(-5).a, { x: 0, y: 0, z: 0 });
  assert.deepEqual(buffer.sample(99).a, { x: 20, y: 40, z: -20 });
  assert.equal(buffer.renderTick(10), 8);
  assert.equal(buffer.retireBefore(1), 2);
  assert.equal(buffer.has(0), false);
  // Capacity 2 evicts the oldest frame; out-of-order pushes sort by tick.
  const small = createSnapshotBuffer({ capacity: 2 });
  small.push(2, { e: { x: 2, y: 0, z: 0 } });
  small.push(0, { e: { x: 0, y: 0, z: 0 } });
  small.push(1, { e: { x: 1, y: 0, z: 0 } });
  assert.deepEqual(small.ticks(), [1, 2]);
  assert.deepEqual(small.sample(1.5).e, { x: 1.5, y: 0, z: 0 });
  assert.deepEqual(small.sample(0).e, { x: 1, y: 0, z: 0 }, "clamped to oldest kept frame");
  assert.equal(createSnapshotBuffer().sample(1), null);
  // Entities only in the newer snapshot appear; entities gone from it drop.
  const mixed = interpolateSnapshots({ a: { x: 0, y: 0, z: 0 } }, { b: { x: 4, y: 0, z: 0 } }, 0.5);
  assert.deepEqual(mixed, { b: { x: 4, y: 0, z: 0 } });
  assert.deepEqual(interpolateSnapshots({ a: { x: 0, y: 0, z: 0 } }, { a: { x: 10, y: 0, z: 0 } }, 2).a, { x: 10, y: 0, z: 0 });
  assert.throws(() => interpolateSnapshots({}, {}, Number.NaN), /alpha/);
  assert.throws(() => createSnapshotBuffer({ capacity: 1 }), /capacity/);
  assert.throws(() => createSnapshotBuffer().push(-1, {}), /snapshot tick/);

  // Property: 50 random linear moves interpolate exactly at any alpha.
  const rng = seeded(13);
  for (let i = 0; i < 50; i += 1) {
    const a = { id: "m", x: rng() * 100 - 50, y: rng() * 100 - 50, z: rng() * 100 - 50 };
    const b = { id: "m", x: rng() * 100 - 50, y: rng() * 100 - 50, z: rng() * 100 - 50 };
    const alpha = rng();
    const buf = createSnapshotBuffer();
    buf.push(0, [a]);
    buf.push(10, [b]);
    const got = buf.sample(alpha * 10).m;
    assert.ok(Math.abs(got.x - (a.x + (b.x - a.x) * alpha)) < 1e-9);
    assert.ok(Math.abs(got.y - (a.y + (b.y - a.y) * alpha)) < 1e-9);
    assert.ok(Math.abs(got.z - (a.z + (b.z - a.z) * alpha)) < 1e-9);
  }
});

test("netcode: lag compensation rewinds within cap and hits the past position (property)", () => {
  const lag = createLagCompensator({ historyTicks: 8, maxRewindTicks: 4 });
  for (let tick = 0; tick < 8; tick += 1) {
    assert.equal(lag.record(tick, { target: { x: tick * 10, y: 0, z: 0 } }), true);
  }
  assert.equal(lag.record(7, { target: { x: 0, y: 0, z: 0 } }), false, "duplicate history tick ignored");
  assert.deepEqual(lag.rewind(7, 2), { tick: 5, rewoundTicks: 2, entities: { target: { x: 50, y: 0, z: 0 } } });
  assert.deepEqual(lag.rewind(7, 10), { tick: 3, rewoundTicks: 4, entities: { target: { x: 30, y: 0, z: 0 } } });
  const half = lag.rewind(7, 0.5);
  assert.equal(half.tick, 6.5);
  assert.equal(half.entities.target.x, 65);
  const hit = lag.traceShot({ serverTick: 7, latencyTicks: 2, origin: { x: 0, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 }, range: 100 });
  assert.equal(hit.hit, true);
  assert.deepEqual([hit.id, hit.tick, hit.rewoundTicks], ["target", 5, 2]);
  assert.ok(Math.abs(hit.distance - 49.5) < 1e-9, "radius 0.5 subtracts from the centre distance");
  assert.deepEqual([hit.point.x, hit.point.y, hit.point.z], [49.5, 0, 0]);
  const current = lag.traceShot({ serverTick: 7, latencyTicks: 0, origin: { x: 0, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 }, range: 100 });
  assert.ok(Math.abs(current.distance - 69.5) < 1e-9);
  const miss = lag.traceShot({ serverTick: 7, latencyTicks: 2, origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 1, z: 0 }, range: 100 });
  assert.equal(miss.hit, false);
  assert.throws(() => lag.traceShot({ serverTick: 7, origin: { x: 0, y: 0, z: 0 }, direction: { x: 0, y: 0, z: 0 }, range: 10 }), /non-zero/);
  assert.throws(() => lag.record(-1, {}), /history tick/);
  assert.throws(() => createLagCompensator({ historyTicks: 1 }), /historyTicks/);
  // Eviction keeps only the newest historyTicks.
  const tiny = createLagCompensator({ historyTicks: 2, maxRewindTicks: 5 });
  tiny.record(10, { e: { x: 1, y: 0, z: 0 } });
  tiny.record(11, { e: { x: 2, y: 0, z: 0 } });
  tiny.record(12, { e: { x: 3, y: 0, z: 0 } });
  assert.deepEqual(tiny.ticks(), [11, 12]);
  assert.equal(tiny.rewind(12, 5).entities.e.x, 2, "clamped to oldest recorded frame");

  // Property: random target positions and latencies; rewind never passes maxRewindTicks.
  const rng = seeded(71);
  for (let i = 0; i < 50; i += 1) {
    const serverTick = 20 + Math.floor(rng() * 20);
    const latency = rng() * 20;
    const comp = createLagCompensator({ historyTicks: 16, maxRewindTicks: 6 });
    for (let tick = serverTick - 15; tick <= serverTick; tick += 1) {
      comp.record(tick, { t: { x: tick, y: 0, z: 0 } });
    }
    const rewound = comp.rewind(serverTick, latency);
    assert.equal(rewound.rewoundTicks, Math.min(latency, 6));
    assert.equal(rewound.tick, serverTick - rewound.rewoundTicks);
    assert.ok(rewound.tick >= serverTick - 6);
    assert.ok(Math.abs(rewound.entities.t.x - rewound.tick) < 1e-9);
  }
});

test("netcode: interest management filters by radius, caps count and orders deterministically", () => {
  const interest = createInterestManager({ radius: 10, maxVisible: 2 });
  assert.equal(interest.setObserver("p1", { x: 0, y: 0, z: 0 }), true);
  const entities = {
    a: { x: 3, y: 0, z: 0 },
    b: { x: 0, y: 5, z: 0 },
    c: { x: 0, y: 0, z: 5 },
    far: { x: 20, y: 0, z: 0 },
  };
  assert.deepEqual(interest.visibleFor("p1", entities), ["a", "b"]);
  assert.deepEqual(interest.visibleFor("p1", entities), ["a", "b"], "same input same order");
  interest.setObserver("p1", { x: 20, y: 0, z: 0 });
  assert.deepEqual(interest.visibleFor("p1", entities), ["far"]);
  assert.throws(() => interest.visibleFor("nobody", entities), /unknown observer/);
  assert.equal(interest.removeObserver("p1"), true);
  assert.equal(interest.removeObserver("p1"), false);
  const tiny = createInterestManager({ radius: 5, maxVisible: 1 });
  tiny.setObserver("o", { x: 0, y: 0, z: 0 });
  assert.deepEqual(tiny.visibleFor("o", [{ id: "x", x: 999, y: 0, z: 0 }, { id: "y", x: 1, y: 0, z: 0 }]), ["y"]);
  assert.deepEqual(tiny.visibleFor("o", [{ id: "x", x: 999, y: 0, z: 0 }]), []);
  assert.throws(() => interest.setObserver("", { x: 0, y: 0, z: 0 }), /observer id/);
  assert.throws(() => interest.setObserver("p2", { x: 0, y: 0, z: Number.NaN }), /observer position/);
  assert.throws(() => createInterestManager({ radius: 0 }), /radius/);
  assert.throws(() => createInterestManager({ maxVisible: 0 }), /maxVisible/);
  const one = createInterestManager({ radius: 10, maxObservers: 1 });
  one.setObserver("only", { x: 0, y: 0, z: 0 });
  assert.throws(() => one.setObserver("second", { x: 0, y: 0, z: 0 }), /observer limit/);
  assert.equal(one.setObserver("only", { x: 1, y: 0, z: 0 }), true, "existing observer can move");
});

test("godot-ci: project and preset check finds faults and plans safe headless exports", () => {
  const projectDir = "vendor/godot-ci/test-project";
  const report = checkGodotProject({ projectDir });
  assert.equal(report.ok, true, report.errors.join("; "));
  assert.ok(report.presets.length > 0);
  assert.equal(report.project.mainScene, "res://scenes/Main.tscn");
  assert.ok(report.exports.every((plan) => plan.args[0] === "--headless" && plan.args.includes("--export-release")));
  assert.ok(report.exports.every((plan) => !plan.output.includes("..")));
  const text = readFileSync(join(ROOT, projectDir, "export_presets.cfg"), "utf8");
  assert.deepEqual(parseExportPresets(text), report.presets);
  const projectText = readFileSync(join(ROOT, projectDir, "project.godot"), "utf8");
  assert.equal(parseProjectGodot(projectText).name, "gameoff");
  assert.equal(exportArtifactName({ name: "../../Evil Name" }), "evil-name");
  const plan = planHeadlessExport({ name: "Web", platform: "Web" }, { outDir: "out", extension: ".zip" });
  assert.deepEqual(plan.args, ["--headless", "--path", ".", "--export-release", "Web", "out/web.zip"]);
  const cli = spawnSync(process.execPath, ["scripts/godot-ci-check.mjs", projectDir], { encoding: "utf8" });
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(JSON.parse(cli.stdout).ok, true);
  assert.equal(spawnSync(process.execPath, ["scripts/godot-ci-check.mjs"], { encoding: "utf8" }).status, 2);

  const missing = checkGodotProject({ projectDir: join(tmpdir(), "no-such-godot-project") });
  assert.equal(missing.ok, false);
  const dir = mkdtempSync(join(tmpdir(), "avante-godot-"));
  writeFileSync(join(dir, "project.godot"), "config_version=5\n[application]\nconfig/name=\"broken\"\nrun/main_scene=\"res://missing.tscn\"\n");
  writeFileSync(join(dir, "export_presets.cfg"), "[preset.0]\nname=\"Web\"\nplatform=\"Web\"\n[preset.1]\nname=\"Web\"\nplatform=\"Unknown Platform\"\n");
  const broken = checkGodotProject({ projectDir: dir });
  assert.equal(broken.ok, false);
  assert.ok(broken.errors.some((line) => /main scene res:\/\/missing\.tscn is missing/.test(line)));
  assert.ok(broken.errors.some((line) => /repeats preset name Web/.test(line)));
  assert.ok(broken.errors.some((line) => /not a known Godot export platform/.test(line)));
  assert.equal(checkGodotProject({ projectDir: join(dir, "nothing") }).errors[0], "projectDir must be an existing directory");
});
