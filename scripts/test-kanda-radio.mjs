import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateRadioCatalog, verifyRadioFixture, decodeRadioFixture, mp3DurationConvention } from "./lib/kanda-radio.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const original = JSON.parse(readFileSync(join(root, "registry/kanda-radio.json"), "utf8"));
const fresh = () => structuredClone(original);
const pilot = doc => doc.tracks.find(track => track.status === "fixture");
const byId = (rows, id) => rows.find(row => row.id === id);
const invalid = (mutate, pattern) => {
  const doc = fresh();
  mutate(doc);
  assert.throws(() => validateRadioCatalog(doc), pattern);
};

test("R-491: five headliners, six supporting concepts and one original fixture", () => {
  assert.doesNotThrow(() => validateRadioCatalog(original));
  assert.deepEqual(original.acts.filter(a => a.tier === "headliner").map(a => a.id),
    ["plu", "checkout-club", "afterhours-hoa", "rush-hour-union", "front-of-line"]);
  assert.deepEqual(original.acts.filter(a => a.tier === "supporting").map(a => a.id),
    ["neighborhood-static", "frosted-receipt", "sunset-transfer", "cache-miss", "paper-moon-taxi", "clock-out-crew"]);
  assert.equal(byId(original.acts, "clock-out-crew").type, "unit");
  assert.equal(byId(original.lineups, "lineup-clock-out-crew-2027").memberIds.length, 3);
  assert.equal(byId(original.lineups, "lineup-neighborhood-static-2027").memberIds.length, 4);
  assert.equal(byId(original.acts, "sunset-transfer").gender, "female");
  assert.equal(original.tracks.filter(track => track.status === "fixture").length, 1);
  assert.equal(pilot(original).title, "B2 Superstar");
});
test("R-491: explicit permanent units, concept rotations, annual full roster and cross-act credits", () => {
  for (const id of ["plu-rush", "plu-daypass", "plu-outbound", "plu-after-dark", "plu-double-park"]) {
    assert.equal(byId(original.acts, id).formation, "permanent");
  }
  assert.equal(byId(original.acts, "plu-all-access").formation, "special");
  assert.equal(byId(original.acts, "checkout-express").formation, "fan-concept");
  assert.equal(byId(original.acts, "checkout-night-shift").formation, "fan-concept");
  assert.deepEqual(original.releases.filter(r => r.annualFullRoster).map(r => r.artistId), ["plu", "checkout-club"]);
  for (const id of ["rush-hour-union", "front-of-line"]) {
    const members = byId(original.lineups, "lineup-" + id + "-2027").memberIds;
    assert.ok(new Set(members.map(m => byId(original.members, m).homeAct)).size > 1);
  }
  assert.equal(byId(original.members, "plu-member-meter").homeAct, "plu");
  assert.equal(byId(original.members, "cc-glaze").homeAct, "checkout-club");
});
test("R-491: duplicate IDs/names and unknown member, act or release references rejected", () => {
  invalid(d => d.acts.push({ ...d.acts[0] }), /duplicate.*id/i);
  invalid(d => d.acts[1].name = d.acts[0].name.toLowerCase(), /duplicate.*name/i);
  invalid(d => d.members[0].homeAct = "nonexistent", /home act/i);
  invalid(d => d.lineups[0].memberIds.push("nonexistent"), /member/i);
  invalid(d => d.tracks[0].releaseId = "nonexistent", /release/i);
});
test("R-491: ambiguous credit, non-fictional identity and unmatched lineup rejected", () => {
  invalid(d => d.acts[0].fictional = false, /fictional/i);
  invalid(d => d.acts[0].name = "NCT", /reference artist/i);
  invalid(d => d.tracks[0].artistId = "checkout-club", /credit/i);
  invalid(d => d.tracks[0].lineupId = "lineup-checkout-club-2027", /credit/i);
  invalid(d => d.tracks[0].creditName = "ambiguous alternate", /credit/i);
  invalid(d => d.releases[0].lineupId = "lineup-checkout-club-2027", /credit/i);
});
test("R-491: invalid membership windows, duplicate members and incomplete annual roster rejected", () => {
  invalid(d => d.members[0].fromYear = 2028, /window/i);
  invalid(d => d.lineups[0].memberIds.push(d.lineups[0].memberIds[0]), /duplicate.*member/i);
  invalid(d => d.lineups[0].memberIds.pop(), /full roster/i);
  invalid(d => d.lineups.push({ ...d.lineups[0], id: "lineup-extra", version: 2 }), /overlap/i);
  invalid(d => d.releases.find(r => r.annualFullRoster).format = "single", /annual/i);
  invalid(d => byId(d.lineups, "lineup-plu-double-park-2027").memberIds.pop(), /duo/i);
  invalid(d => d.lineups = d.lineups.filter(l => l.artistId !== "plu-daypass"), /missing.*lineup/i);
  invalid(d => byId(d.lineups, "lineup-plu-rush-2027").memberIds = ["plu-member-meter"], /unit/i);
});
test("R-491: project members must keep home affiliation, have eligible gender and cross-act membership", () => {
  const id = "lineup-rush-hour-union-2027";
  invalid(d => byId(d.lineups, id).memberIds = ["plu-member-meter", "plu-member-ramp", "plu-member-tag"], /cross-act/i);
  invalid(d => byId(d.lineups, id).memberIds[2] = "cc-glaze", /gender/i);
  invalid(d => byId(d.lineups, "lineup-plu-rush-2027").memberIds[2] = "ns-crosswalk", /home/i);
  invalid(d => byId(d.lineups, "lineup-plu-meter-2027").memberIds[0] = "plu-member-tag", /solo/i);
});
test("R-491: project-authorized instrumental fixture cannot imply release, voices or stream certification", () => {
  invalid(d => delete pilot(d).rights, /rights/i);
  invalid(d => pilot(d).rights.samples.push("borrowed.mp3"), /samples/i);
  invalid(d => pilot(d).rights.voices.push("unknown"), /voices/i);
  invalid(d => pilot(d).rights.weights.push("unknown"), /weights/i);
  invalid(d => pilot(d).rights.streamSafe = true, /rights/i);
  invalid(d => pilot(d).rights.consumerRelease = true, /rights/i);
  invalid(d => d.tracks.find(t => t.status === "draft").media = pilot(d).media, /draft/i);
  invalid(d => d.tracks.find(t => t.status === "draft").rights.publicLicense = "MIT", /rights/i);
  invalid(d => pilot(d).media.tools.model = "unverified", /audio proof/i);
  invalid(d => pilot(d).language = "sung", /instrumental/i);
});
test("R-491: paths, hashes, duration, bytes and decoded memory are bounded", () => {
  invalid(d => pilot(d).media.path = "https://example.test/b2.mp3", /path/i);
  invalid(d => pilot(d).media.path = "tests/fixtures/kanda-radio/../other.mp3", /path/i);
  invalid(d => pilot(d).media.sourcePath = "/etc/passwd", /path/i);
  invalid(d => pilot(d).media.sha256 = "bad", /digest/i);
  invalid(d => pilot(d).media.bytes = 2_000_000, /bounds/i);
  invalid(d => pilot(d).media.encodedDuration = 60, /bounds/i);
  invalid(d => pilot(d).media.sampleRate = 96000, /bounds/i);
  invalid(d => pilot(d).media.pcmFrames = 2_000_000, /bounds/i);
  invalid(d => pilot(d).media.decodedBytes = 1, /bounds/i);
  invalid(d => pilot(d).media.encodedPacketCount++, /bounds/i);
  invalid(d => pilot(d).media.trimmedSamples++, /bounds/i);
  invalid(d => pilot(d).media.encodedDuration += .005, /bounds/i);
  invalid(d => pilot(d).media.clippedSamples = 1, /audio proof/i);
});
test("R-491: actual fixture source and asset bytes match, and one-byte corruption is refused", t => {
  const checked = verifyRadioFixture(original, root);
  assert.equal(checked.bytes, 1031689);
  assert.equal(checked.sourceSha256, pilot(original).media.sourceSha256);
  assert.equal(checked.sha256, pilot(original).media.sha256);
  const tmp = mkdtempSync(join(tmpdir(), "kanda-radio-tamper-"));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const { path, sourcePath } = pilot(original).media;
  mkdirSync(dirname(join(tmp, path)), { recursive: true });
  mkdirSync(dirname(join(tmp, sourcePath)), { recursive: true });
  copyFileSync(join(root, sourcePath), join(tmp, sourcePath));
  const bytes = readFileSync(join(root, path));
  bytes[123] ^= 1;
  writeFileSync(join(tmp, path), bytes);
  assert.throws(() => verifyRadioFixture(original, tmp), /digest/i);
});

