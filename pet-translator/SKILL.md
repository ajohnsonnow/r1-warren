---
name: pet-translator
description: OpenClaw skill for PetTranslator — pet sound recording and body language photo analysis. Records 10-second audio clips near the pet, captures camera images for body language reading, and returns structured descriptions for the R1 app's LLM translation pipeline.
version: 1.0.0
author: rabbit-r1-skillz
---

# PetTranslator — OpenClaw Skill

PetTranslator uses your local machine's microphone and camera (via OpenClaw) to capture pet sounds and photos. The R1 device sends capture commands; this skill handles recording, audio description, and vision analysis. The R1's built-in LLM then translates the description into a first-person pet perspective.

---

## How It Works

```
R1 (Creation) ─── ocSend("pet-translator", "record-audio", {...})
                         │
                   OpenClaw on your machine
                         │
                   Records 10s of audio → sends to audio AI
                         │
                   Returns description string
                         │
R1 ──────────── ocReceive() → sends description to built-in LLM
                              → LLM translates to pet's voice
                              → R1 speaks the result aloud
```

For photo mode:

```
R1 ─── ocSend("pet-translator", "photo-analyze", {...})
              │
        OpenClaw captures camera frame → vision AI describes body language
              │
R1 ─── ocReceive() → description → built-in LLM → pet's voice → TTS
```

---

## Prerequisites

- **Node.js 18+** on your local machine
- **OpenClaw** installed and running (`openclaw serve`)
- **ffmpeg** installed and on PATH (for audio recording)
- **An OpenAI API key** with access to `gpt-4o` (audio description + vision)
- A USB microphone or built-in laptop mic
- A USB webcam or laptop camera (for photo mode)

---

## Setup

### 1. Install Node.js dependencies

```bash
cd ~/.openclaw/skills/pet-translator
npm install openai node-fetch form-data
```

### 2. Install ffmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt install ffmpeg
```

**Windows:**
Download from https://ffmpeg.org/download.html and add to PATH.

### 3. Set environment variables

```bash
export OPENAI_API_KEY="sk-..."           # Required for audio + vision AI
export PETTRANSLATOR_MIC_DEVICE=""       # Optional: specific mic device name
export PETTRANSLATOR_CAMERA_INDEX=0      # Camera index for photo mode (0 = default)
export PETTRANSLATOR_AUDIO_DURATION=10   # Recording duration in seconds (default: 10)
```

### 4. Place the skill file

Copy `pet-translator-skill.js` (below) into your OpenClaw skills directory:

```bash
mkdir -p ~/.openclaw/skills/pet-translator
cp pet-translator-skill.js ~/.openclaw/skills/pet-translator/index.js
cp package.json ~/.openclaw/skills/pet-translator/
cd ~/.openclaw/skills/pet-translator && npm install
```

### 5. Register the skill with OpenClaw

Add to `~/.openclaw/config.yaml`:

```yaml
skills:
  - name: pet-translator
    path: ~/.openclaw/skills/pet-translator/index.js
    commands:
      - record-audio
      - photo-analyze
```

### 6. Restart OpenClaw

```bash
openclaw serve --reload
```

---

## Skill Implementation (pet-translator-skill.js)

```js
"use strict";

const { execSync, spawn } = require("child_process");
const fs    = require("fs");
const path  = require("path");
const os    = require("os");
const OpenAI = require("openai");

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || "" });

const CAMERA_INDEX  = parseInt(process.env.PETTRANSLATOR_CAMERA_INDEX || "0", 10);
const AUDIO_DURATION = parseInt(process.env.PETTRANSLATOR_AUDIO_DURATION || "10", 10);
const MIC_DEVICE    = process.env.PETTRANSLATOR_MIC_DEVICE || "";

// ─── Audio recording ─────────────────────────────────────────────────────────

/**
 * Record audio for durationSec seconds using ffmpeg.
 * Returns the path to a temporary WAV file.
 */
