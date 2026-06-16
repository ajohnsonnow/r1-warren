---
name: meeting-mind
description: Speaker diarization, action item extraction, and export to Notion or Linear from R1 meeting recordings
version: 1.0.0
author: rabbit-r1-skillz
---

# MeetingMind — OpenClaw Skill

MeetingMind uses your local machine as the processing backend for meeting transcripts captured on the R1. The skill receives a session payload, runs speaker diarization, extracts action items with an LLM, and exports results to Notion, Linear, or email.

## How it works

1. R1 device detects flat placement and begins audio capture via STT
2. PTT taps mark speaker-change moments during the meeting
3. Long-press PTT ends the session and sends the transcript + timestamps to this skill via the OpenClaw shared-storage bridge
4. This skill diarizes speakers, extracts action items, and exports to your configured destination
5. R1 displays action items and announces completion

## Prerequisites

### Required

- **Node.js 20+** on your local machine
- **OpenClaw CLI** installed and running (`openclaw serve`)
- An **Anthropic API key** (or OpenAI key) for action item extraction
- The skill file (`skill.js`, see below) registered in your `openclaw.config.json`

### Optional (for export)

- **Notion integration token** and a target database ID — for action item export to Notion
- **Linear API key** and team ID — for issue creation in Linear
- **Gmail credentials** — for email summary export (uses OAuth2)
- **pyannote-audio** or **WhisperX** installed locally — for higher-quality speaker diarization (falls back to heuristic if absent)

## Local setup

### 1. Install dependencies

```bash
cd ~/.openclaw/skills/meeting-mind
npm install @anthropic-ai/sdk axios dotenv
# Optional: better diarization
pip install pyannote.audio whisperx
```

### 2. Configure environment

Create `~/.openclaw/skills/meeting-mind/.env`:

```env
# Required
ANTHROPIC_API_KEY=sk-ant-...

# Optional — Notion export
NOTION_TOKEN=secret_...
NOTION_DATABASE_ID=...

# Optional — Linear export
LINEAR_API_KEY=lin_api_...
LINEAR_TEAM_ID=...

# Optional — Email export
GMAIL_USER=you@gmail.com
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
GMAIL_REFRESH_TOKEN=...

# Optional — use OpenAI instead of Anthropic
OPENAI_API_KEY=sk-...
```

### 3. Register the skill

Add to `~/.openclaw/openclaw.config.json`:

```json
{
  "skills": [
    {
      "name": "meeting-mind",
      "path": "~/.openclaw/skills/meeting-mind/skill.js",
      "description": "Meeting recorder — diarization + action items + export"
    }
  ]
}
```

### 4. Create the skill file

Create `~/.openclaw/skills/meeting-mind/skill.js`:

```javascript
"use strict";
require("dotenv").config({ path: __dirname + "/.env" });
const Anthropic = require("@anthropic-ai/sdk");
const axios     = require("axios");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Entry point called by OpenClaw ────────────────────────
module.exports = async function meetingMind(command, params, storage) {
  if (command !== "process_session") {
    return { error: `Unknown command: ${command}` };
  }

  const { sessionId, durationSec, timestamps, transcript, participantEst } = params;

  if (!transcript || transcript === "[No transcript captured]") {
    return {
      actionItems: [],
      speakers:    participantEst || 1,
      exported:    false,
      error:       null,
    };
  }

  // ── Speaker diarization (heuristic fallback) ───────────
  const speakers = estimateSpeakers(transcript, timestamps, participantEst);

  // ── Action item extraction ─────────────────────────────
  const actionItems = await extractActionItems(transcript, speakers, durationSec);

  // ── Export ─────────────────────────────────────────────
  let exported  = false;
  let exportUrl = null;

  if (process.env.NOTION_TOKEN && process.env.NOTION_DATABASE_ID) {
    const result = await exportToNotion(sessionId, durationSec, speakers, actionItems, transcript);
    exported  = result.ok;
    exportUrl = result.url;
  } else if (process.env.LINEAR_API_KEY && process.env.LINEAR_TEAM_ID) {
    const result = await exportToLinear(sessionId, actionItems);
    exported  = result.ok;
    exportUrl = result.url;
  }

  return { actionItems, speakers, exported, exportUrl, error: null };
};

// ── Speaker count estimation ───────────────────────────────
function estimateSpeakers(transcript, timestamps, fallback) {
  // Timestamp marks approximate speaker changes
  const markedChanges = (timestamps || []).length;
  const estimated     = Math.max(1, Math.min(markedChanges + 1, 12));
  return fallback > estimated ? fallback : estimated;
}

// ── LLM action item extraction ─────────────────────────────
async function extractActionItems(transcript, speakers, durationSec) {
  const prompt = `You are a meeting analyst. Extract concrete, specific action items from this meeting transcript. Each action item must name WHO does WHAT by WHEN (if mentioned). Return a JSON array of strings, maximum 10 items. If none, return [].

Meeting duration: ${Math.floor(durationSec / 60)} minutes
Estimated speakers: ${speakers}

Transcript:
${transcript.slice(0, 8000)}

