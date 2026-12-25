/* R-491: validate only the authored offline catalog and one non-runtime fixture.
   This is not a player, licensing oracle, release system or audio downloader. */
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync, lstatSync } from "node:fs";
import { join, relative, isAbsolute, sep } from "node:path";
import { spawnSync } from "node:child_process";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HASH = /^[a-f0-9]{64}$/;
const TYPES = {
  collective: ["permanent"], group: ["fixed"],
  unit: ["permanent", "special", "fan-concept"], duo: ["permanent"],
  solo: ["solo"], project: ["special"],
};
const GENDERS = ["male", "female", "mixed", "unspecified"];
const ROOT_TYPES = ["collective", "group"];
// Named real reference acts are not part of this authored fictional roster.
// This narrow negative check is not an exhaustive name/trademark search.
const REFERENCE_NAMES = new Set(["nct", "superm", "got the beat", "triples", "allday project", "all day project", "bts", "blackpink", "twice", "iu", "bss", "seventeen"]);
const MEDIA_PATH = /^tests\/fixtures\/kanda-radio\/[a-z0-9-]+\.mp3$/;
const SOURCE_PATH = /^scripts\/kanda-radio\/[a-z0-9_-]+\.py$/;
const MAX_BYTES = 1_100_000;
const MAX_DECODED = 13_100_000;
const MAX_SECONDS = 34;
// FFprobe 7 reports padded MPEG duration; 8 reports gapless duration.
// Both report microsecond precision. Ten microseconds is less than one PCM
// sample at either allowed sample rate; no broad duration tolerance.
const DURATION_ROUNDING_SECONDS = .000010;
const TOOL_NAMES = ["python", "numpy", "scipy", "ffmpeg", "lame"];
const check = (ok, message) => {
  if (!ok) throw new Error("kanda-radio: " + message);
};
const text = value => typeof value === "string" && value.trim().length > 0;
const keyName = value => value.normalize("NFKC").trim().toLowerCase();
const year = n => Number.isSafeInteger(n) && n >= 2000 && n <= 2200;
const windowValid = item => year(item.fromYear) && year(item.toYear) && item.fromYear <= item.toYear;
const contains = (a, b) => a.fromYear <= b.fromYear && a.toYear >= b.toYear;
const overlap = (a, b) => a.fromYear <= b.toYear && b.fromYear <= a.toYear;
const genderFits = (artist, person) => artist.gender === "mixed" || artist.gender === "unspecified" || artist.gender === person.gender;
const sameSet = (a, b) => a.length === b.length && a.every(id => b.includes(id));
const onlyKeys = (item, keys) => item && typeof item === "object" && Object.keys(item).every(key => keys.includes(key));

function indexRows(rows, kind, allIds) {
  check(Array.isArray(rows) && rows.length > 0 && rows.length <= 100, kind + " must be a bounded nonempty array");
  const map = new Map();
  for (const row of rows) {
    check(row && typeof row === "object" && typeof row.id === "string" && ID.test(row.id), kind + " invalid ID");
    check(!allIds.has(row.id), kind + " duplicate ID " + row.id);
    allIds.add(row.id);
    map.set(row.id, row);
  }
  return map;
}
function checkFictionalNames(rows, kind) {
  const names = new Set();
  for (const row of rows) {
    check(row.fictional === true && text(row.name), kind + " must be a named fictional concept");
    const name = keyName(row.name);
    check(!REFERENCE_NAMES.has(name), kind + " reference artist is not an original fictional identity");
    check(!names.has(name), kind + " duplicate name " + row.name);
    names.add(name);
  }
}

