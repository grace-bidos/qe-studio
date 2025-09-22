import { spawn } from 'node:child_process';

// Minimal MCP stdio client to send initialize and await response
// Usage: GITHUB_TOKEN=... node scripts/mcp/github-check.mjs

const SERVER_PKG = '@modelcontextprotocol/server-github';
const PROTOCOL_VERSION = process.env.MCP_PROTOCOL_VERSION || '2024-11-05';
const hasTokenEnv = Boolean(process.env.GITHUB_TOKEN);
const INIT_REQ = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: PROTOCOL_VERSION,
    clientInfo: { name: 'qe-studio-mcp-check', version: '0.1.0' },
    capabilities: {},
    // If a token is provided, pass it along for servers that require auth at init
    ...(hasTokenEnv
      ? { authorization: { type: 'bearer', token: process.env.GITHUB_TOKEN } }
      : {})
  }
};

function encodeMessage(obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  const header = Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'utf8');
  return Buffer.concat([header, body]);
}

function parseFrames(buffer) {
  const messages = [];
  let offset = 0;
  while (true) {
    const headerEnd = buffer.indexOf('\r\n\r\n', offset, 'utf8');
    if (headerEnd === -1) break;
    const headerStr = buffer.toString('utf8', offset, headerEnd);
    const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
    if (!match) break;
    const length = parseInt(match[1], 10);
    const bodyStart = headerEnd + 4;
    const bodyEnd = bodyStart + length;
    if (buffer.length < bodyEnd) break; // wait for more data
    const jsonStr = buffer.toString('utf8', bodyStart, bodyEnd);
    try {
      messages.push(JSON.parse(jsonStr));
    } catch (e) {
      messages.push({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error', data: jsonStr } });
    }
    offset = bodyEnd;
  }
  return { messages, rest: buffer.slice(offset) };
}

async function main() {
  const env = { ...process.env };
  // Force npm cache to a workspace-local directory to avoid EACCES on ~/.npm
  if (!env.NPM_CONFIG_CACHE) {
    env.NPM_CONFIG_CACHE = new URL('../../.npm-cache', import.meta.url).pathname;
  }
  const hasToken = Boolean(env.GITHUB_TOKEN);

  console.log('Starting GitHub MCP server via npx:', SERVER_PKG);
  if (!hasToken) {
    console.warn('Warning: GITHUB_TOKEN is not set. Some operations may be limited.');
  }

  // Use npx to execute the actual binary so stdio connects to the server process
  const child = spawn('npx', ['-y', '--package', SERVER_PKG, 'mcp-server-github'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env,
  });

  let outBuf = Buffer.alloc(0);
  let errBuf = '';
  let responded = false;

  const timeoutMs = Number(process.env.MCP_CHECK_TIMEOUT_MS || 25000);
  const timer = setTimeout(() => {
    console.error('Timeout: No response from server within', timeoutMs, 'ms');
    if (errBuf) {
      console.error('Stderr so far:\n', errBuf.slice(0, 1000));
    }
    try { child.kill('SIGKILL'); } catch {}
    process.exit(1);
  }, timeoutMs);

  child.stdout.on('data', (chunk) => {
    outBuf = Buffer.concat([outBuf, chunk]);
    const { messages, rest } = parseFrames(outBuf);
    outBuf = rest;
    for (const msg of messages) {
      if (msg.id === INIT_REQ.id) {
        responded = true;
        clearTimeout(timer);
        if (msg.result) {
          console.log('MCP initialize: OK');
          console.log('Server capabilities:', JSON.stringify(msg.result?.capabilities ?? {}, null, 2));
          try { child.kill('SIGTERM'); } catch {}
          process.exit(0);
        } else if (msg.error) {
          console.log('MCP initialize: Server responded with error (server is reachable)');
          console.log('Error:', JSON.stringify(msg.error, null, 2));
          try { child.kill('SIGTERM'); } catch {}
          process.exit(0);
        }
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    const s = chunk.toString();
    errBuf += s;
    // Mirror stderr lines to console for easier diagnostics
    for (const line of s.split('\n')) {
      if (line.trim()) console.error('[server]', line.trim());
    }
  });

  child.on('error', (err) => {
    clearTimeout(timer);
    console.error('Failed to start server:', err.message);
    if (errBuf) console.error(errBuf);
    process.exit(1);
  });

  child.on('exit', (code) => {
    clearTimeout(timer);
    if (!responded) {
      console.error('Server exited before responding. Exit code:', code);
      if (errBuf) console.error(errBuf);
      process.exit(code ?? 1);
    }
  });

  // Send initialize shortly after spawn to ensure the server read loop is ready
  const initMsg = encodeMessage(INIT_REQ);
  setTimeout(() => {
    try {
      child.stdin.write(initMsg);
      console.log('Sent initialize request');
    } catch (e) {
      console.error('Failed to write initialize:', e.message);
    }
  }, 500);
  // Re-send once more as a fallback
  setTimeout(() => {
    try {
      child.stdin.write(initMsg);
      console.log('Re-sent initialize request');
    } catch {}
  }, 2500);
}

main().catch((e) => {
  console.error('Unexpected error:', e);
  process.exit(1);
});
