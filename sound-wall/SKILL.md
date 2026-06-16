---
name: sound-wall
description: Plays and mixes ambient sound files on your local machine, controlled in real time by the SoundWall R1 Creation. Supports up to 3 simultaneous audio layers with per-layer volume, graceful fade-out for the sleep timer, and preset loading.
version: 1.0.0
author: rabbit-r1-skillz
---

# SoundWall — OpenClaw Skill

This skill is the local audio engine for the SoundWall R1 Creation. The R1 sends mix commands over the OpenClaw protocol; the skill plays audio files from a `sounds/` folder on your machine using Node.js with the `play-sound` or `node-audioplay` library (or any audio backend you prefer).

---

## Commands received

The `sound-wall` channel receives the following commands:

| Command      | Payload                                      | Description                                               |
|---|---|---|
| `set-mix`    | `{ layers: LayerSpec[] }`                    | Replace the entire playing mix immediately                |
| `set-volume` | `{ slot: 0–2, vol: 0–100 }`                  | Adjust one layer's volume without stopping it             |
| `stop-all`   | `{}`                                         | Stop all layers immediately                               |
| `fade-out`   | `{ durationMs: number }`                     | Fade all layers to silence over the given duration        |

### LayerSpec schema

```json
{
  "slot":    0,
  "soundId": "rain-leaves",
  "vol":     75,
  "file":    "rain-leaves.mp3"
}
```

- `slot` — 0, 1, or 2 (index into the three mix slots)
- `soundId` — identifier string matching the library entry
- `vol` — 0–100 (integer percentage)
- `file` — filename within the `sounds/` directory

---

## Sound library — expected filenames

Place these files in a `sounds/` folder next to the skill runner. All files should be looping-friendly (seamlessly loopable or long enough for ambient use — 10+ minutes).

### Nature
| soundId        | file                  |
|---|---|
| `rain-leaves`  | `rain-leaves.mp3`     |
| `thunderstorm` | `thunderstorm.mp3`    |
| `ocean-waves`  | `ocean-waves.mp3`     |
| `forest-birds` | `forest-birds.mp3`    |
| `mtn-stream`   | `mountain-stream.mp3` |
| `wind`         | `wind.mp3`            |
| `fire`         | `fire.mp3`            |

### Urban
| soundId       | file              |
|---|---|
| `cafe`        | `cafe.mp3`        |
| `city-rain`   | `city-rain.mp3`   |
| `coffee-shop` | `coffee-shop.mp3` |
| `library`     | `library.mp3`     |
| `train`       | `train.mp3`       |
| `vinyl`       | `vinyl.mp3`       |

### Focus
| soundId       | file                 |
|---|---|
| `brown-noise` | `brown-noise.mp3`    |
| `pink-noise`  | `pink-noise.mp3`     |
| `white-noise` | `white-noise.mp3`    |
| `binaural-40` | `binaural-40hz.mp3`  |
| `binaural-10` | `binaural-10hz.mp3`  |
| `binaural-4`  | `binaural-4hz.mp3`   |

### Sleep
| soundId      | file              |
|---|---|
| `gentle-rain`| `gentle-rain.mp3` |
| `waves`      | `waves.mp3`       |
| `heartbeat`  | `heartbeat.mp3`   |
| `deep-forest`| `deep-forest.mp3` |
| `soft-wind`  | `soft-wind.mp3`   |

### Abstract
| soundId     | file                   |
|---|---|
| `cosmic-hum`| `cosmic-hum.mp3`       |
| `space-amb` | `space-ambience.mp3`   |
| `cave-drip` | `cave-drip.mp3`        |

---

## Setup

### Requirements

- Node.js 18+
- `npm install node-audioplay openclaw-sdk` (or equivalent local OpenClaw polling shim)
- A `sounds/` directory populated with the audio files listed above

