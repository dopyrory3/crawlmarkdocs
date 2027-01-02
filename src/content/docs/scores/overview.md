---
title: Scoring Overview
description: How the open score and stance classification are produced from scan results, and why older reports can differ.
---

Every full report has one score, the open score, and a stance classification.

Some sites are **Not scanned** and get no score:

- Their robots.txt keeps our crawler out, or cannot be read. See [Our Crawler and robots.txt](/reference/robots-txt/#when-a-site-is-not-scanned).
- They refuse to give us their home page, for example with a 403 error or a bot check. See [When a Site Refuses Us](/reference/refused-requests/).

## Outputs

| Output | Range | Meaning |
|---|---|---|
| **Open score** | 0–100 | How well the site serves AI crawlers |
| **Stance** | `OPEN` / `MIXED` / `BLOCKING` / `UNKNOWN` | Derived from robots.txt agent rules |

## Check statuses

Each individual check resolves to one of five statuses:

| Status | Meaning | Counts toward score? |
|---|---|---|
| `pass` | Criterion fully met | Yes - full point |
| `warn` | Partially met or best-practice gap | Yes - half point |
| `fail` | Criterion not met | Yes - zero points |
| `info` | Informational only; absence is not a problem | No |
| `skip` | Not checked: the site refused the request, the request failed, robots.txt kept us out or left no time, or a file is over its limit | No |

## Stance classification

Stance is derived from the ratio of blocked to total known AI agents found in robots.txt:

| Stance | Condition |
|---|---|
| `BLOCKING` | ≥ 75% of known agents are blocked |
| `OPEN` | ≤ 25% of known agents are blocked |
| `MIXED` | Between 25% and 75% blocked |
| `UNKNOWN` | No usable robots.txt: it is missing, was refused, could not be read, is an HTML page, or contains no recognisable directives |

A valid robots.txt that names none of the tracked agents and has no `User-agent: *` rule blocking the whole site gives `OPEN`, not `UNKNOWN`, because agents without a matching rule are treated as allowed.

The stance describes the site and does not judge it. Every report shows the stance and, if we could read robots.txt, the tracked AI crawlers it blocks and allows. This includes "Not scanned" reports. On the web report, a `BLOCKING` site gets the label ["Blocks AI crawlers"](/scores/open-score/#score-labels) instead of a label for its score.

## Reports scored with an earlier method

Every new report stores the version of the scanning criteria it was made with. These pages describe version 5.1.0.

If a report with a score is from an earlier major version, the web page and the PDF say:

> Scored with an earlier method. Scan again for an up-to-date score.

Its score stays as it was. A new scan can give a different score even if the site has not changed, so compare scores from different major versions with care. Smaller updates, such as from 5.0 to 5.1, do not cause this note.

The last major versions changed this:

| Version | Change |
|---|---|
| 5 | The blocking score was removed. It gave points for an llms.txt file, which does not block anything. The open score is calculated as before |
| 4 | A site that refuses its home page gets no score. A file that was refused, or whose request failed, is "Not checked" instead of missing |
| 3 | Every scan obeys robots.txt, and a site that keeps our crawler out gets no score |
