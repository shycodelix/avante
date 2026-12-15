#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-artifacts — documents, slides, sheets, dashboards, whiteboards, designs
   and images, kept outside the repo.

     node scripts/ava-artifacts.mjs status
     node scripts/ava-artifacts.mjs list [kind]
     node scripts/ava-artifacts.mjs create doc --title "Brief" --data fixture.json [--phrase "yes" | --yes req-000001]
     node scripts/ava-artifacts.mjs read art-000001 [--revision 1] [--json]
     node scripts/ava-artifacts.mjs read art-000002 --tab Costs --range A1:B4
     node scripts/ava-artifacts.mjs edit art-000001 '{"ops":[{"op":"replace_text","find":"old","replace":"new"}]}' --phrase "yes"
     node scripts/ava-artifacts.mjs add-image art-000001 ./pixel.png --alt "Pixel" --phrase "yes"
     node scripts/ava-artifacts.mjs export art-000001 [--format pdf] --phrase "yes"
     node scripts/ava-artifacts.mjs share art-000001 [--edit] --phrase "yes"
     node scripts/ava-artifacts.mjs delete art-000001 --phrase "yes"
     node scripts/ava-artifacts.mjs images [art-000001]
     node scripts/ava-artifacts.mjs yes req-000001
     node scripts/ava-artifacts.mjs check

   Every write, share and delete needs a recorded yes bound to the exact
   arguments. A read is free. The store is ~/.avante/artifacts (outside the
   repo). No public server is started and nothing is uploaded.
   --------------------------------------------------------------------------- */

import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ARTIFACT_KINDS, ARTIFACT_TOOLS } from "../packages/avante-engine-sdk/src/artifacts.js";
import { parseAppJournal } from "../packages/avante-engine-sdk/src/apps.js";
import { artifactHome, assertArtifactHomeOutsideRepo, createArtifacts } from "./lib/artifact-store.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function flag(args, name) {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return undefined;
  const next = args[at + 1];
  return next && !next.startsWith("--") ? next : true;
}

function freeArgs(args) {
  const takesValue = new Set(["--title", "--data", "--body", "--source", "--format", "--tab", "--block", "--revision", "--yes", "--phrase", "--alt", "--page", "--x", "--y", "--w", "--h", "--range", "--json"]);
  const out = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith("--")) {
      if (takesValue.has(args[i])) i += 1;
      continue;
    }
    out.push(args[i]);
  }
  return out;
}

