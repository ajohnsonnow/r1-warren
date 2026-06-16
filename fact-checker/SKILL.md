# FactChecker — OpenClaw Skill Documentation

## Overview

FactChecker is a Rabbit R1 Creation that provides real-time voice-driven claim verification. Speak any factual claim and receive an instant verdict — TRUE / MOSTLY TRUE / MIXED / MOSTLY FALSE / FALSE / UNVERIFIABLE — with a confidence score, explanation, and source-type classification.

The OpenClaw bridge handles two jobs:

| Job | Trigger |
|-----|---------|
| **Web search** | Claims about current events, recent stats, live records |
| **Session export** | Long-press PTT on result screen → save all claims as markdown |

---

## Skill Metadata

| Field       | Value             |
|-------------|-------------------|
| Skill name  | `fact-checker`    |
| Skill name  | `web-search`      |
| Direction   | R1 Creation ↔ Local machine |
| Protocol    | Shared-storage polling (OpenClaw standard) |

---

## How the App Decides to Use Web Search

On every claim, the app runs a cheap triage prompt asking the LLM:

> "Does this claim require live internet search to verify accurately?"

- Well-known science, history, classic trivia → **LLM answers directly** (no web call, fast)
- Current events, recent statistics, records set after training cutoff → **OpenClaw web search first**, results fed back to LLM for final verdict

The R1 LED turns **teal** during the web-search step. The result screen shows a **"WEB"** badge instead of "STANDARD" when live data was used.

---

## OpenClaw Setup

### 1. Install OpenClaw

Follow the OpenClaw installation guide for your platform. OpenClaw runs on your local machine and bridges R1 Creations to local services via a shared-storage polling mechanism.

### 2. Register both skills

Create two files under `~/openclaw/skills/`:

- `web-search.js` — handles web search queries (see below)
- `fact-checker.js` — handles session export (see below)

### 3. Configure a search API key

The web-search skill requires an API key from a search provider. Supported providers and how to get a key:

| Provider | Free tier | Sign-up URL |
|----------|-----------|-------------|
| **Brave Search API** (recommended) | 2,000 queries/month free | https://api.search.brave.com/ |
| **Serper.dev** | 2,500 queries/month free | https://serper.dev/ |
| **SerpAPI** | 100 queries/month free | https://serpapi.com/ |

Set the key in your environment before starting OpenClaw:

```bash
# Brave (recommended)
export SEARCH_PROVIDER=brave
export SEARCH_API_KEY=BSAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# or Serper
export SEARCH_PROVIDER=serper
export SEARCH_API_KEY=your_serper_key_here

openclaw start
```

On Windows (PowerShell):

```powershell
$env:SEARCH_PROVIDER = "brave"
$env:SEARCH_API_KEY  = "BSAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
openclaw start
```

### 4. Start OpenClaw

```bash
openclaw start
```

OpenClaw polls for commands written to the R1 shared storage key `openclaw:cmd` and dispatches them to the matching skill handler.

---

## Skill: `web-search`

### Command: `search`

Queries the configured search API and returns top result snippets to the R1 app for LLM synthesis.

**Parameters sent by the R1 app:**

| Parameter    | Type   | Required | Description |
|--------------|--------|----------|-------------|
| `query`      | string | yes      | Search query derived from the claim |
| `maxResults` | number | no       | Max results to return (default 5) |

**Success response:**

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "results": [
      {
        "title": "Great Wall of China - Wikipedia",
        "url": "https://en.wikipedia.org/wiki/Great_Wall_of_China",
        "snippet": "The Great Wall of China is not visible from space with the naked eye..."
      }
    ],
    "provider": "brave",
    "query": "Great Wall of China visible from space"
  }
}
```

**Error response:**

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "results": [],
    "error": "API key missing or invalid"
  }
}
```

### Skill Implementation

`~/openclaw/skills/web-search.js`

