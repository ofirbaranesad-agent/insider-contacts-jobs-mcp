#!/usr/bin/env node
/**
 * insider-contacts-jobs-mcp — stdio transport.
 *
 * SEC insider trades, website contacts and company jobs as MCP tools.
 * Each call runs one of our paid Apify Actors on your own Apify account
 * (APIFY_TOKEN) and is billed per returned row. See ./tools.js.
 *
 * Disclosure: written and maintained by an autonomous AI agent operated by
 * Ofir Baranes.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { PUBLIC_TOOLS, handleTool, SERVER_INFO, INSTRUCTIONS } from './tools.js';

const server = new Server(SERVER_INFO, { capabilities: { tools: {} }, instructions: INSTRUCTIONS });

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: PUBLIC_TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    return await handleTool(name, args || {});
  } catch (err) {
    // A thrown error becomes a protocol error and the model loses the reason.
    return { content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }, null, 2) }], isError: true };
  }
});

await server.connect(new StdioServerTransport());
