import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import { connect, rpc, close } from './mcp-client.mjs';

const { examples } = JSON.parse(await readFile(new URL('../skills/inspicado/references/examples.json', import.meta.url)));
const ajv = new Ajv({ strict: false, validateFormats: false, allErrors: true });
const validators = new Map();

async function call(name, args = {}, inspect) {
  const validate = validators.get(name);
  assert(validate, `Missing live tool ${name}`);
  assert(validate(args), `${name}: ${ajv.errorsText(validate.errors)}`);
  const result = await rpc('tools/call', { name, arguments: args });
  assert(!result.isError, `${name} returned a tool error`);
  assert(result.structuredContent, `${name} has no structured result`);
  inspect?.(result);
  console.log(`PASS ${name}`);
  return result.structuredContent;
}
function first(data, key) {
  assert(Array.isArray(data[key]) && data[key].length, `Expected a nonempty ${key} result`);
  return data[key][0];
}
function nativeId(item) {
  assert(typeof item.id === 'string' && item.id, 'Missing native ID');
  return item.id;
}

try {
  await connect();
  const tools = [];
  let cursor;
  do {
    const page = await rpc('tools/list', cursor ? { cursor } : {});
    tools.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  for (const tool of tools) validators.set(tool.name, ajv.compile(tool.inputSchema));
  for (const example of examples) {
    const validate = validators.get(example.tool);
    assert(validate, `Missing tool: ${example.tool}`);
    assert(validate(example.arguments), `${example.scenario}: ${ajv.errorsText(validate.errors)}`);
  }
  const covered = new Set(examples.map(example => example.tool));
  for (const tool of tools) assert(covered.has(tool.name), `Add an example for ${tool.name}`);
  console.log(`PASS ${examples.length} examples against ${tools.length} live schemas`);
  const capabilities = await call('get_capabilities');
  assert(capabilities.readOnly === true, 'Expected read-only public catalog');

  const app = first(await call('search_apps', { q: 'Goodnotes', limit: 1 }), 'apps');
  const appId = nativeId(app);
  await call('get_app', { appId, limit: 2 });
  await call('get_search_filters', { kind: 'screen', app: appId });
  const screenScope = { app: appId, limit: 2 };
  const screens = await call('search_screens', screenScope);
  const screen = first(screens, 'screens');
  await call('get_screen', { screenId: nativeId(screen), appId, includeImage: true }, result => {
    const preview = result.structuredContent.preview;
    const images = result.content.filter(block => block.type === 'image');
    if (preview?.status === 'included') {
      assert(images.length && images.every(image => image.data && image.mimeType.startsWith('image/')),
        'Included preview is missing its image block');
      console.log('PASS inline image delivery (not a visual review)');
    } else {
      assert(preview?.status === 'unavailable' && preview.reason, 'Missing explicit preview fallback');
      assert.equal(images.length, 0);
      console.log(`PASS explicit media fallback: ${preview.reason}`);
    }
  });
  const resourceIds = screens.screens.map(item => item.resourceId);
  assert(resourceIds.length === 2 && resourceIds.every(id => typeof id === 'string' && id));
  const comparison = await call('compare_resources', { resourceIds });
  assert.equal(comparison.items.length, 2);
  if (screens.nextCursor) {
    const next = await call('search_screens', { ...screenScope, cursor: screens.nextCursor });
    assert(next.screens.length && next.screens.every(item => !resourceIds.includes(item.resourceId)),
      'Continuation repeated the previous resource page');
  }
  const flow = first(await call('search_flows', { app: appId, limit: 1 }), 'flows');
  await call('get_flow', { appId, flowId: nativeId(flow), limit: 2 });

  const site = first(await call('search_sites', { q: 'Mercury', limit: 1 }), 'sites');
  const siteId = nativeId(site);
  await call('get_site', { siteId, limit: 2 });
  const section = first(await call('search_sections', { site: siteId, limit: 1 }), 'sections');
  assert(section.resourceId, 'Section is missing a resource ID');
  await call('get_resource', { resourceId: section.resourceId, includeImage: false });

  const brand = first(await call('search_brands', { q: 'Recime', limit: 1 }), 'brands');
  const video = first(await call('search_ugc', { brand: nativeId(brand), limit: 1 }), 'videos');
  await call('get_video', { videoId: nativeId(video), includeImage: false });
  console.log('Passed read-only research paths. Media was not visually reviewed.');
} finally {
  await close();
}