```js
"use strict";

const https = require("https");

const PROVIDER   = process.env.SEARCH_PROVIDER || "brave";
const API_KEY    = process.env.SEARCH_API_KEY  || "";
const MAX_RESULTS = 5;

/**
 * Fetch JSON from a URL with a Bearer or X-API-Key header.
 */
function fetchJSON(url, headers) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers }, (res) => {
      let body = "";
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => {
        try { resolve(JSON.parse(body)); }
        catch (e) { reject(new Error("JSON parse error: " + body.slice(0, 200))); }
      });
    });
    req.on("error", reject);
    req.setTimeout(12000, () => { req.destroy(); reject(new Error("Search request timed out")); });
  });
}

/**
 * Brave Search API
 * Docs: https://api.search.brave.com/app/documentation/web-search/get-started
 */
async function braveSearch(query, maxResults) {
  const url = "https://api.search.brave.com/res/v1/web/search?q="
    + encodeURIComponent(query)
    + "&count=" + maxResults
    + "&safesearch=moderate";

  const data = await fetchJSON(url, {
    "Accept":               "application/json",
    "Accept-Encoding":      "gzip",
    "X-Subscription-Token": API_KEY,
  });

  const items = (data.web && data.web.results) || [];
  return items.slice(0, maxResults).map((r) => ({
    title:   r.title   || "",
    url:     r.url     || "",
    snippet: r.description || "",
  }));
}

/**
 * Serper.dev API
 * Docs: https://serper.dev/
 */
async function serperSearch(query, maxResults) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ q: query, num: maxResults });
    const options = {
      hostname: "google.serper.dev",
      path:     "/search",
      method:   "POST",
      headers:  {
        "X-API-KEY":     API_KEY,
        "Content-Type":  "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          const items  = parsed.organic || [];
          resolve(items.slice(0, maxResults).map((r) => ({
            title:   r.title   || "",
            url:     r.link    || "",
            snippet: r.snippet || "",
          })));
        } catch (e) {
          reject(new Error("Serper parse error: " + data.slice(0, 200)));
        }
      });
    });
    req.on("error", reject);
    req.setTimeout(12000, () => { req.destroy(); reject(new Error("Serper timed out")); });
    req.write(body);
    req.end();
  });
}

/**
 * web-search OpenClaw skill handler.
 *
 * @param {object}   cmd          - Command object from shared storage
 * @param {string}   cmd.command  - Always "search"
 * @param {object}   cmd.params   - { query, maxResults }
 * @param {function} respond      - Call with the response payload
 */
async function handle(cmd, respond) {
  const { command, params = {} } = cmd;

  if (command !== "search") {
    return respond({ results: [], error: "Unknown command: " + command });
  }

  const query      = (params.query || "").trim();
  const maxResults = Math.min(10, parseInt(params.maxResults) || MAX_RESULTS);

  if (!query) {
    return respond({ results: [], error: "Empty search query" });
  }

  if (!API_KEY) {
    console.warn("[web-search] No SEARCH_API_KEY set — returning empty results");
    return respond({ results: [], error: "API key missing — set SEARCH_API_KEY environment variable" });
  }

  try {
    let results;
    if (PROVIDER === "serper") {
      results = await serperSearch(query, maxResults);
    } else {
      results = await braveSearch(query, maxResults);
    }

    console.log(`[web-search] "${query}" → ${results.length} results via ${PROVIDER}`);
    respond({ results, provider: PROVIDER, query });
  } catch (err) {
    console.error("[web-search] Search failed:", err.message);
    respond({ results: [], error: err.message });
  }
}

module.exports = { handle };
```

---

## Skill: `fact-checker`

### Command: `save-session`

Writes the full session claim history to a markdown file on the local machine.

**Parameters sent by the R1 app:**

| Parameter    | Type   | Required | Description |
|--------------|--------|----------|-------------|
| `filename`   | string | yes      | Target filename, e.g. `factcheck-session-2026-06-14.md` |
| `content`    | string | yes      | Full markdown content (pre-built by the R1 app) |
| `claimCount` | number | yes      | Number of claims in the session |

