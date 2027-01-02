---
title: Canonical URL Resolution
description: How the scanner resolves the canonical base URL before performing any path-specific fetches.
---

Before any path-specific fetches, the scanner follows the submitted URL, checking [robots.txt](/reference/robots-txt/) before each request, and records the final destination after all redirects. Specifically, it records the `scheme://host` of the terminal response. All subsequent fetches - `llms.txt`, `sitemap.xml`, etc. - use this canonical base. If this request times out or the connection fails, the submitted URL is used unchanged. If the domain does not exist or is not on the public internet, the scan fails. If robots.txt disallows the URL or a redirect, or cannot be read, the site is not scanned.

The scanner only requests `http` and `https` URLs on public internet addresses. A request to any other target is treated as a network failure.

## Why this matters

Without canonical URL resolution, a domain like `example.co.uk` that redirects to `example.com` would cause a problem: fetching `example.co.uk/robots.txt` would follow the redirect chain to `example.com/` (the homepage), not `example.com/robots.txt`.

By resolving the canonical base first, all path-specific fetches are constructed against the correct terminal host.

## One request for the home page

The answer to this first request is also used as the home page, without asking again, if all of these are true:

- It is the home page: the submitted or the final address is the root of the canonical base.
- It is an HTML page with status 200 and no sign of a [refusal](/reference/refused-requests/), and it arrived in full within 5 seconds.
- Its `Vary` header does not say that the answer depends on `Accept`.

Otherwise the home page is requested once more, with an `Accept` header that prefers HTML. The first request sends `Accept: */*`.

If someone submits a deeper address, we request it only to find the canonical base. The report is always about the home page. If the site refuses that address but gives us its home page, the home page is scored as usual, and the report says that the submitted address could not be read.

## Step in execution order

Canonical URL resolution is **Step 0** - sequential and blocking. Apart from robots.txt, no other fetches begin until the canonical base is known.

See [Execution Order](/reference/execution-order/) for the full scan sequence.
