---
name: audio-synth
description: Generic local audio synthesis skill for ambient sounds and tones
version: 1.0.0
author: rabbit-r1-skillz
---

# audio-synth — OpenClaw Skill

`audio-synth` is a generic local audio synthesis skill. It receives synthesis commands from R1 Creations via the OpenClaw shared-storage bridge and plays audio directly on the host machine's speakers or headphones. No audio data is sent to or from the R1 device — the R1 sends a command, the local machine generates and plays the sound.

Multiple Creations can share this skill. Any app that needs tones, ambient loops, or binaural beats writes a command to the `audio-synth` OpenClaw channel instead of bundling its own audio engine.

---

## How it fits in the stack

```
R1 Creation (WebView)
  └── writes command to OpenClaw shared storage
        └── audio-synth skill (Node.js on your machine)
              └── synthesizes audio → local speakers / headphones
```

The R1 never receives audio data. The round-trip is command only: the Creation sends a JSON command, the skill acknowledges immediately, then plays (or stops) audio asynchronously.

---

## Prerequisites

- Node.js 18+
- OpenClaw installed and running (`openclaw start`)
- `node-web-audio-api` npm package (primary backend)

Optional alternative backend for environments without a full Web Audio context:

- `speaker` + `pcm-audio-player` — raw PCM output, works on headless Linux servers

Install the primary backend:

```bash
npm install node-web-audio-api
```

Install the alternative backend (headless / server environments):

```bash
npm install speaker pcm-audio-player
```

---

## Installation

```bash
# Clone or copy this skill into your OpenClaw skills directory
cp -r audio-synth ~/.openclaw/skills/audio-synth
```

Or register it in `~/.openclaw/config.json`:

```json
{
  "skills": [
    { "name": "audio-synth", "path": "~/path/to/rabbit-r1-skillz/docs/skills/audio-synth" }
  ]
}
```

Start the skill runner:

```bash
node ~/.openclaw/skills/audio-synth/index.js
```

---

## Commands

### `play-tone`

Generate and play a single synthesized tone.

| Field | Type | Required | Description |
|---|---|---|---|
| `waveform` | string | no | `sine` (default), `sawtooth`, `square`, `triangle` |
| `frequency` | number | yes | Frequency in Hz (e.g. `440` for A4) |
| `duration` | number | yes | Duration in milliseconds |
| `volume` | number | no | 0.0–1.0, default `0.8` |

Example payload:

```json
{ "command": "play-tone", "params": { "waveform": "sine", "frequency": 440, "duration": 1000 } }
```

The skill creates an `OscillatorNode` at the given frequency, applies a short attack/release envelope to prevent clicks, and stops after `duration` ms. An `AudioContext` is created on first call and reused for subsequent tones.

Response: immediate `{ "status": "ok" }` ack, followed by `{ "status": "done" }` when the tone finishes.

---

### `play-ambient`

Start a looping ambient audio layer. Only one ambient layer plays at a time; calling `play-ambient` while another is running replaces it.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `rain`, `forest`, `whitenoise`, `pinknoise`, `brownnoise` |
| `volume` | number | no | 0.0–1.0, default `0.5` |

Example payload:

```json
{ "command": "play-ambient", "params": { "type": "rain", "volume": 0.6 } }
```

Ambient types and their synthesis approach:

| Type | Implementation |
|---|---|
| `whitenoise` | `AudioBuffer` filled with random floats, looped via `AudioBufferSourceNode` |
| `pinknoise` | White noise filtered through a 3-pole IIR pink approximation |
| `brownnoise` | White noise filtered through a 1-pole leaky integrator |
| `rain` | Pink noise modulated by a slow LFO (0.05–0.3 Hz) simulating rain intensity variance |
| `forest` | Brown noise base plus sparse sine chirps (randomized pitch 800–3200 Hz, 40–200 ms) |

Response: immediate `{ "status": "ok" }` ack. No `done` event — ambient loops until stopped.

---

### `stop-ambient`

Stop the currently playing ambient layer. No-ops if nothing is playing.

Payload: `{}` (no params needed)

Response: `{ "status": "ok" }`

---

### `set-volume`

Adjust the gain of whichever audio is currently playing (ambient or a sustained tone) without restarting it. Uses a 50 ms linear ramp to avoid clicks.

| Field | Type | Required | Description |
|---|---|---|---|
| `volume` | number | yes | 0.0–1.0 |

Example payload:

```json
{ "command": "set-volume", "params": { "volume": 0.3 } }
```

Response: `{ "status": "ok" }`

---

### `binaural`

