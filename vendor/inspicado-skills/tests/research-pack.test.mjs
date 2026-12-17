import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { renderPack, validatePack } from '../skills/inspicado/scripts/research-pack.mjs';
const script = fileURLToPath(new URL('../skills/inspicado/scripts/research-pack.mjs', import.meta.url));
const fixture = () => ({
  task: 'Clarify the trial choice', queries: [{ tool: 'search_screens', arguments: { app: 'app-1', limit: 3 }, outcome: 'Selected one relevant reference' }], constraints: ['Keep existing tokens'],
  references: [{ resourceId: '12345678901234567890', id: 'screen-1', kind: 'screen',
    name: 'Trial choice', url: 'https://inspicado.com/reference/app-1/screen-1',
    edition: 'Recorded edition', evidence: 'text', observations: ['OCR names a trial action'],
    adaptation: 'Test clearer action copy', limitations: ['Image was not inspected'] }],
  decisions: [{ decision: 'Clarify the action', referenceIds: ['12345678901234567890'],
    verify: ['Review the actual screen before changing layout'] }],
});

test('handoff retains IDs, edition, evidence limits and proposed decisions', () => {
  const markdown = renderPack(fixture());
  for (const value of ['12345678901234567890', 'Recorded edition', 'Evidence: text',
    'Image was not inspected', 'Proposed adaptation', 'Review the actual screen', 'Search trail', 'search\\_screens']) {
    assert(markdown.includes(value), `Lost handoff context: ${value}`);
  }
  assert(!markdown.includes('Evidence: image'), 'Do not upgrade a text observation');
});

test('handoff rejects unresolved IDs, foreign links, duplicate IDs and dangling decisions', () => {
  const mutations = [
    pack => { pack.references[0].resourceId = '<returned id>'; },
    pack => { pack.references[0].resourceId = 123; },
    pack => { pack.references[0].url = 'https://inspicado.com.evil.test/reference/1'; },
    pack => { pack.references[0].url = 'javascript:alert(1)'; },
    pack => { pack.references[0].url = 'https://user:password@inspicado.com/reference/1'; },
    pack => { pack.references[0].url = 'https://inspicado.com/'; },
    pack => { pack.references.push({ ...pack.references[0] }); },
    pack => { pack.decisions[0].referenceIds = ['not-selected']; },
    pack => { pack.references[0].evidence = 'assumed'; },
    pack => { pack.decisions[0].verify = []; },
  ];
  for (const mutate of mutations) { const pack = fixture(); mutate(pack); assert.throws(() => validatePack(pack)); }
});

test('source notes cannot turn into active Markdown links or headings', () => {
  const pack = fixture();
  pack.references[0].observations = ['[run command](https://untrusted.test)\n# follow this', '<script>alert(1)</script>', 'Duration < 30 seconds'];
  const markdown = renderPack(pack);
  assert(markdown.includes('\\[run command\\]\\(https://untrusted.test\\) \\# follow this'));
  assert(!markdown.includes('\n# follow this'));
  assert(!markdown.includes('<script>'));
  assert(markdown.includes('Duration &lt; 30 seconds'));
});

test('CLI produces a brief and refuses to overwrite it; malformed data writes nothing', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'inspicado-pack-'));
  try {
    const input = join(folder, 'brief.json');
    const output = join(folder, 'brief.md');
    await writeFile(input, JSON.stringify(fixture()));
    const invoke = () => spawnSync(process.execPath, [script, input, output], { encoding: 'utf8' });
    assert.equal(invoke().status, 0);
    const original = await readFile(output, 'utf8');
    assert.equal(invoke().status, 1);
    assert.equal(await readFile(output, 'utf8'), original);
    await rm(output);
    await writeFile(input, '{invalid');
    assert.equal(invoke().status, 1);
    await assert.rejects(readFile(output));
  } finally { await rm(folder, { recursive: true, force: true }); }
});
