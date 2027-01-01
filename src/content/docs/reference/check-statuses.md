---
title: Check Statuses
description: The five possible statuses a check can return and how each affects scoring.
---

Each individual check resolves to one of five statuses.

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes - full point |
| `warn` | Partially met or best-practice gap | Yes - half point |
| `fail` | Criterion not met | Yes - zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Could not be evaluated | No |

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

`skip` is returned when a check cannot be evaluated. Only `waf-detected` currently uses it, when its request fails.

Checks that depend on something missing are left out of the report rather than marked `skip`. For example, `schema-type` is only reported when JSON-LD is present.