**Success response:**

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "saved": true,
    "path": "/Users/you/Documents/factcheck-sessions/factcheck-session-2026-06-14.md",
    "bytes": 2841
  }
}
```

**Error response:**

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "saved": false,
    "error": "Permission denied writing to output directory"
  }
}
```

### Skill Implementation

`~/openclaw/skills/fact-checker.js`

```js
"use strict";

const fs   = require("fs");
const path = require("path");
const os   = require("os");

// Change this to your preferred output location
const OUTPUT_DIR = path.join(os.homedir(), "Documents", "factcheck-sessions");

/**
 * fact-checker OpenClaw skill handler.
 *
 * @param {object}   cmd          - Command object from shared storage
 * @param {string}   cmd.command  - Always "save-session"
 * @param {object}   cmd.params   - { filename, content, claimCount }
 * @param {function} respond      - Call with the response payload
 */
async function handle(cmd, respond) {
  const { command, params = {} } = cmd;

  if (command !== "save-session") {
    return respond({ saved: false, error: "Unknown command: " + command });
  }

  const { filename, content, claimCount } = params;

  if (!filename || !content) {
    return respond({ saved: false, error: "Missing filename or content" });
  }

  try {
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    const filePath = path.join(OUTPUT_DIR, filename);
    fs.writeFileSync(filePath, content, "utf8");
    const bytes = Buffer.byteLength(content, "utf8");

    console.log(`[fact-checker] Saved ${claimCount} claims → ${filePath} (${bytes} bytes)`);
    respond({ saved: true, path: filePath, bytes });
  } catch (err) {
    console.error("[fact-checker] Save failed:", err.message);
    respond({ saved: false, error: err.message });
  }
}

module.exports = { handle };
```

---

## Markdown Export Format

The R1 app generates the markdown. A typical export:

```markdown
---
title: FactChecker Session Export
date: 2026-06-14T18:32:11.000Z
claims: 3
---

# FactChecker Session

**Date:** 6/14/2026, 2:32:11 PM
**Claims checked:** 3

---

## Claim 1

**Claim:** Octopuses have three hearts

**Verdict:** TRUE
**Confidence:** 97%
**Source type:** Based on well-established scientific consensus

Octopuses do indeed have three hearts: two branchial hearts pump blood through
the gills, and one systemic heart pumps oxygenated blood to the rest of the body.

*Checked: 6/14/2026, 2:29:04 PM*

---

## Claim 2

**Claim:** The Great Wall of China is visible from space

**Verdict:** FALSE
**Confidence:** 95%
**Source type:** Per multiple encyclopedic sources

The Great Wall of China is not visible from space with the naked eye. NASA
astronauts have confirmed this; the wall is too narrow (4–5 meters wide) to be
seen from low Earth orbit without optical aids.

*Nuance: Satellite imagery with telephoto lenses can detect it, but "visible
from space" refers to unaided human vision from low Earth orbit.*

*Checked: 6/14/2026, 2:30:22 PM*

---

## Claim 3

**Claim:** The current world record for the 100m sprint is 9.58 seconds

**Verdict:** TRUE
**Confidence:** 92%
**Source type:** Based on live search results
**Verification:** Live web search

Usain Bolt set the 100m world record of 9.58 seconds at the 2009 World
Championships in Berlin, a mark that still stands as of 2026.

*Checked: 6/14/2026, 2:31:55 PM*

---
```

---

## R1 Control Flow

### Standard Mode (LLM-only claim)

```
Boot → idle screen (LED: green)
  PTT pressed → listening screen (LED: blue, STT starts)
  PTT released → analyzing screen (LED: teal)
    Step 1: Parse claim structure
    Step 2: Evaluate evidence
    Step 3: Cross-reference knowledge  ← LLM direct path
    Step 4: Form verdict
  → result screen (LED: verdict color, TTS spoken)
    PTT         → idle (new claim)
    Scroll      → history screen
    Long-press  → confirm overlay → saving screen → idle
```

