---
title: Scoring Overview
description: How the open score, blocking score, and stance classification are produced from scan results.
---

Every completed scan produces two scores and a stance classification. The two scores are **independent** - a site can score high on both. For example, a site may block most AI agents via a well-structured robots.txt (high blocking score) while also having excellent structured data for the agents it does allow (high open score). The UI lets the user toggle between modes.

A site whose robots.txt keeps our crawler out, or cannot be read, is not scanned and gets no scores. See [Our Crawler and robots.txt](/reference/robots-txt/#when-a-site-is-not-scanned).

## Outputs

| Output | Range | Meaning |
|---|---|---|
| **Open score** | 0–100 | How well the site serves AI crawlers |
| **Blocking score** | 0–100 | How effectively the site blocks AI crawlers |
| **Stance** | `OPEN` / `MIXED` / `BLOCKING` / `UNKNOWN` | Derived from robots.txt agent rules |

## Check statuses

Each individual check resolves to one of five statuses:

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes - full point |
| `warn` | Partially met or best-practice gap | Yes - half point |
| `fail` | Criterion not met | Yes - zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Could not be evaluated, or not checked because of robots.txt or a size limit | No |

## Stance classification

Stance is derived from the ratio of blocked to total known AI agents found in robots.txt:

| Stance | Condition |
|---|---|
| `BLOCKING` | ≥ 75% of known agents are blocked |
| `OPEN` | ≤ 25% of known agents are blocked |
| `MIXED` | Between 25% and 75% blocked |
| `UNKNOWN` | No usable robots.txt: it is missing, could not be read, is an HTML page, or contains no recognisable directives |

A valid robots.txt that names none of the tracked agents and has no `User-agent: *` rule blocking the whole site gives `OPEN`, not `UNKNOWN`, because agents without a matching rule are treated as allowed.
