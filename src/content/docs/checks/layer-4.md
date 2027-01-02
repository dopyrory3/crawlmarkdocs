---
title: Layer 4 - Advanced
description: Next-generation AI integration signals. Absence is info, not failure - these checks reward early adopters.
---

**Weight: 15% of open score**

Layer 4 checks for next-generation AI integration signals. Most sites will not have these - absence is `info`, not a failure. These checks reward early adopters.

If a site has no llms.txt, or we could not read it, the four `llms-txt-*` checks in this layer are not reported. If no check in this layer passes, the layer scores 0 and its 15% weight still counts, so the open score cannot exceed 85.

---

## `well-known-ai` - .well-known AI plugin manifest

**Possible statuses:** `pass` / `info` / `skip` (not checked)

Probes:

- `/.well-known/ai-plugin.json`
- `/.well-known/openai-manifest.json`

If neither is found, and at least one could not be checked, the status is `skip` with the value "Not checked". That happens when robots.txt keeps us from the file, the site [refuses the request](/reference/refused-requests/#when-another-file-is-refused), the request fails, a [`Crawl-delay`](/reference/robots-txt/#crawl-delay) leaves no time for it, or the file is over 1 MB.

**Why it matters:** The `.well-known/ai-plugin.json` format was popularised by ChatGPT Plugins and is still used by several AI agent frameworks to discover service capabilities automatically.

---

## `llms-txt-mcp` - MCP server endpoint documented in llms.txt

**Possible statuses:** `pass` / `info`

Parses llms.txt for links pointing to an MCP endpoint. Matches on URL paths (`/mcp`, `/mcp.json`, `/.well-known/mcp*`) or keywords (`mcp`, `model context protocol`) in the link text, the rest of its line, or the section heading.

---

## `llms-txt-nlweb` - NLWeb endpoint documented in llms.txt

**Possible statuses:** `pass` / `info`

Parses llms.txt for links to a [NLWeb](https://github.com/microsoft/NLWeb) conversational endpoint. Matches URL paths (`/ask`, `/nlweb`) or the keyword `nlweb`. The keyword `ask` alone is excluded as it is too generic.

---

## `llms-txt-a2a` - A2A agent endpoint documented in llms.txt

**Possible statuses:** `pass` / `info`

Parses llms.txt for Agent-to-Agent (A2A) protocol endpoints. Matches URL paths (`/a2a`) or keywords (`a2a`, `agent2agent`, `agent-to-agent`).

---

## `llms-txt-chat-api` - Chat / completions API documented in llms.txt

**Possible statuses:** `pass` / `info`

Parses llms.txt for links to OpenAI-compatible chat APIs. Matches URL paths (`/chat/completions`, `/v1/completions`, `/v1/chat`) or keywords (`openai-compatible`, `openai compatible`, `chat completions`).
