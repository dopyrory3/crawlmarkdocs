---
title: Report Data and MCP
description: The fields of a Crawlmark report, the criteria version stored with it, and the tools of the MCP server that return it.
---

AI tools can start scans and read reports through Crawlmark's MCP server:

```
https://crawlmark.report/mcp
```

It accepts JSON-RPC 2.0 over HTTP `POST`. It is separate from the MCP endpoint of this documentation site, which has no scans. Reports are not private: anyone can look up the reports for a domain.

## Tools

| Tool | What it does |
|---|---|
| `scan` | Scans a `url` and returns the report. Expect 10–30 seconds, or up to 3 minutes if the site has a [`Crawl-delay`](/reference/robots-txt/#crawl-delay) |
| `get_scan` | Returns a stored report by its `id` |
| `get_latest_scan` | Returns the latest finished report for a `domain` |
| `get_scan_history` | Returns summaries of a `domain`'s finished scans, oldest first. `limit` is 10 by default and 50 at most |

`get_scan_history` starts from the oldest scan. If a domain has more scans than the limit, the newest are left out, so use `get_latest_scan` for the newest report.

The number of calls from one address is limited, with a lower limit for `scan`. Past the limit, the answer is HTTP 429 with a `Retry-After` header.

## Fields of a report

| Field | Content |
|---|---|
| `id` | The ID of the scan |
| `url`, `domain` | The site that was scanned, after redirects |
| `scannedAt` | When it was scanned |
| `criteria` | The [version of the scanning criteria](#criteria-version) used |
| `stance` | `OPEN`, `MIXED`, `BLOCKING` or `UNKNOWN`. See [Stance classification](/scores/overview/#stance-classification) |
| `score` | The [open score](/scores/open-score/), or `null` if the site was not scanned |
| `layers` | The four layers. Each has a `score`, which can be `null`, and its `checks`. Empty if robots.txt kept us out |
| `blocking` | `blockedAgents` and `allowedAgents`, the tracked AI crawlers that robots.txt blocks and allows. Reports with a score also have `wafDetected` and `wafName` |
| `robots` | What robots.txt says about our own crawler: `status` (`allowed`, `disallowed` or `unreachable`), `host` and `reason` |
| `refused` | Only if the site [refused a request](/reference/refused-requests/) for the home page or the submitted address: `url`, `kind`, `status` and `reason` |

Each check has an `id`, a `label` and a [`status`](/reference/check-statuses/), and can have a `value` and a `detail`. A check with the status `skip` was not made, which does not mean that the file is missing.

`get_scan_history` returns only `id`, `domain`, `url`, `scannedAt`, `completedAt`, `stance`, `score`, `criteria`, `robots` and `refused` for each scan. Fields that an older report does not have are `null`.

## When the score is null

| `robots.status` | `refused` | Meaning |
|---|---|---|
| `disallowed` | - | robots.txt asks us to stay out |
| `unreachable` | - | robots.txt could not be read |
| `allowed` | Set | The site refused to give us its home page. `layers` holds the checks we could still make |

If both `refused` and a score are present, the site refused the address you gave, and the report is about its home page.

`refused.kind` is one of:

| Kind | Answer |
|---|---|
| `challenge` | A Cloudflare or AWS WAF challenge |
| `blocked` | 401 or 403 |
| `slow-down` | 429 |
| `unavailable` | 503 |
| `error` | Any other error status except 404 and 410 |

A scan that fails has no report. The `scan` tool then returns an error with the reason.

## Criteria version

`criteria` is the version of the [scanning criteria](/) that a report was made with, such as `5.1.0`. Scores from different major versions may not be comparable. See [Reports scored with an earlier method](/scores/overview/#reports-scored-with-an-earlier-method).

## Added and removed fields

| Criteria version | Change |
|---|---|
| 5.0.1 | `criteria` added. Older reports do not have it |
| 5.0.0 | `blockingScore` and `blocking.isIntentional` removed. They are also left out of older reports |
| 4.0.0 | `refused` added. `score` is `null` if the site refused its home page |
| 3.0.0 | `robots` added. `score` is `null` if robots.txt kept us out |
