---
name: sound-scape
description: Receives real-time motion parameters from the SoundScape R1 Creation and drives generative music synthesis on your local machine via MIDI, SuperCollider, or Ableton Link.
version: 1.0.0
author: rabbit-r1-skillz
---

# SoundScape — OpenClaw Skill

This skill acts as the local machine bridge for the SoundScape R1 Creation. The R1 streams accelerometer-derived music parameters over the OpenClaw protocol; this skill translates them into real audio using your preferred synthesis backend.

---

## What the skill receives

SoundScape sends the following commands over the `sound-scape` skill channel:

| Command | Payload | Description |
|---|---|---|
| `start` | `{ style, base, params }` | Begin music generation with given style and params |
| `update-params` | `{ pitch, density, reverb, volume, style, base, frozen }` | Live parameter update (~12 Hz) |
| `change-style` | `{ style, base }` | Switch style without restarting audio |
| `stop` | `{}` | Pause / silence output |
| `freeze` | `{ frozen, params? }` | Lock or unlock parameter updates |
| `record-start` | `{ style, params }` | Begin 30-second WAV capture |
| `record-finish` | `{ ts, style, durationSec }` | Finalize and save WAV file |
| `record-cancel` | `{}` | Discard in-progress recording |

### Parameter schema

```json
{
  "pitch":   60,     // MIDI note number 24–96 (maps to X-axis tilt)
  "density": 0.5,    // 0.0 = sparse, 1.0 = dense (Y-axis tilt)
  "reverb":  0.4,    // 0.0 = dry, 1.0 = deep reverb (Z-axis / face-up)
  "volume":  0.6,    // 0.0–1.0 envelope (movement magnitude)
  "style":   "Ambient",
  "base": {
    "tempo":    60,
    "rootNote": 60,
    "scale":    "pentatonic",
    "pad":      true
  },
  "frozen": false
}
```

---

## Setup options (pick one)

### Option A — MIDI output (recommended for any DAW)

Requirements:
- Python 3.9+
- `pip install mido python-rtmidi`
- A virtual MIDI port visible to your DAW (e.g., IAC Driver on macOS, loopMIDI on Windows)
- Any synthesizer or DAW listening on that port (Ableton, Logic, GarageBand, etc.)

How the skill maps parameters:
- `pitch` → MIDI note (note-on with velocity derived from `volume`)
- `density` → note trigger frequency (sparse = every 2+ beats, dense = 16th-note triplets)
- `reverb` → MIDI CC 91 (standard reverb depth)
- `volume` → MIDI CC 7 (channel volume) + velocity
- `style` → selects the MIDI channel (1–6 mapped to Ambient through Glitch)

Skill runner (`skill-runner.py`):

```python
import json, time, mido
from openclaw import poll_command, send_response   # your OpenClaw SDK

PORT_NAME = "IAC Driver Bus 1"   # change to your virtual MIDI port name
STYLE_CHANNELS = {
    "Ambient": 1, "Electronic Pulse": 2, "Orchestral Swell": 3,
    "Jazz Improvisation": 4, "Drone": 5, "Glitch": 6,
}

outport      = mido.open_output(PORT_NAME)
recording    = None
last_note    = None
frozen       = False

def note_on(ch, note, vel):
    outport.send(mido.Message('note_on',  channel=ch-1, note=note, velocity=vel))

def note_off(ch, note):
    outport.send(mido.Message('note_off', channel=ch-1, note=note, velocity=0))

def send_cc(ch, cc, val):
    outport.send(mido.Message('control_change', channel=ch-1, control=cc, value=val))

while True:
    cmd = poll_command('sound-scape')
    if not cmd:
        time.sleep(0.05)
        continue

    c, p = cmd['command'], cmd.get('params', {})
    ch   = STYLE_CHANNELS.get(p.get('style', 'Ambient'), 1)

    if c == 'start':
        pass   # DAW starts responding on first note-on

    elif c == 'update-params' and not frozen:
        pitch   = int(p.get('pitch',   60))
        density = float(p.get('density', 0.5))
        reverb  = float(p.get('reverb',  0.3))
        volume  = float(p.get('volume',  0.5))

        vel = max(1, min(127, int(volume * 127)))
        send_cc(ch, 7,  max(0, min(127, int(volume * 127))))
        send_cc(ch, 91, max(0, min(127, int(reverb * 127))))

        if last_note is not None and last_note != pitch:
            note_off(ch, last_note)
        note_on(ch, pitch, vel)
        last_note = pitch

    elif c == 'stop':
        if last_note is not None:
            note_off(ch, last_note)
            last_note = None

    elif c == 'freeze':
        frozen = bool(p.get('frozen', False))

    elif c == 'record-start':
        import wave, threading
        # Capture system audio using soundcard library
        try:
            import soundcard as sc
            mic = sc.default_microphone()
            recording = {'active': True, 'frames': [], 'mic': mic}

            def capture():
                with mic.recorder(samplerate=44100, channels=2) as rec:
                    while recording and recording.get('active'):
                        data = rec.record(numframes=1024)
                        recording['frames'].append(data)
            threading.Thread(target=capture, daemon=True).start()
        except ImportError:
            pass   # soundcard not installed; log-only mode

    elif c == 'record-finish':
        if recording:
            recording['active'] = False
            ts     = p.get('ts', 'unknown').replace(':', '-')
            style  = p.get('style', 'unknown').replace(' ', '_')
            fname  = f"soundscape_{style}_{ts[:19]}.wav"
            frames = recording.get('frames', [])
            if frames:
                import numpy as np
                import soundfile as sf
                audio = np.concatenate(frames, axis=0)
                sf.write(fname, audio, 44100)
            recording = None
            send_response('sound-scape', {'status': 'done', 'file': fname})

    elif c == 'record-cancel':
        if recording:
            recording['active'] = False
            recording = None

    send_response('sound-scape', {'status': 'done'})
```

