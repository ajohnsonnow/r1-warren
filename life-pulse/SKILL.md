---
name: life-pulse
description: Personal life OS morning brief. Aggregates email, calendar, Stripe revenue, GitHub projects, health metrics, home alerts, content schedule, and music platform stats into a 60-second spoken summary for your R1.
version: 1.0.0
author: life-pulse
metadata:
  openclaw:
    requires:
      bins:
        - node
      env:
        - GMAIL_CLIENT_ID
        - GMAIL_CLIENT_SECRET
        - GMAIL_REFRESH_TOKEN
        - STRIPE_SECRET_KEY
        - GITHUB_TOKEN
        - GOOGLE_CALENDAR_CLIENT_ID
        - GOOGLE_CALENDAR_CLIENT_SECRET
        - GOOGLE_CALENDAR_REFRESH_TOKEN
    primaryEnv: LIFE_PULSE_ENABLED
---

# LifePulse — Personal Life OS Skill

LifePulse is the OpenClaw skill that powers the LifePulse R1 Creation. When the R1
device requests a morning brief or a domain drill-in, this skill queries your live data
sources (Gmail, Google Calendar, Stripe, GitHub, health APIs, home automation, content
calendar, music platform) and returns a structured JSON payload.

## How It Works

1. The R1 Creation writes a command to shared storage via the OpenClaw bridge.
2. OpenClaw (running on your local machine) picks up the command.
3. This skill executes, queries each configured data source, and writes the response.
4. The R1 Creation reads the response and renders / speaks it.

## Triggers (from OpenClaw)

- `morning-brief` — Full brief across all domains
- `domain-drill` — Deep detail for one domain (params: `{ domain: "email" }`)
- `refresh` — Force-refresh all domains, bypass cache

## Setup Instructions

### 1. Install the skill

Place this directory at `~/.openclaw/skills/life-pulse/` or install via:

```
clawhub install life-pulse
```

### 2. Configure environment variables

Add these to your OpenClaw environment (`.openclaw/.env` or system env):

```
# Required for Email domain
GMAIL_CLIENT_ID=your-oauth-client-id
GMAIL_CLIENT_SECRET=your-oauth-client-secret
GMAIL_REFRESH_TOKEN=your-refresh-token

# Required for Calendar domain
GOOGLE_CALENDAR_CLIENT_ID=your-oauth-client-id
GOOGLE_CALENDAR_CLIENT_SECRET=your-oauth-client-secret
GOOGLE_CALENDAR_REFRESH_TOKEN=your-refresh-token

# Required for Money domain
STRIPE_SECRET_KEY=sk_live_...

# Required for Projects domain
GITHUB_TOKEN=ghp_...

# Optional: health data (Oura Ring)
OURA_TOKEN=your-oura-token

# Optional: home automation (Home Assistant)
HOME_ASSISTANT_URL=http://homeassistant.local:8123
HOME_ASSISTANT_TOKEN=your-long-lived-token

# Optional: music platform (DistroKid / Spotify for Artists)
DISTROKID_API_KEY=your-key
SPOTIFY_ARTISTS_TOKEN=your-token

# Required: enables this skill
LIFE_PULSE_ENABLED=true
```

### 3. Configure Gmail OAuth

To authorize Gmail access:

```bash
node ~/.openclaw/skills/life-pulse/scripts/auth-gmail.js
```

Follow the OAuth consent flow. The refresh token is saved automatically to your `.env`.

### 4. Verify the skill

```bash
node ~/.openclaw/skills/life-pulse/index.js --test
```

Expected output is a JSON object with keys: `email`, `money`, `projects`, `health`,
`home`, `content`, `music` — each containing a `metric`, `summary`, and `spoken` field.

## Response Schema

OpenClaw writes to shared storage key `openclaw:resp` with this structure:

