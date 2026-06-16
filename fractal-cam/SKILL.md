---
name: fractal-cam
description: >
  Local OpenClaw skill that bridges FractalCam on the R1 to a fractal rendering
  engine (Chaotica or JWildfire) and to a local renderer for quick-mode previews.
  Receives render jobs via shared storage, queues them, invokes the configured engine,
  and writes results back so the R1 can announce completion and render time.
version: 1.0.0
author: rabbit-r1-skillz
---

# FractalCam — OpenClaw Skill

FractalCam sends palette data and a complexity value from the R1 to your local
machine. This skill receives those jobs, passes them to a fractal rendering
engine, and writes the result back to shared storage so the R1 can announce
the outcome.

Two OpenClaw commands are used:

| Command sent by R1 | Handled by |
|---|---|
| `fractal-render / queue` | This skill → Chaotica or JWildfire |
| `local-renderer / fractal` | local-renderer skill (separate, for quick-mode previews) |

---

## Prerequisites

### 1. Node.js (v18+)

```bash
node --version   # must be >= 18
```

### 2. OpenClaw daemon

Install and start the OpenClaw bridge on your local machine. OpenClaw polls
the R1 shared storage key `openclaw:cmd` and dispatches to registered skills.

```bash
npm install -g openclaw
openclaw start
```

### 3. Fractal rendering engine — choose one

#### Option A: Chaotica (recommended, free tier available)

1. Download from https://chaoticafractals.com/
2. Install and launch at least once so license is accepted.
3. Note the path to the Chaotica executable:
   - macOS: `/Applications/Chaotica.app/Contents/MacOS/Chaotica`
   - Windows: `C:\Program Files\Chaotica\Chaotica.exe`
   - Linux: `/usr/local/bin/chaotica`

Chaotica accepts an XML flame file on the command line and renders to PNG:

```bash
chaotica --render flame.xml --output fractal.png --width 1920 --height 1080
```

#### Option B: JWildfire (free, Java-based)

1. Download from https://jwildfire.overwhale.com/
2. Requires Java 11+.
3. JWildfire exposes a headless render mode:

```bash
java -jar JWildfire.jar --render script.jwf --output fractal.png
```

### 4. local-renderer (for quick-mode)

Quick mode (double-tap PTT) sends a `fractal` command to the `local-renderer`
skill. You need any software capable of receiving that OpenClaw command and
returning a rendered fractal image as a data URL. This can be any local fractal
rendering process registered as a separate OpenClaw skill under the name
`local-renderer`. Register it the same way as this skill, with `"commands": ["fractal"]`
in its `skill.json`.

---

## Skill installation

```bash
# Clone or copy the skill into your OpenClaw skills directory
cp -r fractal-cam ~/.openclaw/skills/fractal-cam

# Install dependencies
cd ~/.openclaw/skills/fractal-cam
npm install

# Register the skill
openclaw skill register ./skill.json
```

`skill.json`:

```json
{
  "name": "fractal-render",
  "version": "1.0.0",
  "entry": "index.js",
  "commands": ["queue"]
}
```

---

## Configuration

Create `~/.openclaw/skills/fractal-cam/config.json`:

```json
{
  "engine": "chaotica",
  "enginePath": "/Applications/Chaotica.app/Contents/MacOS/Chaotica",
  "outputDir": "~/fractals",
  "defaultWidth": 1920,
  "defaultHeight": 1080,
  "maxQueueDepth": 10,
  "notifyOnComplete": true
}
```

Supported values for `engine`: `"chaotica"` or `"jwildfire"`.

---

## How the skill works

1. FractalCam sends `{ skill: "fractal-render", command: "queue", params: { jobId, palette, complexity, engine, outputPath } }` to `openclaw:cmd` in shared storage.
2. OpenClaw dispatches to this skill's `queue` handler.
3. The skill converts the palette + complexity into a flame XML (Chaotica) or JWF script (JWildfire) using procedural generation:
   - Complexity 1–3 → 3–4 transforms, simple variations (linear, sinusoidal)
   - Complexity 4–6 → 4–5 transforms, mixed variations (spherical, swirl)
   - Complexity 7–10 → 5–6 transforms, chaotic variations (disc, horseshoe, blade)
4. The engine renders the flame to PNG at the configured output directory.
5. The skill writes `{ status: "done", ts: Date.now(), data: { outputPath, renderTimeMs } }` to `openclaw:resp` in shared storage.
6. FractalCam polls `openclaw:resp` and announces the result via TTS.

---

## Flame XML generation from palette

The skill generates valid Chaotica XML from the palette:

```js
// Each palette color maps to one affine transform
// Complexity determines the number of transforms and variation weights
function paletteToFlameXml(palette, complexity, jobId) { ... }
```

The full implementation is in `index.js`. Colors from the R1 palette are used
as the gradient stops in the Chaotica flame, so the rendered fractal takes on
the exact hues extracted from your camera.

---

## Output

Rendered fractals are saved to `~/fractals/` (configurable) as PNG files:

```
~/fractals/fractal_f001_k2x8ab.png
~/fractals/fractal_f002_k3z9cd.png
```

The R1 announces the filename and render time after each job completes.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| R1 says "OpenClaw error" | Confirm `openclaw start` is running on your machine |
| R1 says "Render timed out" | Check the engine path in config.json; increase timeout in FractalCam |
| Blank PNG output | Ensure the engine license is accepted (launch the GUI once manually) |
| Quick-mode fractal unavailable | local-renderer skill must be separately registered and running |
| Colors look wrong | The R1 camera may return sRGB — engine rendering is linear light; minor perceptual shift is expected |

---

## Security

This skill:
- Reads job parameters from local shared storage only — no inbound network
- Writes output PNG files to a local directory you configure
- Does not transmit palette data or images off your local machine
- Does not accept arbitrary code execution — parameters are palette hex values and a complexity integer
- The flame XML / JWF script is generated locally; the engine never receives raw user input
