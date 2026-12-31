#!/usr/bin/env node
/* R-775: whole MIT taylorhakes/fecha 4.2.1 vendor tree,
   separate browser-safe ESM adapter, call-site evaluation, seeded invariants and embedded mirror. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";


import { readRegistry, verifyRepo } from "./vendor-agents.mjs";
import { build, verify } from "./build-embedded.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const exists = (rel) => existsSync(join(ROOT, rel));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const adapter = await import(pathToFileURL(join(ROOT, "packages/avante-engine-sdk/src/fecha.js")).href);
const raw = (await import(pathToFileURL(join(ROOT, "vendor/fecha/lib/fecha.umd.js")).href)).default;
const { fecha } = adapter;

const PIN = "b0f5695f4ec48d79e381c056fc6f4dda29025b43";
const LICENSE_SHA = "382372d4059c129f65cc19770c463bf3820701e2ff3f8b88666d806cdc803b1c";
const PUBLISHED = {
  "CHANGELOG.md": "1e94ce32152d5e130eaa9339255f3850c6e3c266d26f23c0cb6ae8c6f6f7fabc",
  "LICENSE": "382372d4059c129f65cc19770c463bf3820701e2ff3f8b88666d806cdc803b1c",
  "README.md": "1f4b64541ad3d552756d10ea333c28b2be24ffae019aecc36ae19a357bfebb59",
  "dist/fecha.min.js": "adc2d1f7d63fc6d07038327e8d6411190a42c86d7e57561a9a61261bf972c7d5",
  "dist/fecha.min.js.map": "77afdbea4f7c924b775517493d8d1884848acdb550314bd45af10e8cc105bd3f",
  "lib/fecha.d.ts": "d984dd13e1583f73c4e6bdeb06a0e67121c98d0bacfd8a01695a1d9096f1d5b8",
  "lib/fecha.js": "d87bbbf573a96e9625ed118352fecf4e5fcb01a8727fa7ca6207e6cc2a3ac4fd",
  "lib/fecha.js.map": "1b6e1eb0eff61c04e765b745768cae2ff0212b032de3e81a01e138a8e0849921",
  "lib/fecha.umd.js": "1f7883141d729927d7f6dd523be49c339521fabdcaaa2507abe7d84b970f846d",
  "lib/fecha.umd.js.map": "95eafec81f01817bf78be22043f07c42077e137a2d2bd6f118fcb0278e2d06a1",
  "package.json": "1cfc8fbc91e43820b2cf2832d9a74897437f491d84087acda077eed319d65901",
  "src/fecha.ts": "ac7cbf159803d7a4b36c0e9adc4f576c709341a155bfe7345048c9cc6fa2f60b"
};

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function walkJs(dir, out = []) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) walkJs(rel, out);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) out.push(rel);
  }
  return out;
}

test("R-775 vendor pin: whole repo, licence, registry, notices and published hashes", () => {
  assert.equal(exists("vendor/fecha/LICENSE"), true);
  assert.equal(sha256(read("vendor/fecha/LICENSE")), LICENSE_SHA);
  assert.match(read("vendor/fecha/LICENSE"), /MIT License/i);
  const entry = readRegistry().repos.find((repo) => repo.name === "fecha");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.repo, "https://github.com/taylorhakes/fecha");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.branch, "master");
  assert.equal(entry.version, "4.2.1");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, LICENSE_SHA);
  assert.equal(entry.files[entry.licenseFile], LICENSE_SHA);
  assert.equal(entry.count, 27);
  assert.equal(entry.bytes, 372657);
  for (const expected of [...Object.keys(PUBLISHED), "AVANTE-PROVENANCE.md"]) {
    assert.equal(typeof entry.files[expected], "string", expected);
  }
  assert.equal(exists("vendor/fecha/.git"), false);
  assert.deepEqual(verifyRepo({ entry }), []);
  assert.deepEqual(verifyRepo({ entry: { ...entry, files: { ...entry.files, "lib/fecha.umd.js": "0".repeat(64) } } }), [
    "vendor/fecha/lib/fecha.umd.js changed after it was vendored",
  ]);
  for (const rel of Object.keys(PUBLISHED)) assert.equal(entry.files[rel], PUBLISHED[rel], rel + " matches published hash");
  const licences = JSON.parse(read("licenses.json"));
  const licence = licences.entries.find((item) => item.id === "fecha");
  assert.ok(licence);
  assert.equal(licence.name, "fecha 4.2.1");
  assert.equal(licence.licence, "MIT");
  assert.equal(licence.licenceUrl, "https://github.com/taylorhakes/fecha/blob/b0f5695f4ec48d79e381c056fc6f4dda29025b43/LICENSE");
  assert.deepEqual(licence.paths, ["vendor/fecha/"]);
  assert.match(read("THIRD_PARTY_NOTICES.md"), /fecha 4\.2\.1/);
  assert.equal(adapter.FECHA_PROVENANCE.version, "4.2.1");
  assert.equal(adapter.FECHA_PROVENANCE.commit, PIN);
  assert.equal(adapter.FECHA_PROVENANCE.licence, "MIT");
  assert.deepEqual(adapter.FECHA_PROVENANCE.nested, {});
  assert.equal(adapter.default, fecha);
  assert.equal(fecha, raw);
});

test("R-775 upstream pin: MIT licence, zero deps/peers/optional, no install or prepare hook", () => {
  const upstream = JSON.parse(read("vendor/fecha/package.json"));
  assert.equal(upstream.name, "fecha");
  assert.equal(upstream.version, "4.2.1");
  assert.equal(typeof upstream.license === "string" ? upstream.license : upstream.license?.type, "MIT");
  assert.deepEqual(upstream.dependencies || {}, {});
  assert.deepEqual(upstream.peerDependencies || {}, {});
  assert.deepEqual(upstream.optionalDependencies || {}, {});
  assert.equal(upstream.bundledDependencies, undefined);
  for (const hook of ["preinstall", "install", "postinstall", "prepare", "prepack", "prepublish", "prepublishOnly"]) assert.equal(upstream.scripts?.[hook], undefined, hook);
  assert.deepEqual(Object.keys(upstream.scripts || {}).sort(), ["build","format","test","test-only"]);
});

test("R-775 adapter: fixed masks, tokens, parsing, invalid dates, duplicate and invalid parsing, and errors", async () => {
  await (function fixedFecha() {
    const date = new Date(2020, 0, 2, 3, 4, 5, 6);
    assert.equal(fecha.format(date, "YYYY-MM-DD HH:mm:ss.SSS"), "2020-01-02 03:04:05.006");
    assert.equal(fecha.format(new Date(2020, 10, 5, 15, 7, 9, 0), "ddd MMM D YY hh:mm A"), "Thu Nov 5 20 03:07 PM");
    assert.equal(fecha.format(new Date(2020, 10, 5, 15, 7, 9, 0), "dddd, MMMM Do YYYY, h:mm:ss a"), "Thursday, November 5th 2020, 3:07:09 pm");
    assert.equal(fecha.format(new Date(2020, 0, 2, 3, 4, 5, 6), "YY M D H m s"), "20 1 2 3 4 5");
    assert.equal(fecha.format(new Date(2021, 5, 15, 0, 0, 0, 0), "YYYY/MM/DD hh:mm A"), "2021/06/15 12:00 AM");
    assert.equal(fecha.format(new Date(2021, 5, 15, 12, 0, 0, 0), "h A a"), "12 PM pm");
    assert.equal(fecha.parse("2020-01-02 03:04:05.006", "YYYY-MM-DD HH:mm:ss.SSS").getTime(), date.getTime());
    assert.equal(fecha.parse("2020-11-05", "YYYY-MM-DD").getTime(), new Date(2020, 10, 5).getTime());
    assert.equal(fecha.parse("2020-11-05 15:07", "YYYY-MM-DD HH:mm").getTime(), new Date(2020, 10, 5, 15, 7).getTime());
    assert.equal(fecha.parse("not-a-date", "YYYY-MM-DD"), null);
    assert.equal(fecha.parse("2020-02-31", "YYYY-MM-DD"), null);
    assert.throws(() => fecha.format(new Date(NaN), "YYYY-MM-DD"), /Invalid Date pass to format/);
    assert.throws(() => fecha.format("2020-01-02", "YYYY"), /Invalid Date pass to format/);
  })();
});

test("R-775 property: 400 seeded dates and masks match raw vendor and explicit formatting and parsing models", async () => {
  await (function propertyFecha() {
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    function pad(value, length) {
      let text = String(value);
      while (text.length < length) text = "0" + text;
      return text;
    }
    function modelFormat(date, tokens, separators) {
      const year = date.getFullYear();
      const month = date.getMonth();
      const day = date.getDate();
      const hour = date.getHours();
      const minute = date.getMinutes();
      const second = date.getSeconds();
      const millisecond = date.getMilliseconds();
      const values = {
        YYYY: pad(year, 4), YY: pad(year, 4).slice(2), MM: pad(month + 1, 2), M: String(month + 1),
        DD: pad(day, 2), D: String(day), ddd: dayNames[date.getDay()].slice(0, 3), MMM: monthNames[month].slice(0, 3),
        HH: pad(hour, 2), H: String(hour), hh: pad(hour % 12 || 12, 2), h: String(hour % 12 || 12),
        mm: pad(minute, 2), m: String(minute), ss: pad(second, 2), s: String(second), SSS: pad(millisecond, 3),
        A: hour < 12 ? "AM" : "PM", a: hour < 12 ? "am" : "pm"
      };
      let text = values[tokens[0]];
      for (let i = 1; i < tokens.length; i += 1) text += separators[i - 1] + values[tokens[i]];
      return text;
    }
    function modelParseA(text) {
      const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(text);
      if (!match) return null;
      return new Date(+match[1], +match[2] - 1, +match[3], +match[4], +match[5], +match[6], +match[7]).getTime();
    }
    function modelParseB(text) {
      const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
      if (!match) return null;
      return new Date(+match[3], +match[1] - 1, +match[2]).getTime();
    }
    const random = seeded(775);
    const tokensPool = ["YYYY", "YY", "MM", "M", "DD", "D", "ddd", "MMM", "HH", "H", "hh", "h", "mm", "m", "ss", "s", "SSS", "A", "a"];
    const separatorPool = ["-", ":", " ", "/"];
    for (let i = 0; i < 400; i += 1) {
      const year = 1970 + Math.floor(random() * 130);
      const month = Math.floor(random() * 12);
      const day = 1 + Math.floor(random() * 28);
      const hour = Math.floor(random() * 24);
      const minute = Math.floor(random() * 60);
      const second = Math.floor(random() * 60);
      const millisecond = Math.floor(random() * 1000);
      const date = new Date(year, month, day, hour, minute, second, millisecond);
      const tokens = [];
      for (let j = 0; j < 4; j += 1) tokens.push(tokensPool[Math.floor(random() * tokensPool.length)]);
      const separators = [];
      for (let j = 0; j < 3; j += 1) separators.push(separatorPool[Math.floor(random() * separatorPool.length)]);
      const mask = tokens.map((token, index) => index === 0 ? token : separators[index - 1] + token).join("");
      const rawFormatted = raw.format(date, mask);
      const actualFormatted = fecha.format(date, mask);
      const expectedFormatted = modelFormat(date, tokens, separators);
      assert.equal(actualFormatted, rawFormatted, "raw format parity " + i);
      assert.equal(actualFormatted, expectedFormatted, "format model " + i);
      let parseMask, parseText, expectedTime;
      if (i % 2 === 0) {
        const strings = ["YYYY", "MM", "DD", "HH", "mm", "ss", "SSS"];
        const sep = ["-", "-", " ", ":", ":", "."];
        parseMask = "YYYY-MM-DD HH:mm:ss.SSS";
        parseText = modelFormat(date, strings, sep);
        expectedTime = modelParseA(parseText);
      } else {
        const strings = ["MM", "DD", "YYYY"];
        const sep = ["/", "/"];
        parseMask = "MM/DD/YYYY";
        parseText = modelFormat(date, strings, sep);
        expectedTime = modelParseB(parseText);
      }
      const rawParsed = raw.parse(parseText, parseMask);
      const actualParsed = fecha.parse(parseText, parseMask);
      assert.ok(actualParsed instanceof Date, "adapter parse date " + i);
      assert.ok(rawParsed instanceof Date, "raw parse date " + i);
      assert.equal(actualParsed.getTime(), rawParsed.getTime(), "raw parse parity " + i);
      assert.equal(actualParsed.getTime(), expectedTime, "parse model " + i);

    }
  })();
});

test("R-775 call-site wiring: reminders.js imports the fecha adapter for Manila stamps", () => {
  const source = read("packages/avante-engine-sdk/src/reminders.js");
  assert.match(source, /import fecha from "\.\/fecha\.js";/);
  assert.match(source, /fecha\.format\(/);
  assert.doesNotMatch(source, /import \{ padStart \} from "\.\/pad-start\.js";/);
  const sourceFiles = [...walkJs("scripts"), ...walkJs("packages/avante-engine-sdk/src")];
  let refs = 0;
  for (const rel of sourceFiles) {
    if (rel === "packages/avante-engine-sdk/src/fecha.js" || rel.startsWith("scripts/test-")) continue;
    if (/vendor\/fecha|src\/fecha\.js|["']\.\/fecha\.js["']/.test(read(rel))) refs += 1;
  }
  assert.equal(refs, 2, "two production JavaScript files import the adapter");
  const nightRunner = read("packages/avante-engine-sdk/src/night-runner.js");
  assert.match(nightRunner, /import fecha from "\.\/fecha\.js";/);
  assert.match(nightRunner, /fecha\.format\(/);
  assert.doesNotMatch(nightRunner, /padStart\(2, "0"\)/);
  assert.match(read("docs/absorb-fecha.md"), /2 existing production call sites were changed/);
  assert.match(read("docs/absorb-fecha.md"), /nothing can\s+be safely halved/);
});

test("R-775 browser-safe ESM boundary: adapter and vendor use no Node API, no browser run claimed", () => {
  const vendor = read("vendor/fecha/lib/fecha.umd.js");
  assert.doesNotMatch(vendor, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  const adapterText = read("packages/avante-engine-sdk/src/fecha.js");
  assert.equal(adapterText.trimEnd().split("\n").length, 18);
  assert.ok(adapterText.includes("vendor/fecha/lib/fecha.umd.js"));
  assert.doesNotMatch(adapterText, /(?:from\s+["']node:|require\s*\(|process\.|(?<![A-Za-z])Buffer\b|__dirname|__filename)/);
  assert.match(read("docs/absorb-fecha.md"), /browser-safe\s+ESM\s+adapter/);
  assert.match(read("docs/absorb-fecha.md"), /No browser\s+run was made/);
});

test("R-775 embedded mirror: adapter and vendor date formatting and parsing outside the repository under Node", async () => {
  const out = mkdtempSync(join(tmpdir(), "avante-fecha-embedded-"));
  try {
    const manifest = build({ out, revision: "r775-test" });
    assert.deepEqual(verify(out), []);
    for (const rel of [
      "src/fecha.js",
      "vendor/fecha/lib/fecha.umd.js",
      "vendor/fecha/package.json",
      "vendor/fecha/LICENSE",
      "vendor/fecha/AVANTE-PROVENANCE.md"
    ]) {
      assert.ok(existsSync(join(out, rel)), rel + " is in the embedded mirror");
      assert.ok(manifest.files[rel], rel + " is in the embedded manifest");
    }
    const before = process.cwd();
    process.chdir(tmpdir());
    try {
      const embedded = await import(pathToFileURL(join(out, "src/fecha.js")).href);
      await (function embeddedFecha(embedded) {
    assert.equal(embedded.fecha.format(new Date(2020, 0, 2, 3, 4, 5, 6), "YYYY-MM-DD HH:mm:ss.SSS"), "2020-01-02 03:04:05.006");
    assert.equal(embedded.fecha.parse("2020-11-05", "YYYY-MM-DD").getTime(), new Date(2020, 10, 5).getTime());
    assert.equal(embedded.fecha.parse("not-a-date", "YYYY-MM-DD"), null);
    assert.equal(embedded.default, embedded.fecha);
    assert.equal(embedded.FECHA_PROVENANCE.version, "4.2.1");
  })(embedded);
    } finally {
      process.chdir(before);
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
