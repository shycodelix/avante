#!/usr/bin/env node
/**
 * Story scaffolder.
 *
 * Adds a new, structurally valid story to `src/data/articles.ts` so an editor
 * never hand-writes the object literal (and never ships a missing field). The
 * record is inserted as the first entry, which is also where the newsroom's
 * newest-first ordering expects it.
 *
 *   npm run new:story -- --slug my-story --title "My story" --category news \
 *     --author marta --title-id league-of-legends --tags "LCP,AVT"
 *
 * Options:
 *   --slug        required, URL-safe; refused if the slug already exists
 *   --title       required
 *   --dek         optional summary line
 *   --category    news | leaks | interviews | features | guides | gaming-tech
 *   --author      marta | jonas | priya | tomas | ines | studio
 *   --title-id    repeatable, defaults to league-of-legends
 *   --tags        comma-separated
 *   --image       public path, e.g. /images/arena.jpg
 *   --dry-run     print the block instead of writing it
 *
 * The generated story ships with a placeholder body and `sourcing: "sources"`;
 * fill the paragraphs in, then run `npm run verify` before committing.
 */
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "src/data/articles.ts";
const CATEGORIES = ["news", "leaks", "interviews", "features", "guides", "gaming-tech"];
const AUTHORS = ["marta", "jonas", "priya", "tomas", "ines", "studio"];
const TITLES = [
  "league-of-legends",
  "valorant",
  "cs2",
  "rocket-league",
  "dota-2",
  "tekken-8",
];

function parseArgs(argv) {
  const args = { "title-id": [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const [rawKey, inline] = token.slice(2).split("=");
    const key = rawKey;
    const next = inline ?? argv[index + 1];
    if (inline === undefined) index += 1;
    if (key === "title-id") args["title-id"].push(next);
    else if (key === "dry-run") args["dry-run"] = true;
    else args[key] = next;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));

function fail(message) {
  console.error(`new-story: ${message}`);
  console.error(
    "usage: npm run new:story -- --slug <slug> --title <title> [--category news] [--author marta] [--tags a,b]",
  );
  process.exit(1);
}

const slug = (args.slug ?? "").trim();
const title = (args.title ?? "").trim();
if (!slug) fail("--slug is required");
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  fail("--slug must be lowercase words separated by single hyphens");
}
if (!title) fail("--title is required");

const category = (args.category ?? "news").trim();
if (!CATEGORIES.includes(category)) {
  fail(`--category must be one of ${CATEGORIES.join(", ")}`);
}

const authorKey = (args.author ?? "marta").trim();
if (!Object.prototype.hasOwnProperty.call({ marta: 1, jonas: 1, priya: 1, tomas: 1, ines: 1, studio: 1 }, authorKey)) {
  fail(`--author must be one of ${AUTHORS.join(", ")}`);
}

const titleIds = args["title-id"].length > 0 ? args["title-id"] : ["league-of-legends"];
for (const id of titleIds) {
  if (!TITLES.includes(id)) fail(`unknown --title-id "${id}" (${TITLES.join(", ")})`);
}

const source = readFileSync(FILE, "utf8");
if (source.includes(`slug: "${slug}"`)) fail(`a story with slug "${slug}" already exists`);

const tags = (args.tags ?? "News")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);
if (tags.length === 0) fail("--tags produced an empty list");

const publishedAt = new Date().toISOString();
const image = (args.image ?? "").trim();
const dek =
  (args.dek ?? "").trim() ||
  "Replace this dek with the one sentence that tells a reader why the story matters.";

const quote = (value) => JSON.stringify(value);

const block = `  {
    id: ${quote(`a-${slug}`)},
    slug: ${quote(slug)},
    title: ${quote(title)},
    dek: ${quote(dek)},
    category: ${quote(category)},
    titleIds: [${titleIds.map(quote).join(", ")}],
    tags: [${tags.map(quote).join(", ")}],
    author: editors.${authorKey},
    publishedAt: ${quote(publishedAt)},
    readMinutes: 2,
    sourcing: "sources",${
      image ? `\n    image: ${quote(image)},\n    imageAlt: ${quote(title)},` : ""
    }
    blocks: [
      {
        paragraphs: [
          "Replace this paragraph with the lede. The scaffolder writes one placeholder block so the record typechecks and the story page renders.",
        ],
      },
      {
        heading: "Replace this heading",
        paragraphs: [
          "Second paragraph of scaffolding. Add as many blocks as the story needs — every block takes an optional heading, paragraphs, and an optional quote.",
        ],
      },
    ],
  },
`;

if (args["dry-run"]) {
  process.stdout.write(block);
  process.exit(0);
}

const anchor = "export const articles: Article[] = [\n";
const index = source.indexOf(anchor);
if (index === -1) fail(`could not find the articles array in ${FILE}`);

const next = `${source.slice(0, index + anchor.length)}${block}${source.slice(index + anchor.length)}`;
writeFileSync(FILE, next, "utf8");

console.log(`new-story: added "${title}" to ${FILE}`);
console.log(`  slug      ${slug}`);
console.log(`  category  ${category} · ${titleIds.join(", ")}`);
console.log(`  author    editors.${authorKey}`);
if (!image) console.log("  note      no --image given, so it shares with the brand card");
console.log("\nNext: write the body, then run `npm run verify`.");
