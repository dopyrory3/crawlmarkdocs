---
title: Our Crawler and robots.txt
description: How the Crawlmark crawler identifies itself, how it obeys robots.txt, and how to block or allow it.
---

Crawlmark reads a host's robots.txt before it requests anything else from that host, and obeys it. This applies to every scan, including one a visitor asks for, and cannot be switched off.

## User agent

Every request sends this user agent:

```
Mozilla/5.0 (compatible; Crawlmark/1.0; +https://crawlmark.report/crawler)
```

The [crawler page](https://crawlmark.report/crawler) explains to site owners what we request, what we store, and how to contact us.

The scanner does not send headers that only browsers send, such as `Sec-Fetch-*`. A site that treats crawlers differently from browsers may answer our crawler differently, which can affect its score.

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
| 4xx except 429 | Treated as no robots.txt: everything is allowed |
| 429, 5xx, timeout, refused connection or other network error, more than 10 redirects | Could not be read: the site is not scanned |
| The domain does not exist | The scan fails with that reason, and there is no report |

Redirects of robots.txt are followed, and the rules found apply to the host that was asked. A redirect to a different host, other than to that host's own robots.txt, is only followed if that host's robots.txt allows it.

## What is checked

We check the submitted URL, the home page (which is the page we scan), and every redirect before we follow it. A redirect to another host needs that host's robots.txt first.

## When a site is not scanned

If robots.txt disallows any of those addresses, or cannot be read, the scan stops. The result is **Not scanned**. It is a finished result, not an error and not a score of 0.

- The report says that robots.txt asks us to stay out, or that it could not be read, and gives the reason.
- If we could read robots.txt, the report shows which tracked AI crawlers it blocks and allows.
- There are no checks, no layers, no scores and no PDF.
- The domain's history shows "Not scanned". The public list of recent scans leaves it out.

If robots.txt could not be read, the site may be offline or busy, so try again later.

## When a single file is not checked

If robots.txt keeps us from only llms.txt, the sitemap or a `.well-known` file, we skip that file and scan the rest. This also applies when the file is on, or redirects to, another host whose robots.txt disallows it or cannot be read.

The check gets the status `skip` with the value **Not checked**. It is not reported as missing and does not count toward the open score. If we find the file at another permitted address, the check still passes.

See [Scan results](/reference/check-statuses/#scan-results) for how "Not scanned", "Not checked" and "Scan failed" differ.
