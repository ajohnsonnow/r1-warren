---
name: minstrel-dj
description: >
  Local OpenClaw skill that bridges MinstrelDJ on the R1 to the minstrel.me
  direct-to-fan music platform. Handles now-playing data, live listener counts,
  queue management, fan announcements, recording uploads to Cloudflare R2, live
  session control, and Stripe revenue data — all spoken back to the artist via
  the R1's TTS.
version: 1.0.0
author: rabbit-r1-skillz
---

# MinstrelDJ — OpenClaw Skill

MinstrelDJ gives you full voice control of minstrel.me from the R1 device. This
skill runs on your local machine and acts as the bridge between the R1's voice
commands and the minstrel.me Render backend, Cloudflare R2 storage, and Stripe
payment data.

---

## Commands handled

| R1 sends | Skill handles |
|---|---|
| `minstrel-dj / get_credentials` | Returns stored artistId, token, artistName |
| `minstrel-dj / now_playing` | Returns current track name, artist, live listener count |
| `minstrel-dj / get_listeners` | Returns real-time listener count for the artist |
| `minstrel-dj / queue_track` | Searches and queues a track by query string |
| `minstrel-dj / post_announcement` | Posts a text message to the artist's fan feed |
| `minstrel-dj / upload_recording` | Uploads an audio recording to Cloudflare R2 |
| `minstrel-dj / start_live` | Initiates a live streaming session |
| `minstrel-dj / end_live` | Ends the current live stream |
| `minstrel-dj / get_stats` | Returns daily plays, new signups, revenue today |
| `minstrel-dj / get_top_track` | Returns the top track for the given period |

---

## Prerequisites

### 1. Node.js v18+

```bash
node --version   # must print v18.x.x or higher
```

### 2. OpenClaw daemon

```bash
npm install -g openclaw
openclaw start
```

OpenClaw must be running on your local machine before launching MinstrelDJ on
the R1. It handles the pub/sub bridge between the R1's shared storage and this
skill.

### 3. minstrel.me artist account

You need an active artist account on minstrel.me to use this skill.

1. Log in at https://minstrel.me
2. Go to **Settings → Developer → API Access**
3. Generate a Personal API Token
4. Note your **Artist ID** (visible in your profile URL or settings page)

### 4. Stripe credentials (for revenue data)

Revenue data is fetched from the Stripe account connected to your minstrel.me
backend. The skill does not call Stripe directly — it calls the minstrel.me
backend, which proxies Stripe data.

No additional Stripe setup is needed. Your minstrel.me API token is sufficient.

### 5. Cloudflare R2 bucket access (for uploads)

Recording uploads are handled by the minstrel.me backend and stored in your
Cloudflare R2 bucket. No direct R2 credentials are needed in this skill.
The minstrel.me API manages the presigned upload URL and bucket policy.

---

## Installation

```bash
# Copy the skill into your OpenClaw skills directory
cp -r minstrel-dj ~/.openclaw/skills/minstrel-dj

# Install Node dependencies
cd ~/.openclaw/skills/minstrel-dj
npm install

# Register the skill
openclaw skill register ./skill.json
```

`skill.json`:
```json
{
  "name": "minstrel-dj",
  "version": "1.0.0",
  "entry": "index.js",
  "commands": [
    "get_credentials",
    "now_playing",
    "get_listeners",
    "queue_track",
    "post_announcement",
    "upload_recording",
    "start_live",
    "end_live",
    "get_stats",
    "get_top_track"
  ]
}
```

---

## Configuration

Create `~/.openclaw/skills/minstrel-dj/config.json`:

```json
{
  "minstrel": {
    "apiBaseUrl": "https://your-render-backend.onrender.com",
    "artistId": "YOUR_ARTIST_ID",
    "apiToken": "YOUR_MINSTREL_API_TOKEN",
    "artistName": "Your Artist Name"
  },
  "upload": {
    "maxFileSizeMb": 500,
    "allowedFormats": ["mp3", "wav", "flac", "aac", "ogg"]
  },
  "polling": {
    "listenerCacheTtlMs": 10000
  }
}
```

Replace `YOUR_ARTIST_ID` and `YOUR_MINSTREL_API_TOKEN` with your actual values
from minstrel.me Settings. Replace `your-render-backend.onrender.com` with the
actual Render service URL for your minstrel.me backend.

---

## How the skill works

### `get_credentials` command

Called once on startup. Returns the configured artistId, artistName, and a
redacted token reference so the R1 knows the connection is authenticated. The
full API token is never sent to the R1 — it stays on the local machine.

### `now_playing` command

1. R1 sends `{ skill: "minstrel-dj", command: "now_playing", artistId }`.
2. Skill calls `GET /api/artists/{artistId}/now-playing` on the minstrel.me
   backend.
3. Response includes `{ track, artist, listenersNow, isPlaying }`.
4. Skill writes the response to `openclaw:resp`.
5. R1 updates the Now Playing screen and announces the track via TTS.

### `get_listeners` command

Polls `GET /api/artists/{artistId}/listeners/count` every ~12 seconds while
the app is open. Response is `{ count: number }`. Listener count is cached
locally for 10 seconds to avoid hammering the backend.

### `queue_track` command

1. R1 sends `{ query: "track name or artist" }`.
2. Skill calls `POST /api/artists/{artistId}/queue` with the search query.
3. Backend returns `{ title, artist, trackId }` for the matched track.
4. Skill returns the matched result to the R1.
5. R1 displays the queued track and announces it via TTS.

### `post_announcement` command

1. R1 sends `{ message: "dictated text from artist" }`.
2. Skill calls `POST /api/artists/{artistId}/announcements` with the message body.
3. minstrel.me posts the announcement to the fan feed and sends push
   notifications to subscribers.