export function validateRadioCatalog(doc) {
  check(doc?.format === "avante.kanda-radio" && doc.version === 1 && text(doc.station), "invalid catalog format");
  const ids = new Set();
  const artists = indexRows(doc.acts, "artist", ids);
  const members = indexRows(doc.members, "member", ids);
  const lineups = indexRows(doc.lineups, "lineup", ids);
  const releases = indexRows(doc.releases, "release", ids);
  indexRows(doc.tracks, "track", ids);
  checkFictionalNames(doc.acts, "artist");
  checkFictionalNames(doc.members, "member");

  for (const a of artists.values()) {
    check(Object.hasOwn(TYPES, a.type) && TYPES[a.type].includes(a.formation)
      && GENDERS.includes(a.gender) && ["headliner", "supporting", "catalog"].includes(a.tier) && text(a.concept), "invalid artist " + a.id);
    if (["unit", "duo"].includes(a.type)) {
      const parent = artists.get(a.parentId);
      check(parent && ROOT_TYPES.includes(parent.type) && a.gender === parent.gender && a.memberId === undefined, "invalid unit parent " + a.id);
    } else {
      check(a.parentId === undefined, "ambiguous artist parent " + a.id);
      if (a.type === "solo") check(members.has(a.memberId), "unknown solo member " + a.id);
      else check(a.memberId === undefined, "ambiguous member credit " + a.id);
    }
    if (a.annualAlbum !== undefined) check(ROOT_TYPES.includes(a.type) && text(a.annualAlbum), "invalid annual album concept");
  }

  for (const m of members.values()) {
    const home = artists.get(m.homeAct);
    check(home && (ROOT_TYPES.includes(home.type) || (home.type === "solo" && home.memberId === m.id)), "unknown or invalid home act " + m.id);
    check(GENDERS.includes(m.gender) && genderFits(home, m), "ineligible home gender " + m.id);
    check(windowValid(m), "invalid membership window " + m.id);
  }

  const snapshots = new Map();
  for (const l of lineups.values()) {
    const a = artists.get(l.artistId);
    check(a && windowValid(l) && Number.isSafeInteger(l.version) && l.version > 0, "invalid lineup window or artist " + l.id);
    check(Array.isArray(l.memberIds) && l.memberIds.length > 0 && l.memberIds.length <= 32, "invalid lineup members " + l.id);
    check(new Set(l.memberIds).size === l.memberIds.length, "duplicate member in " + l.id);
    const p = l.memberIds.map(id => {
      const member = members.get(id);
      check(member && contains(member, l), "unknown or ineligible member window " + id);
      check(genderFits(a, member), "ineligible lineup gender " + id);
      return member;
    });
    const previous = snapshots.get(a.id) || [];
    check(!previous.some(other => other.version === l.version || overlap(other, l)), "overlap or duplicate lineup version " + l.id);
    snapshots.set(a.id, [...previous, l]);
    if (ROOT_TYPES.includes(a.type)) {
      const full = doc.members.filter(m => m.homeAct === a.id && overlap(m, l)).map(m => m.id);
      check(sameSet(full, l.memberIds), "full roster mismatch in " + l.id);
    } else if (["unit", "duo"].includes(a.type)) {
      check(p.every(m => m.homeAct === a.parentId), "unit member outside home act " + l.id);
      if (a.type === "duo") check(p.length === 2, "duo requires two members");
      else check(p.length >= 2, "unit requires multiple members");
    } else if (a.type === "solo") {
      check(p.length === 1 && p[0].id === a.memberId, "solo credit must match its own member");
    } else {
      check(["male", "female"].includes(a.gender) && p.length >= 2 && new Set(p.map(m => m.homeAct)).size >= 2, "special project needs eligible cross-act members");
    }
  }

  for (const a of artists.values()) check(snapshots.has(a.id), "missing lineup for " + a.id);

  // Non-home credits must refer to a real home membership snapshot, not merely
  // names in the member table. Overlaps across different units remain allowed.
  for (const l of lineups.values()) {
    for (const id of l.memberIds) {
      const m = members.get(id);
      if (m.homeAct === l.artistId) continue;
      check((snapshots.get(m.homeAct) || []).some(home => contains(home, l) && home.memberIds.includes(id)), "missing eligible home lineup for " + id);
    }
  }

  const annual = new Set();
  for (const r of releases.values()) {
    const a = artists.get(r.artistId), l = lineups.get(r.lineupId);
    check(a && l && l.artistId === a.id && year(r.year) && contains(l, { fromYear: r.year, toYear: r.year }), "release credit or window mismatch " + r.id);
    check(text(r.title) && ["single", "ep", "album"].includes(r.format) && ["draft", "fixture"].includes(r.status) && typeof r.annualFullRoster === "boolean", "invalid release " + r.id);
    if (r.annualFullRoster) {
      const key = a.id + ":" + r.year;
      check(ROOT_TYPES.includes(a.type) && a.annualAlbum && r.format === "album" && !annual.has(key), "invalid or duplicate annual full roster album");
      annual.add(key);
    }
    if (r.status === "fixture") check(doc.tracks.filter(t => t.releaseId === r.id).length === 1 && r.format === "single", "fixture release must contain one pilot single");
  }

  let fixtures = 0;
  for (const t of doc.tracks) {
    check(onlyKeys(t, ["id", "title", "releaseId", "artistId", "lineupId", "status", "version", "language", "lyricState", "rights", "media"]), "ambiguous track credit or fields");
    const r = releases.get(t.releaseId);
    check(r && text(t.title), "invalid track release " + t.id);
    check(t.artistId === r.artistId && t.lineupId === r.lineupId && t.status === r.status, "track credit or status mismatch " + t.id);
    const rights = t.rights;
    check(rights && rights.consumerRelease === false && rights.streamSafe === false, "invalid or overstated rights " + t.id);
    if (t.status === "draft") {
      check(onlyKeys(rights, ["state", "consumerRelease", "streamSafe"]), "ambiguous draft rights");
      check(t.media === undefined && t.language === "not-recorded" && t.lyricState === "not-published"
        && t.version === "concept" && rights.state === "held-concept", "draft must not claim audio or publication");
      continue;
    }
    fixtures++;
    check(t.version === "instrumental-demo" && t.language === "instrumental" && t.lyricState === "unsung-not-published", "fixture must be instrumental only");
    check(onlyKeys(rights, ["state", "basis", "distributionScope", "consumerRelease", "streamSafe", "publicLicense", "samples", "weights", "voices", "externalAudio", "nameReview", "auditoryReview"]), "ambiguous fixture rights");
    check(rights.state === "project-authorized-fixture" && text(rights.basis) && rights.distributionScope === "engine-fixture-only"
      && rights.publicLicense === null && rights.nameReview === "preliminary-search-only" && rights.auditoryReview === "unavailable", "missing or overstated fixture rights");
    for (const key of ["samples", "weights", "voices", "externalAudio"]) {
      check(Array.isArray(rights[key]) && rights[key].length === 0, "unverified " + key + " not allowed");
    }
    checkMedia(t.media);
  }
  check(fixtures === 1, "exactly one original instrumental fixture required");
  return doc;
}

