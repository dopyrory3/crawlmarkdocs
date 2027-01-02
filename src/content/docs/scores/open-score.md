---
title: Open Score
description: How the open score is calculated from four weighted layers of checks.
---

The open score is a weighted average of four layer scores. It ranges from 0 to 100 and represents how well the site serves AI crawlers.

## Layer weights

| Layer | Weight |
|---|---|
| Layer 1 - Crawl Access | 25% |
| Layer 2 - Renderability | 25% |
| Layer 3 - Structured Data | 35% |
| Layer 4 - Advanced | 15% |

## Formula

Each layer score is calculated independently, then combined using the weights above:

```
scoreable    = checks where status is not "skip" or "info"
layer_score  = (passes + warns × 0.5) / count(scoreable) × 100
```

`skip` and `info` checks are excluded from the denominator, so they do not lower a layer's score while it has other scoreable checks. A layer with no scoreable checks scores 0, and its weight still counts towards the open score.

There is one exception. If robots.txt, llms.txt and the sitemap could all not be checked, and no WAF or CDN was detected, Layer 1 has nothing to score. It is then left out, and the average is taken over the other layers.

## Score labels

| Score | Label |
|---|---|
| ≥ 70 | Well optimised for AI |
| 40–69 | Partially AI-ready |
| < 40 | Poorly optimised for AI |

A site with the `BLOCKING` [stance](/scores/overview/#stance-classification) gets the label **Blocks AI crawlers** instead, whatever its score. Blocking is a valid choice, and the label does not judge it. The score is calculated in the same way, and blocked agents lower it, because it measures openness.

The label is shown on the web report. The PDF shows the stance as "Blocks most AI crawlers".

## Reports without a score

A site that is **Not scanned** has no open score and no layer scores. This is not a score of 0. It happens when [robots.txt keeps our crawler out](/reference/robots-txt/#when-a-site-is-not-scanned) or the site [refuses to give us its home page](/reference/refused-requests/).
