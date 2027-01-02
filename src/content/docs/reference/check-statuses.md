---
title: Check Statuses
description: The five possible statuses a check can return, how each affects scoring, and what a scan shows when it cannot finish.
---

Each individual check resolves to one of five statuses.

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes - full point |
| `warn` | Partially met or best-practice gap | Yes - half point |
| `fail` | Criterion not met | Yes - zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Not checked: the site refused the request, the request failed, robots.txt kept us out or left no time, or a file is over its limit | No |

## Scoring behaviour

Only `pass`, `warn`, and `fail` are **scoreable**. Checks with status `info` or `skip` are excluded from the denominator when calculating layer scores, so they do not lower a layer's score while it has other scoreable checks. A layer with no scoreable checks scores 0, and its weight still counts towards the open score, with [one exception](/scores/open-score/#formula) for Layer 1.

```
scoreable    = checks where status is not "skip" or "info"
layer_score  = (passes + warns × 0.5) / count(scoreable) × 100
```

## When `info` is used

`info` is used when the absence of a signal is not inherently problematic. Examples:

- `waf-detected` returns `info` when no WAF headers are detected, because unknown CDNs may still be in use - a clean result is not meaningful.
- `rss-feed` returns `info` when no feed is found, because not all site types benefit from RSS.
- Layer 4 checks return `info` on absence, never `fail`. If none of them pass, the layer has no scoreable checks and scores 0.

## When `skip` is used

`skip` is returned when a check cannot be evaluated. It does not mean that something is missing:

- `llms-txt-present`, `sitemap-present` and `well-known-ai` return `skip` with the value "Not checked" when [robots.txt keeps us from the file](/reference/robots-txt/#when-a-single-file-is-not-checked), the site [refuses the request](/reference/refused-requests/#when-another-file-is-refused), or the request fails. `well-known-ai` also does when a manifest is over 1 MB, or a [`Crawl-delay`](/reference/robots-txt/#crawl-delay) leaves no time for it.
- `robots-present` returns `skip` when the site refuses to give us robots.txt with a 4xx status other than 404, 410 or 429.
- All checks of the page, in Layers 2 and 3, return `skip` when the site [refuses its home page](/reference/refused-requests/#when-the-home-page-is-refused).
- `sitemap-lastmod` returns `skip` when a sitemap is over 2 MB and the part we read has no date.

Only HTTP 404 and 410 say that a file does not exist.

Checks that depend on something missing are left out of the report rather than marked `skip`. For example, `schema-type` is only reported when JSON-LD is present.

## Scan results

These results are about a whole scan or a single file. None of them is a score of 0.

| Shown as | Meaning | Report and scores |
|---|---|---|
| Not scanned (robots.txt) | The site's [robots.txt](/reference/robots-txt/#when-a-site-is-not-scanned) disallows our crawler, or could not be read | A short report with the reason and the stance. No checks or scores |
| Not scanned (refused) | The site [refused to give us its home page](/reference/refused-requests/) | A report with the answer we got, the stance, and the checks we could still make. No scores |
| Not checked | Shown on a single check: we could not look at that file or page | The check does not count toward the open score |
| Scan failed | The site could not be reached, took too long, is over a [limit](/reference/limits/), or has a [`Crawl-delay`](/reference/robots-txt/#crawl-delay) that is too long for a scan, or something went wrong on our side | No report, stance or scores. The message gives the reason |

"Not scanned" reports appear in the domain's history, but not in the public list of recent scans, and have no PDF.
