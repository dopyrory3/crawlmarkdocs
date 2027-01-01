---
title: Scan Execution Order
description: The sequence in which the scanner fetches resources and evaluates checks.
---

Scans are structured in sequential steps and parallel batches to minimise total wall-clock time while respecting data dependencies.

## Sequence

```
Step 0 (sequential):   robots.txt of each host, then resolve canonical base URL
Batch 1 (parallel):    llms.txt, WAF detection, page fetch
Step 2 (sequential):   Sitemap (depends on robots.txt Sitemap directive)
Batch 3 (parallel):    Structured data, Advanced signals
```

## Step 0 - Canonical URL resolution

Reads the robots.txt of the submitted host before requesting anything else from it. If the site redirects to another host, that host's robots.txt is read before the redirect is followed. See [Our Crawler and robots.txt](/reference/robots-txt/).

Resolves the canonical `scheme://host` by following all redirects from the submitted URL. All subsequent fetches use this base. See [Canonical URL Resolution](/reference/url-resolution/).

## Batch 1 - Parallel fetches

These three operations run concurrently because they have no dependencies on each other:

- **llms.txt** - Layer 1 llms.txt checks
- **WAF detection** - Header inspection for known CDN/WAF providers
- **Page fetch** - Layer 2 renderability checks

The Layer 1 robots.txt checks use the file already read in step 0.

## Step 2 - Sitemap

Run after Batch 1 because the preferred sitemap URL comes from the `Sitemap:` directive in robots.txt. If robots.txt is missing or contains no directive, or that URL is not a sitemap, the scanner probes `{canonical}/sitemap.xml` and `{canonical}/sitemap_index.xml`.

## Batch 3 - Parallel analysis

Structured data and advanced signal checks run concurrently after the page fetch (from Batch 1) has completed.

## Sites that are not scanned

If robots.txt disallows the site or cannot be read, the scan ends in step 0, or when the page redirects somewhere we may not go. It is saved as finished, with the reason and without scores. See [When a site is not scanned](/reference/robots-txt/#when-a-site-is-not-scanned).

## Scan abort condition

The scan is aborted and shown as **Scan failed** if:

- the domain does not exist, or is not on the public internet
- the page fetch in Batch 1 fails with a **network-level error** (timeout or unreachable host)
- the page or llms.txt is over a [limit](/reference/limits/)
- the whole scan takes longer than 3 minutes

The scan record is kept and marked as failed with an error message, but it has no scores or results and does not appear in the domain's completed scan history.

HTTP error responses (4xx/5xx) from the page do not trigger an abort - the scan continues and individual checks record the failure.