function checkMedia(m) {
  check(onlyKeys(m, ["path", "sourcePath", "sha256", "sourceSha256", "wavSha256", "format", "bytes", "encodedDuration", "sampleRate", "channels", "pcmFrames", "decodedBytes", "encodedPacketCount", "samplesPerPacket", "trimmedSamples", "lufs", "truePeakDbtp", "clippedSamples", "sameEnvironmentExports", "tools", "toolLicenses", "playback", "provenanceDoc"]), "ambiguous fixture media");
  check(m && typeof m.path === "string" && MEDIA_PATH.test(m.path) && typeof m.sourcePath === "string" && SOURCE_PATH.test(m.sourcePath), "unsafe fixture or source path");
  check([m.sha256, m.sourceSha256, m.wavSha256].every(h => typeof h === "string" && HASH.test(h)), "missing or invalid source/asset digest");
  check(m.format === "mp3" && Number.isSafeInteger(m.bytes) && m.bytes > 0 && m.bytes <= MAX_BYTES
    && [44100, 48000].includes(m.sampleRate) && m.channels === 2 && Number.isSafeInteger(m.pcmFrames) && m.pcmFrames > 0
    && Number.isFinite(m.encodedDuration) && m.encodedDuration >= 25 && m.encodedDuration <= MAX_SECONDS
    && Number.isSafeInteger(m.encodedPacketCount) && m.encodedPacketCount > 0 && m.encodedPacketCount <= 1500
    && m.samplesPerPacket === 1152 && Number.isSafeInteger(m.trimmedSamples) && m.trimmedSamples >= 0 && m.trimmedSamples <= 2304
    && m.pcmFrames + m.trimmedSamples === m.encodedPacketCount * m.samplesPerPacket
    && m.pcmFrames / m.sampleRate <= MAX_SECONDS
    && Math.abs(m.encodedDuration - m.encodedPacketCount * m.samplesPerPacket / m.sampleRate) <= DURATION_ROUNDING_SECONDS
    && m.decodedBytes === m.pcmFrames * m.channels * 4 && m.decodedBytes <= MAX_DECODED, "fixture media outside decode bounds");
  check(Number.isFinite(m.lufs) && m.lufs >= -16 && m.lufs <= -11 && Number.isFinite(m.truePeakDbtp)
    && m.truePeakDbtp <= -.5 && m.clippedSamples === 0 && Number.isSafeInteger(m.sameEnvironmentExports)
    && m.sameEnvironmentExports >= 2 && m.playback === "fade-between-tracks-not-seamless"
    && onlyKeys(m.tools, TOOL_NAMES) && onlyKeys(m.toolLicenses, TOOL_NAMES)
    && TOOL_NAMES.every(k => text(m.tools?.[k]) && text(m.toolLicenses?.[k]))
    && m.provenanceDoc === "docs/KANDA-RADIO-PILOT.md", "missing or invalid audio proof");
}

