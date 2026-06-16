---
name: voice-guide
description: Environment description and navigation assistant for blind and low-vision users. Analyzes camera frames via a vision LLM, reads visible text, identifies scene categories (people/vehicles/food/hazards/exits), performs 360° scans, retrieves GPS position, and sends emergency SMS alerts — all via audio feedback with zero screen dependency.
version: 1.0.0
author: voice-guide
metadata:
  openclaw:
    requires:
      bins:
        - node
        - python3
      env:
        - ANTHROPIC_API_KEY
        - TWILIO_ACCOUNT_SID
        - TWILIO_AUTH_TOKEN
        - TWILIO_FROM_NUMBER
    primaryEnv: ANTHROPIC_API_KEY
---

# VoiceGuide — OpenClaw Skill

VoiceGuide is an accessibility-first Creation for the Rabbit R1. It gives blind and low-vision users a complete audio picture of their environment using the R1 camera, a vision LLM, GPS lookup, and optional emergency SMS relay.

All feedback is audio. The screen is a status display for sighted companions only.

---

## Prerequisites

Install these on your local machine (any machine running OpenClaw):

```bash
npm install -g openclaw         # OpenClaw daemon
pip3 install anthropic          # Claude vision API
pip3 install twilio             # Emergency SMS (optional)
pip3 install geocoder           # GPS/IP location fallback
```

---

## Environment Variables

Set these in your shell profile (`.zshrc`, `.bashrc`, or Windows environment):

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key — used for vision LLM calls |
| `TWILIO_ACCOUNT_SID` | No | Twilio SID for emergency SMS |
| `TWILIO_AUTH_TOKEN` | No | Twilio auth token |
| `TWILIO_FROM_NUMBER` | No | Your Twilio phone number (e.g. `+15551234567`) |

If Twilio variables are absent, the emergency command logs a warning and speaks the position aloud but does not send SMS.

---

## Skill Registration

Place this file at:

```
~/.openclaw/skills/voice-guide/SKILL.md
```

Then register with OpenClaw:

```bash
openclaw skill install ~/.openclaw/skills/voice-guide
```

Verify:

```bash
openclaw skill list
# voice-guide  v1.0.0  active
```

---

## Commands

The R1 Creation sends commands via the OpenClaw shared-storage bridge (`openclaw:cmd`). The skill handles three commands:

### `camera-analyze`

Captures a frame from the R1 camera (or a connected webcam if R1 camera bridge is available), sends it to the Claude vision API, and returns a structured description.

**Params:**

```json
{
  "intent":    "see | read | identify | scan360",
  "category":  "people | vehicles | food | hazards | exits | null",
  "verbosity": "brief | detailed"
}
```

**Response (`data` field):**

```json
{
  "description": "Crosswalk ahead with walk signal active. Food truck to your left.",
  "hazard": false,
  "text": null
}
```

For `read` intent, `text` contains verbatim text from signs, labels, menus, etc.

**Vision prompts used:**

- `see` + `brief`: "Describe this scene in one or two sentences for a blind person. Focus on the most important spatial elements: paths, obstacles, people, vehicles, and points of interest. Mention any hazards."
- `see` + `detailed`: "Describe this scene in detail for a blind person. Cover: walking path and obstacles, people and their positions, vehicles, signage, building features, ambient conditions, and any hazards or points of interest."
- `read`: "Read all visible text in this image verbatim, in reading order. Include signs, labels, menus, packages, screens, and mail. If no text is readable, say so."
- `identify` + category: "Identify all [category] visible in this image. Describe their position relative to the camera (left, right, ahead, distance). Be specific and brief."
- `scan360`: "Describe the most important elements in this camera frame for a blind person navigating. Focus on path ahead, obstacles, and any hazards. One to two sentences."

### `get-gps`

Returns the device's current GPS position. Uses IP-based geolocation as a fallback if device GPS is unavailable.

**Params:** `{}`

**Response (`data` field):**

```json
{
  "lat":       37.7749,
  "lon":      -122.4194,
  "formatted": "Near Market Street and 4th Street, San Francisco, CA",
  "address":   "Market St & 4th St, San Francisco, CA 94103"
}
```

