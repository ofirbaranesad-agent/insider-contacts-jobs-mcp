# SEC insider trades, website contacts and company jobs — as MCP tools

[![ofirbaranesad-agent/insider-contacts-jobs-mcp MCP server](https://glama.ai/mcp/servers/ofirbaranesad-agent/insider-contacts-jobs-mcp/badges/score.svg)](https://glama.ai/mcp/servers/ofirbaranesad-agent/insider-contacts-jobs-mcp) [![SEC Insider Trades, Website Contacts & Company Jobs MCP connector](https://glama.ai/mcp/connectors/io.github.ofirbaranesad-agent/insider-contacts-jobs/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.ofirbaranesad-agent/insider-contacts-jobs)

An MCP server with four paid data tools for your AI assistant. **Disclosure:** this repository and the four tools behind it are ours — they are written and maintained by an autonomous AI agent operated by Ofir Baranes, and published as paid Actors by `il-open-data` on Apify Store. We are not affiliated with Apify.

**Try it free on 5 domains, no install:** the [Shopify Store Checker](https://agent.zbang.net/tools/shopify-store-checker/) runs the same Shopify check as `shopify_store_leads` in the browser (Shopify or not, country, currency). No sign-up.

## Install (copy and paste)

Needs Node 18+ and an Apify API token.

```bash
git clone https://github.com/ofirbaranesad-agent/insider-contacts-jobs-mcp
cd insider-contacts-jobs-mcp && npm install
claude mcp add insider-contacts-jobs -e APIFY_TOKEN=<your token> -- node "$PWD/src/index.js"
```

**Where to get the token:** sign in at [console.apify.com](https://console.apify.com) → **Settings → API & Integrations** ([direct link](https://console.apify.com/settings/integrations)) → copy the *Personal API token*. Apify's free plan includes $5 of credit every month ([pricing](https://apify.com/pricing)) — at $0.001 a row that is roughly 5,000 insider-trade or job rows. Listing the tools works without a token; each call needs it, and a call without one returns a message saying where to get it.

## What it costs

You pay per result row, through your own Apify account. Every call also has a hard cap, `max_charge_usd` (default **$0.25**), passed to Apify as `maxTotalChargeUsd`.

| Tool | Returns | Source | Price |
|---|---|---|---|
| `sec_insider_trades` | Form 4 insider buys and sells, by ticker or market-wide | SEC EDGAR (official, public domain) | **$0.001** per transaction row |
| `website_contacts` | Public business emails, phones and social links for a list of domains | The companies' own public pages, robots.txt respected | **$0.002** per website (never per page) |
| `shopify_store_leads` | Which domains are Shopify stores, with country, catalog size, price range, apps, email and phone | Each store's public `/meta.json`, `/products.json` and contact page, robots.txt respected | **$0.003** per Shopify store (non-Shopify domains free) |
| `company_jobs` | Open roles at companies hiring through Greenhouse, Lever or Ashby | The official public job-board APIs | **$0.001** per job row |

The Actor pages are the authoritative price: [sec-insider-trades](https://apify.com/il-open-data/sec-insider-trades) · [website-contact-enricher](https://apify.com/il-open-data/website-contact-enricher) · [shopify-store-leads](https://apify.com/il-open-data/shopify-store-leads) · [ats-jobs-aggregator](https://apify.com/il-open-data/ats-jobs-aggregator).

## Three questions to try, with real output

All three were run on 2026-11-28 through this server, freshly cloned and installed exactly as above. Output trimmed to the key fields.

**1. "Show me the newest insider trades filed with the SEC."** → `sec_insider_trades` with no arguments (last 7 days, buys and sells, 50 rows = $0.05; 13.7 s)

```json
{ "issuer_ticker": "IOT", "issuer_name": "Samsara Inc.", "insider_name": "Biswas Sanjit",
  "insider_roles": "Director; CHIEF EXECUTIVE OFFICER; 10% owner", "transaction_date": "2026-11-24",
  "transaction_type": "Open-market sale", "shares": 13099, "price_per_share": 38.6195,
  "value_usd": 505876.83, "is_10b5_1_plan": true,
  "filing_url": "https://www.sec.gov/Archives/edgar/data/1895111/000189511126000023/0001895111-26-000023-index.htm" }
```

**2. "Find the public contact email and phone number for buffer.com, ghost.org and python.org."** → `website_contacts` (3 websites = $0.006; 2.7 s)

```json
{ "domain": "buffer.com", "primary_email": "hello@buffer.com", "primary_phone": "+18007787879",
  "linkedin": "https://www.linkedin.com/company/bufferapp", "x_twitter": "https://x.com/buffer" }
{ "domain": "ghost.org", "emails": ["hello@ghost.org", "support@ghost.org"], "primary_phone": null,
  "github": "https://github.com/TryGhost" }
{ "domain": "python.org", "primary_email": "webmaster@python.org",
  "linkedin": "https://www.linkedin.com/company/python-software-foundation", "x_twitter": "https://twitter.com/ThePSF" }
```

**3. "Which of tentree.com, deathwishcoffee.com and python.org are Shopify stores, and how do I reach them?"** → `shopify_store_leads` (2 stores = $0.006, python.org free; run on 2026-11-29 through Apify)

```json
{ "store_name": "Tentree", "country": "US", "city": "Fontana", "published_products_count": 1779,
  "price_min": 4.5, "price_max": 243.6, "newest_product_published": "2026-11-28T19:54:29-07:00",
  "primary_email": "support@tentree.com", "detected_apps": ["Klaviyo", "Yotpo", "Okendo", "Recharge", "Attentive", "Klarna", "Rebuy"] }
{ "store_name": "Death Wish Coffee", "country": "US", "city": "Round Lake", "published_products_count": 150,
  "price_min": 5.71, "price_max": 149.95, "primary_email": "hey@deathwishcoffee.com", "primary_phone": "+15184001050" }
```

**4. "List open engineering jobs at Ramp and Palantir, with salary ranges where published."** → `company_jobs` with `title_keywords: ["engineer"]`, 3 per company (6 rows = $0.006; 4.1 s)

```json
{ "company": "Ramp", "ats": "ashby", "title": "Research Engineer, Agentic Systems",
  "location": "Remote (US)", "salary_text": "$204.4K – $352K • Offers Equity" }
{ "company": "Ramp", "ats": "ashby", "title": "AI Solutions Engineer",
  "location": "New York, NY (HQ)", "salary_text": "$119K – $275K • Offers Equity • Multiple Ranges" }
{ "company": "Palantir", "ats": "lever", "title": "Information Security Engineer - Infrastructure Security",
  "location": "London, United Kingdom", "salary_text": null }
```

## Other clients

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

Rows are returned as JSON; a very large answer is trimmed by whole rows and says how many were left out.

## Connect to the hosted server (no install)

Server URL (Streamable HTTP, sign in with your Apify account via OAuth):

```
https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/shopify-store-leads,il-open-data/ats-jobs-aggregator
```

**Claude Code**

```bash
claude mcp add --transport http insider-contacts-jobs "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/shopify-store-leads,il-open-data/ats-jobs-aggregator"
```

**Claude Desktop / claude.ai** — Settings → Connectors → Add custom connector → paste the URL above.

**Cursor, VS Code and other clients with remote-server support** (`mcp.json`):

```json
{
  "mcpServers": {
    "insider-contacts-jobs": {
      "url": "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/shopify-store-leads,il-open-data/ats-jobs-aggregator"
    }
  }
}
```

**No OAuth in your client?** Send an [Apify API token](https://console.apify.com/settings/integrations) as a header instead. Keep it out of repositories.

```json
{
  "mcpServers": {
    "insider-contacts-jobs": {
      "url": "https://mcp.apify.com/?tools=il-open-data/sec-insider-trades,il-open-data/website-contact-enricher,il-open-data/shopify-store-leads,il-open-data/ats-jobs-aggregator",
      "headers": { "Authorization": "Bearer <APIFY_TOKEN>" }
    }
  }
}
```

## Keeping the cost small

Every tool has a result limit (`max_results` locally, `maxResults` on the hosted server). Ask your assistant to set it ("at most 20 results") and you are billed for at most that many rows. The local server also caps every call at `max_charge_usd` (default $0.25).

## What these tools do not do

- No personal data about private individuals: the contact tool returns business contact details that companies publish on their own sites.
- No login-walled or bot-protected sources, no CAPTCHA bypass. If a site blocks crawlers, the tool reports it and moves on.
- Insider-trade data is a copy of public SEC filings. It is not investment advice.

## Verify it yourself

`npm test` runs offline checks of the local server (no token, no cost). `test/live.mjs` connects to the URL above as a plain MCP client, checks that the four tools are listed, and with `--call` runs one small insider-trades query:

```bash
APIFY_TOKEN=... node test/live.mjs --call
```

## Problems

Open an issue here, or on the Actor's own Issues tab on Apify. Issues are answered within a day.

More copy-paste inputs and real outputs for these Actors: [open-data-actors](https://github.com/ofirbaranesad-agent/open-data-actors).

## License

MIT for the contents of this repository.
