#!/usr/bin/env node
/**
 * Story scaffolder.
 *
 * Writes a structurally valid story either straight into the seed data or, with
 * `--draft`, as a previewable JSON file. Either way an editor never hand-writes
 * the object literal or ships a missing field.
 *
 *   npm run new:story -- --slug my-story --title "My story" --category news \
 *     --author marta --title-id league-of-legends --tags "LCP,AVT"
 *
 *   npm run new:story -- --draft ...   # content/drafts/my-story.json
 *
 * Options:
 *   --slug        required, URL-safe; refused if it already exists
 *   --title       required
 *   --dek         optional summary line
 *   --category    news | leaks | interviews | features | guides | gaming-tech
 *   --author      marta | jonas | priya | tomas | ines | studio
 *   --title-id    repeatable, defaults to league-of-legends
 *   --tags        comma-separated
 *   --image       public path, e.g. /images/arena.jpg
 *   --draft       write to content/drafts instead of src/data/articles.ts
 *   --dry-run     print instead of writing
 *
 * The generated story ships with placeholder body text; fill it in, then run
 * `npm run verify` (published) or open `npm run dev` and visit /api/draft.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const FILE = "src/data/articles.ts";
const DRAFT_DIR = path.join("content", "drafts");

const CATEGORIES = ["news", "leaks", "interviews", "features", "guides", "gaming-tech"];
const TITLES = [
  "league-of-legends",
  "valorant",
  "cs2",
  "rocket-league",
  "dota-2",
  "tekken-8",
];

/** Mirrors the `editors` map at the top of src/data/articles.ts. */
const AUTHORS = {
  marta: { name: "Marta Vilela", role: "Editor-in-chief" },
  jonas: { name: "Jonas Reiter", role: "Senior writer, League of Legends" },
  priya: { name: "Priya Raman", role: "VALORANT & CS2 desk" },
  tomas: { name: "Tomás Brandão", role: "Culture & cosplay" },
  ines: { name: "Inês Duarte", role: "Transfers desk" },
  studio: { name: "Avante Studio", role: "Studio notes" },
};

const BOOLEAN_FLAGS = new Set(["dry-run", "draft"]);

function parseArgs(argv) {
  const args = { "title-id": [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
    const [key, inline] = token.slice(2).split("=");

    // A boolean flag never consumes the following token: `--draft --slug x`
    // must not read "--slug" as the value of `--draft`.
    if (BOOLEAN_FLAGS.has(key)) {
      args[key] = true;
      continue;
    }

    const next = inline ?? argv[index + 1];
    if (inline === undefined) index += 1;
    if (key === "title-id") args["title-id"].push(next);
    else args[key] = next;
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));

function fail(message) {
  console.error(`new-story: ${message}`);
  console.error(
    "usage: npm run new:story -- --slug <slug> --title <title> [--category news] [--author marta] [--tags a,b] [--draft]",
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
if (!Object.hasOwn(AUTHORS, authorKey)) {
  fail(`--author must be one of ${Object.keys(AUTHORS).join(", ")}`);
}

const titleIds = args["title-id"].length > 0 ? args["title-id"] : ["league-of-legends"];
for (const id of titleIds) {
  if (!TITLES.includes(id)) fail(`unknown --title-id "${id}" (${TITLES.join(", ")})`);
}

const tags = (args.tags ?? "News")
  .split(",")
  .map((tag) => tag.trim())
  .filter(Boolean);
if (tags.length === 0) fail("--tags produced an empty list");

const image = (args.image ?? "").trim();
const dek =
  (args.dek ?? "").trim() ||
  "Replace this dek with the one sentence that tells a reader why the story matters.";

const record = {
  id: `a-${slug}`,
  slug,
  title,
  dek,
  category,
  titleIds,
  tags,
  author: AUTHORS[authorKey],
  publishedAt: new Date().toISOString(),
  readMinutes: 2,
  sourcing: "sources",
  ...(image ? { image, imageAlt: title } : {}),
  blocks: [
    {
      paragraphs: [
        "Replace this paragraph with the lede. The scaffolder writes one placeholder block so the record validates and the story page renders.",
      ],
    },
    {
      heading: "Replace this heading",
      paragraphs: [
        "Second paragraph of scaffolding. Add as many blocks as the story needs — every block takes an optional heading, paragraphs, and an optional quote.",
      ],
    },
  ],
};

const dryRun = Boolean(args["dry-run"]);

if (args.draft) {
  const file = path.join(DRAFT_DIR, `${slug}.json`);
  const json = `${JSON.stringify(record, null, 2)}\n`;

  if (dryRun) {
    process.stdout.write(json);
    process.exit(0);
  }

  mkdirSync(DRAFT_DIR, { recursive: true });
  try {
    readFileSync(file);
    fail(`a draft with slug "${slug}" already exists at ${file}`);
  } catch {
    // No existing file: expected.
  }

  writeFileSync(file, json, "utf8");
  console.log(`new-story: wrote draft ${file}`);
  console.log(`  preview   DRIFT: set DRAFT_SECRET, then /api/draft?secret=…&slug=${slug}`);
  process.exit(0);
}

// Published path: insert as the first element of the seed array, which is where
// the newest-first ordering expects it.
const source = readFileSync(FILE, "utf8");
if (source.includes(`slug: "${slug}"`)) fail(`a story with slug "${slug}" already exists`);

const quote = JSON.stringify;
const block = `  {
    id: ${quote(record.id)},
    slug: ${quote(slug)},
    title: ${quote(title)},
    dek: ${quote(dek)},
    category: ${quote(category)},
    titleIds: [${titleIds.map(quote).join(", ")}],
    tags: [${tags.map(quote).join(", ")}],
    author: editors.${authorKey},
    publishedAt: ${quote(record.publishedAt)},
    readMinutes: 2,
    sourcing: "sources",${image ? `\n    image: ${quote(image)},\n    imageAlt: ${quote(title)},` : ""}
    blocks: [
${record.blocks
  .map((entry) =>
    entry.heading
      ? `      {
        heading: ${quote(entry.heading)},
        paragraphs: [${entry.paragraphs.map(quote).join(", ")}],
      },`
      : `      {
        paragraphs: [${entry.paragraphs.map(quote).join(", ")}],
      },`,
  )
  .join("\n")}
    ],
  },
`;

if (dryRun) {
  process.stdout.write(block);
  process.exit(0);
}

const anchor = "export const articles: Article[] = [\n";
const index = source.indexOf(anchor);
if (index === -1) fail(`could not find the articles array in ${FILE}`);

writeFileSync(
  FILE,
  `${source.slice(0, index + anchor.length)}${block}${source.slice(index + anchor.length)}`,
  "utf8",
);

console.log(`new-story: added "${title}" to ${FILE}`);
console.log(`  slug      ${slug}`);
console.log(`  category  ${category} · ${titleIds.join(", ")}`);
console.log(`  author    editors.${authorKey}`);
if (!image) console.log("  note      no --image given, so it shares with the brand card");
console.log("\nNext: write the body, then run `npm run verify`.");