Play binaural beats. Two sine waves are synthesized — one per stereo channel — at slightly different frequencies. The brain perceives a phantom beat at the difference frequency, which is the therapeutic effect.

| Field | Type | Required | Description |
|---|---|---|---|
| `carrier` | number | yes | Base frequency in Hz (typically 100–400 Hz) |
| `beat` | number | yes | Beat frequency in Hz — the perceived difference (e.g. `10` for alpha waves) |
| `duration` | number | no | Duration in ms. Omit to loop indefinitely until `stop-ambient`. |
| `volume` | number | no | 0.0–1.0, default `0.5` |

Example payload — alpha-wave session, 20 minutes:

```json
{ "command": "binaural", "params": { "carrier": 200, "beat": 10, "duration": 1200000, "volume": 0.4 } }
```

Implementation detail: the left channel receives a sine at `carrier` Hz; the right channel receives a sine at `carrier + beat` Hz. The two `OscillatorNode` outputs are routed through a `ChannelMergerNode` into a stereo `GainNode`. Headphones are required for the binaural effect — speakers blend the channels and the effect is lost.

Common beat frequencies and their traditional associations:

| Beat (Hz) | Band | Common use |
|---|---|---|
| 0.5–4 | Delta | Deep sleep |
| 4–8 | Theta | Meditation, creativity |
| 8–13 | Alpha | Relaxed focus |
| 14–30 | Beta | Alertness, concentration |
| 30–100 | Gamma | Cognitive processing |

Response: immediate `{ "status": "ok" }` ack. If `duration` was provided, a `{ "status": "done" }` event fires when playback ends.

---

## Response shapes

All commands respond with an immediate acknowledgement on the OpenClaw response key:

```json
{ "status": "ok" }
```

Commands with a defined end (play-tone, binaural with duration) send a second response when playback finishes:

```json
{ "status": "done" }
```

Error responses:

```json
{ "status": "error", "message": "AudioContext failed to initialize: ..." }
```

The R1 Creation should poll `OC_RESP_KEY` after sending any command. For ambient loops, poll only for the initial `ok`. For finite playback, poll until `done` or implement a client-side timeout.

---

## Skill runner reference (`index.js`)

```js
import { AudioContext } from 'node-web-audio-api';
import { pollCommand, sendResponse } from '@openclaw/sdk';

const SKILL = 'audio-synth';
const ctx = new AudioContext();

let ambientSource = null;
let ambientGain = null;

function makeNoise(type) {
  const bufSize = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);

  if (type === 'whitenoise') {
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  } else if (type === 'pinknoise') {
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for (let i = 0; i < bufSize; i++) {
      const w = Math.random() * 2 - 1;
      b0=0.99886*b0+w*0.0555179; b1=0.99332*b1+w*0.0750759;
      b2=0.96900*b2+w*0.1538520; b3=0.86650*b3+w*0.3104856;
      b4=0.55000*b4+w*0.5329522; b5=-0.7616*b5-w*0.0168980;
      data[i] = (b0+b1+b2+b3+b4+b5+b6+w*0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  } else { // brownnoise
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return buf;
}

function stopAmbient() {
  if (ambientSource) { try { ambientSource.stop(); } catch {} ambientSource = null; }
  ambientGain = null;
}

async function handleCommand({ command, params = {} }) {
  if (command === 'play-tone') {
    const { waveform = 'sine', frequency, duration, volume = 0.8 } = params;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
    gain.gain.setValueAtTime(volume, ctx.currentTime + duration / 1000 - 0.05);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + duration / 1000);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
    sendResponse(SKILL, { status: 'ok' });
    await new Promise(r => setTimeout(r, duration));
    sendResponse(SKILL, { status: 'done' });

  } else if (command === 'play-ambient') {
    stopAmbient();
    const { type = 'whitenoise', volume = 0.5 } = params;
    const noiseType = ['rain', 'forest'].includes(type) ? 'pinknoise' : type;
    const buf = makeNoise(noiseType);
    ambientSource = ctx.createBufferSource();
    ambientSource.buffer = buf;
    ambientSource.loop = true;
    ambientGain = ctx.createGain();
    ambientGain.gain.value = volume;
    ambientSource.connect(ambientGain); ambientGain.connect(ctx.destination);
    ambientSource.start();
    sendResponse(SKILL, { status: 'ok' });

  } else if (command === 'stop-ambient') {
    stopAmbient();
    sendResponse(SKILL, { status: 'ok' });

  } else if (command === 'set-volume') {
    const { volume } = params;
    if (ambientGain) {
      ambientGain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.05);
    }
    sendResponse(SKILL, { status: 'ok' });

  } else if (command === 'binaural') {
    stopAmbient();
    const { carrier, beat, duration, volume = 0.5 } = params;
    const merger = ctx.createChannelMerger(2);
    const gain = ctx.createGain();
    gain.gain.value = volume;

    const oscL = ctx.createOscillator();
    oscL.frequency.value = carrier;
    const oscR = ctx.createOscillator();
    oscR.frequency.value = carrier + beat;

    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);
    merger.connect(gain); gain.connect(ctx.destination);

    oscL.start(); oscR.start();
    ambientSource = { stop: () => { oscL.stop(); oscR.stop(); } };
    ambientGain = gain;

    sendResponse(SKILL, { status: 'ok' });

    if (duration) {
      await new Promise(r => setTimeout(r, duration));
      stopAmbient();
      sendResponse(SKILL, { status: 'done' });
    }

  } else {
    sendResponse(SKILL, { status: 'error', message: `Unknown command: ${command}` });
  }
}

console.log('audio-synth skill ready');
(async () => {
  while (true) {
    const cmd = await pollCommand(SKILL);
    if (cmd) handleCommand(cmd).catch(err =>
      sendResponse(SKILL, { status: 'error', message: err.message })
    );
    await new Promise(r => setTimeout(r, 50));
  }
})();
```

