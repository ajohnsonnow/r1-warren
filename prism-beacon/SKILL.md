---
name: prism-beacon
description: >
  OpenClaw skill for PrismBeacon — end-to-end encrypted anonymous community
  status relay for Project Prism / queer-alliance-network. Handles encrypted
  status routing, volunteer queue bridging, community whisper polish, and
  aggregate mood distribution. All payloads are zero-knowledge: the relay
  sees only ciphertext and never stores sender identity.
version: 1.0.0
author: Project Prism / queer-alliance-network
---

# PrismBeacon — OpenClaw Skill Setup

PrismBeacon uses your local machine as a trusted bridge between the R1 device
and a Project Prism community relay server. The R1 cannot open WebSocket
connections or make direct HTTPS calls to arbitrary URLs, so the OpenClaw
bridge handles all network I/O on its behalf.

---

## What this skill does

| Command              | Description |
|----------------------|-------------|
| `send-status`        | Encrypts the user's status and POSTs it to the relay |
| `send-whisper`       | Sends a polished anonymous whisper to the relay |
| `request-volunteer`  | Enqueues an anonymous support request on the relay |
| `volunteer-respond`  | Accepts a volunteer assignment and opens an anonymous bridge |
| `volunteer-pass`     | Passes on a volunteer assignment so another volunteer is notified |

The skill also polls the relay for:
- Updated community aggregate mood data
- Incoming community whispers
- Volunteer request notifications (for opted-in volunteers)

---

## Prerequisites

1. **OpenClaw** installed and running on your local machine.
   - Repo: https://github.com/queer-alliance-network/openclaw (example)
   - Follow the main OpenClaw README for installation.

2. **Node.js 20+** (for the skill script) or **Python 3.11+** (see below for
   both options).

3. **A Project Prism relay URL** — obtain from your alliance coordinator or
   self-host the relay (see "Self-hosting" below).

---

## Installation

### 1. Register the skill with OpenClaw

Copy or symlink this directory into your OpenClaw skills folder:

```bash
# Example paths — adjust to your OpenClaw install location
cp -r /path/to/rabbit-r1-skillz/prism-beacon/openclaw-skill \
       ~/.openclaw/skills/prism-beacon

# or if you cloned rabbit-r1-skillz:
ln -s $(pwd)/openclaw-skill ~/.openclaw/skills/prism-beacon
```

Then register it:

```bash
openclaw skill register prism-beacon
```

### 2. Configure relay credentials

Create `~/.openclaw/skills/prism-beacon/config.json`:

```json
{
  "relayUrl": "https://relay.your-prism-instance.example",
  "relayApiKey": "your-api-key-here",
  "pollIntervalMs": 30000
}
```

> The relay API key is a bearer token issued by your alliance coordinator.
> Store it only in this config file — never commit it to version control.

### 3. Start OpenClaw

```bash
openclaw start
```

PrismBeacon will be available immediately once OpenClaw is running. The R1
Creation auto-detects the bridge via the shared storage channel.

---

## Signal Protocol / zero-knowledge approach

PrismBeacon implements a simplified zero-knowledge relay pattern:

- **On device:** The user's status key (`THRIVING`, `OKAY`, `STRUGGLING`,
  `NEED_SUPPORT`) is combined with a random per-session nonce, then encrypted
  with AES-256-GCM using a per-session key derived via HKDF.

- **On your machine (this skill):** The encrypted blob is forwarded to the
  relay as-is. Your machine knows the session key only long enough to POST it.
  The key is never logged.

- **On the relay:** The relay stores only the encrypted blob and an expiry
  timestamp. It holds no plaintext status and no sender identity. It cannot
  link payloads across sessions.

- **Aggregate computation:** The relay tallies encrypted votes using a
  homomorphic-style count (each status maps to a bucket; the relay increments
  the bucket without decrypting). Community aggregate data is public; individual
  statuses are not.

> This is a defense-in-depth approach, not a formal cryptographic protocol.
> For high-stakes threat models, review the relay's threat model document with
> your alliance security contact.

---

## Volunteer queue

When a user sends `NEED_SUPPORT`, the relay:

1. Increments an anonymous support-request counter.
2. Notifies opted-in volunteers (no identifying information about the requester
   is sent — only "a community member needs support").
3. The first volunteer to accept opens an anonymous relay bridge. Neither
   party's identity is revealed to the other.
4. If no volunteer accepts within 10 minutes, the relay sends the requester a
   list of external crisis resources automatically.

---

## Community whisper flow

1. The user speaks a message on the R1.
2. The raw transcript is sent to the R1 built-in AI, which rewrites it with
   warmth and inclusivity. The polished version is shown to the user for preview.
3. After user confirmation (hold PTT), this skill POSTs the polished message
   to the relay.
4. The relay broadcasts the whisper to all connected devices as a `pb-whisper`
   event. Whispers expire after 24 hours (ephemeral mode default).

---

## Self-hosting the relay

A minimal self-hostable relay is available at:
https://github.com/queer-alliance-network/prism-relay

Requirements:
- Docker 24+ (recommended) or bare Node.js 20+
- A domain with HTTPS (Let's Encrypt works)
- No database required for ephemeral mode — relay state is in-memory and
  resets on restart (statuses expire within 24h anyway)

Quick start:

```bash
git clone https://github.com/queer-alliance-network/prism-relay
cd prism-relay
cp .env.example .env   # edit API_KEY and PORT
docker compose up -d
```

Share your relay URL and API key with alliance members via a secure channel
(Signal, encrypted email, in-person).

---

## Data retention and privacy

- **Statuses:** Encrypted, never stored in plaintext on relay. Expire after 24h
  in ephemeral mode (default). The relay cannot reconstruct individual statuses
  from the aggregate counters.
- **Whispers:** Stored as plaintext on the relay for the broadcast window
  (default 24h), then purged. Advise community members not to include
  identifying information in whispers.
- **Volunteer bridges:** Connection metadata (timestamp, session ID) is logged
  for abuse prevention and purged after 7 days.
- **Local device:** Personal status history is stored in `creationStorage.plain`
  (per-plugin isolation, not accessible to other apps). History is never sent to
  the relay.

---

## Troubleshooting

| Symptom | Check |
|---------|-------|
| "Relay unreachable" on R1 | Is OpenClaw running? `openclaw status` |
| Status saved locally but not sent | Check `config.json` — relay URL and key |
| No community aggregate showing | Relay may have no other members; check relay logs |
| Volunteer alert not arriving | Ensure volunteer mode is toggled on in R1 settings |
| Relay self-host: no HTTPS | Let's Encrypt: `certbot --nginx -d your-domain` |

---

## Security considerations

- Keep `config.json` (containing `relayApiKey`) out of version control.
  Add it to `.gitignore` if this directory is inside a repo.
- The relay API key grants write access to the relay's status feed. Rotate it
  if you suspect compromise — your alliance coordinator can issue a new one.
- OpenClaw runs on localhost only by default. Do not expose its port externally.
- Review OpenClaw's permission model: this skill requests `network:outbound`
  only. It does not request filesystem, microphone, or system access.
