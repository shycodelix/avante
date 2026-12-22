import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const version = JSON.parse(read("packages/motion/package.json")).version;
const lockVersion = JSON.parse(read("package-lock.json")).packages["packages/motion"].version;
const ui = [
  ".github/assets/banner.svg",
  "apps/web/app/layout.tsx",
  "apps/web/app/page.tsx",
  "apps/web/app/docs/page.tsx",
  "apps/web/components/site-header.tsx",
];
const failures = [];
if (lockVersion !== version) failures.push(`package-lock.json ${lockVersion} != ${version}`);
if (!read(ui[0]).includes(`V${version} — NEXT.JS`)) failures.push(`${ui[0]} stale`);
for (const f of ui.slice(1)) if (!read(f).includes(`v${version}`)) failures.push(`${f} stale`);
if (read("packages/motion/src/index.ts").includes("export const VERSION"))
  failures.push("VERSION export must be removed");
if (failures.length) {
  console.error("Version mismatch:\n" + failures.map((f) => ` - ${f}`).join("\n"));
  process.exit(1);
}
console.log(`Version ${version} consistent`);
