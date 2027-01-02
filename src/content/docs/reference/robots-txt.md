---
title: Our Crawler and robots.txt
description: How the Crawlmark crawler identifies itself, signs its requests, obeys robots.txt and Crawl-delay, and how to block or allow it.
---

Crawlmark reads a host's robots.txt before it requests anything else from that host, and obeys it. This applies to every scan, including one a visitor asks for, and cannot be switched off.

## User agent

Every request sends this user agent:

```
Mozilla/5.0 (compatible; Crawlmark/1.0; +https://crawlmark.report/crawler)
```

The [crawler page](https://crawlmark.report/crawler) explains to site owners what we request, what we store, and how to contact us.

The scanner does not send headers that only browsers send, such as `Sec-Fetch-*`. A site that treats crawlers differently from browsers may answer our crawler differently, which can affect its score.

Every request also sends `Accept-Language: *`, which means that we accept any language. A site with several languages therefore chooses which one we scan, usually its default.

## Signed requests

Anyone can copy a user agent. To show which requests are ours, we sign them with [Web Bot Auth](https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/), which uses HTTP Message Signatures ([RFC 9421](https://www.rfc-editor.org/rfc/rfc9421.html)). Our public keys are at:

```
https://crawlmark.report/.well-known/http-message-signatures-directory
```

Each request, including redirects, retries and robots.txt, has its own signature in these headers:

```
Signature-Agent: "https://crawlmark.report"
Signature-Input: sig1=("@authority" "signature-agent");created=...;keyid="...";alg="ed25519";expires=...;nonce="...";tag="web-bot-auth"
Signature: sig1=:...:
```

A valid signature by one of the keys at that address means that a request is from us. It covers the host that was asked and expires after 60 seconds. The key can change, so read it from the address instead of copying it.

## Block or allow our crawler

The name to use in robots.txt is `Crawlmark`. To keep our crawler out of the whole site:

```
User-agent: Crawlmark
Disallow: /
```

To let it in when your `User-agent: *` rules block it:

```
User-agent: Crawlmark
Allow: /
```

We still read robots.txt itself for every scan, to find out what it allows. See [how to block us](https://crawlmark.report/crawler#block) on the crawler page.

## Which rules apply

1. The groups that name `Crawlmark`, in any case, with or without a version such as `Crawlmark/1.0`.
2. If there are none, the `User-agent: *` groups.
3. If there are none of those either, we may fetch everything.

See [Reading groups](/checks/layer-1/#reading-groups) for where a group starts and ends.

Matching follows [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2): the longest matching rule wins, and `Allow` wins a tie. `*` matches any characters and `$` marks the end of the URL. Paths are case-sensitive and include the query string. An empty `Disallow:` blocks nothing.

This matching decides only what our own crawler may fetch. The [per-agent checks](/checks/layer-1/#robots-agent---per-agent-access) use their own blocking logic.

## What robots.txt answers

| Answer | Effect |
|---|---|
| 2xx | The rules in the file apply. Of a file over 512 KB, only the first part is used |
| 4xx except 429 | No rules: everything is allowed. After a 404 or 410 the report says that the file is missing. After any other status, such as 403, it says "Not checked" |
| 429, 5xx, timeout, refused connection or other network error, more than 10 redirects | Could not be read: the site is not scanned |
| The domain does not exist | The scan fails with that reason, and there is no report |

Redirects of robots.txt are followed, and the rules found apply to the host that was asked. A redirect to a different host, other than to that host's own robots.txt, is only followed if that host's robots.txt allows it.

## What is checked

We check the submitted URL, the home page (which is the page we scan), and every redirect before we follow it. A redirect to another host needs that host's robots.txt first.

## Crawl-delay

If robots.txt has a `Crawl-delay` for us, we make one request at a time and wait at least that many seconds between them. This applies to every scan and every request to the site, including robots.txt itself, redirects and retries. For example:

```
User-agent: Crawlmark
Crawl-delay: 10
```

The delay comes from the groups that [apply to us](#which-rules-apply). If a group names `Crawlmark`, a delay under `User-agent: *` does not count. If several delays apply, we use the longest.

| Value | Meaning |
|---|---|
| `10`, `0.5`, `10s`, `10 seconds` | That many seconds |
| `0` or empty | No delay |
| More than a day | A day |
| Anything else, such as `-5`, `1,5` or `soon` | No delay. The detail of `robots-present` says that the value has no effect |

**Long delays.** A scan may take 3 minutes at most, so not every delay leaves enough time:

- Delays of up to about 40 seconds usually work, or about 30 if robots.txt names a sitemap at an unusual address. Redirects, a submitted address other than the home page, and a home page that we must request twice lower this.
- If only the two `.well-known` files do not fit, they are "Not checked".
- If the files that decide the score do not fit, the scan stops, usually after robots.txt alone. It shows **Scan failed** with a message that names the delay.
- If a file on another site, such as a sitemap, has a delay that is too long, only that file is "Not checked".

**Several scans at once.** They share the delay, and `example.com` and `www.example.com` count as one site. We scan a site with a delay once at a time. The next scan waits, and if it can no longer finish in 3 minutes, it stops with a message to try again later.

We cannot know the delay before we have read robots.txt for the first time, so that first request is not delayed.

## When a site is not scanned

If robots.txt disallows any of those addresses, or cannot be read, the scan stops. The result is **Not scanned**. It is a finished result, not an error and not a score of 0.

- The report says that robots.txt asks us to stay out, or that it could not be read, and gives the reason.
- The report shows the site's [stance](/scores/overview/#stance-classification) and, if we could read robots.txt, which tracked AI crawlers it blocks and allows.
- There are no checks, no layers, no scores and no PDF.
- The domain's history shows "Not scanned". The public list of recent scans leaves it out.

A site that refuses to give us its home page is also shown as "Not scanned", but for another reason. See [When a Site Refuses Us](/reference/refused-requests/).

If robots.txt could not be read, the site may be offline or busy, so try again later.

## When a single file is not checked

If robots.txt keeps us from only llms.txt, the sitemap or a `.well-known` file, we skip that file and scan the rest. This also applies when the file is on, or redirects to, another host whose robots.txt disallows it or cannot be read.

The check gets the status `skip` with the value **Not checked**. It is not reported as missing and does not count toward the open score. If we find the file at another permitted address, the check still passes.

See [Scan results](/reference/check-statuses/#scan-results) for how "Not scanned", "Not checked" and "Scan failed" differ.
