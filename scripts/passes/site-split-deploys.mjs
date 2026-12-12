#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #3: the world deploys apart from the pages.

   Andy, 2026-12-11: "The 3D world deploys as its own Vercel project. `/`,
   `/links/` and `/os/desktop/` stay on the current one. A broken model must not
   take the pages down."

   One repository, two builds. `scripts/build-surface.mjs` builds the export and
   then, for every route the *other* surface owns, replaces that route's HTML
   with a redirect page that sends the reader to the surface that owns it. No
   host configuration is needed: a static host serves the small page, and the
   reader lands on the right project. The world build also writes
   `out/surface.json`, so a deploy can be read back.

   Usage: node scripts/passes/site-split-deploys.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const SCRIPT = `#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   build-surface — build one surface of the site.

     node scripts/build-surface.mjs world   # /os and /room, the 3D world
     node scripts/build-surface.mjs pages   # everything else

   Both build the same export, then the routes the other surface owns are
   replaced with a redirect page that names the other project. A static host
   serves that page, so a route can never be answered by the wrong deploy.
   --------------------------------------------------------------------------- */

import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { ROUTE_MAP, SURFACES, redirectPage, targetFor } from "./lib/surface-map.mjs";

const surface = process.argv[2];
if (!SURFACES.includes(surface)) {
  console.error("build-surface: use world or pages");
  process.exit(2);
}
const other = surface === "world" ? "pages" : "world";
const otherUrl = (surface === "world" ? process.env.AVANTE_MAIN_SITE_URL : process.env.AVANTE_WORLD_SITE_URL) || "";
if (!otherUrl) {
  console.error(\`build-surface: \${surface === "world" ? "AVANTE_MAIN_SITE_URL" : "AVANTE_WORLD_SITE_URL"} is not set\`);
  process.exit(2);
}

execFileSync("npm", ["run", "build:export"], { stdio: "inherit", env: { ...process.env, NEXT_BUILD_MODE: "export" } });

const moved = [];
for (const route of ROUTE_MAP[other]) {
  const file = join("out", route, "index.html");
  if (!existsSync(file)) continue;
  writeFileSync(file, redirectPage(targetFor(route, otherUrl)));
  moved.push(route || "/");
}

const manifest = { surface, owns: ROUTE_MAP[surface], redirects: moved, otherUrl };
writeFileSync(join("out", "surface.json"), \`\${JSON.stringify(manifest, null, 2)}\\n\`);
console.log(\`build-surface: \${surface} built; redirects for \${moved.join(", ")}\`);
`;

const SURFACE_MAP = `/* Which surface owns which route, and the page served for the other one. */
export const ROUTE_MAP = {
  world: ["os", "room"],
  pages: ["", "links", "work", "work/avante", "work/lilith", "work/pubg-mobile", "work/red-bull-wings-cup", "work/shycodelix-site", "work/ti11", "work/vcl-ph", "os/desktop"],
};

export const SURFACES = Object.keys(ROUTE_MAP);

/** The URL a route's redirect sends the reader to. */
export function targetFor(route, otherUrl) {
  const path = route ? "/" + route + "/" : "/";
  return new URL(path, otherUrl).href;
}

/**
 * The page served in place of a route the other surface owns. A meta refresh,
 * a canonical link and a script: three ways, because one is blocked somewhere.
 */
export function redirectPage(url) {
  const safe = String(url).replace(/"/g, "&quot;");
  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta http-equiv="refresh" content="0; url=' + safe + '">',
    '<link rel="canonical" href="' + safe + '">',
    '<meta name="robots" content="noindex">',
    "<title>Moved</title>",
    "</head>",
    "<body>",
    '<p>This page lives on the other deployment: <a href="' + safe + '">' + safe + '</a>.</p>',
    '<script>location.replace("' + safe + '");</script>',
    "</body>",
    "</html>",
    "",
  ].join("\\n");
}
`;

const TEST = `#!/usr/bin/env node
/* The two surfaces own every route once, and the redirect page is honest. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { ROUTE_MAP, redirectPage, targetFor } from "../scripts/lib/surface-map.mjs";

const routes = (dir = "app") => {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...routes(full));
    else if (name === "page.js") out.push(dir === "app" ? "" : dir.slice(4).replace(/\\\\/g, "/"));
  }
  return out;
};

test("the two surfaces are disjoint", () => {
  const shared = ROUTE_MAP.world.filter((route) => ROUTE_MAP.pages.includes(route));
  assert.deepEqual(shared, []);
});

test("every route in app/ is owned by exactly one surface", () => {
  for (const route of routes()) {
    const owners = ["world", "pages"].filter((surface) => ROUTE_MAP[surface].includes(route));
    assert.equal(owners.length, 1, \`/\${route} is owned by \${owners.length} surfaces\`);
  }
});

test("the world owns /os and /room, and the pages own the desk", () => {
  assert.ok(ROUTE_MAP.world.includes("os"));
  assert.ok(ROUTE_MAP.world.includes("room"));
  assert.ok(ROUTE_MAP.pages.includes("os/desktop"));
  assert.ok(ROUTE_MAP.pages.includes(""));
});

test("a redirect page names the other deployment, three ways", () => {
  const url = targetFor("os", "https://pages.example");
  assert.equal(url, "https://pages.example/os/");
  const page = redirectPage(url);
  assert.match(page, /http-equiv="refresh" content="0; url=https:\\/\\/pages\\.example\\/os\\/"/);
  assert.match(page, /rel="canonical" href="https:\\/\\/pages\\.example\\/os\\/"/);
  assert.match(page, /location\\.replace\\("https:\\/\\/pages\\.example\\/os\\/"\\)/);
  assert.match(page, /name="robots" content="noindex"/);
});

test("the home route resolves to the origin root", () => {
  assert.equal(targetFor("", "https://world.example"), "https://world.example/");
});
`;

