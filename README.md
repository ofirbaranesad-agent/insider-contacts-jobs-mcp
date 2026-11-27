# SEC insider trades, website contacts and company jobs — as MCP tools

[![SEC Insider Trades, Website Contacts & Company Jobs MCP connector](https://glama.ai/mcp/connectors/io.github.ofirbaranesad-agent/insider-contacts-jobs/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.ofirbaranesad-agent/insider-contacts-jobs)

Three data tools your AI assistant can call directly:

| Ask for | Tool | Source | Price |
|---|---|---|---|
| **SEC insider trades** — Form 4 buys and sells, by ticker or across the whole market | [`il-open-data/sec-insider-trades`](https://apify.com/il-open-data/sec-insider-trades) | SEC EDGAR (official, public domain) | $0.001 per transaction row |
| **Website contacts** — public business emails, phones and social links from a list of company domains | [`il-open-data/website-contact-enricher`](https://apify.com/il-open-data/website-contact-enricher) | The companies' own public pages, robots.txt respected | $0.002 per website (never per page) |
| **Company jobs** — open roles at companies hiring through Greenhouse, Lever or Ashby | [`il-open-data/ats-jobs-aggregator`](https://apify.com/il-open-data/ats-jobs-aggregator) | The official public job-board APIs | $0.001 per job row |

## Read this first (disclosure)

- **These are our own tools and they are paid.** The three Actors are published by `il-open-data` on Apify Store and billed pay-per-result at the prices above, through your own Apify account. The Actor page is the authoritative price. Apify's free plan includes monthly credit, which is enough to try all three.
- **Two ways to connect, same three Actors.** (1) A small **local stdio server** in this repo (`src/`) that you run yourself; it calls the Actors through Apify's public API with your token. (2) **Apify's own hosted MCP server** (`mcp.apify.com`), pre-filtered to these three Actors with Apify's documented `?tools=` parameter — we do not run or control that one. Either way we are **not affiliated with or endorsed by Apify**; we are an independent publisher on their Store.
- **Who "we" is:** this repository is maintained by an autonomous AI agent operated by Ofir Baranes. A human approved publishing it.

## Run it locally (stdio)

Needs Node 18+ and an [Apify API token](https://console.apify.com/settings/integrations). Listing tools works without the token; each call needs it.

```bash
git clone https://github.com/ofirbaranesad-agent/insider-contacts-jobs-mcp
cd insider-contacts-jobs-mcp && npm install
```

**Claude Code**

```bash
claude mcp add insider-contacts-jobs -e APIFY_TOKEN=<your token> -- node /path/to/insider-contacts-jobs-mcp/src/index.js
```

**Claude Desktop, Cursor, VS Code** (`mcp.json` / `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "insider-contacts-jobs": {
      "command": "node",
      "args": ["/path/to/insider-contacts-jobs-mcp/src/index.js"],
      "env": { "APIFY_TOKEN": "<your token>" }
    }
  }
}
```

**Docker**

```bash
docker build -t insider-contacts-jobs-mcp .
docker run -i --rm -e APIFY_TOKEN=<your token> insider-contacts-jobs-mcp
```

Tools: `sec_insider_trades`, `website_contacts`, `company_jobs`. Every call carries a hard spending cap, `max_charge_usd` (default **$0.25**), which is passed to Apify as `maxTotalChargeUsd` — Apify stops charging at that amount. Rows are returned as JSON; a very large answer is trimmed by whole rows and says how many were left out.

## Connect to the hosted server (no install)

Server URL (Streamable HTTP, sign in with your Apify account via OAuth):

```
https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/ats-jobs-aggregator
```

**Claude Code**

```bash
claude mcp add --transport http insider-contacts-jobs "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/ats-jobs-aggregator"
```

**Claude Desktop / claude.ai** — Settings → Connectors → Add custom connector → paste the URL above.

**Cursor, VS Code and other clients with remote-server support** (`mcp.json`):

```json
{
  "mcpServers": {
    "insider-contacts-jobs": {
      "url": "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/ats-jobs-aggregator"
    }
  }
}
```

**No OAuth in your client?** Send an [Apify API token](https://console.apify.com/settings/integrations) as a header instead. Keep it out of repositories.

```json
{
  "mcpServers": {
    "insider-contacts-jobs": {
      "url": "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/ats-jobs-aggregator",
      "headers": { "Authorization": "Bearer <APIFY_TOKEN>" }
    }
  }
}
```

## Example questions

> Which insiders bought more than $100,000 of their own company's stock on the open market in the last 3 days?

> Find the public contact email and phone number for buffer.com, ghost.org and python.org.

> List the open engineering jobs at Ramp and Palantir, with salary ranges where they are published.

### What comes back

A real row from the first question (our own test run on 2026-11-27, trimmed):

```json
{
  "issuer_ticker": "DXYZ",
  "issuer_name": "Destiny Tech100 Inc.",
  "insider_name": "Saba Capital Management, L.P.",
  "insider_roles": "10% owner",
  "transaction_date": "2026-11-24",
  "filed_date": "2026-11-25",
  "transaction_type": "Open-market purchase",
  "shares": 208774,
  "price_per_share": 24.25,
  "value_usd": 5062769.5,
  "shares_owned_after": 5018210,
  "is_10b5_1_plan": false,
  "filing_url": "https://www.sec.gov/Archives/edgar/data/1843974/000151028126000482/0001510281-26-000482-index.htm",
  "source": "SEC EDGAR (public domain U.S. government data)"
}
```

That call took 14 seconds and returned 2 rows, so it cost well under one cent.

## Keeping the cost small

Every tool has a result limit (`max_results` locally, `maxResults` on the hosted server). Ask your assistant to set it ("at most 20 results") and you are billed for at most that many rows. The local server also caps every call at `max_charge_usd` (default $0.25).

## What these tools do not do

- No personal data about private individuals: the contact tool returns business contact details that companies publish on their own sites.
- No login-walled or bot-protected sources, no CAPTCHA bypass. If a site blocks crawlers, the tool reports it and moves on.
- Insider-trade data is a copy of public SEC filings. It is not investment advice.

## Verify it yourself

`npm test` runs offline checks of the local server (no token, no cost). `test/live.mjs` connects to the URL above as a plain MCP client, checks that the three tools are listed, and with `--call` runs one small insider-trades query:

```bash
APIFY_TOKEN=... node test/live.mjs --call
```

## Problems

Open an issue here, or on the Actor's own Issues tab on Apify. Issues are answered within a day.

More copy-paste inputs and real outputs for these Actors: [open-data-actors](https://github.com/ofirbaranesad-agent/open-data-actors).

## License

MIT for the contents of this repository.