function recordAudio(durationSec) {
  const outPath = path.join(os.tmpdir(), `pettranslator-audio-${Date.now()}.wav`);

  // Build ffmpeg command for current platform
  let inputArgs;
  if (process.platform === "darwin") {
    // macOS: use avfoundation
    const micDev = MIC_DEVICE || ":0";
    inputArgs = ["-f", "avfoundation", "-i", micDev];
  } else if (process.platform === "win32") {
    // Windows: DirectShow
    const micDev = MIC_DEVICE || "audio=Microphone";
    inputArgs = ["-f", "dshow", "-i", micDev];
  } else {
    // Linux: ALSA or PulseAudio
    const micDev = MIC_DEVICE || "default";
    inputArgs = ["-f", "alsa", "-i", micDev];
  }

  const args = [
    ...inputArgs,
    "-t",        String(durationSec),
    "-ar",       "16000",   // 16kHz sample rate (Whisper preferred)
    "-ac",       "1",       // mono
    "-y",                   // overwrite
    outPath,
  ];

  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    proc.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg exited with code ${code}. Check PETTRANSLATOR_MIC_DEVICE.`));
      } else {
        resolve(outPath);
      }
    });
    proc.on("error", (err) => {
      reject(new Error(`ffmpeg not found: ${err.message}. Install ffmpeg and add to PATH.`));
    });
  });
}

/**
 * Transcribe a WAV file using OpenAI Whisper.
 * Returns raw transcript string.
 */
async function transcribeAudio(wavPath) {
  const fileStream = fs.createReadStream(wavPath);
  const response = await client.audio.transcriptions.create({
    model: "whisper-1",
    file:  fileStream,
    response_format: "text",
  });
  return typeof response === "string" ? response : (response.text || "");
}

/**
 * Given a raw transcript (which may include ambient sounds, pet vocalizations,
 * or background noise), build a structured description of what the pet sounded like.
 */
async function describePetAudio(transcript, speciesId) {
  const speciesMap = {
    cat:     "cat",
    dog:     "dog",
    rabbit:  "rabbit",
    bird:    "bird",
    hamster: "hamster",
    fish:    "fish",
    other:   "pet",
  };
  const speciesName = speciesMap[speciesId] || "pet";

  if (!transcript || transcript.trim().length < 3) {
    return `The ${speciesName} was quiet or the recording picked up only background noise.`;
  }

  const prompt = `You are analyzing an audio transcript captured near a ${speciesName}. ` +
    `The transcript may include ambient sounds, pet vocalizations, or background noise. ` +
    `Transcript: "${transcript}" ` +
    `Describe what sounds the ${speciesName} was making and what behavioral state those sounds suggest. ` +
    `Be specific about vocalization type (meow, bark, purr, chirp, etc.) and pattern (short bursts, sustained, rhythmic, etc.). ` +
    `2-3 sentences. If the recording is mostly ambient noise with no clear pet sounds, say so.`;

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    max_tokens: 150,
  });

  return response.choices[0].message.content.trim();
}

// ─── Camera capture ───────────────────────────────────────────────────────────

/**
 * Capture a single frame using ffmpeg (cross-platform, no OpenCV needed).
 * Returns a Buffer of the JPEG image.
 */
function captureFrame() {
  const outPath = path.join(os.tmpdir(), `pettranslator-frame-${Date.now()}.jpg`);

  let inputArgs;
  if (process.platform === "darwin") {
    inputArgs = ["-f", "avfoundation", "-video_device_index", String(CAMERA_INDEX)];
  } else if (process.platform === "win32") {
    inputArgs = ["-f", "dshow", "-i", `video=Integrated Camera`];
  } else {
    inputArgs = ["-f", "v4l2", "-i", `/dev/video${CAMERA_INDEX}`];
  }

  return new Promise((resolve, reject) => {
    const args = [
      ...inputArgs,
      "-vframes", "1",
      "-vf",      "scale=1280:720",
      "-q:v",     "2",
      "-y",
      outPath,
    ];

    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    proc.on("close", (code) => {
      if (code !== 0 || !fs.existsSync(outPath)) {
        reject(new Error("Camera capture failed. Check PETTRANSLATOR_CAMERA_INDEX."));
      } else {
        const buf = fs.readFileSync(outPath);
        try { fs.unlinkSync(outPath); } catch (_) {}
        resolve(buf);
      }
    });
    proc.on("error", (err) => reject(new Error(`ffmpeg error: ${err.message}`)));
  });
}

/**
 * Analyze a pet photo for body language using GPT-4o vision.
 * Returns a structured description string.
 */
async function analyzeBodyLanguage(imageBuffer, speciesId, userPrompt) {
  const speciesMap = {
    cat:     "cat",
    dog:     "dog",
    rabbit:  "rabbit",
    bird:    "bird",
    hamster: "hamster",
    fish:    "fish",
    other:   "pet",
  };
  const speciesName = speciesMap[speciesId] || "pet";

  const base64Image = imageBuffer.toString("base64");

  const prompt = userPrompt ||
    `Analyze this ${speciesName}'s body language. Describe posture, ear position, tail position, ` +
    `facial expression, and any behavioral cues you can see. Be specific and factual. 2-4 sentences.`;

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: {
              url:    `data:image/jpeg;base64,${base64Image}`,
              detail: "low",
            },
          },
        ],
      },
    ],
    max_tokens: 200,
  });

  return response.choices[0].message.content.trim();
}

// ─── OpenClaw command handler ─────────────────────────────────────────────────

/**
 * Main entry point called by OpenClaw for each incoming command.
 * @param {string} command
 * @param {object} params
 * @returns {Promise<object>}
 */