// Recognize only the two equivalent, packet-bound observations, never any
// intermediate value or an arbitrary tolerance around the encoded duration.
export function mp3DurationConvention(m, observed) {
  if (!Number.isFinite(observed)) return null;
  const padded = m.encodedPacketCount * m.samplesPerPacket / m.sampleRate;
  const gapless = m.pcmFrames / m.sampleRate;
  if (Math.abs(observed - padded) <= DURATION_ROUNDING_SECONDS) return "encoded-with-padding";
  if (Math.abs(observed - gapless) <= DURATION_ROUNDING_SECONDS) return "decoded-gapless";
  return null;
}

function checkedFile(root, path, digest, max, bytes) {
  const base = realpathSync(root);
  const full = join(base, path);
  const resolved = realpathSync(full), rel = relative(base, resolved);
  check(rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel)
    && !lstatSync(full).isSymbolicLink(), "fixture path escapes its root");
  const stat = statSync(resolved);
  check(stat.isFile() && stat.size > 0 && stat.size <= max && (bytes === undefined || stat.size === bytes), "fixture file size bounds mismatch");
  const sha256 = createHash("sha256").update(readFileSync(resolved)).digest("hex");
  check(sha256 === digest, "fixture content digest mismatch: " + path);
  return { full: resolved, sha256, bytes: stat.size };
}

export function verifyRadioFixture(doc, root) {
  validateRadioCatalog(doc);
  const m = doc.tracks.find(t => t.status === "fixture").media;
  const source = checkedFile(root, m.sourcePath, m.sourceSha256, 64_000);
  const asset = checkedFile(root, m.path, m.sha256, MAX_BYTES, m.bytes);
  return { path: asset.full, sha256: asset.sha256, bytes: asset.bytes, sourceSha256: source.sha256 };
}

function run(binary, args, maxBuffer) {
  const result = spawnSync(binary, args, { maxBuffer, timeout: 30_000 });
  check(!result.error && result.status === 0, binary + " could not verify original audio (installed offline tool required)");
  return result;
}

