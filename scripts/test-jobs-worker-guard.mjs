import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, delimiter } from "node:path";
import { spawnSync } from "node:child_process";

const workflow = readFileSync(new URL("../.github/workflows/jobs.yml", import.meta.url), "utf8");
const sentinel = "SYNTHETIC_PRIVATE_R460_SENTINEL";

// Execute the actual workflow's literal shell steps with fake git/node and
// a synthetic temporary plan, never a checkout, network or repository_dispatch.
// The old fixed /tmp reply filename is remapped into this fixture.
function runWorker(command) {
  const root = mkdtempSync(join(tmpdir(), "ava-r460-"));
  try {
    mkdirSync(join(root, "bin"));
    mkdirSync(join(root, "plans"));
    const plan = join(root, "plans/jobs.json");
    const original = '{"jobs":[{"id":"1","prompt":"generic fixture"}]}\n';
    writeFileSync(plan, original);
    const summary = join(root, "summary");
    const marker = join(root, "called");
    writeFileSync(join(root, "bin/git"), '#!/bin/sh\nprintf "git %s\\n" "$*" >> "$MARKER"\nexit 0\n', {mode:0o755});
    writeFileSync(join(root, "bin/node"), '#!/bin/sh\nprintf "node\\n" >> "$MARKER"\nprintf "%s\\n" "$2" > plans/jobs.json\nprintf "%s\\n" "$2"\n', {mode:0o755});
    const blocks = [...workflow.matchAll(/^        run: \|\n((?:          [^\n]*\n|\n)*)/gm)].map(m => m[1].replace(/^          /gm, "").replaceAll("/tmp/jobs-reply.txt", join(root, "reply")));
    assert.ok(blocks.length, "worker has a literal shell step");
    let output = "";
    let status = 0;
    for (const block of blocks) {
      const result = spawnSync("bash", ["-e", "-c", block], {
        cwd: root, encoding: "utf8", env: {
          PATH: join(root, "bin") + delimiter + process.env.PATH,
          COMMAND: command, MARKER: marker, GITHUB_STEP_SUMMARY: summary
        }
      });
      assert.ifError(result.error);
      output += result.stdout + result.stderr;
      status = result.status;
      if (status !== 0) break;
    }
    return { status, output, plan: readFileSync(plan,"utf8"), original,
      summary: existsSync(summary) ? readFileSync(summary,"utf8") : "",
      called: existsSync(marker), files: readdirSync(root).sort() };
  } finally { rmSync(root, {recursive:true, force:true}); }
}

test("R-460 public worker does not consume, print or write a synthetic private schedule prompt", () => {
  const result = runWorker("/jobs add 0 8 * * * " + sentinel);
  assert.equal(result.plan, result.original, "public plan must remain byte-identical");
  assert.equal(result.called, false, "no git or scheduler subprocess");
  assert.ok(!result.output.includes(sentinel) && !result.summary.includes(sentinel), "no raw command in log or summary");
  assert.deepEqual(result.files, ["bin", "plans"], "no reply file or summary created");
  assert.notEqual(result.status, 0, "the edit did not apply");
  assert.match(result.output, /unavailable/i);
});

test("R-460 every hosted command remains unavailable; public workflow has no command input or write authority", () => {
  for (const command of ["/jobs", "/jobs pause 1", "/jobs resume 1", "/jobs rm 1", sentinel]) {
    const result = runWorker(command);
    assert.notEqual(result.status,0);
    assert.equal(result.plan,result.original);
    assert.equal(result.called,false);
    assert.ok(!result.output.includes(sentinel) && !result.summary.includes(sentinel));
  }
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.match(workflow, /^  workflow_dispatch:\s*$/m);
  assert.match(workflow, /^    if: github\.event_name == 'workflow_dispatch' \|\| github\.event\.client_payload\.owner == '8576940346'$/m);
  assert.doesNotMatch(workflow, /\$\{\{[^\n]*(command|inputs\.)|^    env:|^      inputs:|^      - uses:|bot-jobs\.mjs|plans\/jobs\.json|GITHUB_STEP_SUMMARY|\bgit (push|commit|add)\b/m);
});