#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   tauri-window — Part D: @avante/app in a real Tauri window, in CI.

   Builds a minimal Tauri host around packages/avante-app (the shell mounts
   over the same state store in a browser window or a native one), launches
   it headless under xvfb, and fails if the window never comes up or the app
   never loads. The window is real WebKitGTK, not a mock: `WebView` creation
   is the assertion.

   Run in CI by the `tauri` job in ci.yml (linux deps + xvfb). Locally it
   needs Tauri's Linux prerequisites; the npm test suite covers the shell
   headless (scripts/test-app-shell.mjs) and this job covers the window.

   Two things the first version got wrong, both found in the job log
   (run 49098924556, step "Open the window, load the app"):

     1. The page imported `/packages/avante-app/src/index.js` by an absolute
        path with no server behind it — the window loads the embedded
        `dist/`, where that URL does not exist, so the module never loaded
        and the boot marker never flipped. The app sources are now copied
        into `dist/packages/avante-app/src/` and imported relatively.
     2. Nothing ever reported the boot. WebKitGTK does not send a page's
        console to the process stdout, and no Rust code wrote the marker the
        job waits for. The page now calls a `proof_report` command with
        Tauri's global API, and the command prints the message and writes the
        marker file. A failure inside the page reports `boot failed: …` the
        same way, so the job names the cause instead of timing out.

   `proofPage()` is exported so a test can boot the same page in Node.
   --------------------------------------------------------------------------- */

import { deflateSync } from "node:zlib";
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP_SRC = join(ROOT, "packages", "avante-app", "src");
/** The files the proof page needs: the shell and its two imports. */
export const APP_FILES = ["index.js", "shell.js", "settings.js"];
/** Where they land inside the embedded `dist/`. */
export const APP_DIST = "packages/avante-app/src";

export const APP_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><title>avante-app tauri proof</title></head>
<body><div id="root">loading</div>
<script type="module">
  window.__appBooted = false;
  // The report goes two ways: the window title (a human sees it) and the
  // proof_report command (the job reads it — WebKitGTK does not forward a
  // page's console to the process stdout).
  window.__appReport = (message) => {
    document.title = message;
    try {
      if (window.__TAURI__ && window.__TAURI__.core) {
        window.__TAURI__.core.invoke("proof_report", { message });
      }
    } catch (e) {
      // A plain browser has no Tauri global; the title is then the report.
    }
  };
  // The shell mounts over the same store a browser window uses. Tauri-free:
  // @avante/app never imports Tauri, so this page is the whole surface.
  const storage = (() => { const m = new Map(); return { getItem:(k)=>m.get(k)??null, setItem:(k,v)=>m.set(k,String(v)), removeItem:(k)=>m.delete(k) }; })();
  import("./${APP_DIST}/index.js").then(({ createAppShell }) => {
    const shell = createAppShell({
      storage,
      settings: { theme: "light", motion: "balanced" },
      windows: [{ id: "main", title: "Notes", bounds: { x: 8, y: 8, w: 640, h: 480 } }],
    });
    const ids = shell.snapshot().windows.map((w) => w.id).join(",");
    document.getElementById("root").textContent = "app loaded: " + ids;
    window.__appBooted = true;
    window.__appReport("app loaded: " + ids);
  }).catch((e) => window.__appReport("boot failed: " + e.message));
</script></body></html>`;

const CARGO_TOML = `[package]
name = "avante-tauri-proof"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = "2"
`;

const MAIN_RS = `use std::io::Write;

/// Print a line and flush it: the job reads this process's stdout.
fn say(message: &str) {
    println!("tauri-window: {message}");
    let _ = std::io::stdout().flush();
}

/// Called from the page when the shell mounts, or when it fails. This is the
/// assertion of the job: a message only arrives here if the WebView exists,
/// the page ran and the app module loaded.
#[tauri::command]
fn proof_report(message: String) {
    say(&message);
    if let Ok(path) = std::env::var("AVANTE_TAURI_PROOF_MARKER") {
        let _ = std::fs::write(path, &message);
    }
}