const probeAvailable = spawnSync("ffprobe", ["-version"], { stdio: "ignore" }).status === 0;
test("R-491: actual forced MP3 rejects a hash-matched non-MP3 local descriptor", { skip: !probeAvailable }, t => {
  const tmp = mkdtempSync(join(tmpdir(), "kanda-radio-descriptor-"));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const doc = fresh();
  const { media } = pilot(doc);
  const path = join(tmp, media.path);
  mkdirSync(dirname(path), { recursive: true });
  mkdirSync(dirname(join(tmp, media.sourcePath)), { recursive: true });
  copyFileSync(join(root, media.sourcePath), join(tmp, media.sourcePath));
  // The descriptor names only a copied original local fixture; no remote target.
  // An autodetected concat demuxer can access that nested file. Force MP3 instead.
  copyFileSync(join(root, media.path), join(dirname(path), "local-segment.mp3"));
  const descriptor = Buffer.from("ffconcat version 1.0\nfile local-segment.mp3\n");
  writeFileSync(path, descriptor);
  media.bytes = descriptor.length;
  media.sha256 = createHash("sha256").update(descriptor).digest("hex");
  assert.equal(verifyRadioFixture(doc, tmp).sha256, media.sha256);
  assert.throws(() => decodeRadioFixture(doc, tmp), /ffprobe could not verify original audio/);
});

test("R-491: actual probe mismatch names the observed field, expected value and tool version", { skip: !probeAvailable }, () => {
  const doc = fresh();
  // Keep source/hash and decoded-frame relation, but lie about one encoded
  // packet. A gapless duration alone cannot conceal the packet mismatch.
  const media = pilot(doc).media;
  media.encodedPacketCount--;
  media.trimmedSamples -= media.samplesPerPacket;
  media.encodedDuration = media.encodedPacketCount * media.samplesPerPacket / media.sampleRate;
  assert.equal(verifyRadioFixture(doc, root).sha256, pilot(doc).media.sha256);
  assert.throws(() => decodeRadioFixture(doc, root), /actual audio probe mismatch \(ffprobe version[^)]+\): encodedPacketCount.*observed=.*expected=/i);
});

test("R-491: MP3 padded and gapless duration conventions are exact, not a broad tolerance", () => {
  const media = pilot(original).media;
  assert.equal(mp3DurationConvention(media, 32.208980), "encoded-with-padding");
  assert.equal(mp3DurationConvention(media, 32.176190), "decoded-gapless");
  assert.equal(mp3DurationConvention(media, 32.192585), null);
  assert.equal(mp3DurationConvention(media, 32.2089906), null);
  assert.equal(mp3DurationConvention(media, 32.176201), null);
  assert.equal(mp3DurationConvention(media, NaN), null);
});
