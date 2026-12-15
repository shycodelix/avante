#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   browser-setup — install Playwright and the Chromium system libraries.

     npm run browser:setup

   One command on a Linux box (Ubuntu, Debian, Fedora, Arch, Alpine): install
   Playwright with --no-save so the lockfile stays untouched, let Playwright's
   install-deps pick the distro's package names (libglib2.0-0 / libglib2.0-0t64
   and the rest), then install Chromium. On macOS and Windows only Chromium is
   installed.
   --------------------------------------------------------------------------- */

import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(command, args, { quiet = false } = {}) {
  if (!quiet) console.log(`browser:setup: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { cwd: ROOT, stdio: "inherit" });
  return result.status === 0;
}

function has(command, args = ["--version"]) {
  return spawnSync(command, args, { cwd: ROOT, stdio: "ignore" }).status === 0;
}

function playwrightInstalled() {
  return spawnSync(process.execPath, ["--input-type=module", "-e", "await import('playwright')"], {
    cwd: ROOT,
    stdio: "ignore",
  }).status === 0;
}

const linux = process.platform === "linux";
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const sudo = linux && !isRoot && has("sudo", ["-n", "true"]) ? "sudo" : null;

if (!playwrightInstalled()) {
  if (!run("npm", ["install", "--no-save", "playwright@1.65.1"])) {
    console.error("browser:setup: playwright could not be installed");
    process.exit(1);
  }
}

if (linux) {
  // Playwright knows the package names for each distro. It needs root.
  const deps = sudo ? ["npx", ["playwright", "install-deps", "chromium"]] : isRoot ? ["npx", ["playwright", "install-deps", "chromium"]] : null;
  let depsOk = false;
  if (deps) {
    depsOk = sudo ? run(sudo, deps[1]) : run(deps[0], deps[1]);
  } else {
    console.error("browser:setup: run as root or with passwordless sudo so system packages can be installed; continuing with Chromium only");
  }
  if (!depsOk && has("apt-get")) {
    // Exact fallback for the libglib failure, with the t64 names used by
    // Ubuntu 24.04 / Debian 13 first, then the older names.
    const common = ["libnss3", "libnspr4", "libdbus-1-3", "libdrm2", "libxkbcommon0", "libxcomposite1", "libxdamage1", "libxfixes3", "libxrandr2", "libgbm1", "libcairo2", "libx11-6", "libxcb1", "libxext6", "libxshmfence1"];
    const newer = ["libglib2.0-0t64", "libatk1.0-0t64", "libatk-bridge2.0-0t64", "libcups2t64", "libasound2t64", "libpango-1.0-0t64"];
    const older = ["libglib2.0-0", "libatk1.0-0", "libatk-bridge2.0-0", "libcups2", "libasound2", "libpango-1.0-0"];
    const apt = (args) => (sudo ? run(sudo, ["apt-get", ...args]) : run("apt-get", args));
    apt(["update"]);
    if (!apt(["install", "-y", ...newer, ...common])) {
      const installed = apt(["install", "-y", ...older, ...common]);
      if (!installed) {
        console.error("browser:setup: apt could not install the Chromium libraries; see docs/ava-browse.md");
        process.exit(1);
      }
    }
  }
}

if (!run("npx", ["playwright", "install", "chromium"])) {
  console.error("browser:setup: Chromium could not be installed");
  process.exit(1);
}
console.log("browser:setup: done — Playwright and Chromium are installed");
