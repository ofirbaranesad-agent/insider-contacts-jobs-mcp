// Live check against Apify's hosted MCP server: lists the four Actor tools and,
// with --call, runs one tiny paid-path call. Token comes from APIFY_TOKEN or the
// Apify CLI login file; it is never printed.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';

const URL_ = 'https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/shopify-store-leads,il-open-data/ats-jobs-aggregator';
const token = process.env.APIFY_TOKEN || cliToken();
let sid = null, id = 0;

async function rpc(method, params, notify = false) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + token };
  if (sid) headers['mcp-session-id'] = sid;
  const body = { jsonrpc: '2.0', method, params };
  if (!notify) body.id = ++id;
  const r = await fetch(URL_, { method: 'POST', headers, body: JSON.stringify(body) });
  sid = r.headers.get('mcp-session-id') || sid;
  if (notify) return null;
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 300)}`);
  const data = text.startsWith('{') ? text : text.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5)).filter(l => l.includes('"id"')).pop();
  const msg = JSON.parse(data);
  if (msg.error) throw new Error(JSON.stringify(msg.error));
  return msg.result;
}

const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'il-open-data-selftest', version: '1.0.0' } });
console.log('server:', init.serverInfo.name, init.serverInfo.version);
await rpc('notifications/initialized', {}, true);
const { tools } = await rpc('tools/list', {});
console.log('tools:', tools.map(t => t.name).join(', '));
const want = ['sec-insider-trades', 'website-contact-enricher', 'shopify-store-leads', 'ats-jobs-aggregator'];
const missing = want.filter(w => !tools.some(t => t.name.includes(w)));
if (missing.length) { console.error('MISSING:', missing); process.exit(1); }

if (process.argv.includes('--call')) {
  const tool = tools.find(t => t.name.includes('sec-insider-trades'));
  if (process.argv.includes('--schema')) console.log(JSON.stringify(tool.inputSchema).slice(0, 1500));
  const res = await rpc('tools/call', { name: tool.name, arguments: { mode: 'latest', daysBack: 3, transactionCodes: ['P'], minValueUsd: 100000, maxFilings: 40, maxResults: 3 } });
  const out = res.content.map(c => c.text || '').join('\n');
  console.log('isError:', !!res.isError, '| chars:', out.length);
  console.log(out.slice(0, 1800));
  if (res.isError) process.exit(1);
}

function cliToken() {
  const a = JSON.parse(readFileSync(homedir() + '/.apify/auth.json', 'utf8'));
  return a.token || a.profiles[a.activeProfile].token;
}
