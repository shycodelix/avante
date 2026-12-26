#!/usr/bin/env node
/* R-507 (pass 77): whole MIT is-path-inside 4.0.0 backs Full Access path
   containment. A sibling whose name starts with the project root is outside. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { classifyDestructive, pathOutsideProject } from "../packages/avante-engine-sdk/src/full-access.js";
import { isPathInside } from "../packages/avante-engine-sdk/src/is-path-inside.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-507 absorb: is-path-inside is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "is-path-inside");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/sindresorhus/is-path-inside");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "6dd8543476cd100488a3cd83887970a8a03504e7");
  assert.equal(entry.version, "4.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "license");
  assert.equal(entry.licenseSha256, "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3");
  assert.equal(entry.folder, "vendor/is-path-inside");
  assert.equal(entry.count, 15);
  assert.equal(entry.bytes, 11028);
  assert.equal(Object.keys(entry.files).length, 15);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "is-path-inside", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "is-path-inside", "license"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /MIT License/);
  assert.match(licenceBytes.toString("utf8"), /Sindre Sorhus/);
  const pkg = JSON.parse(read("vendor", "is-path-inside", "package.json"));
  assert.equal(pkg.name, "is-path-inside");
  assert.equal(pkg.version, "4.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.dependencies, undefined);
  const provenance = read("vendor", "is-path-inside", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /6dd8543476cd100488a3cd83887970a8a03504e7/);
  assert.match(provenance, /5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "is-path-inside");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/is-path-inside/"]);
});

test("R-507 property: sibling prefixes are outside the project, not inside", () => {
  const project = "/home/shy/proj";
  for (const target of ["../proj-evil/x", "../proj2/x", "../proj-evil", "../proj2", "../proj/../proj-evil/x"]) {
    assert.equal(pathOutsideProject(target, project), true, `${target} must be outside`);
  }
  for (const target of ["../proj-evil/x", "../proj2/x"]) {
    const destructive = classifyDestructive(`cp a ${target}`, { projectRoot: project });
    assert.equal(destructive.destructive, true, `${target} overwrite must be destructive`);
    assert.equal(destructive.kind, "overwrite", target);
    assert.equal(destructive.target, target);
  }
  const redirect = classifyDestructive("echo hacked > ../proj-evil/file", { projectRoot: project });
  assert.equal(redirect.destructive, true);
  assert.equal(redirect.kind, "overwrite");

  assert.equal(pathOutsideProject("src/file.js", project), false);
  assert.equal(pathOutsideProject("../proj/src/file.js", project), false);
  assert.equal(pathOutsideProject("../proj", project), false);
  assert.equal(pathOutsideProject("src/../src/file.js", project), false);
  assert.equal(pathOutsideProject("/home/shy/proj/src/file.js", project), false);
  assert.equal(pathOutsideProject("/home/shy/proj", project), false);
  assert.equal(pathOutsideProject("/home/shy/proj-evil/file", project), true);
  assert.equal(pathOutsideProject("/home/shy/proj/../proj-evil/file", project), true);
  assert.equal(pathOutsideProject("../../etc/passwd", project), true);
  assert.equal(classifyDestructive("echo ok > out.txt", { projectRoot: project }).destructive, false);
  assert.equal(classifyDestructive("cp a /outside/file", { projectRoot: project }).destructive, true);
});

test("R-507 property: Windows drive siblings respect the path boundary and drive case", () => {
  const project = "C:\\Work\\App";
  for (const target of ["C:/Work/App-evil/file", "C:\\Work\\App2\\file", "c:/work/app/../app-evil/file", "D:/Work/App/file"]) {
    assert.equal(pathOutsideProject(target, project), true, `${target} must be outside`);
  }
  assert.equal(classifyDestructive("cp a C:/Work/App-evil/file", { projectRoot: project }).destructive, true);
  for (const target of ["C:/Work/App/file", "c:\\work\\app\\src\\x.js", "C:\\Work\\App", "C:/Work/App/../App/file"]) {
    assert.equal(pathOutsideProject(target, project), false, `${target} must be inside`);
  }
  assert.equal(pathOutsideProject("C:/Work/App/file", ""), true, "a drive path is outside when no root is set");
});

test("R-507 property: generated relative and absolute paths match a boundary reference", () => {
  let seed = 0x507c0de;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const referenceOutside = (target, project) => {
    const full = posix.resolve(project, target);
    const base = posix.resolve(project);
    return full !== base && !full.startsWith(`${base}/`);
  };
  const roots = ["/home/shy/proj", "/work/app", "/a/b/c"];
  const names = ["proj", "app", "c", "proj-evil", "app2", "proj_backup", "other"];
  for (let round = 0; round < 120; round += 1) {
    const project = roots[Math.floor(random() * roots.length)];
    const suffix = names[Math.floor(random() * names.length)];
    const depth = Math.floor(random() * 3) + 1;
    const target = `${"../".repeat(depth)}${suffix}/file${round}.txt`;
    const expected = referenceOutside(target, project);
    assert.equal(pathOutsideProject(target, project), expected, `round ${round}: ${target} from ${project}`);
    assert.equal(isPathInside(posix.resolve(project, target), posix.resolve(project)), !expected && posix.resolve(project, target) !== posix.resolve(project), `vendor round ${round}`);
    const destructive = classifyDestructive(`cp a ${target}`, { projectRoot: project });
    assert.equal(destructive.destructive, expected, `destructive round ${round}: ${target} from ${project}`);
  }
});
