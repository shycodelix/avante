import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
const root = fileURLToPath(new URL('../', import.meta.url));
const skillRoot = resolve(root, 'skills/inspicado');

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(resolve(dir, entry.name)) : [resolve(dir, entry.name)]));
  return nested.flat();
}

test('skill files and Markdown links form a portable package', async () => {
  const skillFiles = await files(skillRoot);
  assert(skillFiles.some(path => path.endsWith('/SKILL.md')));
  for (const file of [...skillFiles, resolve(root, 'README.md')]) {
    if (!file.endsWith('.md')) continue;
    const text = await readFile(file, 'utf8');
    for (const [, link] of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      if (/^https?:|^#/.test(link)) continue;
      const destination = resolve(dirname(file), decodeURIComponent(link.split('#')[0]));
      assert(!relative(root, destination).startsWith('..'), `Link escapes package: ${link}`);
      assert(await stat(destination), `Broken link: ${link}`);
    }
  }
});

test('examples cover discovery, detail and continuation with replaceable IDs', async () => {
  const { examples } = JSON.parse(await readFile(resolve(skillRoot, 'references/examples.json')));
  const tools = new Set(examples.map(example => example.tool));
  assert.equal(tools.size, 22);
  const continued = examples.find(example => example.arguments.cursor);
  assert(continued, 'Include a continuation example');
  const { cursor, ...scope } = continued.arguments;
  assert(cursor.startsWith('<'), 'Never publish a real continuation token');
  assert(examples.some(example => example.tool === continued.tool &&
    JSON.stringify(example.arguments) === JSON.stringify(scope)), 'Cursor example must retain its original scope');
  for (const example of examples) {
    assert(example.scenario && example.tool && typeof example.arguments === 'object');
    assert(!('query' in example.arguments), 'MCP search uses q');
    assert((example.arguments.limit ?? 8) <= 8, 'Keep default research examples small');
  }
});

test('behavior cases have unique identities and reviewable outcomes', async () => {
  const { skill_name, evals } = JSON.parse(await readFile(resolve(root, 'tests/evals.json')));
  assert.equal(skill_name, 'inspicado');
  assert.equal(new Set(evals.map(value => value.id)).size, evals.length);
  for (const value of evals) {
    assert(value.prompt && value.preconditions && value.expected_output);
    assert(value.assertions.length > 0 && value.assertions.every(item => typeof item === 'string' && item.trim()));
  }
});
