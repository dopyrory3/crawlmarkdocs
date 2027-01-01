---
title: Canonical URL Resolution
description: How the scanner resolves the canonical base URL before performing any path-specific fetches.
---

Before any path-specific fetches, the scanner follows the submitted URL, checking [robots.txt](/reference/robots-txt/) before each request, and records the final destination after all redirects. Specifically, it records the `scheme://host` of the terminal response. All subsequent fetches - `llms.txt`, `sitemap.xml`, etc. - use this canonical base. If this request times out or the connection fails, the submitted URL is used unchanged. If the domain does not exist or is not on the public internet, the scan fails. If robots.txt disallows the URL or a redirect, or cannot be read, the site is not scanned.

The scanner only requests `http` and `https` URLs on public internet addresses. A request to any other target is treated as a network failure.

## Why this matters

Without canonical URL resolution, a domain like `example.co.uk` that redirects to `example.com` would cause a problem: fetching `example.co.uk/robots.txt` would follow the redirect chain to `example.com/` (the homepage), not `example.com/robots.txt`.

By resolving the canonical base first, all path-specific fetches are constructed against the correct terminal host.

## Step in execution order

Canonical URL resolution is **Step 0** - sequential and blocking. Apart from robots.txt, no other fetches begin until the canonical base is known.

See [Execution Order](/reference/execution-order/) for the full scan sequence.