const DOC = `# Deploys: the world apart from the pages

One repository, two Vercel projects. The world (3D, heavy, experimental) cannot
take the pages down, and a broken \`Hero.glb\` cannot take the front door with it.

## What each project builds

| project | command | owns |
| :--- | :--- | :--- |
| the current site | \`npm run build:pages\` | \`/\`, \`/links/\`, \`/work/**\`, \`/os/desktop/\` |
| the world | \`npm run build:world\` | \`/os\`, \`/room\` |

Both build the same export. After the build, every route the other surface owns
is replaced with a small redirect page (meta refresh, canonical, script) that
sends the reader to the project that owns it. The world build also writes
\`out/surface.json\`, so a deploy can be read back: its surface, the routes it
owns and the routes it redirects.

## What you must create in Vercel, once

1. A second project from this same repository. Name it for the world.
2. On the world project: \`AVANTE_SURFACE=world\`, \`AVANTE_MAIN_SITE_URL=https://shycodelix.vercel.app\`,
   build command \`npm run build:world\`.
3. On the current project: \`AVANTE_SURFACE=pages\`,
   \`AVANTE_WORLD_SITE_URL=https://<the world project's production URL>\`,
   build command \`npm run build:pages\`.
4. Point the world's domain (or path) at the world project. The site keeps
   \`shycodelix.vercel.app\`.

A missing URL variable stops the build with its name, rather than shipping a
redirect to nowhere.
`;

const result = await publishPatchSet({
  name: "site-split-deploys",
  slug: "world-and-pages-apart",
  consumer: "shycodelix/shycodelix-site",
  dry,
  write: (dir) => {
    writeFileSync(join(dir, "scripts/build-surface.mjs"), SCRIPT);
    writeFileSync(join(dir, "scripts/lib/surface-map.mjs"), SURFACE_MAP);
    writeFileSync(join(dir, "scripts/test-surface-split.mjs"), TEST);
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs/DEPLOYS.md"), DOC);

    const pkg = join(dir, "package.json");
    const json = JSON.parse(readFileSync(pkg, "utf8"));
    json.scripts["build:world"] = "node scripts/build-surface.mjs world";
    json.scripts["build:pages"] = "node scripts/build-surface.mjs pages";
    writeFileSync(pkg, `${JSON.stringify(json, null, 2)}\n`);
  },
  gate: (dir) => {
    execFileSync(process.execPath, ["--check", "scripts/build-surface.mjs"], { cwd: dir, stdio: "inherit" });
    execFileSync(process.execPath, ["--test", "scripts/test-surface-split.mjs"], { cwd: dir, stdio: "inherit" });
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    if (!pkg.scripts["build:world"] || !pkg.scripts["build:pages"]) throw new Error("the two build scripts are not registered");
    const doc = readFileSync(join(dir, "docs/DEPLOYS.md"), "utf8");
    for (const line of ["AVANTE_SURFACE=world", "AVANTE_MAIN_SITE_URL", "AVANTE_WORLD_SITE_URL", "out/surface.json"]) {
      if (!doc.includes(line)) throw new Error(`docs/DEPLOYS.md is missing ${line}`);
    }
  },
  readme: baseReadme({
    title: "The world deploys apart from the pages",
    body:
      "\`npm run build:world\` and \`npm run build:pages\` are the two builds. Each\n" +
      "writes the export, then replaces every route the other surface owns with a\n" +
      "redirect page (meta refresh, canonical, script) to the project that owns it.\n" +
      "No host configuration is needed, and the world build writes \`out/surface.json\`\n" +
      "so a deploy can be read back.\n\n" +
      "\`docs/DEPLOYS.md\` is the one-time Vercel work: a second project, the two env\n" +
      "variables, and the two build commands.\n\n" +
      "Gate: the route sets are disjoint, every \`app/**/page.js\` is owned by exactly\n" +
      "one surface, and the redirect page names the other deployment three ways\n" +
      "(\`node --test scripts/test-surface-split.mjs\`, five tests). **Not proven:** a\n" +
      "real export and a deploy — that needs \`npm ci\` and Vercel, and the routes here\n" +
      "are checked against the tree, not a built \`out/\`.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