### Standard Mode (web-search claim)

```
Boot → idle screen (LED: green)
  PTT pressed → listening screen (LED: blue, STT starts)
  PTT released → analyzing screen (LED: teal)
    Step 1: Parse claim structure
    Step 2: Evaluate evidence
    Step 3: Searching live sources…  ← OpenClaw web-search (up to 30s)
    Step 4: Form verdict
  → result screen (badge: WEB, LED: verdict color, TTS spoken)
```

### Debate Mode

```
Idle screen
  Long-press PTT → debate screen (LED: blue)
    PTT → listening → analyzing → debate screen
      Score tracked: TRUE/MOSTLY TRUE = correct
      After 10 claims → auto-end + spoken summary → idle
      Long-press PTT → end early + spoken summary → idle
```

### Session Export

```
Result screen
  Long-press PTT → confirm overlay (LED: amber)
    PTT           → cancel, return to result
    Long-press PTT (hold ~1.2 s) → saving screen (LED: blue)
      ocSend("fact-checker", "save-session", {...})
      ocReceive (15 s timeout)
      spoken confirmation → idle (LED: teal then green)
```

---

## LED Reference

| LED Color | Meaning |
|-----------|---------|
| Green     | Idle / ready / TRUE or MOSTLY TRUE verdict |
| Blue      | Listening (STT active) / Analyzing |
| Teal      | Processing (web search or LLM) / UNVERIFIABLE verdict / export success |
| Amber     | MIXED or MOSTLY FALSE verdict / confirm gate |
| Red       | FALSE verdict / error |
| Off       | History browsing |

---

## TTS Announcements

| Event | Spoken text example |
|-------|---------------------|
| Boot | "Fact Checker ready. Press PTT and speak any factual claim to verify it." |
| Verdict TRUE | "True. High confidence — 97 percent. Octopuses do indeed have three hearts…" |
| Verdict FALSE | "False. 95 percent confidence. The Great Wall of China is not visible from space…" |
| Verdict MIXED | "Mixed. 58 percent confidence. Results depend on context…" |
| Web-sourced | "True. Based on live search results. 92 percent confidence. Usain Bolt set…" |
| History | "Claim history. 12 claims. Scroll to browse." |
| Debate end | "Debate over. 8 claims checked. 6 were true or mostly true. Accuracy: 75 percent." |
| Export confirm | "Export session? 12 claims. Long-press to confirm, press PTT to cancel." |
| Export done | "Saved. 12 claims exported to factcheck-session-2026-06-14.md." |

---

## Web Search Without OpenClaw

If OpenClaw is not running or the web-search skill returns no results, the app silently falls back to LLM-only verification. The result screen will show "STANDARD" rather than "WEB". No error is surfaced to the user.

This makes the web-search integration purely additive — the core fact-checking experience works without any local server.

---

## Accessibility Notes

1. Every state change is announced via TTS — no silent transitions.
2. All core flows require only PTT + scroll wheel — no screen touch needed.
3. LED changes on every state transition (see LED Reference).
4. The session export requires a long-press hold (~1.2 s) to prevent accidental saves.
5. STT start/stop is gated — rapid re-trigger is blocked while a transcript is pending.

---

## Development Notes

- The LLM triage prompt is intentionally cheap: it only decides whether web search is needed, not the verdict. The full fact-check prompt runs second.
- The fact-check prompt enforces structured JSON output. A regex fallback parser handles cases where the model adds preamble or backtick fences.
- Confidence scores are clamped to 1–99 to avoid claiming 100% certainty.
- History is capped at 20 entries in device storage; the markdown export contains the full current session.
- Debate mode caps at 10 claims to keep sessions short and punchy.
- The `nuance` field carries balanced context the LLM adds automatically for contested or context-dependent claims.
- Web search snippets are passed verbatim into the final fact-check prompt — no summarisation step — to preserve specifics the LLM needs to form an accurate verdict.
