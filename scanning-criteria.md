# Crawlmark Scanning Criteria

**Version: 5.1.0**  
**Last updated: 2027-01-02**

This document is the authoritative reference for every check Crawlmark performs, how results are scored, and why each signal matters. It is intended as source material for user-facing documentation. Any change to scanning logic must update this document and increment the version number.

---

## Overview

Every completed scan produces a score and a stance classification:

| Output | Range | Meaning |
|---|---|---|
| **Open score** | 0–100 | How well the site serves AI crawlers |
| **Stance** | OPEN / MIXED / BLOCKING / UNKNOWN | Derived from robots.txt agent rules |

A site whose robots.txt keeps our crawler out, or cannot be read, is not scanned and gets no score. See [Obeying robots.txt](#obeying-robotstxt). A site that does not give us its home page gets no score either. See [When a site refuses our requests](#when-a-site-refuses-our-requests).

---

## Check statuses

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes — full point |
| `warn` | Partially met or best-practice gap | Yes — half point |
| `fail` | Criterion not met | Yes — zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Not checked: the site [refused the request](#when-a-site-refuses-our-requests), the request failed, robots.txt disallows it, its [`Crawl-delay`](#crawl-delay) leaves no time, or a file is over its [limit](#limits) | No |

---

## Obeying robots.txt

Crawlmark reads a host's robots.txt before it requests anything else from that host, and obeys it. This applies to every scan, including one a visitor asks for, and cannot be switched off.

**Which rules apply to us:** the groups naming `Crawlmark` (the product name in our user agent, in any case, with or without a version such as `Crawlmark/1.0`). If there are none, the `User-agent: *` groups. If there are none of those either, we may fetch everything.

**Matching** follows [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2): the longest matching rule wins, and `Allow` wins a tie. `*` matches any characters and `$` marks the end of the URL. Paths are case-sensitive and include the query string. An empty `Disallow:` blocks nothing.

**What robots.txt answers:**

| Answer | Effect |
|---|---|
| 2xx | The rules in the file apply. Of a file over 512 KB, only the first part is used |
| 4xx except 429 | No rules: everything is allowed. The report says "Not checked" instead of missing, unless the status is 404 or 410 |
| 429, 5xx, timeout, refused connection or other network error, more than 10 redirects | Could not be read: the site is not scanned |
| The domain does not exist (DNS has no such name) | The scan fails with that reason, and there is no report |

Redirects of robots.txt are followed, and the rules found apply to the host that was asked. A redirect to a different host, other than to that host's own robots.txt, is only followed if that host's robots.txt allows it.

**What is checked:** the submitted URL, the home page (which is the page we scan), and every redirect before it is followed. A redirect to another host needs that host's robots.txt first. If any of these is disallowed, or a robots.txt is unreachable, the scan stops.

**A stopped scan** is a finished result, not an error and not a score of 0. The report says that robots.txt asks us to stay out, or could not be read, and gives the reason. It shows which AI crawlers robots.txt blocks and allows when we could read it. There are no checks, no layers and no scores. It appears in the domain's history as "Not scanned" but not in the public list of recent scans, and has no PDF.

**A single disallowed file:** if robots.txt keeps us from only `llms.txt`, the sitemap or a `.well-known` file, we skip that file and scan the rest. This also applies when the file is on, or redirects to, another host whose robots.txt disallows it or cannot be read. Its check gets the status `skip` with the value "Not checked", and does not count toward the score. It is not reported as missing. A file that is found at another permitted address still passes.

**Stored data:** each result has a `robots` field with `status` (`allowed`, `disallowed` or `unreachable`), `host` and `reason`. Stopped results have a `score` of `null`. Reports stored before version 3.0.0 have no `robots` field.

---

## When a site refuses our requests

Some answers give us neither the file nor word that it does not exist. We call these refusals. They are recognised by status and headers only:

| Answer | Kind | What the report says |
|---|---|---|
| `cf-mitigated: challenge` (Cloudflare), or `x-amzn-waf-action: challenge` or `captcha` (AWS WAF), with any status | `challenge` | The site's protection stopped our scanner |
| 401, 403 | `blocked` | The site refused our scanner. It may be its protection, or the page may be closed to everyone |
| 429 | `slow-down` | The site asked our scanner to slow down |
| 503 | `unavailable` | The site was unavailable: busy, under maintenance, broken or turning us away |
| Any other error status except 404 and 410 | `error` | The site answered with an error. It may be broken or turning us away |

**404 and 410 are not refusals.** They say that there is no such file, so the check fails as before. A home page that answers 404 or 410 is scored as before.

**If the home page is refused,** the scan finishes without scores: the open score and every layer score are `null`. The report says "Not scanned" with the answer we got, and shows the results of the files we could read, such as robots.txt. All checks of the page are `skip`. The scan appears in the domain's history as "Not scanned" but not in the public list of recent scans, and has no PDF.

**If only the submitted address is refused** and the site's home page is readable, the home page is scored as usual, and the report says that the submitted address could not be read.

**If another file is refused** (`llms.txt`, a sitemap or a `.well-known` file), or a request for it times out or fails on the network, its check is `skip` with the value "Not checked", and does not count toward the score. An address that no crawler could use, because it is malformed, not public or on a host that does not exist, still counts as missing. Some hosts answer 403 for files that do not exist. We cannot tell, so those are "not checked" too. The same goes for a robots.txt refused with a 4xx other than 429. With any other refusal of robots.txt, the site is not scanned.

**We do not try to get past a refusal.** The user agent, headers and address stay the same. Only a 429 or 503 is repeated, once, as described under [Busy sites and retries](#busy-sites-and-retries).

**A guess never removes a score.** A readable home page with 50 words or fewer that contains words typical of a challenge, such as "captcha", may be a challenge page or an ordinary page built by JavaScript. It is scored as usual, and the detail of `page-returns-content` mentions the doubt.

**Stored data:** the `refused` field has `url`, `kind`, `status` and `reason`. With scores of `null` it is about the home page. With scores it is about the submitted address. Reports stored before version 4.0.0 do not have it and keep their scores.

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

A layer with no scoreable checks scores 0, and its weight still counts towards the open score. There is one exception: if robots.txt, llms.txt and the sitemap could all not be checked and no WAF or CDN was detected, Layer 1 has nothing to score. It is then left out, and the average is taken over the other layers.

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

The stance describes the site and does not judge it. Every report shows the stance and, when we could read robots.txt, the tracked AI crawlers it blocks and allows. This includes "Not scanned" reports.

Before version 5.0.0 there was also a blocking score. It was removed because few sites aim for a high one, and because it was unreliable: it gave points for an llms.txt file, which does not block anything. The `isIntentional` flag was removed too, because it only said whether llms.txt exists. Reports stored before then still hold both fields (`blockingScore` and `blocking.isIntentional`), which are ignored. The open score is calculated as before.

---

## Layer 1 — Crawl Access (weight: 25%)

Checks whether AI crawlers can reach the site and whether the site has explicitly declared its stance.

### `robots-present` — robots.txt present

**Status:** `pass` / `fail` / `warn` / `skip` ([refused](#when-a-site-refuses-our-requests))

Fetches `{domain}/robots.txt` with `Accept: text/plain`. Passes if the file is present and contains recognisable directives (`User-agent`, `Disallow`, `Allow`, `Sitemap`, `Crawl-delay`). Content takes priority over `Content-Type` — some servers misconfigure the MIME type but serve valid content.

Fails if the URL returns HTTP 404 or 410, or an HTML page (indicating a WAF or SPA fallback intercept). Warns if the file has no recognisable directives. Another 4xx (except 429) is `skip`. After any other failure the site is not scanned, see [Obeying robots.txt](#obeying-robotstxt).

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

One check per tracked AI agent. Blocked agents score as `warn` (half point), because the open score measures openness. That is not a judgement: blocking can be what the owner wants.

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
- Any other directive ends the list, so the next `User-agent` line starts a new group. This includes `Crawl-delay`, which is not in the RFC and which crawlers treat differently: Anthropic supports it, Google ignores it. Our own crawler [obeys it](#crawl-delay).
- Separate groups that name the same agent are merged.
- Text after `#` is ignored.

**Why it matters:** Many sites block all bots via `User-agent: *` intending to block scrapers, but this also blocks legitimate AI crawlers. Each agent check makes this visible individually.

---

### `llms-txt-present` — llms.txt present

**Status:** `pass` / `fail` / `skip` (robots.txt kept us from it, the site [refused](#when-a-site-refuses-our-requests) or the request failed)

Fetches `{domain}/llms.txt` with `Accept: text/plain`. Fails if the file is missing (HTTP 404 or 410) or the response is HTML (an HTML body or a `text/html` content type).

If the status is `skip`, the value is "Not checked" and the other `llms-txt-*` checks are not reported. If the file is over 2 MB, the scan fails, see [Limits](#limits).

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

**Status:** `pass` / `fail` / `skip` (none found, and at least one candidate could not be checked, because robots.txt kept us from it, the site [refused](#when-a-site-refuses-our-requests) or the request failed)

Probes candidates in this order:
1. URL from the `Sitemap:` directive in robots.txt (if found; the last one if there are several)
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

Detects the following providers by the headers of the home page's answer:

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

Checks whether AI agents can extract meaningful content from the raw HTML without executing JavaScript. If the site [refused](#when-a-site-refuses-our-requests) the home page, every check in this layer and in Layer 3 is `skip`.

### `page-returns-content` — Page returns content to plain HTTP GET

**Status:** `pass` / `warn` / `fail`

Fetches the root URL with our [user agent](#user-agent) and an `Accept` header that prefers HTML, or uses the answer we [already have](#canonical-url-resolution). Fails on HTTP 404 or 410. Any other error status is a [refusal](#when-a-site-refuses-our-requests), and a network failure, or a page over a [limit](#limits), stops the scan. Warns if 50 or fewer words of body text are found (likely a JavaScript-only SPA that renders no content server-side).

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

**Status:** `pass` / `info` / `skip` (none found, and at least one was not checked because robots.txt kept us from it, the site [refused](#when-a-site-refuses-our-requests), the request failed, a [`Crawl-delay`](#crawl-delay) left no time for it, or it is over 1 MB)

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

A site with the `BLOCKING` stance gets the label "Blocks AI crawlers" instead, whatever its score. The score itself does not change.

---

## Canonical URL resolution

Before any path-specific fetches, the scanner follows the submitted URL, checking robots.txt before each request, and records the final destination after all redirects (`scheme://host` of the terminal response). All subsequent fetches — `llms.txt`, `sitemap.xml`, etc. — use this canonical base. If this request times out or the connection fails, the submitted URL is used unchanged. If the domain does not exist or is not on the public internet, the scan fails.

The scanner only requests `http` and `https` URLs on public internet addresses. A request to any other target is treated as a network failure.

This handles cases where a domain like `example.co.uk` redirects to `example.com`: without this step, `example.co.uk/robots.txt` would follow the redirect chain to `example.com/` (the homepage), not `example.com/robots.txt`.

This request sends `Accept: */*`. Its answer is also used as the home page, without asking again, if all of these are true:

- It is the home page: the submitted or the final address is the root of the canonical base.
- It is an HTML page with status 200 and no sign of a [refusal](#when-a-site-refuses-our-requests), and it arrived in full within 5 seconds.
- Its `Vary` header does not say that the answer depends on `Accept`.

Otherwise the home page is requested once more, with an `Accept` header that prefers HTML.

---

## User agent

Every request identifies our crawler and links to a page for site owners:

```
Mozilla/5.0 (compatible; Crawlmark/1.0; +https://crawlmark.report/crawler)
```

The scanner does not send headers that only browsers send, such as `Sec-Fetch-*`. A site that treats crawlers differently from browsers may answer our crawler differently, which can affect its score.

Every request also sends `Accept-Language: *`, which means that we accept any language. A site with several languages therefore chooses which one we scan, usually its default.

Every request is also signed (Web Bot Auth), so that a site can check that it is from us. The public keys are at `https://crawlmark.report/.well-known/http-message-signatures-directory`. A site that lets verified crawlers in may then answer us where it did not before.

---

## Busy sites and retries

If a request is answered with 429 or 503, we repeat it once. If the answer has a `Retry-After` header, in seconds or as a date, we never repeat the request sooner than it asks. Without the header we wait 1 second.

We wait at most 5 seconds. If the site asks for more, or the header cannot be understood, we do not repeat the request and use the answer we have:

- For robots.txt, that is "could not be read", so the site is not scanned (see [Obeying robots.txt](#obeying-robotstxt)).
- For the home page, the scan finishes without scores (see [When a site refuses our requests](#when-a-site-refuses-our-requests)).
- For any other file, the check is `skip` and gives the status, such as "HTTP 429". The scan continues and is scored without it.

A scan may need the home page [twice](#canonical-url-resolution). Until the time a site asked for, we do not request an address again, and use its last answer instead.

Other network errors, except timeouts and unknown domains, are also retried once.

### Crawl-delay

If robots.txt has a `Crawl-delay` for us, our requests to that site start at least that many seconds apart, and the next one starts only when the last one has ended. This applies to every scan and every request: robots.txt itself, redirects, retries and all files.

**Which delay applies:** the one in the groups that [apply to us](#obeying-robotstxt). If a group names `Crawlmark`, only such groups count, even if they have no delay and the `*` group does. If several delays apply, we use the longest.

| Value | Meaning |
|---|---|
| `10`, `0.5`, `10s`, `10 seconds` | That many seconds |
| `0` or empty | No delay |
| More than a day | A day, because [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.4) says not to rely on a robots.txt for longer |
| Anything else, such as `-5`, `1,5` or `soon` | No delay. The detail of `robots-present` says that the value has no effect |

**Fewer requests.** As in every scan, the home page is usually [requested once](#canonical-url-resolution), and each place for a sitemap is tried once. With a delay, a robots.txt that we were redirected to is not requested again either.

**Long delays.** The 3-minute [limit](#limits) stays, because a visitor is waiting. As soon as we know the delay, we count the requests that decide the score: the submitted address, the home page, `llms.txt` and the places for a sitemap.

- If they fit, the scan goes on, and the progress page says why it is slow. This works for delays of up to about 40 seconds, or about 30 if robots.txt names a sitemap at an unusual address. Redirects, and home pages that must be requested twice, lower this.
- If there is no time left for the two `.well-known` files, they are not checked (`skip`). Almost no site has them, and the score does not depend on them if they are missing.
- If the deciding requests do not fit, the scan stops, usually after robots.txt alone. It fails with a message that names the delay. We do not leave out files that decide the score, because the same site would then get different scores.
- If a file on another site, such as a sitemap, has a delay that is too long, only that file is not checked.

**Scans at the same time.** All scans share the delay. `example.com` and `www.example.com`, over http and https, count as one site. A site with a delay is scanned by one scan at a time, and the next one waits. If it can no longer finish in its 3 minutes, it stops with a message that another scan is running. The delay is normally remembered for a while after a scan, so the next one also waits before it reads robots.txt. Until a site's first robots.txt is read, other scans of it wait too, since there may be a delay.

**What is not covered:** the first request to a site we do not know cannot be delayed, nor can redirects and retries of that first robots.txt, because nobody knows the delay yet.

**With `Retry-After`,** the longer of the two waits counts. The rules above for a long or unreadable `Retry-After` do not change.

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
Batch 1 (parallel):    llms.txt, page fetch (unless step 0 got the page), then WAF detection from its headers
Step 2 (sequential):   Sitemap (depends on robots.txt Sitemap directive)
Batch 3 (parallel):    Structured data, Advanced signals
```

If the domain does not exist or is not on the public internet, the page fetch fails with a network-level error (timeout or unreachable host), the page or `llms.txt` is over a [limit](#limits), the whole scan takes longer than 3 minutes, or a [`Crawl-delay`](#crawl-delay) leaves too little time, the scan is aborted. The scan record is kept and marked as failed with an error message, but it has no scores or results and does not appear in the domain's completed scan history.

If robots.txt disallows the site or cannot be read, the scan ends in step 0, or when the page redirects somewhere we may not go. It is saved as finished, with the reason and without scores.

---

## Criteria version

Every new report stores the version of this document it was made with, in the field `criteria`. This includes "Not scanned" reports.

A report with a score from an earlier major version says "Scored with an earlier method. Scan again for an up-to-date score." on the web page and in the PDF. Minor and patch versions do not cause this note, because only a major version is meant to change the scores of existing sites much.

Reports stored before 5.0.1 have no `criteria` field. If such a report has a `blockingScore`, it was made before 5.0.0. If not, it was made with 5.0.0.
