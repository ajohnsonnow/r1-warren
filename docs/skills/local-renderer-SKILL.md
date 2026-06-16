---
name: local-renderer
description: Generic local compute skill for visual rendering (fractals, noise fields, particle systems)
version: 1.0.0
author: rabbit-r1-skillz
---

# local-renderer — OpenClaw Skill

`local-renderer` is a generic visual rendering skill for the OpenClaw bridge. Any R1 Creation
that needs CPU- or GPU-accelerated image generation sends a command to this skill via
OpenClaw shared storage and receives a rendered image back as a data URL or local file path.

This skill is not tied to any single app. Multiple Creations use it:

| Creation | Command used |
|---|---|
| fractal-cam (quick mode) | `fractal` |
| fractal-dj (parallel renderer) | `fractal` |
| Any future app needing noise maps | `noise-field` |
| Any future app needing particle art | `particle` |

You install this skill once on your local machine and all Creations that declare a dependency
on `local-renderer` will share it automatically.

---

## How it fits into the OpenClaw flow

```
R1 Creation
  │
  │  writes { skill: "local-renderer", command: "fractal", params: {...} }
  ▼
openclaw:cmd  (creationStorage.plain key on R1)
  │
  │  OpenClaw daemon polls this key
  ▼
local-renderer skill (this file) — runs on your local machine
  │
  │  renders image with node-canvas (CPU) or WASM module (optional GPU)
  │
  │  writes { status: "done", ts, data: { result, format, width, height } }
  ▼
openclaw:resp  (creationStorage.plain key on R1)
  │
  ▼
R1 Creation reads the response and displays or announces the result
```

The R1 WebView cannot run WebGL and has no access to a GPU. The local-renderer skill
offloads that work to your machine and sends the result back as a data URL the WebView
can render directly via an `<img>` tag or `drawImage`.

---

## Prerequisites

### 1. Node.js 18+

```bash
node --version   # must be >= 18.0.0
```

### 2. OpenClaw daemon

```bash
npm install -g openclaw
openclaw start
```

OpenClaw must be running before the R1 Creation opens. It polls `openclaw:cmd` in R1
shared storage and dispatches to registered skills.

### 3. node-canvas

