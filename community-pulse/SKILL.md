---
name: community-pulse
description: Community event companion for the Rabbit R1. Manages attendee check-ins, energy votes, anonymous vibe submissions, shout-out relay, and post-event reflections for gatherings and live events. All R1 devices at the event connect to a shared session managed by the OpenClaw bridge on the organizer's machine.
version: 1.0.0
author: rabbit-r1-skillz
---

# CommunityPulse — OpenClaw Skill Setup

CommunityPulse turns every R1 at your event into a live participation device. Attendees check in, vote on energy level, submit an anonymous vibe emoji, and shout out colleagues — all without pulling out a phone. The organizer sees a live dashboard. A post-event reflection feature collects 1–3-word impressions that an LLM aggregates into a word-cloud summary posted to your event channel.

The OpenClaw bridge on the organizer's machine creates and manages the shared event session. All R1s at the event connect to this session via the same OpenClaw instance.

---

## Prerequisites

- **OpenClaw** installed and running on the organizer's local machine (accessible to all R1s at the event)
- **Node.js** >= 18 in your PATH
- At least one output destination for shout-outs and reflections (Slack, Discord, or clipboard)
- Optional: **Claude API key** for LLM-powered reflection summaries

---

## Installation

1. Copy the `community-pulse/` folder into your OpenClaw skills directory:

   ```
   cp -r community-pulse/ ~/.openclaw/skills/community-pulse/
   ```

2. Install dependencies:

   ```
   cd ~/.openclaw/skills/community-pulse
   npm install
   ```

3. Edit `config.json` with your event details and credentials:

   ```json
   {
     "event": {
       "id": "my-event-2026",
       "name": "ProductCon 2026",
       "expectedAttendees": 120
     },
     "output": {
       "slack": {
         "webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
       },
       "discord": {
         "webhookUrl": "https://discord.com/api/webhooks/YOUR/WEBHOOK/URL"
       },
       "clipboard": false
     },
     "llm": {
       "provider": "anthropic",
       "model": "claude-haiku-4-5-20251001",
       "apiKey": "sk-ant-..."
     },
     "session": {
       "maxAgeHours": 12,
       "energyArcIntervalMs": 60000
     }
   }
   ```

4. Start the OpenClaw daemon:

   ```
   openclaw start
   ```

5. Register the skill:

   ```
   openclaw skills install ~/.openclaw/skills/community-pulse
   ```

---

## How the shared session works

When the first R1 connects (or the organizer manually pre-creates the session), the skill creates an in-memory + persisted session object identified by `event.id` from `config.json`. Every subsequent R1 that calls `join` receives the same session state — attendee count, aggregate energy score, energy arc history, vibe breakdown, and shout-out list.

The organizer's machine is the single source of truth. R1s poll every 8 seconds via the `poll` command to refresh the live count and energy score without re-joining.

If the OpenClaw daemon restarts during an event, the session is reloaded from the persisted snapshot on disk (`~/.openclaw/sessions/community-pulse/<event-id>.json`). Attendees who were already checked in remain checked in.

---

## OpenClaw skill API

All commands follow the standard OpenClaw envelope:

```json
{
  "skill": "community-pulse",
  "command": "<command-name>",
  "params": { "...": "..." },
  "ts": 1718000000000
}
```

Responses:

```json
{
  "status": "done",
  "ts": 1718000000100,
  "data": { "...": "..." }
}
```

### Commands

#### `join`

Called when an R1 opens the app. Creates the session if it does not exist; returns current session state.

Request params:
```json
{
  "eventId": "my-event-2026",
  "eventName": "ProductCon 2026"
}
```

Response data:
```json
{
  "eventId": "my-event-2026",
  "eventName": "ProductCon 2026",
  "attendeeCount": 47,
  "registered": 120,
  "alreadyCheckedIn": false,
  "energyScore": 0.42,
  "energyArc": [{"t": 1718000000, "score": 0.2}, {"t": 1718003600, "score": 0.42}],
  "vibeBreakdown": {"happy": 18, "neutral": 10, "hype": 9, "tired": 10},
  "shoutouts": ["Amazing keynote!", "Love the demo stage"],
  "reflections": ["energized", "inspired", "great networking"]
}
```