Free, attribution-friendly sources for ambient audio:
- [freesound.org](https://freesound.org) (CC0 / CC-BY files)
- [mynoise.net](https://mynoise.net) (export your own blends)
- [soundbible.com](https://soundbible.com)

### Installation

```bash
git clone https://github.com/your-handle/sound-wall-skill
cd sound-wall-skill
npm install
mkdir sounds
# Copy your .mp3 files into sounds/
node skill.js
```

---

## Full Node.js implementation

```js
// skill.js — SoundWall OpenClaw skill runner
// Requires: node-audioplay (cross-platform audio), openclaw (local polling shim)
// npm install node-audioplay

"use strict";

const path    = require("path");
const { play, stop } = require("node-audioplay");
const storage = require("./openclaw"); // see openclaw.js below

const SOUNDS_DIR  = path.join(__dirname, "sounds");
const SKILL_NAME  = "sound-wall";
const POLL_MS     = 200;

// ── Playback state ────────────────────────────────────────────────────────────

// Each slot: { soundId, file, vol, process } or null
const slots = [null, null, null];

// Active fade interval
let fadeInterval = null;

// ── Helpers ───────────────────────────────────────────────────────────────────

function filePath(file) {
  return path.join(SOUNDS_DIR, file);
}

/**
 * Start playing a sound file on a slot.
 * node-audioplay does not expose per-process volume, so we use system mixer
 * or ffplay with -vol flag. Falls back to simple play() if ffplay unavailable.
 */
function startSlot(idx, file, vol) {
  stopSlot(idx);
  const fp = filePath(file);

  // Attempt ffplay for volume control (available on most systems with ffmpeg)
  // ffplay loops indefinitely, plays at system volume × (vol/100)
  try {
    const { spawn } = require("child_process");
    const volArg = String(Math.round((vol / 100) * 256)); // ffplay -vol 0-256
    const proc = spawn("ffplay", [
      "-nodisp", "-autoexit", "-loop", "0",
      "-vol", volArg,
      fp,
    ], { stdio: "ignore" });

    proc.on("error", () => {
      // ffplay not found; fall back to node-audioplay
      fallbackPlay(idx, fp);
    });

    slots[idx] = { file, vol, proc, usesFfplay: true };
  } catch (_) {
    fallbackPlay(idx, fp);
    slots[idx] = slots[idx] || { file, vol, proc: null, usesFfplay: false };
  }
}

function fallbackPlay(idx, fp) {
  // node-audioplay: no volume control, no looping — plays once
  // For production use, replace with a library that supports both.
  play(fp);
  slots[idx] = { file: fp, vol: 75, proc: null, usesFfplay: false };
}

function stopSlot(idx) {
  const s = slots[idx];
  if (!s) return;
  if (s.proc) {
    try { s.proc.kill("SIGTERM"); } catch (_) {}
  }
  slots[idx] = null;
}

function stopAll() {
  if (fadeInterval) { clearInterval(fadeInterval); fadeInterval = null; }
  for (let i = 0; i < 3; i++) stopSlot(i);
}

function setSlotVol(idx, vol) {
  const s = slots[idx];
  if (!s) return;
  s.vol = vol;
  if (s.usesFfplay && s.proc) {
    // ffplay does not support live volume changes; restart with new vol
    const file = s.file;
    startSlot(idx, file, vol);
  }
  // If using fallback, no-op (no volume control available)
}

function applyMix(layers) {
  // Build desired set: slot → { soundId, file, vol }
  const desired = {};
  layers.forEach(l => {
    desired[l.slot] = l;
  });

  for (let i = 0; i < 3; i++) {
    const want = desired[i];
    const have = slots[i];

    if (!want && have) {
      stopSlot(i);
      continue;
    }

    if (want && !have) {
      startSlot(i, want.file, want.vol);
      continue;
    }

    if (want && have) {
      if (want.file !== have.file) {
        startSlot(i, want.file, want.vol);
      } else if (want.vol !== have.vol) {
        setSlotVol(i, want.vol);
      }
    }
  }
}

function startFade(durationMs) {
  if (fadeInterval) clearInterval(fadeInterval);

  const STEPS    = 30;
  const stepMs   = Math.round(durationMs / STEPS);
  const startVol = slots.map(s => s ? s.vol : 0);
  let   step     = 0;

  fadeInterval = setInterval(() => {
    step++;
    const ratio = 1 - (step / STEPS);

    for (let i = 0; i < 3; i++) {
      if (!slots[i]) continue;
      const targetVol = Math.round(startVol[i] * ratio);
      setSlotVol(i, Math.max(0, targetVol));
    }

    if (step >= STEPS) {
      clearInterval(fadeInterval);
      fadeInterval = null;
      stopAll();
    }
  }, stepMs);
}

// ── OpenClaw polling loop ─────────────────────────────────────────────────────

async function poll() {
  const cmd = await storage.popCommand(SKILL_NAME);
  if (!cmd) return;

  const { command, params = {} } = cmd;

  if (command === "set-mix") {
    const layers = Array.isArray(params.layers) ? params.layers : [];
    applyMix(layers);
    await storage.sendResponse(SKILL_NAME, { status: "ok", active: layers.length });
  }

  else if (command === "set-volume") {
    const { slot, vol } = params;
    if (typeof slot === "number" && typeof vol === "number") {
      setSlotVol(slot, Math.max(0, Math.min(100, vol)));
    }
    await storage.sendResponse(SKILL_NAME, { status: "ok" });
  }

  else if (command === "stop-all") {
    stopAll();
    await storage.sendResponse(SKILL_NAME, { status: "ok" });
  }

  else if (command === "fade-out") {
    const durationMs = typeof params.durationMs === "number" ? params.durationMs : 30000;
    startFade(durationMs);
    await storage.sendResponse(SKILL_NAME, { status: "ok" });
  }

  else {
    await storage.sendResponse(SKILL_NAME, { status: "unknown-command", command });
  }
}

// ── Main loop ─────────────────────────────────────────────────────────────────

console.log("[sound-wall] Skill runner started. Polling every " + POLL_MS + "ms.");
console.log("[sound-wall] Sounds directory: " + SOUNDS_DIR);

setInterval(async () => {
  try {
    await poll();
  } catch (err) {
    console.error("[sound-wall] Poll error:", err.message);
  }
}, POLL_MS);

// Graceful shutdown
process.on("SIGINT", () => {
  stopAll();
  console.log("[sound-wall] Stopped all audio. Exiting.");
  process.exit(0);
});
```

---

## openclaw.js — local storage polling shim

The SoundWall R1 Creation writes commands to `window.creationStorage.plain` under the key `openclaw:cmd`. The skill runner reads from the same R1-synced key. In practice, the R1 SDK exposes this via a local WebSocket or file bridge depending on your setup.

The simplest shim for development is a file-based mock:

```js
// openclaw.js — file-based OpenClaw shim for local development
// In production, replace with your actual OpenClaw SDK client.

const fs   = require("fs");
const path = require("path");

const CMD_FILE  = path.join(require("os").tmpdir(), "openclaw_cmd.json");
const RESP_FILE = path.join(require("os").tmpdir(), "openclaw_resp.json");

async function popCommand(skill) {
  try {
    if (!fs.existsSync(CMD_FILE)) return null;
    const raw = fs.readFileSync(CMD_FILE, "utf8");
    const obj = JSON.parse(raw);
    if (obj.skill !== skill || obj.status !== "pending") return null;
    // Mark consumed
    fs.writeFileSync(CMD_FILE, JSON.stringify({ ...obj, status: "consumed" }), "utf8");
    return { command: obj.command, params: obj.params || {} };
  } catch (_) {
    return null;
  }
}

async function sendResponse(skill, data) {
  const resp = { skill, status: "done", ts: Date.now(), ...data };
  fs.writeFileSync(RESP_FILE, JSON.stringify(resp), "utf8");
}

module.exports = { popCommand, sendResponse };
```

For production use with the actual OpenClaw SDK, replace the file reads/writes with the SDK's shared-storage API calls.

---

## Recommended audio backend

`node-audioplay` is the simplest cross-platform option but lacks volume control. For full per-layer volume support, use one of:

| Library / tool | Volume | Loop | Platform |
|---|---|---|---|
| `ffplay` (via child_process) | Yes (`-vol`) | Yes (`-loop 0`) | Windows, macOS, Linux |
| `mpv` (via IPC socket) | Yes | Yes | macOS, Linux |
| `vlc` HTTP interface | Yes | Yes | All |
| `node-speaker` + `@abandonware/node-mp3` | Manual | Yes | All |

The skill runner above defaults to `ffplay` and falls back to `node-audioplay`. Install ffmpeg/ffplay for best results:

```bash
# macOS
brew install ffmpeg

# Ubuntu / Debian
sudo apt install ffmpeg

# Windows — download from https://ffmpeg.org/download.html
# Add ffplay.exe to PATH
```

---

## Volume mapping

The R1 Creation sends `vol` as an integer from 0–100. The skill maps this to the audio backend's native range:

| R1 vol | ffplay -vol | mpv --volume |
|---|---|---|
| 100 | 256 | 100 |
| 75 | 192 | 75 |
| 50 | 128 | 50 |
| 0 | 0 | 0 |

---

## Preset integration

Presets are stored entirely on the R1 (in `creationStorage.plain` under `sw:presets`). The skill has no knowledge of preset names — it only receives the resulting `set-mix` command when a preset is loaded. No skill-side state is needed for presets.

---

## Fade-out behavior

When the sleep timer fires on the R1:

1. 30 seconds before the timer ends, the R1 sends `fade-out` with `{ durationMs: 30000 }`.
2. The skill interpolates each playing layer from its current volume to 0 over 30 steps.
3. At step 30, `stopAll()` kills all processes.
4. The R1 simultaneously stops its mix display and turns the LED off.

The 30-second fade lead is hard-coded in the Creation (`FADE_LEAD_MS = 30000`). You can extend it by increasing that constant in `index.html`.

---

## Troubleshooting

**No audio plays**
- Verify `sounds/` exists and contains the expected `.mp3` files.
- Run `ffplay sounds/rain-leaves.mp3` directly to confirm ffplay works.
- Check that the skill runner console shows the command being received.

**Volume control has no effect**
- Ensure ffplay is on your system PATH. The skill falls back to `node-audioplay` (no volume) if ffplay is not found.
- On macOS: `which ffplay` should return a path. If not, `brew install ffmpeg`.

**Skill runner never receives commands**
- Confirm the R1 Creation is writing to `openclaw:cmd` in creationStorage (check via browser devtools on the Creation preview).
- Verify the polling shim's `CMD_FILE` path matches where the R1 bridge writes its output.

**Layered sounds go out of sync after restarting a slot**
- This is expected with ffplay restarts (volume changes require a restart). For gapless re-volume, migrate to mpv with its IPC socket interface.

**Sleep timer fires but sounds don't fade**
- Confirm `ffplay` processes were started successfully (not falling back to `node-audioplay`).
- Look for `[sound-wall] Poll error:` lines in the runner console for transport issues.
