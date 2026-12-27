/* R-544 (pass 71): the vendored MIT xml-escape part backs Seoul district SVG escaping. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import xmlEscape from "../vendor/xml-escape/index.js";
import { escapeXml } from "../packages/avante-engine-sdk/src/xml-escape.js";
import { buildSeoulDistrict, renderSeoulDistrictSvg } from "../packages/avante-engine/src/seoul-district.js";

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

const oldEscapeXml = (value) =>
  String(value).replace(/[<>&"']/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;" }[char]));

const alphabet = ["<", ">", "&", "\"", "'", "a", "Z", "0", " ", "\n", "\t", "é", "한", "😀", "/", "="];

test("R-544 absorb: xml-escape is whole at the pinned MIT commit and licence", () => {
  const entry = registry.repos.find((repo) => repo.name === "xml-escape");
  assert.ok(entry, "registry has xml-escape");
  assert.equal(entry.repo, "https://github.com/miketheprogrammer/xml-escape");
  assert.equal(entry.branch, "master");
  assert.equal(entry.commit, "95f9b26b5146f6ef7f81b0cfe72392302ea65428");
  assert.equal(entry.version, "1.1.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.licenseSha256, "7768598d48a074aab4a48fe3c551e54d8804e1f9aa53e5b036e013285b055816");
  assert.equal(entry.folder, "vendor/xml-escape");
  assert.equal(entry.count, 7);
  assert.equal(entry.bytes, 4794);
  assert.ok(existsSync(join(root, "vendor", "xml-escape", "index.js")));
  assert.ok(existsSync(join(root, "vendor", "xml-escape", "AVANTE-PROVENANCE.md")));
  assert.ok(!existsSync(join(root, "vendor", "xml-escape", ".git")), "no git metadata is vendored");
  const licenceBytes = readFileSync(join(root, "vendor", "xml-escape", "LICENSE"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  const pkg = JSON.parse(read("vendor", "xml-escape", "package.json"));
  assert.equal(pkg.name, "xml-escape");
  assert.equal(pkg.version, "1.1.0");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.equal(pkg.scripts.install, undefined);
  assert.equal(pkg.scripts.postinstall, undefined);
  const provenance = read("vendor", "xml-escape", "AVANTE-PROVENANCE.md");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
  assert.equal(Object.keys(entry.files).length, entry.count);
  for (const [file, digest] of Object.entries(entry.files)) {
    assert.equal(sha256(readFileSync(join(root, "vendor", "xml-escape", file))), digest, `${file} hash`);
  }
  assert.ok(licences.entries.some((item) => item.id === "xml-escape" && item.licence === "MIT" && item.paths.includes("vendor/xml-escape/")));
  assert.ok(read("THIRD_PARTY_NOTICES.md").includes("xml-escape 1.1.0"));
  assert.ok(read("docs", "absorb-xml-escape.md").includes("vendor/xml-escape"));
});

test("R-544 property: adapter equals the old XML escaper on 600 seeded strings", () => {
  const rng = seeded(544);
  for (let i = 0; i < 600; i += 1) {
    const length = Math.floor(rng() * 24);
    let value = "";
    for (let j = 0; j < length; j += 1) value += alphabet[Math.floor(rng() * alphabet.length)];
    assert.equal(escapeXml(value), oldEscapeXml(value), `sample ${i}: ${JSON.stringify(value)}`);
  }
  for (const value of ["", "<", ">", "&", "\"", "'", "<>&\"'", "plain", null, undefined, 0, false]) {
    assert.equal(escapeXml(value), oldEscapeXml(value), `edge ${String(value)}`);
  }
  assert.equal(xmlEscape.map["<"], "&lt;");
  assert.equal(xmlEscape.map[">"], "&gt;");
  assert.equal(xmlEscape.map["&"], "&amp;");
  assert.equal(xmlEscape.map["\""], "&quot;");
  assert.equal(xmlEscape.map["'"], "&apos;");
});

test("R-544 call site: seoul-district imports the adapter and has no hand-written escaper", () => {
  const source = read("packages", "avante-engine", "src", "seoul-district.js");
  const adapter = read("packages", "avante-engine-sdk", "src", "xml-escape.js");
  assert.match(source, /import \{ escapeXml \} from "\.\.\/\.\.\/avante-engine-sdk\/src\/xml-escape\.js";/);
  assert.doesNotMatch(source, /function escapeXml\s*\(/);
  assert.doesNotMatch(source, /&\s*#39;|&apos;.*&quot;/);
  assert.match(adapter, /import xmlEscape from "\.\.\/\.\.\/\.\.\/vendor\/xml-escape\/index\.js";/);

  const plan = buildSeoulDistrict("xml-escape-render");
  const original = renderSeoulDistrictSvg(plan);
  assert.match(original, /^<svg /);
  const special = structuredClone(plan);
  special.districtId = "<Seoul & \"Test\" 'ID'>";
  const changed = renderSeoulDistrictSvg(special);
  assert.ok(changed.includes("&lt;Seoul &amp; &quot;Test&quot; &apos;ID&apos;&gt;"));
  assert.ok(!changed.includes("<Seoul &"));
});