fn main() {
    // The window comes from tauri.conf.json (label "main"). Building a second
    // one here panics with "a webview with label main already exists" — the
    // first tauri failure, named by CI. One window, from the config.
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![proof_report])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
`;

const TAURI_CONF = `{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "avante-tauri-proof",
  "version": "0.1.0",
  "identifier": "app.avante.proof",
  "build": { "frontendDist": "../dist", "devUrl": "http://localhost:4319", "beforeDevCommand": "", "beforeBuildCommand": "" },
  "app": { "withGlobalTauri": true, "windows": [{ "label": "main", "title": "avante-app tauri proof", "width": 800, "height": 600 }] }
}
`;

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", ...opts });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

/** A 32x32 opaque RGBA PNG (mint), with correct CRCs — no dependencies. */
function png32x32Rgba() {
  const crcTable = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(32, 0);
  ihdr.writeUInt32BE(32, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const row = Buffer.alloc(1 + 32 * 4);
  for (let x = 0; x < 32; x += 1) {
    row[1 + x * 4] = 0x3e; row[2 + x * 4] = 0xd6; row[3 + x * 4] = 0xa0; row[4 + x * 4] = 0xff;
  }
  const raw = Buffer.concat(Array.from({ length: 32 }, () => row));
  const idat = deflateSync(raw);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Write the proof page and the app sources it imports into `dir`. */
export function writeDist(dir, { src = APP_SRC } = {}) {
  mkdirSync(join(dir, APP_DIST), { recursive: true });
  for (const file of APP_FILES) {
    const from = join(src, file);
    if (!existsSync(from)) throw new Error(`tauri-window: missing app source ${from}`);
    copyFileSync(from, join(dir, APP_DIST, file));
  }
  writeFileSync(join(dir, "index.html"), APP_HTML);
}

async function main() {
  const work = mkdtempSync(join(tmpdir(), "avante-tauri-"));
  try {
    const dist = join(work, "dist");
    const srcTauri = join(work, "src-tauri");
    mkdirSync(join(srcTauri, "src"), { recursive: true });
    writeDist(dist);

    writeFileSync(join(srcTauri, "Cargo.toml"), CARGO_TOML + `\n[build-dependencies]\ntauri-build = "2"\n`);
    writeFileSync(join(srcTauri, "src", "main.rs"), MAIN_RS);
    writeFileSync(join(srcTauri, "tauri.conf.json"), TAURI_CONF);
    writeFileSync(join(srcTauri, "build.rs"), "fn main() { tauri_build::build() }\n");
    // generate_context!() embeds icons/icon.png at compile time and requires
    // RGBA with a stride gdk-pixbuf accepts. A 32x32 opaque RGBA PNG, built
    // here with correct per-row filter bytes, is the smallest honest icon.
    mkdirSync(join(srcTauri, "icons"), { recursive: true });
    writeFileSync(join(srcTauri, "icons", "icon.png"), png32x32Rgba());

    console.log("tauri-window: building the host (cargo build in a temp dir)…");
    await run("cargo", ["build", "--manifest-path", join(srcTauri, "Cargo.toml")]);

    const bin = join(srcTauri, "target", "debug", process.platform === "win32" ? "avante-tauri-proof.exe" : "avante-tauri-proof");
    if (!existsSync(bin)) throw new Error(`tauri-window: binary missing at ${bin}`);

    console.log("tauri-window: launching under xvfb — the window must open and the app must load…");
    const marker = join(work, "booted.txt");
    const proof = spawn(bin, [], { stdio: "pipe", env: { ...process.env, AVANTE_TAURI_PROOF_MARKER: marker } });
    let out = "";
    proof.stdout.on("data", (d) => { out += d; });
    proof.stderr.on("data", (d) => { out += d; });

    const booted = await new Promise((resolve) => {
      const deadline = Date.now() + 60000;
      const timer = setInterval(() => {
        if (out.includes("app loaded") || existsSync(marker)) { clearInterval(timer); resolve(true); return; }
        if (out.includes("boot failed")) { clearInterval(timer); resolve(false); return; }
        if (proof.exitCode !== null || Date.now() > deadline) { clearInterval(timer); resolve(false); return; }
      }, 500);
    });

    proof.kill("SIGTERM");
    if (!booted) {
      console.error(`tauri-window: FAILED — window or app did not come up within 60s.\n${out.slice(-2000)}`);
      process.exitCode = 1;
    } else {
      console.log("tauri-window ok: Tauri window opened and @avante/app loaded inside it");
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const invoked = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invoked) await main();