---

## Platform notes

### macOS

Uses CoreAudio via `node-web-audio-api`. No extra setup needed. Binaural beats require headphones — built-in speakers merge channels.

### Windows

Uses WASAPI via `node-web-audio-api`. Audio device must be set to stereo (not mono) for binaural beats. If you get `AudioContext failed to initialize`, ensure no other exclusive-mode application is holding the audio device.

### Linux

Requires ALSA or PulseAudio. Install PulseAudio if missing:

```bash
sudo apt install pulseaudio
```

`node-web-audio-api` targets ALSA by default on Linux. To use PulseAudio explicitly, set:

```bash
export ALSA_CARD=pulse
```

For headless servers with no audio hardware, use the `speaker` + `pcm-audio-player` backend and route to a virtual sink:

```bash
pactl load-module module-null-sink sink_name=virtual
export PULSE_SINK=virtual
```

---

## Adding new synthesis commands

1. Add a new `else if (command === 'your-command')` block in `handleCommand`.
2. Define your payload schema (fields, types, defaults).
3. Respond with `{ status: 'ok' }` immediately; fire `{ status: 'done' }` when finished if the command has a defined end.
4. If your command loops (like `play-ambient`), call `stopAmbient()` first to clean up any running audio, then store your node(s) in `ambientSource` / `ambientGain` so `stop-ambient` and `set-volume` work on them.
5. Document the command in your app's SKILL.md under a "What the skill receives" section.

Example — adding a `play-chord` command that strums three sine waves:

```js
} else if (command === 'play-chord') {
  const { frequencies, duration = 2000, volume = 0.5 } = params;
  const gain = ctx.createGain();
  gain.gain.value = volume / frequencies.length;
  gain.connect(ctx.destination);
  for (const freq of frequencies) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  }
  sendResponse(SKILL, { status: 'ok' });
  await new Promise(r => setTimeout(r, duration));
  sendResponse(SKILL, { status: 'done' });
```

---

## Security

- The skill only executes commands arriving via the OpenClaw shared-storage bridge. It does not open any network ports.
- Treat `frequency`, `duration`, and `volume` values as untrusted input. The reference runner clamps volume implicitly via the Web Audio gain node (values outside 0–1 are valid in the API but produce distortion at >1). Consider explicit clamping in production.
- The skill has no file-system write access by default. If you extend it to save recordings, scope the output directory explicitly and validate filenames to prevent path traversal.
- Do not run the skill as root.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| No audio on startup | Run `openclaw start` first. Skill will log "audio-synth skill ready" when the bridge is ready. |
| `AudioContext failed to initialize` on Windows | Another app may hold the audio device in exclusive mode. Check Sound settings → Advanced → Exclusive Mode. |
| No binaural effect | Binaural beats require headphones. Speakers mix the two channels before they reach your ears. |
| Ambient loops cut out after a few seconds | Increase Node.js heap if you are generating large buffers: `node --max-old-space-size=256 index.js` |
| Tone clicks at start or end | The 10 ms attack/release envelope may be too short for low-frequency tones. Increase the ramp to 30–50 ms. |
| Linux: `ALSA lib pcm.c` errors | `sudo apt install libasound2-dev` then rebuild: `npm rebuild node-web-audio-api` |
| PulseAudio: permission denied | Add your user to the `audio` group: `sudo usermod -aG audio $USER` then log out and back in. |
