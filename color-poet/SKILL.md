---
name: color-poet
description: "Receives ColorPoet poem + palette exports from the Rabbit R1 Creation and saves them as PNG images (poem text over palette gradient) on the host machine."
version: "1.0.0"
author: "rabbit-r1-skillz"
---

# ColorPoet — OpenClaw Skill

This skill receives poem-export requests from the ColorPoet R1 Creation and saves them as PNG images on your local machine. Each saved file contains the full poem text rendered over a gradient derived from the captured color palette. A Markdown log is also maintained for text search.

## What ColorPoet sends

### Command: `export-poem`

Triggered when the user long-presses on a saved poem in the gallery.

**Payload:**
```json
{
  "poem": "Hues without a name\nsettle in the quiet eye\ncolor is enough",
  "palette": [
    { "hex": "#C87A42", "name": "sienna" },
    { "hex": "#3A7ABD", "name": "cobalt" },
    { "hex": "#8B4E9A", "name": "amethyst" },
    { "hex": "#E8D06A", "name": "saffron" },
    { "hex": "#2F8B5E", "name": "jade" }
  ],
  "mode": "haiku",
  "ai": false,
  "timestamp": 1718400000000,
  "filename": "colorpoet-haiku-2026-06-14.png"
}
```

**Expected response:**
```json
{
  "saved": true,
  "path": "/absolute/path/to/colorpoet-haiku-2026-06-14.png"
}
```

## Local setup

### Prerequisites

- [OpenClaw](https://github.com/rabbit-r1-community/openclaw) running on your machine
- Node.js 18+
- The `canvas` npm package (for PNG rendering)

### Installation

1. Install OpenClaw and start the daemon:
   ```bash
   npm install -g openclaw
   openclaw start
   ```

2. Create the skill directory and install dependencies:
   ```bash
   mkdir -p ~/.openclaw/skills/color-poet
   cd ~/.openclaw/skills/color-poet
   npm init -y
   npm install canvas
   ```

3. Place `skill.js` (below) at `~/.openclaw/skills/color-poet/skill.js`.

4. Register the skill:
   ```bash
   openclaw skills register ~/.openclaw/skills/color-poet
   ```

5. Verify it's active:
   ```bash
   openclaw skills list
   # Should show: color-poet  v1.0.0  active
   ```

6. Configure output directory (optional, defaults to `~/Pictures/ColorPoet/`):
   ```bash
   openclaw config set color-poet.outputDir "/path/to/your/folder"
   ```

### skill.js

Place this file at `~/.openclaw/skills/color-poet/skill.js`:

```javascript
const fs     = require('fs').promises;
const path   = require('path');
const os     = require('os');
const { createCanvas } = require('canvas');

const OUTPUT_DIR = process.env.COLOR_POET_DIR
  || path.join(os.homedir(), 'Pictures', 'ColorPoet');

module.exports = {
  name: 'color-poet',
  version: '1.0.0',

  async onCommand(command, payload) {
    if (command === 'export-poem') {
      return await exportPoem(payload);
    }
    return { error: 'Unknown command: ' + command };
  }
};

async function exportPoem({ poem, palette, mode, ai, timestamp, filename }) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  const W = 800, H = 600;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // Background: horizontal gradient from palette colors
  const grad = ctx.createLinearGradient(0, 0, W, H);
  const colors = (palette || []).slice(0, 5);
  colors.forEach((c, i) => {
    grad.addColorStop(i / Math.max(colors.length - 1, 1), c.hex || '#333');
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Dark overlay for text legibility
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(0, 0, W, H);

  // Palette swatch bar (bottom)
  const swatchH = 48;
  colors.forEach((c, i) => {
    ctx.fillStyle = c.hex || '#333';
    ctx.fillRect((W / colors.length) * i, H - swatchH, W / colors.length, swatchH);
  });

  // Mode / ai label
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.textAlign = 'left';
  const modeLabel = (mode || 'poem').toUpperCase() + (ai ? ' · AI' : '');
  ctx.fillText(modeLabel, 40, 44);

  // Color names line
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  const nameStr = colors.map(c => c.name || '').filter(Boolean).join('  ·  ');
  ctx.fillText(nameStr, 40, 66);

  // Poem text (centered, line by line)
  const lines = (poem || '').split('\n').filter(l => l.trim());
  const lineH = 54;
  const totalH = lines.length * lineH;
  let startY = (H - swatchH - totalH) / 2 + lineH * 0.6;
  if (startY < 80) startY = 80;

  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    // Shadow
    ctx.font = 'italic bold 32px Georgia, serif';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(line, W / 2 + 2, startY + i * lineH + 2);
    // Main text
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(line, W / 2, startY + i * lineH);
  });

  // Date stamp
  const dateStr = new Date(timestamp || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.textAlign = 'right';
  ctx.fillText(dateStr, W - 40, H - swatchH - 14);

  // Save PNG
  const safeName = (filename || `colorpoet-${Date.now()}.png`).replace(/[^a-zA-Z0-9._-]/g, '-');
  const filePath = path.join(OUTPUT_DIR, safeName);
  const buffer = canvas.toBuffer('image/png');
  await fs.writeFile(filePath, buffer);

  // Append to Markdown log
  const logPath = path.join(OUTPUT_DIR, 'LOG.md');
  const logLine = `| ${dateStr} | ${modeLabel} | ${lines[0] || ''} | [${safeName}](./${safeName}) |\n`;
  try { await fs.appendFile(logPath, logLine, 'utf8'); } catch (_) {}

  return { saved: true, path: filePath };
}
```

## Output format

Each export is an 800×600 PNG containing:

- Full-bleed gradient background derived from the palette colors
- Dark overlay for text contrast
- Poem text centered in italic bold type (Georgia serif)
- Mode label (top-left, subtle)
- Color names from the palette (below labels)
- Date stamp (bottom-right, subtle)
- Palette swatch bar (bottom 48px, full width)

Files are saved to `~/Pictures/ColorPoet/` by default, named:

```
colorpoet-{mode}-{YYYY-MM-DD}.png
```

A `LOG.md` Markdown table is maintained in the same folder for quick reference.

## Security notes

- This skill writes files only to the configured output directory.
- File path components in `filename` are sanitized with a strict allowlist (`[a-zA-Z0-9._-]`). No path traversal is possible.
- The `poem` and `palette` fields are rendered to a PNG canvas; they are never executed, eval'd, or written to shell.
- No outbound network requests are made. All work is local.
- OpenClaw's local-only transport means no data leaves your machine except via the R1 device connection.
