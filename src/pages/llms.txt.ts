import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const base = site ? site.toString().replace(/\/$/, '') : 'https://docs.crawlmark.report';

  const content = `\
# Crawlmark Docs

> Authoritative reference for Crawlmark scanning criteria, scoring, and checks.

Crawlmark scans web pages for AI-crawler accessibility across four layers: crawl access, renderability, structured data, and advanced signals. Every scan obeys robots.txt, and a site that keeps our crawler out is not scanned or scored. Scores are expressed as an Open Score (0–100, higher is better) and a Blocking Score (0–100, higher means AI crawlers are blocked more effectively).

## Machine-readable interfaces

- [MCP endpoint](${base}/mcp): Model Context Protocol server — tool-based programmatic access to Crawlmark docs data
- [NLWeb endpoint](${base}/ask): Natural-language query interface over Crawlmark documentation (NLWeb protocol)

## Scoring

- [Scoring Overview](${base}/scores/overview/): How Open Score and Blocking Score are calculated
- [Open Score](${base}/scores/open-score/): Definition and component breakdown of the Open Score
- [Blocking Score](${base}/scores/blocking-score/): Definition and component breakdown of the Blocking Score

## Checks

- [Layer 1 — Crawl Access](${base}/checks/layer-1/): robots.txt, per-agent access, llms.txt, sitemap, and CDN/WAF detection
- [Layer 2 — Renderability](${base}/checks/layer-2/): Text content, headings, and image alt text available in raw HTML without JavaScript
- [Layer 3 — Structured Data](${base}/checks/layer-3/): JSON-LD, Open Graph, meta description, canonical tag, Twitter card, and RSS/Atom feed
- [Layer 4 — Advanced](${base}/checks/layer-4/): AI plugin manifest, and MCP, NLWeb, A2A, and chat API endpoints documented in llms.txt

## Reference

- [Check Statuses](${base}/reference/check-statuses/): Meaning of pass, warn, fail, info, and skip statuses, and of the results Not scanned, Not checked, and Scan failed
- [Our Crawler and robots.txt](${base}/reference/robots-txt/): User agent, how robots.txt is obeyed, and how to block or allow the crawler
- [Scan Limits](${base}/reference/limits/): Size, structure, and time limits of a scan, and what happens at each
- [URL Resolution](${base}/reference/url-resolution/): How Crawlmark follows redirects to find the canonical host before scanning
- [Execution Order](${base}/reference/execution-order/): The order in which a scan fetches resources and evaluates checks
`;

  return new Response(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