[node-canvas](https://github.com/Automattic/node-canvas) provides the Canvas 2D API in
Node.js. It links against Cairo and requires system libraries.

**macOS:**
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
npm install canvas
```

**Ubuntu / Debian:**
```bash
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev \
  libjpeg-dev libgif-dev librsvg2-dev
npm install canvas
```

**Windows:**
```bash
# Install GTK2 via the Windows GTK2 installer linked in the node-canvas README,
# then:
npm install canvas
```

Verify:
```bash
node -e "const { createCanvas } = require('canvas'); console.log('canvas ok');"
```

### 4. (Optional) WASM GPU module

For GPU-accelerated noise or particle rendering, drop a WASM module into the skill
directory. See [Extending the skill](#extending-the-skill) for the interface contract.

---

## Installation

```bash
# Copy the skill into your OpenClaw skills directory
cp -r local-renderer ~/.openclaw/skills/local-renderer

# Install dependencies
cd ~/.openclaw/skills/local-renderer
npm install

# Register the skill
openclaw skill register ./skill.json
```

---

## skill.json

```json
{
  "name": "local-renderer",
  "version": "1.0.0",
  "entry": "index.js",
  "commands": [
    "fractal",
    "noise-field",
    "particle"
  ]
}
```

Add your own command names to the `commands` array as you extend the skill.

---

## Response shape

Every command handler must write a response to `openclaw:resp` with this shape:

```json
{
  "status": "done",
  "ts": 1749868800000,
  "data": {
    "result": "data:image/png;base64,iVBORw0KGgo...",
    "format": "png",
    "width": 512,
    "height": 512
  }
}
```

On error:

```json
{
  "status": "error",
  "ts": 1749868800000,
  "error": "Human-readable description of what went wrong"
}
```

| Field | Type | Description |
|---|---|---|
| `status` | `"done"` \| `"error"` | Terminal state of the job |
| `ts` | `number` | `Date.now()` at response write time |
| `data.result` | `string` | Data URL (`data:image/png;base64,...`) or absolute local file path |
| `data.format` | `"png"` \| `"jpeg"` \| `"svg"` | Image format of the result |
| `data.width` | `number` | Rendered width in pixels |
| `data.height` | `number` | Rendered height in pixels |

The R1 Creation reads `data.result`. If it is a data URL the WebView can display it
directly. If it is a file path the Creation announces the location via TTS.

---

## Entry point — index.js

```js
const { createCanvas } = require('canvas');
const path = require('path');

// Command handlers — add new entries here
const HANDLERS = {
  fractal: handleFractal,
  'noise-field': handleNoiseField,
  particle: handleParticle,
};

// OpenClaw calls this function for every dispatched command
module.exports = async function dispatch(command, params) {
  const handler = HANDLERS[command];
  if (!handler) {
    return { status: 'error', ts: Date.now(), error: `Unknown command: ${command}` };
  }
  try {
    const data = await handler(params);
    return { status: 'done', ts: Date.now(), data };
  } catch (err) {
    return { status: 'error', ts: Date.now(), error: err.message };
  }
};
```

---

## Command: `fractal`

Render a fractal flame using a palette and complexity level. Used by fractal-cam
quick mode and fractal-dj.

### Params sent by R1

```json
{
  "jobId": "f001",
  "palette": ["#ff6b35", "#f7c59f", "#efefd0", "#004e89", "#1a936f"],
  "complexity": 5,
  "width": 512,
  "height": 512
}
```

| Param | Type | Description |
|---|---|---|
| `jobId` | `string` | Unique identifier for this render job |
| `palette` | `string[]` | Array of hex color strings (3–8 colors) |
| `complexity` | `1–10` | Controls transform count and variation density |
| `width` | `number` | Output width in pixels (default 512) |
| `height` | `number` | Output height in pixels (default 512) |

### Handler implementation

```js
async function handleFractal({ jobId, palette, complexity = 5, width = 512, height = 512 }) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Black background
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);

  // Build color stops from palette
  const stops = palette.map((hex, i) => ({ hex, t: i / (palette.length - 1) }));

  // Derive transform count and iteration depth from complexity
  const transformCount = 3 + Math.floor(complexity / 2);  // 3–8
  const iterations = complexity * 200_000;                  // 200K–2M

  // Affine coefficients seeded from jobId so same job = same fractal
  const seed = jobIdToSeed(jobId);
  const transforms = buildTransforms(transformCount, seed);

  // Chaos game
  let x = 0, y = 0;
  const cx = width / 2, cy = height / 2, scale = Math.min(width, height) * 0.4;
  const imageData = ctx.getImageData(0, 0, width, height);
  const buf = imageData.data;

  for (let i = 0; i < iterations; i++) {
    const tf = transforms[i % transforms.length];
    const nx = tf.a * x + tf.b * y + tf.e;
    const ny = tf.c * x + tf.d * y + tf.f;
    x = nx; y = ny;
    if (i < 20) continue; // skip burn-in

    const px = Math.round(cx + x * scale);
    const py = Math.round(cy + y * scale);
    if (px < 0 || px >= width || py < 0 || py >= height) continue;

    const t = (i / iterations);
    const color = interpolateColor(stops, t);
    const idx = (py * width + px) * 4;
    buf[idx]     = Math.min(255, buf[idx]     + color.r);
    buf[idx + 1] = Math.min(255, buf[idx + 1] + color.g);
    buf[idx + 2] = Math.min(255, buf[idx + 2] + color.b);
    buf[idx + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  const result = canvas.toDataURL('image/png');
  return { result, format: 'png', width, height };
}

function jobIdToSeed(id) {
  let h = 0;
  for (const c of id) h = (Math.imul(31, h) + c.charCodeAt(0)) >>> 0;
  return h;
}

function buildTransforms(count, seed) {
  const rng = lcg(seed);
  return Array.from({ length: count }, () => ({
    a: rng() * 2 - 1, b: rng() * 2 - 1,
    c: rng() * 2 - 1, d: rng() * 2 - 1,
    e: rng() * 0.5,   f: rng() * 0.5,
  }));
}

function lcg(seed) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 0xffffffff; };
}

