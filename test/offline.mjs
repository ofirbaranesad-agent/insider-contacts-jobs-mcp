// Offline checks: stdio handshake + tool list with no token, the no-token error,
// input mapping, and the charge cap reaching the Apify URL. No network, no cost.
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { handleTool } from '../src/tools.js';

const env = { ...process.env }; delete env.APIFY_TOKEN;
const client = new Client({ name: 'offline-test', version: '0' });
await client.connect(new StdioClientTransport({ command: 'node', args: ['src/index.js'], env }));
const { tools } = await client.listTools();
assert.deepEqual(tools.map((t) => t.name), ['sec_insider_trades', 'website_contacts', 'shopify_store_leads', 'company_jobs']);
assert.ok(tools.every((t) => !('actor' in t) && !('toInput' in t)), 'routing fields leaked into tools/list');
const r = await client.callTool({ name: 'website_contacts', arguments: { websites: ['ghost.org'] } });
assert.equal(r.isError, true); assert.match(r.content[0].text, /APIFY_TOKEN is not set/);
await client.close();

// Negative control: missing required list is refused before any network call.
let called = false;
const spy = async (url, init) => { called = { url, init }; return new Response('[{"a":1}]', { status: 200 }); };
const bad = await handleTool('company_jobs', { companies: [] }, { token: 't', fetchImpl: spy });
assert.equal(bad.isError, true); assert.equal(called, false);

// Mapping + cap.
const ok = await handleTool('sec_insider_trades', { tickers: ['NVDA'], max_results: 5, max_charge_usd: 0.01 }, { token: 't', fetchImpl: spy });
const u = new URL(called.url);
assert.equal(u.pathname, '/v2/acts/il-open-data~sec-insider-trades/run-sync-get-dataset-items');
assert.equal(u.searchParams.get('maxItems'), '5'); assert.equal(u.searchParams.get('maxTotalChargeUsd'), '0.01');
const body = JSON.parse(called.init.body);
assert.equal(body.mode, 'tickers'); assert.deepEqual(body.tickers, ['NVDA']);
assert.equal(called.init.headers.authorization, 'Bearer t');
assert.equal(JSON.parse(ok.content[0].text).rows, 1);
await handleTool('sec_insider_trades', {}, { token: 't', fetchImpl: spy });
assert.equal(JSON.parse(called.init.body).mode, 'latest');

// Shopify tool: domains map to the Actor input, maxItems = number of domains.
await handleTool('shopify_store_leads', { domains: ['tentree.com', 'python.org'], max_charge_usd: 0.02 }, { token: 't', fetchImpl: spy });
const su = new URL(called.url);
assert.equal(su.pathname, '/v2/acts/il-open-data~shopify-store-leads/run-sync-get-dataset-items');
assert.equal(su.searchParams.get('maxItems'), '2');
assert.deepEqual(JSON.parse(called.init.body), { domains: ['tentree.com', 'python.org'], includeContacts: true, maxResults: 2 });
called = false;
assert.equal((await handleTool('shopify_store_leads', { domains: [] }, { token: 't', fetchImpl: spy })).isError, true); assert.equal(called, false);

// Apify error surfaces with its message.
const e = await handleTool('website_contacts', { websites: ['x.com'] }, { token: 't', fetchImpl: async () => new Response('{"error":{"message":"User was not found or authentication token is not valid"}}', { status: 401 }) });
assert.equal(e.isError, true); assert.match(e.content[0].text, /not valid \(check APIFY_TOKEN\)/);

// Oversized answer is trimmed by whole rows and says so.
const big = Array.from({ length: 400 }, (_, i) => ({ i, pad: 'x'.repeat(400) }));
const t = await handleTool('company_jobs', { companies: ['ramp'] }, { token: 't', fetchImpl: async () => new Response(JSON.stringify(big)) });
const tj = JSON.parse(t.content[0].text);
assert.ok(tj.items.length < 400 && /all 400 were charged/.test(tj.truncated));
console.log('offline: all checks passed');