```json
{
  "status": "done",
  "ts": 1718000000000,
  "data": {
    "email": {
      "priorityCount": 3,
      "unit": "priority",
      "trend": "+2",
      "trendDir": "up",
      "trendText": "vs yesterday",
      "summary": "3 priority emails waiting",
      "urgent": true,
      "topItems": [
        "Re: Q2 contract — Sarah K.",
        "Invoice overdue — Acme Corp",
        "Meeting request — Product team"
      ],
      "spoken": "3 priority emails. Top items: Q2 contract from Sarah, overdue invoice from Acme, and a meeting request from the product team."
    },
    "money": {
      "metric": "+12%",
      "unit": "revenue",
      "trend": "↑",
      "trendDir": "up",
      "trendText": "Stripe up vs last week",
      "summary": "Revenue up 12% this week",
      "urgent": false,
      "details": [
        "MRR: $4,820 (+$521)",
        "New customers: 3",
        "Churn: 0 this month",
        "Pending payouts: $1,240"
      ],
      "spoken": "Revenue up 12% week over week. Monthly recurring $4,820, up $521. 3 new customers, no churn."
    },
    "projects": {
      "overdueCount": 1,
      "unit": "overdue",
      "trend": "!",
      "trendDir": "down",
      "trendText": "1 task past deadline",
      "summary": "1 overdue task in 7 open",
      "urgent": true,
      "topItems": [
        "OVERDUE: API docs update (3d late)",
        "In progress: auth refactor",
        "Blocked: mobile push setup",
        "4 PRs awaiting review"
      ],
      "spoken": "1 task overdue — API docs, 3 days late. Auth refactor in progress. Mobile push blocked. 4 pull requests need review."
    },
    "health": {
      "heartRate": 72,
      "unit": "bpm",
      "trend": "−",
      "trendDir": "neutral",
      "trendText": "Resting HRV 42ms",
      "summary": "Resting HR 72, HRV 42ms",
      "urgent": false,
      "details": [
        "Sleep: 7h 12m (good)",
        "Steps: 4,210 so far",
        "HRV: 42ms (above baseline)",
        "Readiness: 78/100"
      ],
      "spoken": "Resting heart rate 72. Sleep 7 hours 12 minutes. HRV 42 milliseconds, above baseline. Readiness 78 out of 100."
    },
    "home": {
      "alertCount": 0,
      "unit": "alerts",
      "trend": "✓",
      "trendDir": "up",
      "trendText": "All systems clear",
      "summary": "Home all clear",
      "urgent": false,
      "details": [
        "Security: armed, no activity",
        "Thermostat: 70°F / auto",
        "Package: 1 delivered 8:14am",
        "Nest: all good"
      ],
      "spoken": "Home is all clear. Security armed, no activity. Thermostat 70 degrees. One package delivered at 8:14 this morning."
    },
    "content": {
      "dueCount": 2,
      "unit": "due today",
      "trend": "→",
      "trendDir": "neutral",
      "trendText": "Newsletter + thread due",
      "summary": "2 content pieces due today",
      "urgent": false,
      "details": [
        "Newsletter: draft ready to send",
        "Twitter thread: needs final edit",
        "YouTube: scheduled for Thursday",
        "Blog: 3 drafts in progress"
      ],
      "spoken": "2 content pieces due today. Newsletter draft ready to send. Twitter thread needs a final edit. YouTube scheduled for Thursday."
    },
    "music": {
      "newPlays": 47,
      "unit": "new plays",
      "trend": "+31%",
      "trendDir": "up",
      "trendText": "vs previous night",
      "summary": "47 overnight plays (+31%)",
      "urgent": false,
      "details": [
        "Top track: Drift — 19 plays",
        "New followers: 4",
        "Playlist adds: 2",
        "Monthly listeners: 1,840"
      ],
      "spoken": "47 new plays overnight, up 31% from the night before. Top track is Drift with 19 plays. 4 new followers, 2 playlist adds."
    }
  }
}
```

## Domain Configuration

By default all 7 domains are active. To disable a domain, remove it from the R1 Creation's
domain order setting (`lifepulse:domain-order` in device storage) or set the corresponding
env var to `false`:

```
LIFE_PULSE_DOMAIN_EMAIL=true
LIFE_PULSE_DOMAIN_MONEY=true
LIFE_PULSE_DOMAIN_PROJECTS=true
LIFE_PULSE_DOMAIN_HEALTH=false    # disable if no health API
LIFE_PULSE_DOMAIN_HOME=false      # disable if no home automation
LIFE_PULSE_DOMAIN_CONTENT=true
LIFE_PULSE_DOMAIN_MUSIC=true
```

## Gmail Priority Detection

The skill flags an email as "priority" if it matches any of:

- Sender is in your contacts' VIP list
- Subject contains urgency keywords: "urgent", "action required", "overdue", "deadline", "ASAP"
- Marked Important by Gmail's classifier
- Unread and older than 24 hours in inbox (not promotions/social tabs)

## Stripe Money Logic

The `money.metric` is the percentage change in net revenue over the trailing 7 days
versus the prior 7 days. `urgent` is set true if any invoice is past due.

## GitHub Projects Logic

Queries all repositories the token has access to. Counts open issues with a "due date"
label or milestone past its due date as "overdue." Counts open PRs awaiting your review.

## Health Data Sources

Supported health integrations (configure whichever you have):

| Source | Config key | Data |
|---|---|---|
| Oura Ring | `OURA_TOKEN` | HRV, sleep, readiness |
| Apple Health (via Shortcut) | `APPLE_HEALTH_WEBHOOK` | Steps, HR |
| Garmin Connect | `GARMIN_EMAIL`, `GARMIN_PASSWORD` | Steps, HR, HRV |
| Withings | `WITHINGS_TOKEN` | Weight, HR |

If no health API is configured, the health domain returns a stub.

## Home Automation Sources

| Source | Config | Data |
|---|---|---|
| Home Assistant | `HOME_ASSISTANT_URL`, `HOME_ASSISTANT_TOKEN` | All entities |
| SmartThings | `SMARTTHINGS_TOKEN` | Devices, alerts |

## Content Calendar Sources

| Source | Config | Data |
|---|---|---|
| Notion | `NOTION_TOKEN`, `NOTION_CONTENT_DB_ID` | Content database |
| Airtable | `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID` | Content base |

## Music Platform Sources

| Source | Config | Data |
|---|---|---|
| DistroKid | `DISTROKID_API_KEY` | Plays, streams |
| Spotify for Artists | `SPOTIFY_ARTISTS_TOKEN` | Streams, listeners |
| SoundCloud | `SOUNDCLOUD_TOKEN` | Plays, followers |

## Security Notes

- All API tokens are read from environment variables only — never hardcoded.
- OAuth tokens are stored in `~/.openclaw/secrets/life-pulse/` with 0600 permissions.
- The skill only reads data; it never writes, sends, or modifies anything in your accounts.
- Gmail access uses read-only OAuth scope: `https://www.googleapis.com/auth/gmail.readonly`
- Stripe access uses a restricted key with read-only permissions on charges and payouts.
- No data is transmitted outside your local machine and the R1 device shared storage.

## Troubleshooting

**Brief is always the demo data (numbers never change)**
The R1 app falls back to built-in demo data when OpenClaw is unreachable or the command
times out. Verify OpenClaw is running: `openclaw status`. Check that `LIFE_PULSE_ENABLED=true`
is set.

**Gmail shows 0 emails**
Re-run the OAuth flow: `node ~/.openclaw/skills/life-pulse/scripts/auth-gmail.js`
Confirm the token has `gmail.readonly` scope.

**Stripe returns no data**
Verify the key starts with `sk_live_` (or `sk_test_` for testing) and has read access to
`charges`, `payouts`, and `customers`.

**OpenClaw command times out (45s)**
Increase the timeout in `~/.openclaw/skills/life-pulse/config.json` under `fetchTimeoutMs`.
This typically means one of the external APIs is slow — check which domain takes longest
with `node ~/.openclaw/skills/life-pulse/index.js --test --verbose`.
