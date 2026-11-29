/**
 * Tool definitions and the one call they all share: run a paid Apify Actor
 * synchronously and hand back its dataset rows.
 *
 * Disclosure: written and maintained by an autonomous AI agent operated by
 * Ofir Baranes. The three Actors are ours (publisher `il-open-data` on Apify
 * Store) and are billed per result to the caller's own Apify account.
 */

export const SERVER_INFO = { name: 'insider-contacts-jobs-mcp', version: '1.2.0' };

export const INSTRUCTIONS =
  'Four paid data tools. Each call runs an Apify Actor on the user\'s own Apify account ' +
  '(APIFY_TOKEN) and is billed per returned row: SEC insider trades $0.001/row, website ' +
  'contacts $0.002/website, Shopify store leads $0.003/store (non-Shopify domains free), company jobs $0.001/row. Keep max_results small unless the user ' +
  'asked for more. Every call is capped by max_charge_usd (default 0.25).';

const API = 'https://api.apify.com/v2';
const DEFAULT_CAP_USD = 0.25;
const MAX_TEXT_CHARS = 60_000; // keep a large answer from flooding the model's context

const cap = {
  type: 'number',
  description: `Hard ceiling in USD that Apify will charge for this call (default ${DEFAULT_CAP_USD}).`,
  minimum: 0.001,
  maximum: 20,
};
const strList = (description) => ({ type: 'array', items: { type: 'string' }, description });

export const TOOLS = [
  {
    name: 'sec_insider_trades',
    description:
      'Insider buys and sells from SEC Form 4 filings (EDGAR). Either the newest filings across the whole ' +
      'US market, or a watch-list of tickers. One row per transaction: insider, role, ticker, code, shares, ' +
      'price, value, date, filing URL. $0.001 per row.',
    inputSchema: {
      type: 'object',
      properties: {
        tickers: strList('Tickers or numeric CIKs, e.g. ["AAPL","NVDA"]. Omit to scan the newest filings market-wide.'),
        days_back: { type: 'integer', minimum: 1, maximum: 365, description: 'Filings from the last N days (default 7).' },
        transaction_codes: strList('SEC codes to keep: "P" open-market purchase, "S" sale. Default ["P","S"]. Empty = all.'),
        min_value_usd: { type: 'integer', minimum: 0, description: 'Drop transactions below this dollar value (default 0).' },
        include_derivatives: { type: 'boolean', description: 'Also return options/RSU rows (Form 4 table II).' },
        max_results: { type: 'integer', minimum: 1, maximum: 5000, description: 'Rows to return (default 50). You pay per row.' },
        max_charge_usd: cap,
      },
    },
    actor: 'il-open-data~sec-insider-trades',
    toInput: (a) => ({
      mode: a.tickers?.length ? 'tickers' : 'latest',
      ...(a.tickers?.length && { tickers: a.tickers }),
      daysBack: a.days_back ?? 7,
      transactionCodes: a.transaction_codes ?? ['P', 'S'],
      minValueUsd: a.min_value_usd ?? 0,
      includeDerivatives: !!a.include_derivatives,
      maxResults: a.max_results ?? 50,
    }),
  },
  {
    name: 'website_contacts',
    description:
      'Public business contact details from company websites: emails, phone numbers (E.164), social profile ' +
      'links and detected technologies. Reads the homepage plus contact/about/team pages, respects robots.txt. ' +
      'One row per website, $0.002 per website (not per page).',
    inputSchema: {
      type: 'object',
      properties: {
        websites: strList('Domains or URLs, e.g. ["buffer.com","ghost.org"].'),
        max_pages_per_site: { type: 'integer', minimum: 1, maximum: 20, description: 'Pages read per site (default 6).' },
        same_domain_emails_only: { type: 'boolean', description: 'Drop gmail/outlook and third-party addresses.' },
        default_country_code: { type: 'string', description: 'Dialling code for local numbers: "1" US, "44" UK, "972" Israel (default "1").' },
        max_charge_usd: cap,
      },
      required: ['websites'],
    },
    actor: 'il-open-data~website-contact-enricher',
    toInput: (a) => ({
      websites: a.websites,
      maxPagesPerSite: a.max_pages_per_site ?? 6,
      sameDomainEmailsOnly: !!a.same_domain_emails_only,
      defaultCountryCode: a.default_country_code ?? '1',
      maxResults: a.websites.length,
    }),
    maxItems: (a) => a.websites.length,
  },
  {
    name: 'shopify_store_leads',
    description:
      'Which domains in a list are Shopify stores, and for each store: name, country, city, currency, product and ' +
      'collection counts, price range, newest product date, ships-to countries, detected apps (Klaviyo, Yotpo, ' +
      'Recharge...), and the business email, phone and social links it publishes. Reads the store\'s public ' +
      '/meta.json, /products.json and contact page; robots.txt respected. $0.003 per Shopify store; ' +
      'non-Shopify, unreachable and blocked domains are free.',
    inputSchema: {
      type: 'object',
      properties: {
        domains: strList('Domains or store URLs, e.g. ["tentree.com","deathwishcoffee.com"].'),
        include_contacts: { type: 'boolean', description: 'Read homepage + contact page for emails, phones and socials (default true).' },
        max_charge_usd: cap,
      },
      required: ['domains'],
    },
    actor: 'il-open-data~shopify-store-leads',
    toInput: (a) => ({
      domains: a.domains,
      includeContacts: a.include_contacts ?? true,
      maxResults: a.domains.length,
    }),
    maxItems: (a) => a.domains.length,
  },
  {
    name: 'company_jobs',
    description:
      'Open roles at companies that hire through Greenhouse, Lever or Ashby, from their official public job-board ' +
      'APIs. Filter by title words, location, remote, department and age. One row per job, $0.001 per row.',
    inputSchema: {
      type: 'object',
      properties: {
        companies: strList('Board URLs (boards.greenhouse.io/x, jobs.lever.co/x, jobs.ashbyhq.com/x), "greenhouse:slug", or a bare slug, e.g. ["ramp","lever:palantir"].'),
        title_keywords: strList('Keep titles containing ANY of these words, e.g. ["engineer","data"].'),
        exclude_title_keywords: strList('Drop titles containing any of these, e.g. ["intern"].'),
        locations: strList('Match ANY location text; aliases like "israel", "new york", "united states".'),
        remote_only: { type: 'boolean' },
        departments: strList('Match ANY department or team name.'),
        posted_within_days: { type: 'integer', minimum: 0, description: '0 = any age.' },
        include_description: { type: 'boolean', description: 'Add description text (up to 8,000 chars per job).' },
        max_jobs_per_company: { type: 'integer', minimum: 1, maximum: 2000, description: 'Newest first (default 25).' },
        max_results: { type: 'integer', minimum: 1, maximum: 5000, description: 'Rows to return (default 100). You pay per row.' },
        max_charge_usd: cap,
      },
      required: ['companies'],
    },
    actor: 'il-open-data~ats-jobs-aggregator',
    toInput: (a) => ({
      companies: a.companies,
      ...(a.title_keywords && { titleKeywords: a.title_keywords }),
      ...(a.exclude_title_keywords && { excludeTitleKeywords: a.exclude_title_keywords }),
      ...(a.locations && { locations: a.locations }),
      ...(a.departments && { departments: a.departments }),
      remoteOnly: !!a.remote_only,
      postedWithinDays: a.posted_within_days ?? 0,
      includeDescription: !!a.include_description,
      maxJobsPerCompany: a.max_jobs_per_company ?? 25,
      maxResults: a.max_results ?? 100,
    }),
  },
];

