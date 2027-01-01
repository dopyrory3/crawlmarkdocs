---
title: Scan Limits
description: How much the scanner reads from one site, how long a scan may take, and what happens at each limit.
---

The scanner reads and analyses only so much from one site, so that a very large site cannot hold up scans of others.

Reaching a limit does not count against a site. The scan either stops with a reason and no score, or leaves the affected check out of the score. The exception is a very large robots.txt, whose first part is scored as if it were the whole file.

## Size

Sizes are counted after decompression. Reading stops at the limit.

| Response | Limit | When it is larger |
|---|---|---|
| Home page | 2 MB | The scan fails |
| `robots.txt` | 512 KB | The first 512 KB is used, without the line cut off at the end. The rest is ignored |
| `llms.txt` | 2 MB | The scan fails |
| Sitemap | 2 MB | The first 2 MB is used. `sitemap-lastmod` is `skip` if that part has no date |
| `.well-known` manifest | 1 MB | The file is not checked. `well-known-ai` is `skip` if no other manifest is found |

[RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.5) asks crawlers to use at least the first 500 KB of a robots.txt.

## Structure of the home page

The scan fails if the HTML has:

| What | Limit |
|---|---|
| Nesting | More than 512 levels |
| Elements | More than 50,000 |
| Attributes | More than 250,000 in total |
| Mismatched tags | So many that matching them takes more than 30 million steps |

Elements and attributes are counted as a browser would build the page, which can be more than the source contains when tags overlap.

## Time

A whole scan may take 3 minutes, including every redirect, retry and robots.txt. What happens when the time runs out depends on what we were doing:

- **Reading a robots.txt we need to start, or to follow a redirect of the page:** the robots.txt counts as unreadable, and the result is [Not scanned](/reference/robots-txt/#when-a-site-is-not-scanned).
- **Anything else:** the scan fails.

## Addresses and redirects

Addresses longer than 8,192 characters are not requested, and a request follows at most 10 redirects. Past either limit, the request counts as a network failure.

## What you see

A scan that fails at a size, structure or time limit shows **Scan failed** with a message naming the limit. It has no report, stance or scores. See [Scan results](/reference/check-statuses/#scan-results).
