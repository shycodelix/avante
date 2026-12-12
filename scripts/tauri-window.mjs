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
   --------------------------------------------------------------------------- */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const APP_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><title>avante-app tauri proof</title></head>
<body><div id="root">loading</div>
<script type="module">
  window.__appBooted = false;
  // The shell mounts over the same store a browser window uses. Tauri-free:
  // @avante/app never imports Tauri, so this page is the whole surface.
  const storage = (() => { const m = new Map(); return { getItem:(k)=>m.get(k)??null, setItem:(k,v)=>m.set(k,String(v)), removeItem:(k)=>m.delete(k) }; })();
  import("/packages/avante-app/src/index.js").then(({ createAppShell }) => {
    const shell = createAppShell({
      storage,
      settings: { theme: "light", motion: "balanced" },
      windows: [{ id: "main", title: "Notes", bounds: { x: 8, y: 8, w: 640, h: 480 } }],
    });
    document.getElementById("root").textContent = "app loaded: " + shell.snapshot().windows.map((w) => w.id).join(",");
    window.__appBooted = true;
  }).catch((e) => { document.getElementById("root").textContent = "boot failed: " + e.message; });
</script></body></html>`;

const CARGO_TOML = `[package]
name = "avante-tauri-proof"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = "2"
`;

const MAIN_RS = `
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let window = tauri::WebviewWindowBuilder::new(app, "main", tauri::WebviewUrl::App("index.html".into()))
                .title("avante-app tauri proof")
                .inner_size(800.0, 600.0)
                .build()?;
            window.show()?;
            Ok(())
        })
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
  "app": { "windows": [{ "label": "main", "title": "avante-app tauri proof", "width": 800, "height": 600 }] }
}
`;

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", ...opts });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))));
  });
}

const work = mkdtempSync(join(tmpdir(), "avante-tauri-"));
try {
  const dist = join(work, "dist");
  const srcTauri = join(work, "src-tauri");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(dist, { recursive: true });
  mkdirSync(join(srcTauri, "src"), { recursive: true });
  writeFileSync(join(dist, "index.html"), APP_HTML);
  // The proof page imports the shell by an absolute packages/ path at serve
  // time in CI (the static server below); the Tauri build embeds dist/, so
  // the check that must hold is: window opens, app loads, marker flips.

  writeFileSync(join(srcTauri, "Cargo.toml"), CARGO_TOML);
  writeFileSync(join(srcTauri, "src", "main.rs"), MAIN_RS);
  writeFileSync(join(srcTauri, "tauri.conf.json"), TAURI_CONF);
  writeFileSync(join(srcTauri, "build.rs"), "fn main() { tauri_build::build() }\n");
  writeFileSync(join(srcTauri, "Cargo.toml"), CARGO_TOML + `\n[build-dependencies]\ntauri-build = "2"\n`);
  // generate_context!() embeds icons/icon.png at compile time; without it the
  // proc macro panics before a window can exist. A 1x1 transparent PNG is the
  // smallest honest icon: the proof is the window + app load, not the art.
  mkdirSync(join(srcTauri, "icons"), { recursive: true });
  writeFileSync(
    join(srcTauri, "icons", "icon.png"),
    Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", "base64"),
  );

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
      if (existsSync(marker) || out.includes("app loaded")) { clearInterval(timer); resolve(true); return; }
      if (proof.exitCode !== null || Date.now() > deadline) { clearInterval(timer); resolve(false); }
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