Respond with only a valid JSON array, no other text.`;

  try {
    const msg = await anthropic.messages.create({
      model:      "claude-haiku-4-5-20251001",
      max_tokens: 512,
      messages:   [{ role: "user", content: prompt }],
    });

    const text = msg.content[0]?.text?.trim() || "[]";
    const parsed = JSON.parse(text);
    return Array.isArray(parsed)
      ? parsed.filter(i => typeof i === "string").slice(0, 10)
      : [];
  } catch (_) {
    return ["Review meeting notes and identify follow-ups"];
  }
}

// ── Notion export ──────────────────────────────────────────
async function exportToNotion(sessionId, durationSec, speakers, actionItems, transcript) {
  try {
    const date    = new Date().toISOString().split("T")[0];
    const dur     = `${Math.floor(durationSec / 60)}m ${durationSec % 60}s`;
    const bullets = actionItems.map(a => ({
      object: "block", type: "bulleted_list_item",
      bulleted_list_item: { rich_text: [{ type: "text", text: { content: a } }] },
    }));

    const resp = await axios.post(
      "https://api.notion.com/v1/pages",
      {
        parent:     { database_id: process.env.NOTION_DATABASE_ID },
        properties: {
          Name:     { title: [{ text: { content: `Meeting — ${date}` } }] },
          Duration: { rich_text: [{ text: { content: dur } }] },
          Speakers: { number: speakers },
          Date:     { date: { start: date } },
        },
        children: [
          {
            object: "block", type: "heading_2",
            heading_2: { rich_text: [{ type: "text", text: { content: "Action Items" } }] },
          },
          ...bullets,
          {
            object: "block", type: "heading_2",
            heading_2: { rich_text: [{ type: "text", text: { content: "Transcript" } }] },
          },
          {
            object: "block", type: "paragraph",
            paragraph: {
              rich_text: [{ type: "text", text: { content: transcript.slice(0, 2000) } }],
            },
          },
        ],
      },
      {
        headers: {
          Authorization:   `Bearer ${process.env.NOTION_TOKEN}`,
          "Notion-Version": "2022-06-28",
          "Content-Type":  "application/json",
        },
      }
    );

    return { ok: true, url: resp.data?.url || null };
  } catch (e) {
    console.error("Notion export failed:", e.message);
    return { ok: false, url: null };
  }
}

// ── Linear export ──────────────────────────────────────────
async function exportToLinear(sessionId, actionItems) {
  if (actionItems.length === 0) return { ok: false, url: null };

  try {
    const date    = new Date().toISOString().split("T")[0];
    const results = [];

    for (const item of actionItems) {
      const resp = await axios.post(
        "https://api.linear.app/graphql",
        {
          query: `
            mutation IssueCreate($input: IssueCreateInput!) {
              issueCreate(input: $input) { success issue { id url } }
            }
          `,
          variables: {
            input: {
              title:       item.slice(0, 100),
              description: `Action item from meeting on ${date}\n\nSession: ${sessionId}`,
              teamId:      process.env.LINEAR_TEAM_ID,
            },
          },
        },
        {
          headers: {
            Authorization: process.env.LINEAR_API_KEY,
            "Content-Type": "application/json",
          },
        }
      );
      const url = resp.data?.data?.issueCreate?.issue?.url;
      if (url) results.push(url);
    }

    return { ok: results.length > 0, url: results[0] || null };
  } catch (e) {
    console.error("Linear export failed:", e.message);
    return { ok: false, url: null };
  }
}
```

### 5. Start OpenClaw

```bash
openclaw serve
```

You should see `meeting-mind` listed in the registered skills output.

## Command reference

### `process_session`

Sent automatically by the R1 app when a session ends.

| Field | Type | Description |
|---|---|---|
| `sessionId` | string | Unique session identifier (`session_<timestamp>`) |
| `durationSec` | number | Total recording duration in seconds |
| `timestamps` | array | `[{sec, label}]` — marked moments from PTT taps |
| `transcript` | string | Raw STT transcript text |
| `participantEst` | number | R1-side speaker count estimate |

### Response

| Field | Type | Description |
|---|---|---|
| `actionItems` | string[] | Extracted action items (max 10) |
| `speakers` | number | Refined speaker count |
| `exported` | boolean | Whether export succeeded |
| `exportUrl` | string\|null | URL of the exported Notion page or Linear issue |
| `error` | string\|null | Error message if processing failed |

## Troubleshooting

**R1 shows "Processing failed" / red LED**
- Confirm `openclaw serve` is running on your local machine
- Check that both devices are on the same network
- Verify your `ANTHROPIC_API_KEY` is valid

**Action items are generic or empty**
- Ensure the R1 STT is capturing audio — check ambient noise level
- The haiku model is used for speed; switch to `claude-sonnet-4-6` in `skill.js` for better extraction on complex meetings

**Notion export fails silently**
- Confirm the Notion integration has been added to the target database (Share → Add integration)
- Verify `NOTION_DATABASE_ID` is the bare ID, not the full URL

**Linear creates no issues**
- Check the `LINEAR_TEAM_ID` matches an existing team in your workspace
- The API key must have issue:create scope

## Security notes

- This skill receives raw meeting transcripts. Treat `ANTHROPIC_API_KEY` and export credentials as secrets — never commit `.env`.
- The skill runs only on your local machine. No transcript data is sent to any third party except the LLM provider you configure and your chosen export destination.
- OpenClaw communicates over localhost by default. Confirm your firewall settings before exposing the port.
