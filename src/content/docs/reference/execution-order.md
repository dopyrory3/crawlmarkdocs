---
title: Scan Execution Order
description: The sequence in which the scanner fetches resources and evaluates checks.
---

Scans are structured in sequential steps and parallel batches to minimise total wall-clock time while respecting data dependencies.

## Sequence

```
Step 0 (sequential):   robots.txt of each host, then resolve canonical base URL
Batch 1 (parallel):    llms.txt, page fetch (unless step 0 got the page), then WAF detection
Step 2 (sequential):   Sitemap (depends on robots.txt Sitemap directive)
Batch 3 (parallel):    Structured data, Advanced signals
```

## Step 0 - Canonical URL resolution

Reads the robots.txt of the submitted host before requesting anything else from it. If the site redirects to another host, that host's robots.txt is read before the redirect is followed. See [Our Crawler and robots.txt](/reference/robots-txt/).

Resolves the canonical `scheme://host` by following all redirects from the submitted URL. All subsequent fetches use this base. If the answer can also serve as the home page, we keep it and do not request the page again. See [Canonical URL Resolution](/reference/url-resolution/).

## Batch 1 - Parallel fetches

These operations run concurrently because they have no dependencies on each other:

- **llms.txt** - Layer 1 llms.txt checks
- **Page fetch** - Layer 2 renderability checks. Makes no request if step 0 already has the page

**WAF detection** then inspects the headers that came with the page for known CDN/WAF providers. It makes no request of its own.

The Layer 1 robots.txt checks use the file already read in step 0.

## Step 2 - Sitemap

Run after Batch 1 because the preferred sitemap URL comes from the `Sitemap:` directive in robots.txt. If robots.txt is missing or contains no directive, or that URL is not a sitemap, the scanner probes `{canonical}/sitemap.xml` and `{canonical}/sitemap_index.xml`. Each address is tried only once.

## Batch 3 - Parallel analysis

Structured data and advanced signal checks run concurrently after the page fetch (from Batch 1) has completed. Structured data uses the page we already have. The advanced checks request the `.well-known` files.

## With a Crawl-delay

If robots.txt has a [`Crawl-delay`](/reference/robots-txt/#crawl-delay) for us, the order stays the same, but requests to the site are made one at a time, with that delay between them.

## Sites that are not scanned

If robots.txt disallows the site or cannot be read, the scan ends in step 0, or when the page redirects somewhere we may not go. It is saved as finished, with the reason and without scores. See [When a site is not scanned](/reference/robots-txt/#when-a-site-is-not-scanned).

If the site refuses to give us its home page, the scan continues with the other files. It is saved as finished, with the checks we could make and without scores. See [When a Site Refuses Us](/reference/refused-requests/).

## Scan abort condition

The scan is aborted and shown as **Scan failed** if:

- the domain does not exist, or is not on the public internet
- the page fetch in Batch 1 fails with a **network-level error** (timeout or unreachable host)
- the page or llms.txt is over a [limit](/reference/limits/)
- the whole scan takes longer than 3 minutes
- the site's [`Crawl-delay`](/reference/robots-txt/#crawl-delay) is too long for a scan of 3 minutes

The scan record is kept and marked as failed with an error message, but it has no scores or results and does not appear in the domain's completed scan history.

HTTP error responses (4xx/5xx) from the page do not trigger an abort. After a 404 or 410 the report is scored, and `page-returns-content` fails. After any other error the report has no scores.
