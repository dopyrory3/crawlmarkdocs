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
| `skip` | Could not be evaluated, or not checked because of robots.txt or a size limit | No |

## Scoring behaviour

Only `pass`, `warn`, and `fail` are **scoreable**. Checks with status `info` or `skip` are excluded from the denominator when calculating layer scores, so they do not lower a layer's score while it has other scoreable checks. A layer with no scoreable checks scores 0, and its weight still counts towards the open score.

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

`skip` is returned when a check cannot be evaluated:

- `llms-txt-present`, `sitemap-present` and `well-known-ai` return `skip` with the value "Not checked" when [robots.txt keeps us from the file](/reference/robots-txt/#when-a-single-file-is-not-checked). `well-known-ai` also does when a manifest is over 1 MB.
- `sitemap-lastmod` returns `skip` when a sitemap is over 2 MB and the part we read has no date.
- `waf-detected` returns `skip` when its request fails.

Checks that depend on something missing are left out of the report rather than marked `skip`. For example, `schema-type` is only reported when JSON-LD is present.

## Scan results

These results are about a whole scan or a single file. None of them is a score of 0.

| Shown as | Meaning | Report and scores |
|---|---|---|
| Not scanned | The site's robots.txt disallows our crawler, or could not be read | A short report with the reason. No checks or scores |
| Not checked | Shown on a single check: robots.txt kept us from that file, or a `.well-known` file is over its limit | A full report. That check does not count toward the open score |
| Scan failed | The site could not be reached, took too long, or is over a [limit](/reference/limits/), or something went wrong on our side | No report, stance or scores. The message gives the reason |

See [Our Crawler and robots.txt](/reference/robots-txt/) for when each robots.txt result applies.
