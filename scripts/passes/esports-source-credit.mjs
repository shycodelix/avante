#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   R-013 #46 and #47: every outside source credits itself.

   Andy, 2026-12-11: "subtle attribution: a small credit line under any block
   whose data comes from another source. Make that a rule in the design docs
   too, so every outside source on the site credits itself."

   `src/components/source-credit.tsx` is that line, once. The live stats block
   uses it with the provider ids it actually counted; the chiro board swaps its
   hand-written span for it; `AGENTS.md` and `docs/ATTRIBUTION.md` carry the
   rule.

   `/api/chiro` already caches (`revalidate = 1800`, an ETag, and
   `stale-while-revalidate`), so #46's cache half was already true; the proof is
   in the ledger.

   Usage: node scripts/passes/esports-source-credit.mjs [--check]
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const dry = process.argv.includes("--check");

const COMPONENT = `import { cn } from "@/lib/cn";

/**
 * One small line under a block whose data came from somewhere else.
 *
 * The rule (AGENTS.md, docs/ATTRIBUTION.md): a block that shows another
 * source's data credits that source, quietly, in the block. The credit is a
 * sentence a reader can check, never a logo wall and never a claim about a
 * partnership.
 */
export function SourceCredit({
  label,
  href,
  updatedAt,
  className,
}: {
  /** Where the data came from. Name the source, not the vendor's slogan. */
  label: string;
  /** The source's own page, when it has one. */
  href?: string;
  /** When the data was read, in words a reader can act on. */
  updatedAt?: string;
  className?: string;
}) {
  const text = \`Source · \${label}\`;
  return (
    <p className={cn("text-[10px] leading-relaxed text-bone/40", className)}>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="underline decoration-bone/20 underline-offset-2 hover:text-bone/65 focus-visible:text-bone/65"
        >
          {text}
        </a>
      ) : (
        text
      )}
      {updatedAt ? <span className="text-bone/30"> · {updatedAt}</span> : null}
    </p>
  );
}
`;

const DOC = `# Attribution

The rule, from Andy (2026-12-11): **a block that shows another source's data
credits that source, quietly, in the block.**

- Use \`<SourceCredit label="…" href="…" />\` from \`src/components/source-credit.tsx\`.
- Name the source as a reader can check it: \`chiro.gg/data/query\`, not "our
  data partner".
- Put it under the block, in the same card: one muted line, no logo wall.
- A block that counts only our own rows does not need one.
- Where it applies today: the chiro pro board, the live stats block (one line
  naming the providers it counted), and any future standings or schedule block.
- A credit is never a claim of a partnership; it says where the numbers came
  from.
`;

const result = await publishPatchSet({
  name: "esports-source-credit",
  slug: "one-attribution-line",
  consumer: "shycodelix/avanteesports",
  dry,
  write: (dir) => {
    writeFileSync(join(dir, "src/components/source-credit.tsx"), COMPONENT);
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs/ATTRIBUTION.md"), DOC);

    const agents = join(dir, "AGENTS.md");
    let text = readFileSync(agents, "utf8");
    text = text.replace(
      "Small commits, clear messages. Free and open source only:",
      "Small commits, clear messages. **A block that shows another source's data\ncredits that source in the block** — one muted line, via\n`<SourceCredit />`; the rule lives in `docs/ATTRIBUTION.md`. Free and open\nsource only:",
    );
    writeFileSync(agents, text);

    const chiro = join(dir, "src/components/chiro-stats.tsx");
    let board = readFileSync(chiro, "utf8");
    const span = '            <span className="border border-bone/15 px-2 py-1 text-[10px] text-bone/55">\n              Source · chiro.gg/data/query\n            </span>';
    if (!board.includes(span)) throw new Error("the chiro source line moved; read the component before cutting this patch");
    board = board.replace(span, '            <SourceCredit label="chiro.gg/data/query" href="https://chiro.gg" />');
    board = board.replace('import type { ChiroBoard, ChiroFailureReason } from "@/lib/esports/providers/chiro";', 'import type { ChiroBoard, ChiroFailureReason } from "@/lib/esports/providers/chiro";\nimport { SourceCredit } from "@/components/source-credit";');
    writeFileSync(chiro, board);

    const live = join(dir, "src/components/live-stats.tsx");
    let stats = readFileSync(live, "utf8");
    stats = stats.replace(
      'import { cn } from "@/lib/cn";',
      'import { cn } from "@/lib/cn";\nimport { SourceCredit } from "@/components/source-credit";',
    );
    const tail = "      </div>\n    </section>\n  );\n}";
    if (!stats.includes(tail)) throw new Error("the live stats block moved; read the component before cutting this patch");
    stats = stats.replace(
      tail,
      `      </div>
      <div className="border-t border-bone/10 px-4 py-2">
        <SourceCredit
          label={
            summary.providers.length
              ? summary.providers.map((provider) => provider.id).join(", ")
              : "no provider connected"
          }
        />
      </div>
    </section>
  );
}`,
    );
    writeFileSync(live, stats);
  },
  gate: (dir) => {
    for (const file of ["src/components/source-credit.tsx", "src/components/chiro-stats.tsx", "src/components/live-stats.tsx"]) {
      execFileSync("npx", ["--yes", "esbuild@0.25.0", file, "--format=esm", "--outfile=/tmp/" + file.split("/").pop().replace(/\.tsx$/, ".js")], { cwd: dir, stdio: "inherit" });
    }
    for (const file of ["src/components/chiro-stats.tsx", "src/components/live-stats.tsx"]) {
      const text = readFileSync(join(dir, file), "utf8");
      if (!text.includes('from "@/components/source-credit"')) throw new Error(`${file} does not use SourceCredit`);
      if (!text.includes("<SourceCredit")) throw new Error(`${file} renders no credit`);
    }
    const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
    if (!agents.includes("credits that source in the block")) throw new Error("the rule is not in AGENTS.md");
    const doc = readFileSync(join(dir, "docs/ATTRIBUTION.md"), "utf8");
    for (const line of ["chiro.gg/data/query", "SourceCredit", "one muted line"]) {
      if (!doc.includes(line)) throw new Error(`docs/ATTRIBUTION.md is missing "${line}"`);
    }
    console.log("attribution: one line, two blocks, the rule in the docs");
  },
  readme: baseReadme({
    title: "Every outside source credits itself, in one line",
    body:
      "`src/components/source-credit.tsx` is the line: `Source · <name>`, muted,\n" +
      "optionally linked, optionally dated. The live stats block credits the\n" +
      "providers it actually counted; the chiro board replaces its hand-written span\n" +
      "with the component.\n\n" +
      "`docs/ATTRIBUTION.md` is the rule, and `AGENTS.md` carries its one sentence, so\n" +
      "a future block cannot be added without a reader asking where its numbers came\n" +
      "from.\n\n" +
      "`/api/chiro` already cached: `revalidate = 1800`, a content ETag, and\n" +
      "`stale-while-revalidate=86400` with a `stale` flag. #46's cache half was\n" +
      "already true; this set adds the visible source line it asked for.\n\n" +
      "Gate: esbuild parses all three components, both blocks import and render the\n" +
      "credit, and the rule is present in both documents.",
  }),
});

process.stdout.write(`${result.patch} ← ${result.consumer} at ${result.consumerHead}\n`);