#### `checkin`

Marks an attendee as arrived. Deduplicates by device fingerprint — the same R1 can only check in once per event.

Request params:
```json
{
  "eventId": "my-event-2026"
}
```

Response data:
```json
{
  "attendeeCount": 48,
  "checkInTime": "2026-06-14T14:32:00.000Z"
}
```

#### `poll`

Lightweight polling endpoint. Returns current count and energy score only, suitable for the 8-second refresh cycle.

Request params:
```json
{
  "eventId": "my-event-2026"
}
```

Response data:
```json
{
  "attendeeCount": 52,
  "energyScore": 0.61
}
```

#### `vote-energy`

Records an energy vote (0 = chill, 0.5 = mid, 1 = peak). Computes a rolling weighted average — recent votes count 1.5× older ones. Appends a data point to the energy arc every `session.energyArcIntervalMs`.

Request params:
```json
{
  "eventId": "my-event-2026",
  "value": 0.5,
  "label": "MID"
}
```

Response data:
```json
{
  "energyScore": 0.58,
  "energyArc": [{"t": 1718000000, "score": 0.2}, {"t": 1718003600, "score": 0.58}]
}
```

#### `submit-vibe`

Submits an anonymous vibe emoji (happy / neutral / hype / tired). No device ID is stored — only the aggregate counter increments.

Request params:
```json
{
  "eventId": "my-event-2026",
  "vibe": "hype"
}
```

Response data:
```json
{
  "vibeBreakdown": {"happy": 18, "neutral": 10, "hype": 12, "tired": 10}
}
```

#### `shoutout`