4. Skill returns `{ success: true, announcementId }`.

### `upload_recording` command

1. R1 sends `{ title, timestamp }` plus optional raw audio data captured
   via the R1's microphone (passed as a base64-encoded data URL in `audioData`).
2. Skill calls `POST /api/artists/{artistId}/uploads/request-url` to get a
   presigned Cloudflare R2 upload URL.
3. Skill streams the audio data to the presigned URL via a PUT request.
4. Skill calls `POST /api/artists/{artistId}/uploads/confirm` with the R2
   object key, title, and timestamp to register the upload in the minstrel.me
   catalog.
5. Skill returns `{ success: true, url, title }`.

### `start_live` command

1. R1 sends `{ artistId, artistName }`.
2. Skill calls `POST /api/artists/{artistId}/live/start`.
3. minstrel.me creates a live session and notifies subscribed fans.
4. Skill returns `{ success: true, sessionId, rtmpEndpoint }` (RTMP endpoint
   is for reference — the R1 does not stream audio directly).
5. R1 updates the Live screen and announces the stream to the artist.

### `end_live` command

1. R1 sends `{ artistId }`.
2. Skill calls `POST /api/artists/{artistId}/live/end`.
3. minstrel.me terminates the live session.
4. Skill returns `{ success: true }`.

### `get_stats` command

1. R1 sends `{ artistId }`.
2. Skill calls `GET /api/artists/{artistId}/stats?period=today`.
3. minstrel.me aggregates play counts, signup counts, and Stripe payment
   totals for the current calendar day in the artist's configured timezone.
4. Response: `{ dailyPlays, newSignups, revenueToday, topTrack }`.
5. R1 renders the Stats screen and can speak the revenue figure on request.

### `get_top_track` command

1. R1 sends `{ artistId, period: "month" }`.
2. Skill calls `GET /api/artists/{artistId}/analytics/top-tracks?period=month&limit=1`.
3. Returns `{ title, plays, artist }` for the number-one track.

---

## minstrel.me API reference

All endpoints use `Authorization: Bearer {apiToken}` header.

| Method | Path | Purpose |
|---|---|---|
| GET  | `/api/artists/:id/now-playing` | Current track and listener count |
| GET  | `/api/artists/:id/listeners/count` | Live listener count only |
| POST | `/api/artists/:id/queue` | Add track to playback queue |
| POST | `/api/artists/:id/announcements` | Post fan announcement |
| POST | `/api/artists/:id/uploads/request-url` | Get presigned R2 upload URL |
| POST | `/api/artists/:id/uploads/confirm` | Confirm upload and catalog it |
| POST | `/api/artists/:id/live/start` | Start live session |
| POST | `/api/artists/:id/live/end` | End live session |
| GET  | `/api/artists/:id/stats` | Aggregated plays, signups, revenue |
| GET  | `/api/artists/:id/analytics/top-tracks` | Top tracks for period |

The backend is a Node.js / Express service deployed on Render. The R2 bucket
is served via Cloudflare's CDN. Stripe webhook events keep the revenue totals
up to date in real time.

---

## LED color reference (for artists)

| Color | Meaning |
|---|---|
| Blue | Live stream active — listeners are tuned in |
| Green | Connected and idle — ready for commands |
| Amber | Processing a request or low listeners while streaming |
| Red | Error — check minstrel.me or OpenClaw connection |
| Teal | Action completed successfully |

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| R1 shows "OFFLINE" in status bar | Run `openclaw start` on your local machine |
| "OpenClaw not available" spoken | OpenClaw daemon is not running — `openclaw start` |
| "Could not reach minstrel.me" | Check `apiBaseUrl` in config.json; confirm the Render service is up |
| 401 Unauthorized | Regenerate your API token in minstrel.me Settings → Developer |
| Queue command says "not found" | The search query may not match any of your tracks; try the exact title |
| Upload fails after recording | Check `maxFileSizeMb` limit; confirm the minstrel.me backend accepts uploads |
| Live session starts but fans see nothing | The minstrel.me backend must be connected to your streaming source separately |
| Revenue shows $0.00 | Stripe may not have processed today's payments yet; settlements are typically T+1 |
| Listener count always 0 | `listenerCacheTtlMs` may be too high; also check `now-playing` returns correctly |

---

## Security

This skill:

- Stores your minstrel.me API token in `config.json` on your local machine.
  Protect this file with appropriate file-system permissions:
  ```bash
  chmod 600 ~/.openclaw/skills/minstrel-dj/config.json
  ```
- Never sends the API token to the R1 device. Only the `artistId` and
  `artistName` are transmitted to the R1 for display purposes.
- Does not store fan personal data locally — all fan data remains on the
  minstrel.me backend.
- Audio data from the R1 microphone is held in memory only long enough to
  upload to R2. It is not written to disk by this skill.
- All requests to minstrel.me use HTTPS. Verify your `apiBaseUrl` starts
  with `https://`.
- No arbitrary user input is passed to shell commands. All API parameters
  are structured JSON sent over HTTPS.

---

## Data the skill reads and writes

| Data | Where | Sensitivity |
|---|---|---|
| minstrel.me API token | `config.json` (local disk) | High — protect with chmod 600 |
| Artist ID | `config.json` + R1 storage | Low |
| Artist name | `config.json` + R1 storage | Low |
| Queue state | R1 `creationStorage` | Low |
| Announcement history (last 10) | R1 `creationStorage` | Low |
| Session state (is streaming, stream start time) | R1 `creationStorage` | Low |
| Audio recording data | In-memory only during upload | Medium |
| Revenue / stats | Fetched live, not stored locally | Medium |
