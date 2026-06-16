---
name: gratitude-loop
description: OpenClaw skill for GratitudeLoop — saves gratitude journal entries and synthesis reports as formatted Markdown files.
version: 1.0.0
author: rabbit-r1-skillz
---

# GratitudeLoop OpenClaw Skill

This skill handles file export — receives journal entries and synthesis reports from the R1 device and saves them as Markdown files on your local machine.

---

## Setup

### Requirements

- Node.js 18+ or Python 3.10+
- OpenClaw installed and running on your local machine

### Installation

1. Copy this directory to your OpenClaw skills folder:

```
~/.openclaw/skills/gratitude-loop/
```

2. Install dependencies (Node.js version):

```bash
cd ~/.openclaw/skills/gratitude-loop
npm install
```

3. Restart OpenClaw or run:

```bash
openclaw reload
```

---

## Commands

### `save`

Saves a journal entry or synthesis report as a Markdown file.

**Params:**
| Key        | Type   | Description                          |
|------------|--------|--------------------------------------|
| `filename` | string | Target filename (e.g. `gratitude-2026-06-14.md`) |
| `content`  | string | Full Markdown content to write       |

**Response:**
```json
{ "status": "done", "data": { "path": "/path/to/output/folder" } }
```

**Output location:** Files are saved to `~/Documents/GratitudeLoop/` by default. Override with the `GRATITUDE_OUTPUT_DIR` environment variable.

---

## Skill implementation (Node.js)

Create `~/.openclaw/skills/gratitude-loop/index.js`:

```javascript
const fs   = require('fs');
const path = require('path');
const os   = require('os');
const http = require('http');

const OUTPUT_DIR = process.env.GRATITUDE_OUTPUT_DIR
  || path.join(os.homedir(), 'Documents', 'GratitudeLoop');

module.exports = {
  name: 'gratitude-loop',

  async handle(command, params) {
    if (command === 'save') {
      return handleSave(params);
    }
    throw new Error('Unknown command: ' + command);
  }
};

async function handleSave({ filename, content }) {
  if (!filename || !content) throw new Error('filename and content are required');

  // Sanitize filename — allow only safe characters
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);
  if (!safe.endsWith('.md')) throw new Error('Only .md files are accepted');

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const dest = path.join(OUTPUT_DIR, safe);
  fs.writeFileSync(dest, content, 'utf8');

  return { path: OUTPUT_DIR };
}
```

---

## File output format

Exported entries are standard Markdown:

```markdown
# Gratitude Journal

*Exported June 14, 2026*

---

## Sat, Jun 14

1. I'm grateful for my morning coffee ritual, the quiet before the day starts.
   *simple joys, peaceful*

2. I'm grateful for my sister calling to check in.
   *people, warm*

3. I'm grateful for finishing the project I've been avoiding.
   *work, growth, proud*
```

---

## Security notes

- This skill only writes `.md` files to the configured output directory.
- Filenames are sanitized — path traversal sequences (`../`, absolute paths) are rejected.
- No network requests are made by this skill.
- The skill does not read files from disk or execute arbitrary code.
- Do not expose your OpenClaw port to the public internet.
