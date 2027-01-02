---
title: When a Site Refuses Us
description: What a report shows when a site answers our crawler with a bot check, a 403, 429 or 503, and how to let the crawler in.
---

Some answers give us neither the file nor word that it does not exist. We call these refusals. They say nothing about how well a site works for AI, so they do not lower its score.

## Which answers are refusals

We go by the status and headers of the answer only:

| Answer | What the report says |
|---|---|
| A Cloudflare or AWS WAF challenge, with any status | This site's protection stopped our scanner |
| 401 or 403 | This site refused our scanner. Its protection may be blocking us, or the page may be closed to everyone |
| 429 | This site asked our scanner to slow down |
| 503 | This site was unavailable. It may be busy, under maintenance or broken, or it may be turning us away |
| Any other error status except 404 and 410, such as 500 | This site answered with an error. Something may be wrong, or it may be turning us away |

**404 and 410 are not refusals.** They say that there is no such file, so its check fails. A home page that answers 404 or 410 still gets a score.

We recognise a challenge by the headers that Cloudflare (`cf-mitigated: challenge`) and AWS WAF (`x-amzn-waf-action: challenge` or `captcha`) send for this purpose.

## When the home page is refused

The result is **Not scanned**. It is a finished result, not a score of 0.

- The report gives the reason and the answer we got, such as "HTTP 403 with a Cloudflare challenge page".
- There is no open score, and no layer has a score.
- All checks of the page are "Not checked". Files we could read, such as robots.txt, still show their results.
- The report shows the site's [stance](/scores/overview/#stance-classification) and, if we could read robots.txt, which tracked AI crawlers it blocks and allows.
- There is no PDF. The domain's history shows "Not scanned", and the public list of recent scans leaves it out.

If only the submitted address is refused and we can read the home page, the home page is scored as usual. A notice says that the submitted address could not be read.

## When another file is refused

If the site refuses llms.txt, a sitemap or a `.well-known` file, or the request times out or fails, that check is `skip` with the value **Not checked**. It does not count toward the open score, and the rest of the site is scored as usual.

Some hosts answer 403 for files that do not exist. We cannot tell the difference, so those are "Not checked" too. An address that no crawler could use, for example on a domain that does not exist, counts as missing.

A refused robots.txt has [its own rules](/reference/robots-txt/#what-robotstxt-answers): after a 429, a 5xx status or no answer, we do not scan the site at all.

## Busy sites and retries

If a request is answered with 429 or 503, we repeat it once. If the answer has a `Retry-After` header, in seconds or as a date, we never ask again sooner than it says. Without the header we wait 1 second.

We wait at most 5 seconds. If the site asks for more, or we cannot understand the header, we do not repeat the request and use the answer we have.

Other network errors, except timeouts and unknown domains, are also retried once.

## We do not try to get past a refusal

Our scanner keeps the same user agent, headers and address, and does not solve challenges. AI crawlers may get the same challenge or a different answer.

## Is this your site?

To get a full report, allow `Crawlmark` in your firewall or bot protection and scan again. Our crawler sends this user agent:

```
Mozilla/5.0 (compatible; Crawlmark/1.0; +https://crawlmark.report/crawler)
```

Anyone can copy a user agent. If your firewall supports it, check our [signature](/reference/robots-txt/#signed-requests) instead.
