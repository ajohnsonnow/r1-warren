---
name: crisis-companion
description: Receives BattleBuddy red-status pings from the CrisisCompanion R1 app and forwards them to configured emergency contacts via SMS (Twilio) or local notification. All other data in CrisisCompanion stays on-device only.
version: 1.0.0
author: crisis-companion
metadata:
  openclaw:
    requires:
      bins:
        - node
      env:
        - CC_CONTACTS
        - CC_TWILIO_SID
        - CC_TWILIO_TOKEN
        - CC_TWILIO_FROM
    primaryEnv: CC_CONTACTS
---

# CrisisCompanion — OpenClaw Skill

This skill runs on your local machine and handles one job: when the R1 app sends a BattleBuddy red-status ping, this skill forwards it to your configured emergency contacts.

**Important:** This skill only activates when the user explicitly holds PTT on the BattleBuddy option inside the Reach Out menu. No data is sent automatically or in the background. All other CrisisCompanion data (safety plan, breathing sessions, check-in history) stays on the R1 device and never touches this skill.

---

## What this skill does

When the R1 app writes a `battlebuddy-ping` command to shared storage, this skill:

1. Reads the ping command from `openclaw:cmd` storage key
2. Sends an SMS alert to each contact in `CC_CONTACTS` via Twilio (or logs to console if Twilio is not configured)
3. Shows a desktop notification on your OpenClaw host (macOS/Windows/Linux)
4. Writes an `openclaw:resp` response so the R1 app knows the ping was received

---

## Setup instructions

### 1. Install the skill

Copy this directory to your OpenClaw skills folder:

```
cp -r crisis-companion ~/.openclaw/skills/crisis-companion
cd ~/.openclaw/skills/crisis-companion
npm install
```

### 2. Configure environment variables

Add these to your `~/.openclaw/.env` or shell profile:

```bash
# Required — comma-separated phone numbers to notify (E.164 format)
CC_CONTACTS="+15551234567,+15559876543"

# Optional — Twilio credentials for SMS (omit to use console-only mode)
CC_TWILIO_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
CC_TWILIO_TOKEN="your_auth_token"
CC_TWILIO_FROM="+15550000000"   # your Twilio number
```

If Twilio vars are not set, the skill still runs but prints the ping to the console and sends a desktop notification only. No SMS is sent.

### 3. Add emergency contacts inside the R1 app

The R1 app stores contacts locally. You can pre-seed them by writing to storage, or leave `CC_CONTACTS` as the fallback list. The skill merges both sources.

### 4. Test the connection

```bash
node ~/.openclaw/skills/crisis-companion/skill.js --test
```

You should see:

```
[crisis-companion] Test ping sent to 1 contact(s).
[crisis-companion] Response written to openclaw:resp.
```

---

## SMS message sent to contacts

```
BATTLEBUDDY ALERT — [contact name] has activated CrisisCompanion on their Rabbit R1.
They may need support right now. Please reach out directly.

Veterans Crisis Line: 988 press 1
Crisis Text Line: Text HOME to 741741
```

The message never includes location, device ID, or any other identifying information beyond the contact name you configure.

---

## File layout

```
crisis-companion/
  index.html      — R1 Creation (runs on device)
  SKILL.md        — this file (OpenClaw skill descriptor)
  skill.js        — Node.js handler (runs on your OpenClaw host)
  package.json    — dependencies (twilio optional)
```

---

## Privacy guarantee

- CrisisCompanion does not connect to any remote server.
- The R1 app only writes to local device storage.
- The only outbound network action is the BattleBuddy SMS, initiated by explicit user long-press confirmation.
- No analytics, no telemetry, no cloud sync.
- Safety plan, breathing history, and check-in logs never leave the device.

---

## Triggers

This skill responds to exactly one OpenClaw command:

| Command             | Sent by          | Action                                |
|---------------------|------------------|---------------------------------------|
| `battlebuddy-ping`  | R1 app (user)    | SMS contacts + desktop notification   |

No other commands are accepted. Unknown commands are ignored with a log warning.

---

## Troubleshooting

**Ping sent but no SMS received**
- Verify `CC_TWILIO_SID`, `CC_TWILIO_TOKEN`, and `CC_TWILIO_FROM` are set correctly.
- Run `node skill.js --test` to confirm Twilio connectivity.
- Check that `CC_TWILIO_FROM` is a verified Twilio number with SMS capability.

**"Could not reach OpenClaw" on R1 app**
- Confirm OpenClaw is running on your OpenClaw host: `openclaw status`
- Confirm the skill is installed: `openclaw skills list`
- Check storage polling is active: `openclaw logs crisis-companion`

**Desktop notification not appearing**
- On macOS: grant notification permission to Terminal / the OpenClaw process in System Settings → Notifications.
- On Windows: ensure Focus Assist is not blocking notifications.