async function handle(command, params) {

  if (command === "record-audio") {
    const speciesId    = params.species    || "other";
    const durationSec  = params.durationSec != null
      ? parseInt(params.durationSec, 10)
      : AUDIO_DURATION;

    let wavPath = null;
    try {
      wavPath = await recordAudio(durationSec);
      const transcript = await transcribeAudio(wavPath);
      const description = await describePetAudio(transcript, speciesId);
      return {
        status:      "ok",
        description,
        transcript,
      };
    } catch (err) {
      return {
        status:      "error",
        error:       err.message,
        description: `Audio capture failed: ${err.message}`,
      };
    } finally {
      if (wavPath) {
        try { fs.unlinkSync(wavPath); } catch (_) {}
      }
    }
  }

  if (command === "photo-analyze") {
    const speciesId  = params.species || "other";
    const userPrompt = params.prompt  || null;

    try {
      const imageBuffer = await captureFrame();
      const description = await analyzeBodyLanguage(imageBuffer, speciesId, userPrompt);
      return {
        status:      "ok",
        description,
      };
    } catch (err) {
      return {
        status:      "error",
        error:       err.message,
        description: `Photo analysis failed: ${err.message}`,
      };
    }
  }

  return { status: "error", error: `Unknown command: ${command}` };
}

module.exports = { handle };
```

---

## package.json

```json
{
  "name": "pet-translator-skill",
  "version": "1.0.0",
  "description": "OpenClaw skill for PetTranslator R1 Creation",
  "main": "index.js",
  "dependencies": {
    "openai": "^4.52.0"
  },
  "engines": {
    "node": ">=18"
  }
}
```

---

## Command Reference

### `record-audio`

Records audio from the local microphone for the specified duration, transcribes it with Whisper, then describes what the pet sounded like.

**Request params:**

| Field         | Type   | Default | Description |
|---|---|---|---|
| `species`     | string | `"other"` | Pet species ID: `cat`, `dog`, `rabbit`, `bird`, `hamster`, `fish`, `other` |
| `durationSec` | number | `10`    | How many seconds to record |

**Response:**

```json
{
  "status": "ok",
  "description": "Short, rapid meow bursts in quick succession — the classic demand meow pattern of a cat insisting it is mealtime.",
  "transcript": "meow meow meow meow"
}
```

**Error response:**

```json
{
  "status": "error",
  "error": "ffmpeg not found. Install ffmpeg and add to PATH.",
  "description": "Audio capture failed: ffmpeg not found."
}
```

---

### `photo-analyze`

Captures a single camera frame and analyzes the pet's body language using GPT-4o vision.

**Request params:**

| Field     | Type   | Default | Description |
|---|---|---|---|
| `species` | string | `"other"` | Pet species ID |
| `prompt`  | string | Auto-generated | Custom vision prompt (optional) |

**Response:**

```json
{
  "status": "ok",
  "description": "The cat is in a full loaf position with front paws tucked under the body, eyes half-closed in slow blinks, and ears relaxed and slightly to the sides. This is a deeply content and relaxed posture — the slow blink is a sign of trust and affection."
}
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "ffmpeg not found" | Install ffmpeg and ensure it is on your system PATH |
| "Camera capture failed" | Try changing `PETTRANSLATOR_CAMERA_INDEX` to 1 or 2 |
| Audio is only background noise | Improve mic placement; increase `PETTRANSLATOR_AUDIO_DURATION` |
| Whisper transcription is blank | Confirm microphone is not muted; test with `ffmpeg -f avfoundation -i :0 test.wav -t 3` |
| OpenAI API errors | Verify `OPENAI_API_KEY` is set and has billing credits |
| OpenClaw timeout on R1 | Analysis can take 15-30s; `ocReceive` uses 45s timeout — check OpenClaw logs |
| `record-audio` falls back to STT | This is intentional: if OpenClaw is unavailable, the R1 app switches to voice description mode automatically |

---

## Privacy Note

Audio recordings are processed locally via ffmpeg, then sent to OpenAI's Whisper API for transcription. Images captured for body language analysis are sent to OpenAI's GPT-4o vision API. No audio or images are stored by this skill after the response is returned to the R1.

---

## Species-Specific Notes

| Species | Sound cues to listen for | Body language cues to look for |
|---|---|---|
| Cat | Demand meow vs. trill vs. chirp vs. yowl vs. purr | Ear position, slow blink, tail tip flick, loaf vs. exposed belly |
| Dog | Bark pitch/pattern, whine, growl, howl | Tail height/speed, play bow, ear position, eye contact |
| Rabbit | Teeth grinding (content vs. distressed), thumping | Binky (mid-air twist = extreme happiness), flopped on side |
| Bird | Song complexity, alarm calls, contact calls | Feather puffing, head tilting, pupil dilation, one-leg stance |
| Hamster | Squeaking, teeth chattering | Cheek pouch fullness, freezing behavior, wheel activity |
| Fish | N/A — no vocalizations | Fin position, surface gulping, color changes, swimming pattern |
