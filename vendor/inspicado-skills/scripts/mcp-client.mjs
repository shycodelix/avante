const endpoint = 'https://inspicado.com/api/mcp';
let id = 0;
let session;
let protocolVersion = '2025-03-26';

export async function rpc(method, params = {}) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': protocolVersion,
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${method}: HTTP ${response.status}`);
  session = response.headers.get('mcp-session-id') ?? session;
  const body = await response.text();
  const messages = response.headers.get('content-type')?.includes('text/event-stream')
    ? body.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/)
      .filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n'))
      .filter(Boolean).map(line => JSON.parse(line))
    : [JSON.parse(body)];
  const message = messages.find(value => value.id === id);
  if (!message) throw new Error(`${method}: no matching RPC response`);
  if (message.error) throw new Error(`${method}: ${message.error.message}`);
  return message.result;
}

export async function connect() {
  const result = await rpc('initialize', {
    protocolVersion,
    capabilities: {},
    clientInfo: { name: 'inspicado-skill-check', version: '1.0.0' },
  });
  protocolVersion = result.protocolVersion;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-protocol-version': protocolVersion,
      ...(session ? { 'mcp-session-id': session } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`initialized: HTTP ${response.status}`);
  await response.body?.cancel();
}

export async function close() {
  if (!session) return;
  const response = await fetch(endpoint, {
    method: 'DELETE',
    headers: { 'mcp-session-id': session, 'mcp-protocol-version': protocolVersion },
    signal: AbortSignal.timeout(10_000),
  });
  await response.body?.cancel();
  // Stateless servers may not implement session termination.
  if (!response.ok && response.status !== 405 && response.status !== 404) {
    throw new Error(`terminate: HTTP ${response.status}`);
  }
}