function readJsonFile(file, label) {
  try {
    const value = JSON.parse(readFileSync(resolve(file), "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not a JSON object");
    return value;
  } catch (error) {
    throw new Error(`${label}: could not read JSON from ${file}: ${String(error.message || error)}`);
  }
}

function createArgs(kind, rest) {
  const args = { kind };
  const title = flag(rest, "title");
  if (typeof title === "string") args.title = title;
  const dataFile = flag(rest, "data");
  if (typeof dataFile === "string") args.data = readJsonFile(dataFile, "create --data");
  const body = flag(rest, "body");
  if (kind === "doc" && typeof body === "string") args.data = { ...(args.data || {}), body };
  const sourceFile = flag(rest, "source");
  if (kind === "dashboard" && typeof sourceFile === "string") {
    const full = resolve(sourceFile);
    let text = readFileSync(full, "utf8");
    let format = extname(full).toLowerCase() === ".json" ? "json" : "csv";
    const fmt = flag(rest, "format");
    if (typeof fmt === "string") format = fmt === "json" ? "json" : "csv";
    const source = format === "json" ? { format: "json", text } : { format: "csv", text };
    args.source = source;
  }
  return args;
}

function printWriteResult(result, { json = false, stdout = console.log, stderr = console.error, rest = [] } = {}) {
  if (json) {
    stdout(JSON.stringify(result, null, 2));
    return result.ok ? 0 : result.error?.code === "needs_yes" ? 3 : 1;
  }
  if (result.ok) {
    const data = result.data || {};
    if (result.tool === "create_artifact" || result.tool === "edit_artifact" || result.tool === "add_image") {
      const id = data.artifact?.id;
      stdout(`${result.tool.replace(/_/g, " ")}: ${id} revision ${data.revision}`);
    } else if (result.tool === "export_artifact") {
      stdout(`exported revision ${data.revision} as ${data.format} (${data.bytes} bytes)`);
      stdout(`file: ${data.url}`);
    } else if (result.tool === "share_artifact") {
      stdout(`share ${data.shareId} (${data.mode}${data.readOnly ? ", read-only" : ", with edit link"})`);
      stdout(`read-only link: ${data.readUrl}`);
      if (data.editUrl) stdout(`edit link: ${data.editUrl}`);
      else stdout("no edit link; share again with --edit and a yes for one");
    } else if (result.tool === "delete_artifact") {
      stdout(`deleted ${data.id} (${data.revisions} revision${data.revisions === 1 ? "" : "s"})`);
    }
    if (data.id && data.artifact?.kind) stdout(`kind: ${data.artifact.kind} · title: ${data.artifact.title}`);
    return 0;
  }
  stderr(result.error?.message || "artifact write failed");
  if (result.confirmation?.id) {
    stderr(`confirmation: ${result.confirmation.id}`);
    if (result.error?.code === "needs_yes") {
      stderr(`record the yes: node scripts/ava-artifacts.mjs yes ${result.confirmation.id}`);
      stderr("or run again with: --phrase \"yes\"");
    }
  }
  void rest;
  return result.error?.code === "needs_yes" ? 3 : 1;
}

async function write(runtime, tool, args, rest, io) {
  const confirmationId = typeof flag(rest, "yes") === "string" ? flag(rest, "yes") : "";
  const phrase = typeof flag(rest, "phrase") === "string" ? flag(rest, "phrase") : "";
  const result = await runtime.run(tool, args, {
    ...(confirmationId ? { confirmationId } : {}),
    ...(phrase ? { yes: phrase } : {}),
  });
  return printWriteResult(result, { ...io, rest });
}

function printRead(result, { stdout = console.log } = {}) {
  if (!result.ok) {
    stdout(result.error?.message || "artifact read failed");
    return 1;
  }
  const data = result.data;
  stdout(`${data.artifact.id} "${data.title}" (${data.kind}) revision ${data.revision}`);
  for (const notice of result.notices || []) stdout(`note: ${notice}`);
  if (data.kind === "doc") stdout(data.data.body);
  else if (data.kind === "slides") {
    data.data.pages.forEach((page, index) => stdout(`page ${index + 1}: ${page.title}\n${page.text}`));
  } else if (data.kind === "sheet") {
    for (const tab of data.view.tabs) {
      stdout(`tab: ${tab.name}`);
      const cells = Object.entries(tab.cells).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
      for (const [cell, value] of cells) stdout(`  ${cell} = ${value}`);
    }
    if (data.view.range) stdout(`range ${data.view.range.range}: ${JSON.stringify(data.view.range.rows)}`);
  } else if (data.kind === "dashboard") {
    for (const block of data.view.blocks) stdout(`${block.id} ${block.title}: ${block.columns.join(", ")} · ${block.rows.length} rows`);
  } else if (data.kind === "whiteboard" || data.kind === "design") {
    for (const element of data.data.elements) stdout(`${element.id} ${element.type} ${element.text || element.src || ""} @ ${element.x},${element.y}`);
  } else {
    for (const image of data.images) stdout(`${image.id} ${image.src} ${image.alt || ""}`);
  }
  return 0;
}

export async function main(argv, { env = process.env, stdout = console.log, stderr = console.error, root = ROOT } = {}) {
  const [verb = "status", ...rest] = argv;
  const json = rest.includes("--json");

  if (verb === "help" || verb === "--help" || verb === "-h") {
    stdout("usage: ava-artifacts status | list [kind] | read <id> [--revision n] [--tab t --range A1:B2] | create <kind> ... | edit <id> '<ops json>' | add-image <id> <file|url> | export <id> [--format f] | share <id> [--edit] | delete <id> | images [id] | yes <id> | check");
    return 0;
  }

  if (verb === "check") {
    const faults = [];
    let home;
    try {
      home = assertArtifactHomeOutsideRepo(artifactHome(env), root);
    } catch (error) {
      stderr(`ava-artifacts: ${error.message}`);
      return 1;
    }
    for (const kind of ARTIFACT_KINDS) {
      const file = join(root, "tests/fixtures/artifacts", `${kind}.json`);
      if (!existsSync(file)) faults.push(`fixture missing: ${file}`);
      else {
        try { JSON.parse(readFileSync(file, "utf8")); } catch { faults.push(`fixture is not JSON: ${file}`); }
      }
    }
    const runtime = createArtifacts({ home, root, env });
    try {
      const journalText = existsSync(join(home, "confirmations.jsonl")) ? readFileSync(join(home, "confirmations.jsonl"), "utf8") : "";
      parseAppJournal(journalText);
    } catch (error) {
      faults.push(`journal: ${error.message}`);
    }
    for (const index of runtime.list().artifacts) {
      const dir = join(home, index.id);
      const latest = join(dir, "revisions", `r${String(index.revision).padStart(6, "0")}.json`);
      if (!existsSync(latest)) faults.push(`${index.id}: latest revision ${index.revision} is missing`);
      if (!existsSync(join(dir, "index.json"))) faults.push(`${index.id}: index.json is missing`);
    }
    if (ARTIFACT_TOOLS.some((tool) => tool.kind === "write" && tool.confirm !== true)) faults.push("a write tool has no confirm flag");
    if (faults.length) {
      for (const fault of faults) stderr(`ava-artifacts: ${fault}`);
      return 1;
    }
    const status = runtime.status();
    stdout(`ava-artifacts: ${status.count} artifact${status.count === 1 ? "" : "s"}, ${ARTIFACT_KINDS.length} kinds, store outside the repo at ${home}`);
    return 0;
  }

  const runtime = createArtifacts({ home: artifactHome(env), root, env });
  const io = { json, stdout, stderr };

  if (verb === "status") {
    const status = runtime.status();
    if (json) {
      stdout(JSON.stringify(status, null, 2));
      return 0;
    }
    stdout(`store: ${status.home}`);
    stdout(`${status.count} artifact${status.count === 1 ? "" : "s"}`);
    for (const kind of ARTIFACT_KINDS) stdout(`  ${kind}: ${status.counts[kind]}`);
    return 0;
  }

  if (verb === "list") {
    const kind = freeArgs(rest)[0] || null;
    if (kind && !ARTIFACT_KINDS.includes(kind)) {
      stderr(`ava-artifacts: unknown kind ${kind}; kinds: ${ARTIFACT_KINDS.join(", ")}`);
      return 2;
    }
    const result = runtime.list(kind);
    if (json) {
      stdout(JSON.stringify(result, null, 2));
      return 0;
    }
    if (!result.artifacts.length) {
      stdout(kind ? `no ${kind} artifacts yet` : "no artifacts yet");
      return 0;
    }
    for (const row of result.artifacts) stdout(`${row.id}  ${row.kind.padEnd(10)} rev ${row.revision}  ${row.size} bytes  ${row.images || 0} image${row.images === 1 ? "" : "s"}  "${row.title}"`);
    return 0;
  }

  if (verb === "read") {
    const id = freeArgs(rest)[0];
    if (!id) {
      stderr("ava-artifacts: read needs an artifact id");
      return 2;
    }
    const args = { id };
    if (typeof flag(rest, "revision") === "string") args.revision = Number(flag(rest, "revision"));
    if (typeof flag(rest, "tab") === "string") args.tab = flag(rest, "tab");
    if (typeof flag(rest, "range") === "string") args.range = flag(rest, "range");
    const result = await runtime.run("read_artifact", args);
    if (json) {
      stdout(JSON.stringify(result, null, 2));
      return result.ok ? 0 : 1;
    }
    return printRead(result, { stdout });
  }

  if (verb === "images") {
    const id = freeArgs(rest)[0] || null;
    const result = await runtime.run("list_images", id ? { id } : {});
    if (json) {
      stdout(JSON.stringify(result, null, 2));
      return 0;
    }
    if (!result.data.images.length) {
      stdout("no images used yet");
      return 0;
    }
    for (const image of result.data.images) stdout(`${image.artifactId}  ${image.id}  ${image.sourceType}  ${image.src}  ${image.alt || ""}`);
    return 0;
  }

  if (verb === "yes") {
    const id = freeArgs(rest)[0];
    if (!id) {
      stderr("ava-artifacts: yes needs a confirmation id");
      return 2;
    }
    const phrase = rest.includes("--as-is") ? "send as is" : typeof flag(rest, "phrase") === "string" ? flag(rest, "phrase") : "yes";
    const out = await runtime.recordYes(id, { phrase, by: "user" });
    if (!out.ok) {
      stderr(`ava-artifacts: ${out.error.message}`);
      return 1;
    }
    stdout(`yes recorded for ${out.confirmation.id} (${out.confirmation.tool})`);
    return 0;
  }

  if (verb === "create") {
    const kind = freeArgs(rest)[0];
    if (!kind) {
      stderr(`ava-artifacts: create needs a kind (${ARTIFACT_KINDS.join(", ")})`);
      return 2;
    }
    let args;
    try { args = createArgs(kind, rest); } catch (error) { stderr(`ava-artifacts: ${error.message}`); return 2; }
    return write(runtime, "create_artifact", args, rest, io);
  }

  if (verb === "edit") {
    const id = freeArgs(rest)[0];
    const raw = freeArgs(rest)[1];
    if (!id || !raw) {
      stderr("ava-artifacts: edit needs <id> and one JSON object with ops (or {\"ops\":[...]})");
      return 2;
    }
    let ops;
    try {
      const parsed = JSON.parse(raw);
      ops = Array.isArray(parsed) ? parsed : parsed.ops;
    } catch {
      stderr("ava-artifacts: edit ops must be valid JSON");
      return 2;
    }
    const args = { id, ops };
    if (typeof flag(rest, "title") === "string") args.title = flag(rest, "title");
    return write(runtime, "edit_artifact", args, rest, io);
  }

  if (verb === "add-image" || verb === "image") {
    const parts = freeArgs(rest);
    const id = verb === "image" && parts[0] === "add" ? parts[1] : parts[0];
    const source = verb === "image" && parts[0] === "add" ? parts[2] : parts[1];
    if (!id || !source) {
      stderr("ava-artifacts: add-image needs <id> and a local file path or an http(s) URL");
      return 2;
    }
    const args = { id, source };
    if (typeof flag(rest, "alt") === "string") args.alt = flag(rest, "alt");
    for (const field of ["page", "x", "y", "w", "h"]) {
      if (typeof flag(rest, field) === "string") args[field] = Number(flag(rest, field));
    }
    return write(runtime, "add_image", args, rest, io);
  }

  if (verb === "export") {
    const id = freeArgs(rest)[0];
    if (!id) {
      stderr("ava-artifacts: export needs an artifact id");
      return 2;
    }
    const args = { id };
    if (typeof flag(rest, "format") === "string") args.format = flag(rest, "format");
    if (typeof flag(rest, "tab") === "string") args.tab = flag(rest, "tab");
    if (typeof flag(rest, "block") === "string") args.block = flag(rest, "block");
    return write(runtime, "export_artifact", args, rest, io);
  }

  if (verb === "share") {
    const id = freeArgs(rest)[0];
    if (!id) {
      stderr("ava-artifacts: share needs an artifact id");
      return 2;
    }
    const args = { id, mode: rest.includes("--edit") ? "edit" : "read" };
    return write(runtime, "share_artifact", args, rest, io);
  }

  if (verb === "delete") {
    const id = freeArgs(rest)[0];
    if (!id) {
      stderr("ava-artifacts: delete needs an artifact id");
      return 2;
    }
    return write(runtime, "delete_artifact", { id }, rest, io);
  }

  stderr(`ava-artifacts: unknown command ${verb}; try: status, list, read, create, edit, add-image, export, share, delete, images, yes, check`);
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code)).catch((error) => {
    console.error(`ava-artifacts: ${String(error?.message || error)}`);
    process.exit(1);
  });
}