---

### Option B — SuperCollider (OSC)

Requirements:
- SuperCollider 3.12+ running with `ServerOptions` default
- `pip install python-osc`

The skill sends OSC messages to `127.0.0.1:57120` (default SC language port):

```
/soundscape/params  pitch density reverb volume
/soundscape/style   styleName
/soundscape/play
/soundscape/stop
```

A matching SynthDef in SuperCollider:

```supercollider
SynthDef(\soundscape, {|pitch=60, density=0.3, reverb=0.3, vol=0.5|
  var freq    = pitch.midicps;
  var trig    = Dust.kr(density * 8 + 0.5);
  var env     = EnvGen.kr(Env.perc(0.02, 0.8 + reverb * 2), trig);
  var sig     = SinOsc.ar(freq, 0, env * vol);
  var wet     = FreeVerb.ar(sig, reverb, 0.8, 0.5);
  Out.ar(0, wet.dup);
}).add;

OSCdef(\update, {|msg|
  Synth(\soundscape, [\pitch, msg[1], \density, msg[2], \reverb, msg[3], \vol, msg[4]]);
}, '/soundscape/params');
```

---

### Option C — Ableton Link (tempo sync only)

For Ableton Live users who want rhythm density to control Live's session:

Requirements:
- `pip install abletonlink` (or `aiolink`)
- Ableton Live with Link enabled

The skill joins the Link session and adjusts the tempo based on `density`:
- density 0.0 → 60 BPM (sparse, half-time feel)
- density 0.5 → base tempo from style
- density 1.0 → base tempo × 1.5 (driving)

Combine with Option A for full parameter control (MIDI) + rhythmic sync (Link).

---

## audio-synth integration

When the user requests a custom style via long-press in the style selector, the R1 Creation sends a command to the `audio-synth` skill channel (not `sound-scape`). The audio-synth skill generates a JSON description of a new music style which the Creation parses and displays.

The `audio-synth` channel is handled by a local fractal/audio rendering process on your machine — any software that can receive an OpenClaw command with a `generate` action and return a JSON music-style description will work. Install any fractal rendering or generative music software that exposes an OpenClaw-compatible interface and configure it to listen on the `audio-synth` channel. The `sound-scape` skill receives the synthesized parameters once the user confirms and activates the custom style.

---

## Recorded clips

WAV files are saved in the directory where the skill runner executes, named:

```
soundscape_<Style>_<ISO8601-timestamp>.wav
```

Example: `soundscape_Ambient_2026-06-14T14-32-07.wav`

Clip metadata (style, duration, timestamp) is also stored in R1 local storage under `ss:clip-history` for reference within the app.

---

## Troubleshooting

**No sound / MIDI not received**
- Verify your virtual MIDI port name matches `PORT_NAME` in the runner script.
- Check that the DAW channel is armed and the instrument responds to the correct MIDI channel.

**Parameters lag or stutter**
- The R1 sends updates at ~12 Hz over OpenClaw. If your polling loop is slower than 50ms, increase CPU priority for the runner process.

**Recording produces silence**
- Install `soundcard` and `soundfile`: `pip install soundcard soundfile`.
- On Windows, ensure the loopback capture device is enabled in Sound settings.

**Custom style generation times out**
- Verify the `audio-synth` skill is running and your local rendering software is reachable on the OpenClaw channel.
- The Creation waits up to 45 seconds for a response.