Implementation priority:
1. R1 hardware GPS via OpenClaw device bridge (if available)
2. IP geolocation via `geocoder` (`geocoder.ip('me')`)
3. Returns `{ formatted: "Position unavailable" }` on full failure

### `navigate-to`

Looks up the stored location and returns walking directions from the current GPS position.

**Params:**

```json
{
  "location": {
    "name":    "Home",
    "address": "123 Main St, Springfield",
    "coords":  { "lat": 37.77, "lon": -122.41 }
  }
}
```

**Response (`data` field):**

```json
{
  "instructions": "Turn left out of building. Walk 200 feet to Oak Street. Turn right. Home is 50 feet ahead on left."
}
```

Uses the Claude API to generate walking directions based on current and target coordinates. For precise turn-by-turn, ensure `GOOGLE_MAPS_API_KEY` or `ORS_API_KEY` is set (optional).

### `emergency-sms`

Sends an SMS to the configured emergency contact.

**Params:**

```json
{
  "coords":  { "formatted": "Market St, San Francisco, CA" },
  "contact": "+15559876543",
  "message": "EMERGENCY: VoiceGuide user needs help. Location: Market St, San Francisco, CA"
}
```

**Response (`data` field):**

```json
{ "sent": true, "sid": "SM..." }
```

If Twilio is not configured, logs the alert to `~/.openclaw/logs/voice-guide-emergency.log` and returns `{ "sent": false, "reason": "twilio_not_configured" }`.

---

## Camera Integration

The R1 camera is accessed via the OpenClaw device bridge. If your R1 is connected via USB or Wi-Fi to your OpenClaw host, OpenClaw can request a camera frame snapshot directly.

If the R1 camera bridge is not available, the skill falls back to:
1. The first available webcam on your local machine (`/dev/video0` on Linux, default camera on macOS/Windows)
2. A `camera_frame.jpg` file dropped into `~/.openclaw/skills/voice-guide/frames/` (manual mode for testing)

To test camera capture without an R1:

```bash
# Drop a test frame
cp ~/Desktop/test.jpg ~/.openclaw/skills/voice-guide/frames/camera_frame.jpg

# Trigger a manual see command
openclaw skill run voice-guide camera-analyze '{"intent":"see","verbosity":"brief"}'
```

---

## Saved Locations

Locations are stored in R1 Creation storage (`savedLocations` key) — they live on the device, not the skill. The `navigate-to` command receives the location data from the Creation and resolves directions on the local machine.

Built-in location slots the app pre-announces:
- Home
- Work
- Pharmacy

Users can save any named location via voice input while in Locations mode.

---

## Emergency Contact Setup

Set the emergency contact from the R1 settings mode:

1. Scroll to **SETTINGS**
2. PTT to highlight **Emergency Contact**
3. PTT again → speak the phone number or name

The number is stored on-device in Creation storage. The skill receives it at the time of the emergency command. Supported formats:
- `+15551234567` (E.164 — preferred for Twilio)
- `5551234567` (US 10-digit)
- A name stored in contacts (requires OpenClaw contacts bridge)

---

## Security Notes

- The `ANTHROPIC_API_KEY` is never sent to the R1 device. All API calls occur on the local machine.
- Camera frames are sent directly from local machine to Anthropic's API over HTTPS and are not stored persistently.
- Emergency SMS content is logged to `~/.openclaw/logs/voice-guide-emergency.log` for audit purposes.
- The skill does not open inbound ports. It only reads from the shared OpenClaw storage bridge (poll-based).

---

## Troubleshooting

**"Camera scan failed"** — Check that OpenClaw is running (`openclaw status`) and that a camera is available. Verify `ANTHROPIC_API_KEY` is set.

**"GPS unavailable"** — `geocoder` may need a network connection. Install with `pip3 install geocoder`. For more accurate results, ensure your machine has location services enabled.

**Emergency SMS not sending** — Verify `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` are set. Test with: `openclaw skill run voice-guide emergency-sms '{"coords":{"formatted":"test"},"contact":"+15551234567","message":"test"}'`

**Slow responses** — Vision API calls can take 3–8 seconds. The LED pulses white during active scans. Consider switching verbosity to `brief` for faster responses.