// Decode every frame of the one already hash-verified, bounded local MP3. No
// arbitrary external URL or unrestricted input can reach the media tools.
// Force MP3 demux, with input protocol restricted to file: even edited hashes
// cannot make a local descriptor auto-select a nested playlist demuxer.
export function decodeRadioFixture(doc, root) {
  const asset = verifyRadioFixture(doc, root);
  const m = doc.tracks.find(t => t.status === "fixture").media;
  const probeVersion = run("ffprobe", ["-version"], 64_000).stdout.toString("utf8").split(/\s+/).slice(0, 3).join(" ");
  const probe = JSON.parse(run("ffprobe", ["-v", "error", "-protocol_whitelist", "file", "-f", "mp3", "-count_packets", "-show_entries", "format=duration,size:stream=codec_name,sample_rate,channels,nb_read_packets", "-of", "json", asset.path], 64_000).stdout.toString("utf8"));
  const s = probe.streams?.[0];
  const observed = { streams: probe.streams?.length, codec: s?.codec_name, sampleRate: Number(s?.sample_rate),
    channels: s?.channels, bytes: Number(probe.format?.size), encodedPacketCount: Number(s?.nb_read_packets),
    reportedDuration: Number(probe.format?.duration) };
  const expected = { streams: 1, codec: m.format, sampleRate: m.sampleRate, channels: m.channels, bytes: m.bytes, encodedPacketCount: m.encodedPacketCount };
  const mismatches = Object.keys(expected).filter(key => observed[key] !== expected[key]);
  const durationConvention = mp3DurationConvention(m, observed.reportedDuration);
  if (!durationConvention) mismatches.push("reportedDuration");
  check(mismatches.length === 0, `actual audio probe mismatch (${probeVersion}): ${mismatches.join(", ")} observed=${JSON.stringify(observed)} expected=${JSON.stringify({ ...expected, paddedDuration: m.encodedDuration, gaplessDuration: m.pcmFrames / m.sampleRate })}`);
  const decoderVersion = run("ffmpeg", ["-version"], 64_000).stdout.toString("utf8").split(/\s+/).slice(0, 3).join(" ");
  const data = run("ffmpeg", ["-nostdin", "-v", "error", "-xerror", "-protocol_whitelist", "file", "-f", "mp3", "-i", asset.path, "-map", "0:a:0", "-f", "f32le", "-acodec", "pcm_f32le", "pipe:1"], MAX_DECODED).stdout;
  check(data.length === m.decodedBytes, "actual decoded frames/bytes mismatch");
  let clipped = 0, peak = 0;
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.abs(data.readFloatLE(i));
    check(Number.isFinite(value), "non-finite decoded sample");
    if (value >= 1) clipped++;
    peak = Math.max(peak, value);
  }
  check(clipped === m.clippedSamples && clipped === 0, "actual decoded clipping");
  const report = run("ffmpeg", ["-nostdin", "-hide_banner", "-protocol_whitelist", "file", "-f", "mp3", "-i", asset.path, "-af", "ebur128=peak=true", "-f", "null", "-"], 1_000_000).stderr.toString("utf8").split("Summary:").pop();
  const lufs = Number(report.match(/I:\s*([-\d.]+) LUFS/)?.[1]), truePeakDbtp = Number(report.match(/Peak:\s*([-\d.]+) dBFS/)?.[1]);
  check(Number.isFinite(lufs) && Number.isFinite(truePeakDbtp) && Math.abs(lufs - m.lufs) <= .3
    && Math.abs(truePeakDbtp - m.truePeakDbtp) <= .3 && truePeakDbtp <= -.5, "actual loudness or true peak mismatch");
  return { ...asset, probeVersion, decoderVersion, encodedDuration: m.encodedDuration, reportedDuration: observed.reportedDuration,
    durationConvention, encodedPacketCount: observed.encodedPacketCount, trimmedSamples: m.trimmedSamples, sampleRate: m.sampleRate, channels: m.channels,
    pcmFrames: data.length / (m.channels * 4), decodedBytes: data.length, clippedSamples: clipped,
    decodedSamplePeak: peak, lufs, truePeakDbtp };
}