function interpolateColor(stops, t) {
  const i = stops.findIndex(s => s.t >= t);
  if (i === 0) return hexToRgb(stops[0].hex);
  const lo = stops[i - 1], hi = stops[i];
  const u = (t - lo.t) / (hi.t - lo.t);
  const a = hexToRgb(lo.hex), b = hexToRgb(hi.hex);
  return { r: lerp(a.r, b.r, u), g: lerp(a.g, b.g, u), b: lerp(a.b, b.b, u) };
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
```

---

## Command: `noise-field`

Generate a Perlin/simplex noise field as a PNG image.

### Params sent by R1

```json
{
  "jobId": "n001",
  "width": 512,
  "height": 512,
  "scale": 4.0,
  "octaves": 6,
  "palette": ["#0d0221", "#0a7373", "#edaa60"]
}
```

| Param | Type | Description |
|---|---|---|
| `jobId` | `string` | Unique job identifier |
| `width` | `number` | Output width in pixels |
| `height` | `number` | Output height in pixels |
| `scale` | `number` | Noise zoom factor (1 = fine grain, 10 = large blobs) |
| `octaves` | `number` | Fractal octave count (1–8; more = more detail) |
| `palette` | `string[]` | Colors to map noise values into (2+ required) |

### Handler implementation

```js
async function handleNoiseField({
  jobId, width = 512, height = 512, scale = 4, octaves = 4, palette = ['#000', '#fff']
}) {
  // Use a pure-JS simplex noise library (add to package.json: "simplex-noise": "^4")
  const { createNoise2D } = require('simplex-noise');
  const noise2D = createNoise2D(lcg(jobIdToSeed(jobId)));

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, width, height);
  const buf = imageData.data;

  const stops = palette.map((hex, i) => ({ hex, t: i / (palette.length - 1) }));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let v = 0, amp = 1, freq = scale / Math.max(width, height), maxAmp = 0;
      for (let o = 0; o < octaves; o++) {
        v += noise2D(x * freq, y * freq) * amp;
        maxAmp += amp;
        amp *= 0.5;
        freq *= 2;
      }
      const t = (v / maxAmp + 1) / 2; // normalize to [0, 1]
      const color = interpolateColor(stops, Math.max(0, Math.min(1, t)));
      const idx = (y * width + x) * 4;
      buf[idx]     = color.r;
      buf[idx + 1] = color.g;
      buf[idx + 2] = color.b;
      buf[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return { result: canvas.toDataURL('image/png'), format: 'png', width, height };
}
```

**package.json dependency:**
```json
"simplex-noise": "^4.0.1"
```

---

## Command: `particle`

Run a particle system simulation for N frames and return the final frame as PNG.

### Params sent by R1

```json
{
  "jobId": "p001",
  "width": 512,
  "height": 512,
  "particleCount": 2000,
  "frames": 120,
  "gravity": 0.1,
  "palette": ["#e63946", "#457b9d", "#a8dadc"]
}
```

| Param | Type | Description |
|---|---|---|
| `jobId` | `string` | Unique job identifier |
| `width` | `number` | Canvas width in pixels |
| `height` | `number` | Canvas height in pixels |
| `particleCount` | `number` | Number of particles (100–5000) |
| `frames` | `number` | Simulation frames to run before capturing (1–300) |
| `gravity` | `number` | Downward acceleration per frame (0 = zero-g) |
| `palette` | `string[]` | Particle colors — each particle picks one at random |

### Handler implementation

```js
async function handleParticle({
  jobId, width = 512, height = 512, particleCount = 1000, frames = 60,
  gravity = 0.05, palette = ['#ffffff']
}) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const rng = lcg(jobIdToSeed(jobId));

  // Initialize particles
  const particles = Array.from({ length: particleCount }, () => ({
    x: rng() * width,
    y: rng() * height,
    vx: (rng() - 0.5) * 2,
    vy: (rng() - 0.5) * 2,
    color: palette[Math.floor(rng() * palette.length)],
    radius: 1 + rng() * 2,
  }));

  // Simulate frames
  for (let f = 0; f < frames; f++) {
    for (const p of particles) {
      p.vy += gravity;
      p.x += p.vx;
      p.y += p.vy;
      // Bounce off walls
      if (p.x < 0 || p.x > width)  { p.vx *= -0.8; p.x = Math.max(0, Math.min(width, p.x)); }
      if (p.y < 0 || p.y > height) { p.vy *= -0.8; p.y = Math.max(0, Math.min(height, p.y)); }
    }
  }

  // Render final frame
  ctx.fillStyle = 'rgba(0,0,0,0.92)';
  ctx.fillRect(0, 0, width, height);
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }

  return { result: canvas.toDataURL('image/png'), format: 'png', width, height };
}
```

---

## Extending the skill

To add a new command:

1. Write a handler function with signature `async function handleMyThing(params) → data`.
2. `data` must match the [response shape](#response-shape): `{ result, format, width, height }`.
3. Add an entry to the `HANDLERS` map in `index.js`:
   ```js
   const HANDLERS = {
     fractal: handleFractal,
     'noise-field': handleNoiseField,
     particle: handleParticle,
     'my-thing': handleMyThing,   // add here
   };
   ```
4. Add the command name to `skill.json`:
   ```json
   "commands": ["fractal", "noise-field", "particle", "my-thing"]
   ```
5. Re-register the skill:
   ```bash
   openclaw skill register ~/.openclaw/skills/local-renderer/skill.json
   ```

The R1 Creation sends:
```json
{ "skill": "local-renderer", "command": "my-thing", "params": { ... } }
```

No changes are needed on the R1 side beyond using the correct `command` string.

### WASM GPU path (optional)

For heavier workloads (fluid simulation, ray marching), drop a WASM module alongside
`index.js`. Export a single function:

```ts
// wasm module interface
export function render(paramsJson: string): string;  // returns base64-encoded PNG bytes
```

Call it from your handler:
```js
const wasmModule = require('./renderer.wasm'); // loaded via wasm-bindgen or similar
async function handleGpuThing(params) {
  const base64 = wasmModule.render(JSON.stringify(params));
  return {
    result: `data:image/png;base64,${base64}`,
    format: 'png',
    width: params.width,
    height: params.height,
  };
}
```

CPU and WASM handlers coexist in the same `HANDLERS` map. OpenClaw does not care which
path executes.

---

## Full package.json

```json
{
  "name": "local-renderer",
  "version": "1.0.0",
  "description": "Generic local compute skill for visual rendering",
  "main": "index.js",
  "dependencies": {
    "canvas": "^2.11.2",
    "simplex-noise": "^4.0.1"
  },
  "engines": {
    "node": ">=18"
  }
}
```

---

## Security

**Input validation.** Validate every param before use. Reject unknown keys. Clamp numeric
ranges (e.g., `particleCount` to 5000 max, `width`/`height` to 2048 max) to prevent
runaway CPU use from a malformed job.

**No shell execution.** This skill does not spawn child processes. All rendering is
pure Node.js + Canvas. There is no path where a crafted `params` object can run
arbitrary shell commands.

**No network access.** The skill reads from and writes to local OpenClaw shared storage
only. It never makes outbound HTTP requests.

**No file writes by default.** Command handlers return data URLs. If you add a variant
that writes files, write only to a configured output directory — never to a
caller-supplied path.

**Palette input.** Only hex color strings are accepted. Validate with `/^#[0-9a-fA-F]{3,6}$/`
before passing to Canvas. Reject anything that does not match.

