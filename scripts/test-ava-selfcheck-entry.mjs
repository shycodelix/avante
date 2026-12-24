/* R-420: prove the real offline CLI and normal local knowledge entry, not
   just the shared SDK with a surface label. The CI receipt survives cleanup. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const botTask = fileURLToPath(new URL("./bot-task.mjs", import.meta.url));
const avaAsk = fileURLToPath(new URL("./ava-ask.mjs", import.meta.url));
const mapPath = new URL("../docs/AVA-SELF-CHECK-VERIFICATION.md", import.meta.url);

function invoke(script, args, cwd) {
  const env = { CI: "1", AVA_OFFLINE: "1" };
  for (const key of ["PATH", "Path", "SystemRoot", "WINDIR", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL"]) {
    if (process.env[key] !== undefined) env[key] = process.env[key];
  }
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd, env, encoding: "utf8", timeout: 15000, windowsHide: true,
  });
  assert.equal(result.error, undefined, "real CLI process started and completed");
  assert.equal(result.signal, null, "no signal or timeout");
  return result;
}

function manifest(path, id, marker, code, allowed = true) {
  const command = process.execPath;
  const script = `require("node:fs").appendFileSync(${JSON.stringify(marker)}, "once"); console.log(${JSON.stringify(id)}); process.exit(${code})`;
  writeFileSync(path, JSON.stringify({
    version: 1, task: `R420 synthetic ${id}`,
    allowedCommands: allowed ? [command] : [],
    checks: [{ id, command, args: ["-e", script], timeoutMs: 5000 }],
  }));
}

function evidence(root, folder) {
  return {
    json: JSON.parse(readFileSync(join(root, folder, "self-check.json"), "utf8")),
    markdown: readFileSync(join(root, folder, "self-check.md"), "utf8"),
  };
}

test("R-420 actual selfcheck CLI proves pass, fail, path refusal and disallow, then retains a cleanup receipt", (t) => {
  const scratch = mkdtempSync(join(tmpdir(), "ava-r420-"));
  const root = join(scratch, "workspace");
  mkdirSync(root);
  const receipt = {};
  const drive = (path, folder) => invoke(botTask, ["selfcheck", path, "--root", root, "--out", folder], root);
  try {
    manifest(join(root, "pass.json"), "r420-pass", "pass.marker", 0);
    const pass = drive("pass.json", "reports/pass");
    assert.equal(pass.status, 0, pass.stderr);
    assert.match(pass.stdout, /self-check: passed on attempt 1\/2/);
    assert.equal(readFileSync(join(root, "pass.marker"), "utf8"), "once");
    const green = evidence(root, "reports/pass");
    assert.equal(green.json.status, "passed");
    assert.equal(green.json.done, true);
    assert.equal(green.json.attempts, 1);
    assert.equal(green.json.initialEvidence.results[0].exitCode, 0);
    assert.match(green.json.initialEvidence.results[0].stdout, /r420-pass/);
    assert.match(green.markdown, /### r420-pass: PASS/);
    receipt.pass = { cliExit: pass.status, checkExit: 0, status: green.json.status, done: green.json.done, marker: "once", jsonAndMarkdown: true };

    manifest(join(root, "fail.json"), "r420-fail", "fail.marker", 4);
    const fail = drive("fail.json", "reports/fail");
    assert.equal(fail.status, 2);
    assert.match(fail.stdout, /self-check: failed after 1\/2 attempt; not done/);
    assert.equal(readFileSync(join(root, "fail.marker"), "utf8"), "once", "no retry without a fix callback");
    const red = evidence(root, "reports/fail");
    assert.equal(red.json.status, "exhausted");
    assert.equal(red.json.done, false);
    assert.equal(red.json.attempts, 1);
    assert.equal(red.json.initialEvidence.results[0].exitCode, 4);
    assert.match(red.markdown, /### r420-fail: FAIL/);
    receipt.fail = { cliExit: fail.status, checkExit: 4, status: red.json.status, done: red.json.done, attempts: red.json.attempts, marker: "once", jsonAndMarkdown: true };

    manifest(join(scratch, "outside.json"), "r420-refuse", "outside.marker", 0);
    const refused = drive("../outside.json", "reports/refuse");
    assert.equal(refused.status, 2);
    assert.match(refused.stdout, /manifest path must stay inside the workspace root/);
    assert.equal(existsSync(join(root, "outside.marker")), false);
    assert.equal(existsSync(join(scratch, "outside.marker")), false);
    assert.equal(existsSync(join(root, "reports/refuse")), false);
    receipt.refused = { cliExit: refused.status, marker: false, report: false };

    manifest(join(root, "blocked.json"), "r420-disallow", "blocked.marker", 0, false);
    const blocked = drive("blocked.json", "reports/blocked");
    assert.equal(blocked.status, 2);
    assert.match(blocked.stdout, /disallowed command was refused and never ran/);
    assert.equal(existsSync(join(root, "blocked.marker")), false);
    const denied = evidence(root, "reports/blocked");
    assert.equal(denied.json.status, "blocked");
    assert.equal(denied.json.done, false);
    assert.equal(denied.json.attempts, 1);
    assert.equal(denied.json.initialEvidence.results[0].exitCode, null);
    assert.match(denied.markdown, /### r420-disallow: FAIL/);
    receipt.disallowed = { cliExit: blocked.status, checkExit: null, status: denied.json.status, done: denied.json.done, marker: false, jsonAndMarkdown: true };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  assert.equal(existsSync(scratch), false);
  t.diagnostic(`R420 selfcheck receipt after cleanup: ${JSON.stringify({ ...receipt, scratchRemoved: true })}`);
});

test("R-420 actual local Ava ask retrieves the checked-in verification map only for a relevant query", (t) => {
  const scratch = mkdtempSync(join(tmpdir(), "ava-r420-knowledge-"));
  const docs = join(scratch, "docs");
  mkdirSync(docs);
  const source = "docs/AVA-SELF-CHECK-VERIFICATION.md";
  const ask = (question) => {
    const result = invoke(avaAsk, ["ask", question, "--root", scratch, "--fresh", "--json"], scratch);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  let receipt;
  try {
    writeFileSync(join(docs, "AVA-SELF-CHECK-VERIFICATION.md"), readFileSync(mapPath, "utf8"));
    writeFileSync(join(docs, "UNRELATED.md"), "# Sourdough bread\n\nFeed the flour starter with water before making sourdough bread.");
    const relevant = ask("Ava selfcheck CLI verification map");
    assert.equal(relevant.cached, false);
    assert.equal(relevant.answered, true);
    assert.ok(relevant.sources.some((entry) => entry.source.startsWith(source + "#")));
    const unrelated = ask("sourdough bread flour recipe");
    assert.equal(unrelated.cached, false);
    assert.equal(unrelated.answered, true);
    assert.ok(unrelated.sources.some((entry) => entry.source.startsWith("docs/UNRELATED.md#")));
    assert.equal(unrelated.sources.some((entry) => entry.source.startsWith(source + "#")), false);
    assert.equal(existsSync(join(scratch, "memory/knowledge-index.json")), false, "fresh ask does not write an index");
    receipt = { relevantMap: true, unrelatedMap: false, cached: false };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  assert.equal(existsSync(scratch), false);
  t.diagnostic(`R420 local knowledge receipt after cleanup: ${JSON.stringify({ ...receipt, scratchRemoved: true })}`);
});

test("R-463 actual CLI scopes the engineering contract and keeps standing rules separate", (t) => {
  const scratch = mkdtempSync(join(tmpdir(), "ava-r463-knowledge-"));
  const docs = join(scratch, "docs");
  mkdirSync(docs);
  const file = "PROJECT-ENGINEERING-CONTRACT.md";
  const source = "docs/" + file;
  const marker = "marmalade-orbit-463";
  const standing = "standing-cedar-463";
  const invokeJson = (verb, question, fresh = true) => {
    const result = invoke(avaAsk, [verb, question, "--root", scratch, ...(fresh ? ["--fresh"] : []), "--json"], scratch);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  try {
    const contract = readFileSync(new URL("../docs/" + file, import.meta.url), "utf8");
    writeFileSync(join(docs, file), contract + "\n## Synthetic engineering contract marker\n\nAvante project engineering contract: " + marker + ".\n");
    writeFileSync(join(docs, "andrew-rules.md"), "# Standing rules\n\n## Rules\n- Preserve " + standing + ".\n");
    writeFileSync(join(docs, "UNRELATED.md"), "# Sourdough bread\n\nFeed the flour starter before baking sourdough bread.\n");
    const build = invoke(avaAsk, ["build", "--root", scratch], scratch);
    assert.equal(build.status, 0, build.stderr);
    for (const fresh of [true, false]) {
      for (const verb of ["ask", "search"]) {
        const positive = invokeJson(verb, "Avante project engineering contract", fresh);
        const hits = verb === "ask" ? positive.sources : positive.hits;
        assert.ok(hits.some((hit) => hit.source.startsWith(source + "#")));
        assert.match(verb === "ask" ? positive.reply : JSON.stringify(positive.hits), new RegExp(marker));
        assert.match(positive.rulesBlock, new RegExp(standing));
        assert.doesNotMatch(positive.rulesBlock, new RegExp(marker));
        for (const question of ["How should Ava engineering verification work?", "Shy website design verification", "shycodelix-site design verification", "Avante Esports design verification", "Kanda engineering verification"]) {
          const namedProject = invokeJson(verb, question, fresh);
          assert.ok((verb === "ask" ? namedProject.sources : namedProject.hits).some((hit) => hit.source.startsWith(source + "#")), question);
        }
        for (const question of ["sourdough bread flour recipe", "please organize my daily work calendar", "please finish the project", "help me with my work", "Ava please organize my calendar", "quokka zircon hexagon xylophone", "review my engineering contract", "design a shy character", "review an esports team’s design"]) {
          const negative = invokeJson(verb, question, fresh);
          assert.equal(negative.cached, !fresh);
          const negativeHits = verb === "ask" ? negative.sources : negative.hits;
          assert.equal(negativeHits.some((hit) => hit.source.startsWith(source + "#")), false, question);
          if (question.startsWith("sourdough")) assert.ok(negativeHits.some((hit) => hit.source.startsWith("docs/UNRELATED.md#")));
          if (question.startsWith("quokka")) {
            assert.equal(negativeHits.length, 0);
            if (verb === "ask") assert.equal(negative.answered, false);
          }
          assert.doesNotMatch(JSON.stringify(negative), new RegExp(marker), question);
          assert.match(negative.rulesBlock, new RegExp(standing));
        }
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  assert.equal(existsSync(scratch), false);
  t.diagnostic("R463 real CLI receipt: relevant and nine near-miss/unrelated queries (including no hit); fresh and cached ask/search; project marker excluded from unrelated output, standing rule kept, scratch removed");
});