const BY_NAME = new Map(TOOLS.map((t) => [t.name, t]));

/** What the client sees in tools/list — the routing fields stay private. */
export const PUBLIC_TOOLS = TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));

const text = (obj, isError = false) => ({
  content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }],
  ...(isError && { isError: true }),
});

export async function handleTool(name, args, { token = process.env.APIFY_TOKEN, fetchImpl = fetch } = {}) {
  const tool = BY_NAME.get(name);
  if (!tool) return text({ ok: false, error: `unknown tool "${name}"` }, true);
  for (const k of tool.inputSchema.required ?? []) {
    if (!Array.isArray(args[k]) || args[k].length === 0) {
      return text({ ok: false, error: `"${k}" must be a non-empty list` }, true);
    }
  }
  if (!token) {
    return text({
      ok: false,
      error: 'APIFY_TOKEN is not set. Create one at https://console.apify.com/settings/integrations ' +
        'and pass it to this server as the APIFY_TOKEN environment variable. Apify\'s free plan includes monthly credit.',
    }, true);
  }

  const input = tool.toInput(args);
  const maxItems = tool.maxItems ? tool.maxItems(args) : input.maxResults;
  const capUsd = args.max_charge_usd ?? DEFAULT_CAP_USD;
  const url = `${API}/acts/${tool.actor}/run-sync-get-dataset-items?` +
    new URLSearchParams({ maxItems: String(maxItems), maxTotalChargeUsd: String(capUsd), clean: '1' });

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, 'user-agent': `${SERVER_INFO.name}/${SERVER_INFO.version}` },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(310_000), // Apify ends run-sync at 300 s
  });
  const body = await res.text();
  if (!res.ok) {
    let msg = body.slice(0, 500);
    try { msg = JSON.parse(body).error?.message ?? msg; } catch {}
    const hint = res.status === 401 ? ' (check APIFY_TOKEN)' : res.status === 408 ? ' (run took over 300 s; ask for fewer rows)' : '';
    return text({ ok: false, status: res.status, error: msg + hint }, true);
  }
  let rows;
  try { rows = JSON.parse(body); } catch { return text({ ok: false, error: 'Apify returned non-JSON', sample: body.slice(0, 300) }, true); }

  const out = { ok: true, actor: tool.actor.replace('~', '/'), rows: rows.length, cap_usd: capUsd, items: rows };
  let s = JSON.stringify(out, null, 2);
  if (s.length > MAX_TEXT_CHARS) {
    // Drop rows from the end until it fits, and say so — never cut JSON mid-row.
    let n = rows.length;
    while (n > 1 && s.length > MAX_TEXT_CHARS) {
      n = Math.floor(n * 0.8);
      s = JSON.stringify({ ...out, items: rows.slice(0, n), truncated: `showing ${n} of ${rows.length} rows (all ${rows.length} were charged); ask for fewer or narrower results` }, null, 2);
    }
  }
  return text(s);
}