```js
function validatePalette(palette) {
  if (!Array.isArray(palette) || palette.length < 2) throw new Error('palette must be array of 2+ hex colors');
  for (const c of palette) {
    if (!/^#[0-9a-fA-F]{3,6}$/.test(c)) throw new Error(`invalid color: ${c}`);
  }
}
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Error: Cannot find module 'canvas'` | Run `npm install` inside the skill directory; check system library prerequisites above |
| R1 Creation shows "OFFLINE" | Confirm `openclaw start` is running; check `openclaw status` |
| R1 shows "Render timed out" | Reduce `iterations` / `particleCount`; complex fractals at 2M iterations take ~3s on older hardware |
| Data URL is empty or blank | node-canvas requires system Cairo libs; re-run the system library install step |
| Fractal looks uniform (no structure) | `palette` must contain at least 2 different colors; `complexity` below 3 produces near-degenerate transforms |
| `simplex-noise` not found | Add `"simplex-noise": "^4.0.1"` to `package.json` and run `npm install` |
| WASM module fails to load | Ensure the WASM file is compiled for the Node.js version in use; rebuild with `wasm-pack build --target nodejs` |
| High CPU usage when idle | OpenClaw only calls the skill when a command arrives; idle CPU use is negligible — if it is high, a stuck job is looping |