Relays a voice transcript as a shout-out to the configured output (Slack, Discord, or a display screen connected to the organizer's machine). The transcript is stored in the session's shout-out list (capped at 50) for the organizer view.

Request params:
```json
{
  "eventId": "my-event-2026",
  "transcript": "Huge shout-out to the AV team — audio is crystal clear today!"
}
```

Response data:
```json
{
  "relayed": true,
  "shoutouts": ["Huge shout-out to the AV team — audio is crystal clear today!", "..."]
}
```

Error response:
```json
{
  "error": "Slack webhook returned 400: channel_not_found"
}
```

#### `reflect`

Submits a 1–3-word post-event reflection. Once enough reflections accumulate (configurable, default 5), the skill calls the LLM to aggregate all responses into a word-cloud summary and posts it to the configured output channel.

Request params:
```json
{
  "eventId": "my-event-2026",
  "transcript": "energized and inspired"
}
```

Response data:
```json
{
  "reflections": ["energized and inspired", "great networking", "loved the demos"],
  "wordCloudSummary": "Attendees felt energized and inspired, with standout themes of networking, discovery, and community."
}
```

The `wordCloudSummary` field is `null` until the threshold is reached; the R1 app displays the count until then.

#### `stats`

Returns the full organizer dashboard payload. Intended for organizer long-press only — higher latency than `poll`.

Request params:
```json
{
  "eventId": "my-event-2026"
}
```

Response data:
```json
{
  "checkedIn": 54,
  "registered": 120,
  "avgEnergy": 0.61,
  "energyArc": [{"t": 1718000000, "score": 0.2}, {"t": 1718003600, "score": 0.61}],
  "vibeBreakdown": {"happy": 22, "neutral": 12, "hype": 14, "tired": 6},
  "shoutouts": ["Amazing keynote!", "AV team crushing it", "Love the demos", "Free coffee!!!"],
  "reflectionWords": ["energized", "inspired", "community", "connected", "fun", "insightful"],
  "topShoutouts": ["Amazing keynote!", "AV team crushing it"]
}
```

---

## Output setup

### Slack

Create an incoming webhook for your event channel at <https://api.slack.com/messaging/webhooks>. Paste the URL into `config.json` under `output.slack.webhookUrl`. Shout-outs are posted immediately as they arrive. The reflection summary is posted once when the threshold is reached.

### Discord

In your server, open **Channel Settings > Integrations > Webhooks**, create a webhook, copy the URL into `config.json` under `output.discord.webhookUrl`. Behavior matches Slack.

### Clipboard

Set `"clipboard": true` in `output`. Shout-outs and the reflection summary are written to the system clipboard on the organizer's machine. Useful for pasting into a slide deck or display screen during the event.

---

## LLM setup for reflection summaries

CommunityPulse uses an LLM to turn raw reflection words into a coherent summary sentence or short paragraph. By default it uses `claude-haiku-4-5-20251001` for speed and cost.

1. Get an Anthropic API key at <https://console.anthropic.com>.
2. Set it in `config.json` under `llm.apiKey` or export it as `ANTHROPIC_API_KEY`.
3. The skill calls the API only when the reflection threshold is reached — typically once per event.
4. If no API key is configured, reflections are still stored and the raw word list is posted instead of a summary.

To use a different Anthropic model, set `llm.model` to any current model ID (see `CLAUDE.md` in the toolkit for the current model table).

---

## Pre-creating an event session

By default the session is created automatically when the first R1 joins. Organizers can pre-create it so the name and registration count are set before attendees arrive:

```
openclaw run community-pulse create-session \
  --event-id "my-event-2026" \
  --event-name "ProductCon 2026" \
  --registered 120
```

The session persists until explicitly deleted or until it exceeds `session.maxAgeHours`.

---

## Display / speaker integration

For shout-outs to appear on a large screen or play through a speaker in the room, point a browser on the display machine to the local OpenClaw dashboard:

```
http://localhost:3000/community-pulse/display?eventId=my-event-2026
```

The page auto-refreshes and shows incoming shout-outs in large text with a brief animation. No additional configuration is required — the dashboard is included with the skill.

---

## Security notes

- No attendee identity is collected. Check-ins are tracked by an anonymous per-device token scoped to the event ID and reset on re-install.
- Vibe submissions contain no device ID — only the aggregate counter is incremented.
- Reflection transcripts are stored in the session on the organizer's machine for the duration of the event. They are deleted when the session expires or when `openclaw run community-pulse delete-session --event-id <id>` is run.
- Shout-out transcripts are relayed to the configured output channel and stored in the session's shout-out list. Users should be aware their voice will be broadcast.
- The LLM receives the raw reflection word list only — no device IDs, check-in times, or energy votes are sent to the API.
- The OpenClaw bridge communicates via local shared storage between the R1 and the host machine. Webhook calls to Slack/Discord are outbound from the organizer's machine only.

---

## Troubleshooting

**"Could not join event"**
- Verify OpenClaw daemon is running: `openclaw status`
- Confirm the skill is installed: `openclaw skills list`
- Check that `config.json` has a valid `event.id` and `event.name`

**Attendee count not updating**
- The R1 polls every 8 seconds. Wait one poll cycle.
- If the count stays stale, long-press PTT to view organizer stats, which forces a fresh fetch.

**Shout-out not appearing on Slack/Discord**
- Test the webhook directly: `curl -X POST -H 'Content-type: application/json' --data '{"text":"test"}' YOUR_WEBHOOK_URL`
- Confirm the output key in `config.json` matches the destination you configured

**Reflection summary never posted**
- Check the `llm.apiKey` is set and valid
- Confirm the threshold in `config.json` (default 5 reflections) has been reached
- If no API key is set, the raw word list is posted instead — check the configured output channel

**Session lost after daemon restart**
- The session is persisted to `~/.openclaw/sessions/community-pulse/<event-id>.json` automatically
- If the file was deleted, check-in history is lost but the session can be re-created; attendees will need to check in again

**Display page not loading**
- Confirm OpenClaw is running on port 3000: `openclaw status`
- Navigate to `http://localhost:3000` to verify the dashboard is accessible
- Ensure the `eventId` query param matches `config.json` exactly (case-sensitive)
