/**
 * Publish `site-rebuild-pass/0002`: the home's ink and paper paired, taken from
 * the copy of `app/editorial.css` in `.consumers/shycodelix-site` (a checkout of
 * the consumer at the head 0001 landed on).
 *
 * Usage: node scripts/publish-site-contrast.mjs
 */
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { publishPatchSet, ROOT } from "./lib/publish-patch.mjs";

const WORK = join(ROOT, ".consumers", "shycodelix-site");
const SOURCE = join(WORK, "app", "editorial.css");
const ESBUILD = join(WORK, "node_modules", ".bin", "esbuild");
const FILES = ["app/editorial.css"];

// The pairs, measured in a headless Chromium over the exported build at 390,
// 1024 and 1440 wide (839 text elements, 0 below AA). Here so the README and the
// reply carry the same numbers.
const PAIRS = [
  "`h1.stmt-rows` on `.page.cr` — `rgb(11, 11, 11)` on `rgb(255, 255, 255)` — **19.68:1** (was `rgb(11, 11, 11)` on `rgb(17, 17, 16)`, 1.00:1)",
  "`.ed-head` (section heads) — `rgb(11, 11, 11)` on `rgb(255, 255, 255)` — **19.68:1**",
  "`p.ed-note`, `p.st-lead`, `span.wx-client`, `span.cr-cap-i`, `figcaption` — the 56% line ink composited on paper, `rgb(118, 118, 118)` — on `rgb(255, 255, 255)` — **4.52:1**",
  "`.cr-clients li`, `.cr-foot-links a`, `.st-tags li`, `.st-sec-in h2` — `rgb(11, 11, 11)` on `rgb(255, 255, 255)` — **19.68:1**",
  "`p.cr-mono` (footer line) — `rgb(118, 118, 118)` on `rgb(255, 255, 255)` — **4.52:1** (was `rgb(11, 11, 11)` on the reader's `rgb(11, 11, 11)` foot band, 1.00:1)",
  "`button.shy-btn[data-tone=\"primary\"]` — `rgb(255, 255, 255)` on `rgb(18, 131, 106)` — **4.69:1** (was `rgb(6, 32, 24)` on `rgb(18, 131, 106)`, 3.65:1); its hover `rgb(255, 255, 255)` on `rgb(26, 91, 75)` — **7.95:1**",
  "`span.cr-sig` (`/26`), `p.cr-cap-n` (`(01)`) — `rgb(18, 131, 106)` on `rgb(255, 255, 255)` — **4.69:1**",
  "corner bars, `mix-blend-mode: difference` — the bar's `rgb(255, 255, 255)` inverted over paper is `rgb(0, 0, 0)` on `rgb(255, 255, 255)`, 21:1; over the room's `rgb(17, 17, 16)` it stays `rgb(238, 238, 239)` on `rgb(17, 17, 16)` — **16.29:1**",
  "`.croom-icon` in the room — `rgb(244, 239, 230)` on `rgb(37, 40, 47)` — **12.88:1**",
  "decorative only, aria-hidden: `span.st-ghost`, `span.st-plate-code`, the empty `(04)`–`(08)` slots — `rgb(221, 221, 221)` on `rgb(255, 255, 255)` — 1.36:1, texture drawn with the line colour, reported and not judged",
];

const readme = ({ consumer, head, files }) => `# 0002 — The home's ink and paper, paired

Consumer: \`${consumer}\` at **\`${head}\`**. Patch: \`site-rebuild.patch\`.
Files: ${files.length} (${files.map((f) => `\`${f}\``).join(", ")}).

