# Crawlmark Scanning Criteria

**Version: 3.1.0**  
**Last updated: 2027-01-01**

This document is the authoritative reference for every check Crawlmark performs, how results are scored, and why each signal matters. It is intended as source material for user-facing documentation. Any change to scanning logic must update this document and increment the version number.

---

## Overview

Every completed scan produces two scores and a stance classification:

| Output | Range | Meaning |
|---|---|---|
| **Open score** | 0–100 | How well the site serves AI crawlers |
| **Blocking score** | 0–100 | How effectively the site blocks AI crawlers |
| **Stance** | OPEN / MIXED / BLOCKING / UNKNOWN | Derived from robots.txt agent rules |

A site whose robots.txt keeps our crawler out, or cannot be read, is not scanned and gets no scores. See [Obeying robots.txt](#obeying-robotstxt).

The two scores are independent. A site can score high on both (blocks most agents intentionally via a well-structured robots.txt, but also has excellent structured data for the agents it does allow). The UI lets the user toggle between modes.

---

## Check statuses

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes — full point |
| `warn` | Partially met or best-practice gap | Yes — half point |
| `fail` | Criterion not met | Yes — zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Could not be evaluated, or not checked because of robots.txt or a [size limit](#limits) | No |

---

## Obeying robots.txt

Crawlmark reads a host's robots.txt before it requests anything else from that host, and obeys it. This applies to every scan, including one a visitor asks for, and cannot be switched off.

**Which rules apply to us:** the groups naming `Crawlmark` (the product name in our user agent, in any case, with or without a version such as `Crawlmark/1.0`). If there are none, the `User-agent: *` groups. If there are none of those either, we may fetch everything.

**Matching** follows [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2): the longest matching rule wins, and `Allow` wins a tie. `*` matches any characters and `$` marks the end of the URL. Paths are case-sensitive and include the query string. An empty `Disallow:` blocks nothing.

**What robots.txt answers:**

| Answer | Effect |
|---|---|
| 2xx | The rules in the file apply. Of a file over 512 KB, only the first part is used |
| 4xx except 429 | Treated as no robots.txt: everything is allowed |
| 429, 5xx, timeout, refused connection or other network error, more than 10 redirects | Could not be read: the site is not scanned |
| The domain does not exist (DNS has no such name) | The scan fails with that reason, and there is no report |

Redirects of robots.txt are followed, and the rules found apply to the host that was asked. A redirect to a different host, other than to that host's own robots.txt, is only followed if that host's robots.txt allows it.

**What is checked:** the submitted URL, the home page (which is the page we scan), and every redirect before it is followed. A redirect to another host needs that host's robots.txt first. If any of these is disallowed, or a robots.txt is unreachable, the scan stops.

**A stopped scan** is a finished result, not an error and not a score of 0. The report says that robots.txt asks us to stay out, or could not be read, and gives the reason. It shows which AI crawlers robots.txt blocks and allows when we could read it. There are no checks, no layers and no scores. It appears in the domain's history as "Not scanned" but not in the public list of recent scans, and has no PDF.

**A single disallowed file:** if robots.txt keeps us from only `llms.txt`, the sitemap or a `.well-known` file, we skip that file and scan the rest. This also applies when the file is on, or redirects to, another host whose robots.txt disallows it or cannot be read. Its check gets the status `skip` with the value "Not checked", and does not count toward the open score. It is not reported as missing. A file that is found at another permitted address still passes.

---

## Open score

The open score is a weighted average of four layer scores.

| Layer | Weight |
|---|---|
| Layer 1 — Crawl Access | 25% |
| Layer 2 — Renderability | 25% |
| Layer 3 — Structured Data | 35% |
| Layer 4 — Advanced | 15% |

Each layer score is calculated as:

```
scoreable = checks where status is not "skip" or "info"
layer_score = (passes + warns × 0.5) / count(scoreable) × 100
```

A layer with no scoreable checks scores 0, and its weight still counts towards the open score.

---

## Blocking score

The blocking score uses a separate formula that does not feed into the open score:

```
base         = (blocked_agents / total_agents) × 70
intentional  = llms.txt present ? 20 : 0
waf          = WAF/CDN detected ? 10 : 0
blocking_score = min(100, base + intentional + waf)
```

If the site has no usable robots.txt, there are no agent results to score and the blocking score is 0, whatever the other signals.

**Why intentionality matters:** A site with `Disallow: /` for all agents but no llms.txt may be blocking AI crawlers accidentally (e.g. a misconfigured WAF default). The presence of llms.txt signals a deliberate stance, which earns the 20-point bonus. If robots.txt keeps us from reading llms.txt, the bonus is not added and the report shows the intent as unknown.

---

## Stance classification

Derived from the ratio of blocked to total known AI agents found in robots.txt:

| Stance | Condition |
|---|---|
| `BLOCKING` | ≥ 75% of known agents are blocked |
| `OPEN` | ≤ 25% of known agents are blocked |
| `MIXED` | Between 25% and 75% blocked |
| `UNKNOWN` | No usable robots.txt: it is missing, could not be read, is an HTML page, or contains no recognisable directives |

A valid robots.txt that names none of the tracked agents and has no `User-agent: *` rule blocking the whole site gives `OPEN`, not `UNKNOWN`, because agents without a matching rule are treated as allowed.

---

## Layer 1 — Crawl Access (weight: 25%)

Checks whether AI crawlers can reach the site and whether the site has explicitly declared its stance.

### `robots-present` — robots.txt present

**Status:** `pass` / `fail` / `warn`

Fetches `{domain}/robots.txt` with `Accept: text/plain`. Passes if the file is present and contains recognisable directives (`User-agent`, `Disallow`, `Allow`, `Sitemap`, `Crawl-delay`). Content takes priority over `Content-Type` — some servers misconfigure the MIME type but serve valid content.

Fails if the URL returns HTTP 4xx (except 429) or an HTML page (indicating a WAF or SPA fallback intercept). After any other failure the site is not scanned, see [Obeying robots.txt](#obeying-robotstxt).

Of a file over 512 KB, only the first part is used. See [Limits](#limits).

**Why it matters:** robots.txt is the foundational crawl contract. Without it, AI crawlers have no explicit guidance and must make assumptions. Its absence doesn't block crawling, but its presence — or absence — signals how deliberate a site's AI stance is.

---

### `sitemap-in-robots` — Sitemap linked from robots.txt

**Status:** `pass` / `warn`

Checks for a `Sitemap:` directive in robots.txt.

**Why it matters:** Linking to the sitemap from robots.txt is standard practice and ensures crawlers can discover all content from a single starting point, without relying on link traversal.

---

### Per-agent access — `robots-{agent}`

**Status:** `pass` (allowed) / `warn` (blocked)

One check per tracked AI agent. In open mode, blocked agents score as `warn` (half point); in blocking mode the same data feeds the blocking score formula separately.

**Tracked agents:**

| Agent ID | Operator |
|---|---|
| `GPTBot` | OpenAI |
| `ClaudeBot` | Anthropic |
| `anthropic-ai` | Anthropic |
| `PerplexityBot` | Perplexity |
| `Googlebot-Extended` | Google |
| `CCBot` | Common Crawl |
| `omgilibot` | Omgili/Webz.io |
| `FacebookBot` | Meta |

**Blocking logic:** An agent is considered blocked if it has a specific `User-agent:` block with `Disallow: /` or `Disallow: /*`. If no specific block exists, the wildcard `User-agent: *` rules apply. If neither exists, the agent is treated as allowed.

**Reading groups:** robots.txt is read in groups, following [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.1):

- Consecutive `User-agent` lines form one group, and its rules apply to every agent named. Blank lines, comments and `Sitemap` lines do not split the list.
- Any other directive, such as `Disallow`, `Allow` or `Crawl-delay`, ends the list. The next `User-agent` line then starts a new group.
- Separate groups that name the same agent are merged.
- Text after `#` is ignored.

**Why it matters:** Many sites block all bots via `User-agent: *` intending to block scrapers, but this also blocks legitimate AI crawlers. Each agent check makes this visible individually.

---

### `llms-txt-present` — llms.txt present

**Status:** `pass` / `fail` / `skip` (not checked because of robots.txt)

Fetches `{domain}/llms.txt` with `Accept: text/plain`. Fails if the file is missing, returns an error status, or the response is HTML (an HTML body or a `text/html` content type).

If robots.txt keeps us from fetching the file, the status is `skip` with the value "Not checked", and the other `llms-txt-*` checks are not reported. If the file is over 2 MB, the scan fails, see [Limits](#limits).

**Why it matters:** [llms.txt](https://llmstxt.org) is an emerging standard for sites to communicate their AI stance and capabilities to LLM-based crawlers — analogous to robots.txt but purpose-built for AI agents. Its presence signals a deliberate, forward-looking approach to AI readiness.

---

llms.txt is validated against the [official spec](https://llmstxt.org/). The standards table below maps each criterion to its check:

| Criterion | Spec level | Check ID |
|---|---|---|
| H1 title present | Required | `llms-txt-format` |
| Blockquote summary | Recommended | `llms-txt-blockquote` |
| H2 sections present | Recommended | `llms-txt-sections` |
| File is concise | Implied (spec: "concise, clear language") | `llms-txt-concise` |
| Contains links | Expected | `llms-txt-links` |
| Links have descriptive anchor text | Recommended | `llms-txt-link-quality` |

---

### `llms-txt-format` — llms.txt has H1 title

**Status:** `pass` / `fail`

Checks that the file contains an H1 heading (`# Title`). This is the only element the spec marks as required.

---

### `llms-txt-blockquote` — llms.txt has summary blockquote

**Status:** `pass` / `warn`

Checks for a blockquote (`> ...`) anywhere in the file. The spec recommends a brief summary directly after the H1 title, containing key information about the site.

---

### `llms-txt-sections` — llms.txt has H2 sections

**Status:** `pass` / `warn`

Checks for H2 headings (`## Section Name`). The spec uses H2 sections to group related file lists (e.g. `## Docs`, `## API`, `## Optional`).

---

### `llms-txt-concise` — llms.txt is appropriately concise

**Status:** `pass` / `warn` / `fail`

The spec explicitly calls for "concise, clear language." A file containing thousands of product SKUs, every page URL, or other bulk content defeats the purpose — it cannot be efficiently consumed by an LLM and signals a misunderstanding of the format.

| Condition | Status |
|---|---|
| ≤ 500 lines and ≤ 50,000 characters | `pass` |
| 501–2,000 lines or 50,001–500,000 characters | `warn` |
| > 2,000 lines or > 500,000 characters | `fail` |

---

### `llms-txt-links` — llms.txt contains content links

**Status:** `pass` / `warn` / `fail`

Counts markdown links (`[text](url)`) with absolute `http://` or `https://` URLs; relative links are not counted. An excessively high link count is treated as a quality failure — the file should curate key resources, not enumerate entire sitemaps or product catalogues.

| Links | Status |
|---|---|
| 1–500 | `pass` |
| 501–2,000 | `warn` |
| > 2,000 | `fail` |
| 0 | `warn` |

---

### `llms-txt-link-quality` — Links have descriptive anchor text

**Status:** `pass` / `warn` / `fail` / `info`

Checks that link anchor text is meaningful. Links where the anchor text is the raw URL (e.g. `[https://example.com/sku-1](https://example.com/sku-1)`) or is shorter than three characters provide no context to an LLM.

| Poor anchor ratio | Status |
|---|---|
| 0% | `pass` |
| Above 0%, up to 20% | `warn` |
| > 20% | `fail` |
| No links | `info` |

---

### `sitemap-present` — Sitemap present

**Status:** `pass` / `fail` / `skip` (none found, and robots.txt kept us from at least one candidate)

Probes candidates in this order:
1. URL from the `Sitemap:` directive in robots.txt (if found)
2. `{domain}/sitemap.xml`
3. `{domain}/sitemap_index.xml`

Validates that the response contains `<urlset` or `<sitemapindex` XML structure (content takes priority over `Content-Type`).

**Why it matters:** A sitemap gives AI crawlers a complete, structured index of all pages, avoiding reliance on link discovery which may miss deep or orphaned content.

---

### `sitemap-lastmod` — Sitemap has lastmod dates

**Status:** `pass` / `warn` / `skip` (not found in the part we read)

Checks for at least one `<lastmod>` element in the sitemap XML. Only the first 2 MB of a sitemap is read. If a longer sitemap has no date in that part, the status is `skip`, because there may be one further on.

**Why it matters:** `lastmod` dates let crawlers prioritise recently changed content and avoid re-crawling unchanged pages. Without them, crawlers must either crawl everything on every run or use heuristics.

---

### `waf-detected` — CDN or WAF detected

**Status:** `warn` (detected) / `info` (not detected) / `skip` (request failed)

Detects the following providers by their response headers:

| Provider | Signals |
|---|---|
| Cloudflare | `cf-ray`, `cf-cache-status` |
| Akamai | `x-akamai-transformed`, `akamai-origin-hop` |
| Fastly | `x-served-by` containing `cache-` |
| Sucuri | `x-sucuri-id`, `x-sucuri-cache` |
| Imperva/Incapsula | `x-iinfo`, `incap_ses` cookie |
| AWS CloudFront | `x-amz-cf-id`, `x-amz-cf-pop` |

When detected, the status is `warn` because default WAF bot-management rules frequently block AI crawlers without the site owner realising.

Because "not detected" is not meaningful (unknown CDNs may still be in use), a clean result is `info` rather than `pass` and does not contribute to the score.

---

## Layer 2 — Renderability (weight: 25%)

Checks whether AI agents can extract meaningful content from the raw HTML without executing JavaScript.

### `page-returns-content` — Page returns content to plain HTTP GET

**Status:** `pass` / `warn` / `fail`

Fetches the root URL with our [user agent](#user-agent) and an `Accept` header that prefers HTML. Fails on HTTP errors. A network failure, or a page over a [limit](#limits), stops the whole scan instead. Warns if 50 or fewer words of body text are found (likely a JavaScript-only SPA that renders no content server-side).

**Why it matters:** Most AI crawlers do not execute JavaScript. A page that returns an empty `<div id="root"></div>` to a plain GET is effectively invisible to them, regardless of how rich its client-side content is.

---

### `heading-hierarchy` — Heading hierarchy present in raw HTML

**Status:** `pass` / `warn`

Counts `<h1>` and `<h2>` elements in the raw HTML. Passes if there is at least one `<h1>`; the `<h2>` count is reported but does not affect the status.

**Why it matters:** Headings provide semantic structure that AI models use to understand document hierarchy and identify key topics. A page with no headings in raw HTML is likely JS-rendered.

---

### `image-alt-coverage` — Image alt text coverage

**Status:** `pass` / `warn` / `fail` / `info`

Calculates the percentage of `<img>` elements that have an `alt` attribute. `info` if no images are present.

| Coverage | Status |
|---|---|
| 100% | `pass` |
| > 75% | `warn` |
| ≤ 75% | `fail` |

**Why it matters:** Alt text is the primary way AI models understand images. Missing alt text means visual content is opaque to language models indexing the page.

---

### `content-threshold` — Body content above minimum threshold

**Status:** `pass` / `warn` / `fail`

| Word count | Status |
|---|---|
| ≥ 200 | `pass` |
| 50–199 | `warn` |
| < 50 | `fail` |

**Why it matters:** Very low word counts almost always indicate a JavaScript-rendered page or a near-empty document. AI crawlers need sufficient text to build a meaningful representation of the page.

---

## Layer 3 — Structured Data (weight: 35%)

This layer has the highest weight because structured data is the primary signal AI systems use for entity understanding — it converts prose into machine-readable facts.

### `json-ld-present` — JSON-LD structured data present

**Status:** `pass` / `fail`

Checks for one or more `<script type="application/ld+json">` blocks.

**Why it matters:** JSON-LD is the recommended format for Schema.org structured data. It is unambiguous, easy for machines to parse, and doesn't interfere with the visual layout of the page. Google, Bing, and AI indexers all use it as a primary source of entity facts.

---

### `schema-type` — Schema @type detected

**Status:** `pass` / `warn`

Attempts to parse the `@type` field from each JSON-LD block. Only emitted when JSON-LD is present.

**Why it matters:** The `@type` tells AI systems what kind of entity the page describes — `Article`, `Product`, `Organization`, `FAQPage`, etc. Without a type, the structured data provides less useful context.

---

### `open-graph` — Open Graph tags complete

**Status:** `pass` / `warn` / `fail`

Checks for all three core OG tags: `og:title`, `og:description`, `og:image`.

| Tags present | Status |
|---|---|
| All 3 | `pass` |
| 1–2 | `warn` |
| 0 | `fail` |

**Why it matters:** Open Graph is the most widely supported metadata format. When AI systems summarise or represent a page, `og:title` and `og:description` are frequently used as the canonical title and summary, and `og:image` as the representative visual.

---

### `meta-description` — Meta description present

**Status:** `pass` / `fail`

Checks for `<meta name="description">`.

**Why it matters:** The meta description is the oldest and most universally supported summary signal. It is used by search engines, AI assistants, and link-preview systems as the default page summary when no other description is available.

---

### `canonical` — Canonical tag present

**Status:** `pass` / `warn`

Checks for `<link rel="canonical">`.

**Why it matters:** Without a canonical tag, AI indexers may index multiple URL variants of the same page (with/without trailing slash, query strings, etc.) as separate documents, diluting the signal for any individual URL.

---

### `twitter-card` — Twitter/social card meta tags

**Status:** `pass` / `warn`

Checks for `<meta name="twitter:card">`.

**Why it matters:** Twitter card tags are read by many social platforms and AI link-preview tools beyond Twitter/X. Their presence indicates a site has invested in social metadata, which correlates with broader structured data quality.

---

### `rss-feed` — RSS/Atom feed present

**Status:** `pass` / `info`

Checks for `<link type="application/rss+xml">` or `<link type="application/atom+xml">` in the page HTML.

**Why it matters:** RSS/Atom feeds provide a structured, chronological stream of content changes that AI systems can subscribe to for efficient re-indexing without crawling the full site on every run.

---

## Layer 4 — Advanced (weight: 15%)

Checks for next-generation AI integration signals. Most sites will not have these — absence is `info`, not a failure. These checks reward early adopters.

If a site has no llms.txt, or robots.txt keeps us from reading it, the four `llms-txt-*` checks in this layer are not reported. If no check in this layer passes, the layer scores 0 and its 15% weight still counts, so the open score cannot exceed 85.

### `well-known-ai` — .well-known AI plugin manifest

**Status:** `pass` / `info` / `skip` (none found, and at least one was not checked because of robots.txt or because it is over 1 MB)

Probes:
- `/.well-known/ai-plugin.json`
- `/.well-known/openai-manifest.json`

**Why it matters:** The `.well-known/ai-plugin.json` format was popularised by ChatGPT Plugins and is still used by several AI agent frameworks to discover service capabilities automatically.

---

### `llms-txt-mcp` — MCP server endpoint documented in llms.txt

**Status:** `pass` / `info`

Parses llms.txt for links pointing to an MCP endpoint. Matches on URL paths (`/mcp`, `/mcp.json`, `/.well-known/mcp*`) or keywords (`mcp`, `model context protocol`) in the link text, the rest of its line, or the section heading.

---

### `llms-txt-nlweb` — NLWeb endpoint documented in llms.txt

**Status:** `pass` / `info`

Parses llms.txt for links to a [NLWeb](https://github.com/microsoft/NLWeb) conversational endpoint. Matches URL paths (`/ask`, `/nlweb`) or the keyword `nlweb`. The keyword `ask` alone is excluded as it is too generic.

---

### `llms-txt-a2a` — A2A agent endpoint documented in llms.txt

**Status:** `pass` / `info`

Parses llms.txt for Agent-to-Agent (A2A) protocol endpoints. Matches URL paths (`/a2a`) or keywords (`a2a`, `agent2agent`, `agent-to-agent`).

---

### `llms-txt-chat-api` — Chat / completions API documented in llms.txt

**Status:** `pass` / `info`

Parses llms.txt for links to OpenAI-compatible chat APIs. Matches URL paths (`/chat/completions`, `/v1/completions`, `/v1/chat`) or keywords (`openai-compatible`, `openai compatible`, `chat completions`).

---

## Score labels

### Open score

| Score | Label |
|---|---|
| ≥ 70 | Well optimised for AI |
| 40–69 | Partially AI-ready |
| < 40 | Poorly optimised for AI |

### Blocking score

| Score | Label |
|---|---|
| ≥ 70 | Blocking effectively |
| 40–69 | Partially blocking |
| < 40 (with blocked agents) | Blocking incompletely |
| < 40 (no blocked agents) | No agents blocked |

---

## Canonical URL resolution

Before any path-specific fetches, the scanner follows the submitted URL, checking robots.txt before each request, and records the final destination after all redirects (`scheme://host` of the terminal response). All subsequent fetches — `llms.txt`, `sitemap.xml`, etc. — use this canonical base. If this request times out or the connection fails, the submitted URL is used unchanged. If the domain does not exist or is not on the public internet, the scan fails.

The scanner only requests `http` and `https` URLs on public internet addresses. A request to any other target is treated as a network failure.

This handles cases where a domain like `example.co.uk` redirects to `example.com`: without this step, `example.co.uk/robots.txt` would follow the redirect chain to `example.com/` (the homepage), not `example.com/robots.txt`.

---

## User agent

Every request identifies our crawler and links to a page for site owners:

```
Mozilla/5.0 (compatible; Crawlmark/1.0; +https://crawlmark.report/crawler)
```

The scanner does not send headers that only browsers send, such as `Sec-Fetch-*`. A site that treats crawlers differently from browsers may answer our crawler differently, which can affect its score.

---

## Limits

The scanner reads and analyses only so much from one site, so that a very large site cannot hold up scans of others. Reaching a limit does not count against a site: the scan either stops with a reason and no score, or leaves the affected check out of the score. The exception is a very large `robots.txt`, whose first part is scored as if it were the whole file.

**Size**, counted after decompression. Reading stops at the limit.

| Response | Limit | When it is larger |
|---|---|---|
| Home page | 2 MB | The scan fails |
| `robots.txt` | 512 KB | The first 512 KB is used, without the line cut off at the end. The rest is ignored |
| `llms.txt` | 2 MB | The scan fails |
| Sitemap | 2 MB | The first 2 MB is used. `sitemap-lastmod` is `skip` if that part has no date |
| `.well-known` manifest | 1 MB | The file is not checked. `well-known-ai` is `skip` if no other manifest is found |

[RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.5) asks crawlers to use at least the first 500 KB of a robots.txt. An `llms.txt` over 2 MB would always fail `llms-txt-concise`.

**Structure of the home page.** The scan fails if the HTML has:

| What | Limit |
|---|---|
| Nesting | More than 512 levels |
| Elements | More than 50,000 |
| Attributes | More than 250,000 in total |
| Mismatched tags | So many that matching them takes more than 30 million steps |

Elements and attributes are counted as a browser would build the page, which can be more than the source contains when tags overlap.

**Time.** A whole scan may take 3 minutes, including every redirect, retry and robots.txt. If the time runs out while we are reading the robots.txt we need to start, or to follow a redirect of the page, the result is "could not be read" (see [Obeying robots.txt](#obeying-robotstxt)). After that, the scan fails.

**Addresses and redirects.** Addresses longer than 8,192 characters are not requested, and a request follows at most 10 redirects. Past either limit, the request counts as a network failure.

**A scan that fails** at a size, structure or time limit is reported as failed, with a message naming the limit. It has no report, stance or scores.

---

## Scan execution order

```
Step 0 (sequential):   robots.txt of each host, then resolve canonical base URL
Batch 1 (parallel):    llms.txt, WAF detection, page fetch
Step 2 (sequential):   Sitemap (depends on robots.txt Sitemap directive)
Batch 3 (parallel):    Structured data, Advanced signals
```

If the domain does not exist or is not on the public internet, the page fetch fails with a network-level error (timeout or unreachable host), the page or `llms.txt` is over a [limit](#limits), or the whole scan takes longer than 3 minutes, the scan is aborted. The scan record is kept and marked as failed with an error message, but it has no scores or results and does not appear in the domain's completed scan history.

If robots.txt disallows the site or cannot be read, the scan ends in step 0, or when the page redirects somewhere we may not go. It is saved as finished, with the reason and without scores.
