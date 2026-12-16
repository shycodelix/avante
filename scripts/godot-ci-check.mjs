#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   godot-ci-check — offline check for a Godot project before headless CI export.

   Ideas from abarichello/godot-ci (MIT, link 70), independently written:
   - every export preset must be named and declare a platform;
   - `project.godot` must name an existing main scene;
   - a headless export command can be planned from each preset.

     node scripts/godot-ci-check.mjs <project-dir>   # JSON report, exit 1 on faults
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PLATFORMS = new Set(["Windows Desktop", "Linux", "macOS", "Web", "Android", "iOS", "Windows UWP"]);

function readText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

/** Parse `[preset.N]` blocks enough to read name, platform and export path. */
export function parseExportPresets(text) {
  const presets = [];
  let current = null;
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    const head = line.match(/^\[preset\.(\d+)\]$/);
    if (head) {
      current = { index: Number(head[1]), name: "", platform: "", exportPath: "" };
      presets.push(current);
      continue;
    }
    if (/^\[.+\]$/.test(line)) {
      current = null;
      continue;
    }
    if (!current) continue;
    const field = line.match(/^([A-Za-z0-9_./]+)\s*=\s*"([^"]*)"$/);
    if (!field) continue;
    if (field[1] === "name") current.name = field[2];
    if (field[1] === "platform") current.platform = field[2];
    if (field[1] === "export_path") current.exportPath = field[2];
  }
  return presets.sort((a, b) => a.index - b.index);
}

/** Read `key="value"` from one `[section]` of project.godot. */
export function parseProjectGodot(text) {
  const out = { configVersion: null, name: "", mainScene: "", features: [] };
  let section = "";
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    const head = line.match(/^\[([^\]]+)\]$/);
    if (head) { section = head[1]; continue; }
    if (line.startsWith("config_version=")) out.configVersion = line.slice("config_version=".length).trim();
    if (section !== "application") continue;
    const field = line.match(/^([A-Za-z0-9_./]+)\s*=\s*(.+)$/);
    if (!field) continue;
    const value = field[2].trim();
    if (field[1] === "config/name") out.name = value.replace(/^"|"$/g, "");
    if (field[1] === "run/main_scene") out.mainScene = value.replace(/^"|"$/g, "");
    if (field[1] === "config/features") {
      out.features = [...value.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    }
  }
  return out;
}

/** Safe output filename for one preset; no path separators from preset names. */
export function exportArtifactName(preset, extension = "") {
  const slug = String(preset.name || "preset").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "preset";
  return `${slug}${extension}`;
}

/** Plan the Godot command arguments for one headless release export. */
export function planHeadlessExport(preset, { outDir = "build", extension = "" } = {}) {
  const artifact = exportArtifactName(preset, extension);
  return {
    preset: preset.name,
    platform: preset.platform,
    artifact,
    output: `${outDir}/${artifact}`,
    args: ["--headless", "--path", ".", "--export-release", preset.name, `${outDir}/${artifact}`],
  };
}

/** Check a Godot project directory for headless CI export readiness. */
export function checkGodotProject({ projectDir } = {}) {
  const errors = [];
  const root = projectDir ? resolve(projectDir) : "";
  if (!root || !existsSync(root) || !statSync(root).isDirectory()) {
    return { ok: false, errors: ["projectDir must be an existing directory"], projectDir, project: null, presets: [], exports: [] };
  }
  const projectText = readText(join(root, "project.godot"));
  if (projectText === null) errors.push("project.godot is missing");
  const project = projectText === null ? null : parseProjectGodot(projectText);
  if (project) {
    if (!project.configVersion) errors.push("project.godot has no config_version");
    if (!project.name) errors.push("project.godot has no application config/name");
    if (!project.mainScene) errors.push("project.godot has no application run/main_scene");
    else if (project.mainScene.startsWith("res://")) {
      const scenePath = join(root, project.mainScene.slice("res://".length));
      if (!existsSync(scenePath)) errors.push(`main scene ${project.mainScene} is missing`);
    } else {
      errors.push("run/main_scene must start with res://");
    }
  }
  const presetsText = readText(join(root, "export_presets.cfg"));
  if (presetsText === null) errors.push("export_presets.cfg is missing");
  const presets = presetsText === null ? [] : parseExportPresets(presetsText);
  if (presetsText !== null && presets.length === 0) errors.push("export_presets.cfg has no [preset.N] block");
  const names = new Set();
  for (const preset of presets) {
    const where = `preset ${preset.index}`;
    if (!preset.name) errors.push(`${where} has no name`);
    else if (names.has(preset.name)) errors.push(`${where} repeats preset name ${preset.name}`);
    else names.add(preset.name);
    if (!preset.platform) errors.push(`${where} has no platform`);
    else if (!PLATFORMS.has(preset.platform)) errors.push(`${where} platform ${JSON.stringify(preset.platform)} is not a known Godot export platform`);
  }
  const exports = presets.filter((preset) => preset.name && preset.platform).map((preset) => planHeadlessExport(preset));
  return { ok: errors.length === 0, errors, projectDir: root, project, presets, exports };
}

function main(argv = process.argv.slice(2)) {
  if (argv.length !== 1) {
    console.error("godot-ci-check — usage: node scripts/godot-ci-check.mjs <project-dir>");
    return 2;
  }
  const report = checkGodotProject({ projectDir: argv[0] });
  console.log(JSON.stringify(report, null, 2));
  return report.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