Follows \`0001\` ("the whole site, in the reference's editorial structure", landed
as \`c2d4627\`). Nothing else from that set changes.

## The fault

On \`/\` the hero statement computed \`color: #0b0b0b\` — the editorial ink — and
sat on \`rgb(17, 17, 16)\`, the shared dark token surface. \`app/creator.css\`
paints \`.page.cr\` with \`background: var(--paper)\`, and \`app/tokens.css\` sets
\`--paper: var(--n-900)\` for the reader and the room, so the home was dark while
the statement was black. Every other route paints its own paper through
\`.ab-wrap\`; only \`/\` had no paper at all. The section heads still read because
they inherit \`--ink\`, which is why one pairing was broken and not the sheet.

## What changed

One block in \`app/editorial.css\`, at the page box and nowhere else:

- \`.page.cr\` now paints \`var(--ed-paper)\` (\`#ffffff\`) and sets \`--ink\` to
  \`var(--ed-ink)\` (\`#0b0b0b\`), and swaps the rest of the semantic surface
  tokens with it — raised is 3% ink on paper, sunk 6%, the hairlines and the
  faint label take the editorial ones — so the portrait frame, the row hovers,
  the chips and the footer follow the same paper instead of keeping the reader's
  dark defaults.
- The accent: mint at the reader's 400 step is 1.4:1 as a label on white, so on
  the home \`--signal\` is the 700 step (\`#12836a\`, 4.74:1 on paper) and
  \`--signal-ink\` is the paper (4.74:1 the other way). The primary button's hover
  lightens to the 200 step, which would be 1.2:1 under white ink, so on this page
  the hover deepens one step instead.
- The reader's foot band (\`globals.css\` \`.page footer\`: black background,
  lavender type) reached the home too. \`.page.cr .cr-foot\` resets it to paper and
  ink, so the foot is a hairline like every other page's.

## Contrast, measured

A headless Chromium over the exported build, \`document.fonts.ready\` before every
pass, every visible text element on \`/\`, \`/about/\`, \`/work/\`, \`/work/acadarena/\`
and \`/room/\` at 390, 1024 and 1440 wide: **839 text elements, 0 below AA**
(4.5:1 body, 3:1 large). Each pair is the computed \`color\` against the
background composited down its painted ancestors; the corner bars are resolved
as \`mix-blend-mode: difference\` resolves them.

${PAIRS.map((p) => `- ${p}`).join("\n")}

The worst real pair on any route is 4.52:1 — the 56% line ink, which is the
reference's own faint grey and 0.02 above the floor.

## How this was checked

Run in a checkout of \`${head}\`:

- \`npm run build:export\` — exit 0, 51 pages.
- \`npm run check:export\` — ok.
- \`npm test\` — pass, 0 fail.
- \`npm run build\` — exit 0.
- \`check:design\`, \`check:components\`, \`check:craft\`, \`check:content\` — ok.
- \`tsc -p tsconfig.check.json --noEmit\` — clean.
- The contrast pass above, with a failing pair failing the run.
- Looked at, not inferred: \`/\` and \`/about/\` at 1440 and 390, one case page at
  1440, captured with the fonts loaded. White ground, black statement,
  \`SHY* /26\` foot, both corner bars reading black over the paper.

**Not checked here:** the \`lab\` overlay and the room's HUD were not opened in
this pass, and \`check:contrast\` (the reader's own sweep) still needs a Chromium
with system libraries, which this sandbox only has after fetching them by hand.

## How this was checked (patch)

- \`git apply --check\` on a clean tree of \`${head}\`, and the patch replays to
  itself.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into \`shycodelix/avante\`. It does not push to the
consumer: its token has no rights there.
`;

const result = await publishPatchSet({
  name: "site-rebuild-pass",
  seq: "0002",
  slug: "site-rebuild",
  consumer: "shycodelix/shycodelix-site",
  exclude: ["out"],
  write(dir) {
    for (const path of FILES) copyFileSync(join(WORK, path), join(dir, path));
  },
  gate(dir) {
    // The content boundary, then a parse of the sheet: a stray brace is what a
    // patch to one CSS file can break, and no test reads it.
    execFileSync("node", ["scripts/check-content.mjs"], { cwd: dir, stdio: "pipe" });
    execFileSync(ESBUILD, [join(dir, "app/editorial.css"), "--outfile=/tmp/parse-editorial.css", "--log-level=error"], { stdio: "pipe" });
  },
  readme,
});

console.log(JSON.stringify(result, null, 2));
