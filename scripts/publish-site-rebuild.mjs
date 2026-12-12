/**
 * Publish `site-rebuild-pass/0001`: the whole site rebuilt on the reference's
 * editorial structure, taken from the worktree in `site-rb` (cut on the
 * consumer's head) into the consumer's default branch clone.
 *
 * Usage: node scripts/publish-site-rebuild.mjs
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { publishPatchSet, ROOT } from "./lib/publish-patch.mjs";

const WORK = join(ROOT, "site-rb");
const ESBUILD = join(WORK, "node_modules", ".bin", "esbuild");

const changes = () => {
  const out = execFileSync("git", ["status", "--porcelain", "-z", "--", ".", ":(exclude)out"], { cwd: WORK, encoding: "utf8" });
  return out.split("\0").filter(Boolean).reduce((list, entry) => {
    const code = entry.slice(0, 2);
    const path = entry.slice(3);
    if (path === "out" || path.startsWith("out/")) return list;
    // An untracked directory is listed as one entry: expand it to its files, so
    // a new route folder arrives as the files the build reads.
    if (path.endsWith("/")) {
      const walk = (rel) => {
        for (const item of readdirSync(join(WORK, rel), { withFileTypes: true })) {
          if (item.isDirectory()) walk(`${rel}${item.name}/`);
          else list.push({ code, path: `${rel}${item.name}` });
        }
      };
      walk(path);
      return list;
    }
    list.push({ code, path });
    return list;
  }, []);
};

const FILES = changes();

const readme = ({ consumer, head, files }) => `# 0001 — The whole site, in the reference's editorial structure

Consumer: \`${consumer}\` at **\`${head}\`**. Patch: \`site-rebuild.patch\`.
Files: ${files.length} (${files.filter((f) => f.endsWith(".png")).length} share cards, ${files.filter((f) => f.endsWith(".js")).length} modules, ${files.filter((f) => f.endsWith(".css")).length} sheets).

The site now reads as one design from end to end, absorbed page by page from
\`yanxinzhang.com\` as measured on 2026-12-11 and mapped onto Andy's own record.

## What changed

- **Four-corner quick nav** (\`components/CornerBars.js\`, \`app/editorial.css\`),
  mounted in \`app/layout.js\` on every route: two fixed 64 px bars, top and
  bottom, \`left: 0; right: 0\`, \`z-index: 3\`, both \`mix-blend-mode: difference\`.
  Each carries \`shy*\`, \`work\`, \`about\`, \`lab\`. Every target is at least 44 px
  tall. \`lab\` opens the Desktop OS at once in an overlay: no menu, no
  intermediate route, Esc or Close back to the page, the frame kept mounted so
  the desk's session survives. The overlay is skipped on \`/os/desktop\` itself.
- **Home** (\`app/creator.js\`): the kinetic word-row statement
  (\`components/CreatorStatement.js\`, transform and opacity only, reduced motion
  respected, the words no-space joined and closing on one short line), then
  \`featured work*\` as index rows with a \`Case Study\` link and the four-lane
  filter links, \`what i do*\` with Andy's exact \`(01.01)\`–\`(03.06)\` names,
  the reels showcase, \`clients*\` with one small line under the heading and the
  twenty-one names, \`got a project in mind?\` / \`let's talk\` with the three
  booking triggers, and the \`SHY* /26\` stamp. The old marketing blocks and the
  old header bar are gone.
- **\`/about\`** (\`app/about/page.js\`, \`data/resume.js\`): \`Hi,\` / \`I'm\` /
  \`Adam.\` as word rows, the profile line, the three labelled sections
  (\`craft (01)\`, \`rosters (02)\`, \`presence (03)\`) with the empty \`(04)\`–\`(08)\`
  slots, the dated record with Andy's exact titles and dates, the portraits at
  the resolution the archive holds, and the same closing block.
- **\`/work\`** (\`app/work/rows.js\`, \`WorkIndex.js\`, \`page.js\`): text rows —
  name, client, tags, \`Case Study\` — with the filter \`Video Edits\`,
  \`Talent Management\`, \`Creator Drops\`, \`Live / Events\`, held in \`?lane=\`.
  Thirteen rows as Andy listed them, plus the three studies the record already
  held, so no page is orphaned.
- **\`/work/<slug>\`** (\`app/work/[slug]/page.js\`, \`CaseStudy.js\`): one route for
  every study with \`generateStaticParams\`, the huge title with a ghost repeat,
  the \`(PM01)\` code chip, the \`Client\` line, one paragraph, tag chips, the media,
  the \`next\` project and the \`SHY* /26\` stamp. A study with no archive frame
  draws a typographic plate instead of borrowing another org's photograph.
- **Nine new studies** (\`app/work/more-studies.js\`) so every row has a page:
  AcadArena, Abaddon, Lionne, Polaris, Drippy Lab, Glitch Agency, AXA, clipfarm,
  Reels and Shorts. Every paragraph is written from the record; a project with no
  number carries a \`(fill: numbers)\` marker, never an invented metric. Cards:
  \`scripts/draw-cards.mjs\`, \`lib/cards.js\`, nine \`opengraph-image.js\` routes.
- **The room** (\`components/creator-room/layout.js\`, \`CreatorRoom3D.js\`): the
  desk monitor now opens the nested Desktop OS (\`/os/desktop/\`), the poster opens
  \`/about/\`, and the pause menu carries a **Hardware & Creator Rig Specs** drawer
  (\`PcSpecs\`). PSX stays off by default.

## How this was checked

Run in \`site-rb\`, a worktree cut on ${head}:

- \`npm ci\` — ok.
- \`npm run build:export\` (prebuild: licences, content feed, 3D assets, GLB parse,
  room verify; then \`next build\`) — exit 0, 51 pages.
- \`npm run check:export\` — ok: 16 case pages, one canonical and one share card
  each, \`Article\` + \`BreadcrumbList\` on every study, \`ItemList\` + breadcrumb on
  the index.
- \`npm test\` — 476 pass, 0 fail.
- \`npm run check:content\` — 16 case studies, 4 reels, 22 asset paths.
- \`check:components\`, \`check:design\`, \`check:deploy\`, \`check:craft\`,
  \`check:props\`, \`check:images\`, \`check:world:gate\`, \`check:hud:gate\`,
  \`check:room\`, \`design:lint\` — ok.
- \`tsc -p tsconfig.check.json --noEmit\` — clean.
- \`git apply --check\` on a clean tree of \`${head}\`, and the patch replays to
  itself.

**Not checked here, and said as such:**

- \`check:contrast\` and \`check:a11y\` need a Chromium the sandbox does not have
  (\`npx playwright install\` is not available), so the contrast sweeps did not run.
- Nothing was looked at. There is no browser in this environment: the bar
  positions, the word-row stagger, the row hovers and the desk overlay are
  unverified pixels. Capture \`/\`, \`/about\`, \`/work\`, one study and \`/room\` at
  390 and 1440 wide, devicePixelRatio 2, with \`lab\` open and closed.
- \`public/media/\` and the Drive portraits (\`shycorporate.jpg\`,
  \`Aseniero.jpg\`, \`IMG_4795.JPG\`, the \`.HEIC\` set) are not reachable from here;
  the pages keep the verified files in \`public/photos/\`, and only the 9 brand
  files already in \`public/brands/\` are drawn as marks. The other names on the
  \`clients*\` wall stay typographic rather than pointing at a file that is not
  there.
- \`INSTAGRAM_ACCESS_TOKEN\` is not set here, so no Instagram slot is pinned; the
  section says so on the page and keeps the stored list.
- \`/pro\` is named in the brief as an existing route; this repo has no \`/pro\`
  page, and none was added.

## How this was checked (patch)

- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into \`shycodelix/avante\`. It does not push to the
consumer: its token has no rights there (run \`48704459589\`). The item is marked
\`[x]\` by whoever lands the patch, with the consumer's own commit as the proof.
`;

const result = await publishPatchSet({
  name: "site-rebuild-pass",
  slug: "site-rebuild",
  consumer: "shycodelix/shycodelix-site",
  exclude: ["out"],
  write(dir) {
    for (const { code, path } of FILES) {
      const target = join(dir, path);
      if (code.includes("D") || !existsSync(join(WORK, path))) {
        rmSync(target, { recursive: true, force: true });
        continue;
      }
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(WORK, path), target);
    }
    // The deleted folders that held only a page are emptied by the copy above.
    for (const dirPath of ["app/work/pubg-mobile", "app/work/ti11", "app/work/avante", "app/work/vcl-ph", "app/work/lilith", "app/work/red-bull-wings-cup", "app/work/shycodelix-site"]) {
      const name = FILES.find((f) => f.path === `${dirPath}/page.js`);
      if (name) rmSync(join(dir, dirPath, "page.js"), { force: true });
    }
  },
  gate(dir) {
    // The content boundary, then a parse of every changed module: a syntax
    // error in a file no test imports is what this catches.
    execFileSync("node", ["scripts/check-content.mjs"], { cwd: dir, stdio: "pipe" });
    for (const { path } of FILES) {
      if (!/\.(js|mjs)$/.test(path)) continue;
      if (!existsSync(join(dir, path))) continue;
      execFileSync(ESBUILD, [
        join(dir, path),
        "--format=esm",
        // The route and component files are JSX in a .js extension: the mapping
        // form of --loader is the one that reads them.
        "--loader:.js=jsx",
        `--outfile=/tmp/parse-${path.replace(/[^a-z0-9]/gi, "-")}.mjs`,
        "--log-level=error",
      ], { stdio: "pipe" });
    }
  },
  readme,
});

console.log(JSON.stringify(result, null, 2));
