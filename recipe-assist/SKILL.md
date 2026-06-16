---
name: recipe-assist
description: OpenClaw skill for RecipeAssist — provides camera-based ingredient checking via vision LLM.
version: 1.0.0
author: RecipeAssist
---

# recipe-assist OpenClaw Skill

RecipeAssist is fully usable without this skill: recipe generation, step-by-step guidance, voice questions, timers, and favorites all work through the R1's built-in LLM. This skill adds one optional feature: **camera-based ingredient checking** (the long-press scroll-up gesture on the step screen).

## What This Skill Does

When the user scrolls up on the step screen, RecipeAssist sends a command through the OpenClaw shared-storage bridge asking for a camera frame analysis. This skill:

1. Captures a still frame from your local machine's webcam (or a connected USB camera)
2. Sends the frame to a vision-capable LLM with the current recipe step as context
3. Returns a JSON result: `{ ok: boolean, ingredient: string, message: string }`
4. RecipeAssist displays and speaks the result on the camera screen

## Prerequisites

- OpenClaw installed and running on your local machine
- Node.js 18+ or Python 3.10+
- A webcam accessible to the host machine
- An API key for a vision-capable LLM (Claude claude-sonnet-4-6 or better recommended)

## Setup

### 1. Install the OpenClaw skill runner

Follow the main OpenClaw installation guide for your platform. The skill runner polls `openclaw:cmd` in R1 shared storage and dispatches to registered skill handlers.

### 2. Register this skill

Create a file at `~/.openclaw/skills/recipe-assist.js` (or `.py` for Python):

```js
// recipe-assist.js — OpenClaw skill handler
const Anthropic = require('@anthropic-ai/sdk');
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

module.exports = {
  name: 'recipe-assist',

  async handle(command, params) {
    if (command === 'camera-check') {
      return await cameraCheck(params);
    }
    return { error: `Unknown command: ${command}` };
  },
};

async function cameraCheck({ context, systemPrompt }) {
  // Capture a frame from the default webcam.
  // On macOS/Linux: uses ffmpeg. On Windows: uses ffmpeg or DirectShow.
  const tmpFile = path.join(os.tmpdir(), `ra-frame-${Date.now()}.jpg`);

  try {
    // Capture single frame — adjust device index if needed (0 = default camera)
    execSync(
      `ffmpeg -y -f avfoundation -i "0" -frames:v 1 "${tmpFile}" -loglevel quiet`,
      { timeout: 8000 }
    );
  } catch (_) {
    // Windows fallback
    try {
      execSync(
        `ffmpeg -y -f dshow -i video="Integrated Camera" -frames:v 1 "${tmpFile}" -loglevel quiet`,
        { timeout: 8000 }
      );
    } catch (err) {
      return { error: 'Camera capture failed. Ensure ffmpeg is installed and a webcam is available.' };
    }
  }

  const imageData = fs.readFileSync(tmpFile);
  fs.unlinkSync(tmpFile);
  const base64Image = imageData.toString('base64');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 256,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/jpeg', data: base64Image },
          },
          {
            type: 'text',
            text: context || 'Check this cooking ingredient.',
          },
        ],
      },
    ],
  });

  const result = response.content[0]?.text ?? '{"ok":true,"ingredient":"unknown","message":"Could not analyze image."}';
  return { result };
}
```

### 3. Install dependencies

```bash
npm install @anthropic-ai/sdk
```

### 4. Set your API key

```bash
export ANTHROPIC_API_KEY=sk-ant-...
```

Add this to your shell profile (`~/.zshrc`, `~/.bashrc`, or Windows environment variables) so it persists.

### 5. Install ffmpeg (for camera capture)

- **macOS:** `brew install ffmpeg`
- **Ubuntu/Debian:** `apt install ffmpeg`
- **Windows:** Download from https://ffmpeg.org/download.html and add to PATH

### 6. Start the OpenClaw skill runner

```bash
openclaw start
```

The runner will load `recipe-assist.js` automatically from `~/.openclaw/skills/`.

## Testing

With OpenClaw running, on the R1:

1. Open RecipeAssist and load any recipe
2. Start cooking (PTT on confirm screen)
3. On any step screen, scroll up
4. The camera screen will appear — point the R1 at an ingredient
5. Within a few seconds you should hear a confirmation or warning spoken aloud

## Camera Device Selection

If the default camera index (0) does not work:

- List available cameras: `ffmpeg -list_devices true -f avfoundation -i dummy` (macOS) or `ffmpeg -list_devices true -f dshow -i dummy` (Windows)
- Edit the `execSync` command in `recipe-assist.js` to use the correct device name or index

## Privacy Note

Camera frames are processed locally (captured by your machine) and sent to the Anthropic API for analysis. Frames are not stored after the API call completes. The temporary JPEG file is deleted immediately after the API request. No image data is stored on the R1 device.

## Commands Reference

| Command | Params | Returns |
|---|---|---|
| `camera-check` | `{ context: string, systemPrompt: string }` | `{ result: string }` (JSON string with `ok`, `ingredient`, `message`) |

All other RecipeAssist features (recipe generation, voice questions, timers, substitutions, measurement conversions, step-by-step navigation) work without this skill using the R1's built-in LLM.
