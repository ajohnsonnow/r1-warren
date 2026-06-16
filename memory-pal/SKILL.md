---
name: memory-pal
description: OpenClaw skill for MemoryPal — exports the full memory archive as a searchable JSON file to the local machine.
version: 1.0.0
author: rabbit-r1-skillz
---

# MemoryPal — OpenClaw Skill

This skill enables the **export** feature of the MemoryPal R1 Creation. When you long-press PTT on the device and confirm the export, the R1 sends the full memory archive via the OpenClaw bridge. This skill receives it and writes a dated JSON file to your local machine.

## What this skill does

- Listens for `memory-pal / export` commands from the R1 via the OpenClaw shared storage bridge
- Writes the memory archive to `~/Documents/MemoryPal/memory-pal-YYYY-MM-DD.json`
- Responds with the saved file path so the R1 can confirm success
- The output file is human-readable and fully searchable with any text editor or `jq`

## Prerequisites

1. **OpenClaw** must be running on your local machine and configured to poll the R1 shared storage key `openclaw:cmd`.
2. Node.js 18+ (for the skill runner script).
3. The R1 and your machine must be on the same network with OpenClaw's sync bridge active.

## Setup

### 1. Install OpenClaw (if not already installed)

Follow the setup guide at https://github.com/rabbit-r1/openclaw. The default polling interval is 1 second, which is fine for this skill.

### 2. Register this skill

Copy or symlink this directory into your OpenClaw skills folder:

```
~/.openclaw/skills/memory-pal/
```

OpenClaw auto-discovers skills by reading each subdirectory's `SKILL.md` frontmatter.

### 3. Create the output directory

```bash
mkdir -p ~/Documents/MemoryPal
```

### 4. Skill handler (skill.js)

Create `~/.openclaw/skills/memory-pal/skill.js` with the following content:

```javascript
const fs   = require('fs');
const path = require('path');
const os   = require('os');

/**
 * MemoryPal export handler.
 * Called by OpenClaw when it receives a command with skill === 'memory-pal'.
 *
 * @param {string} command  - 'export'
 * @param {object} params   - { memories: { exported, count, memories[] } }
 * @returns {{ path: string }} - path to the written file
 */
async function handle(command, params) {
  if (command !== 'export') {
    throw new Error(`Unknown command: ${command}`);
  }

  const data      = params.memories;
  const date      = new Date().toISOString().slice(0, 10);
  const outputDir = path.join(os.homedir(), 'Documents', 'MemoryPal');
  const fileName  = `memory-pal-${date}.json`;
  const filePath  = path.join(outputDir, fileName);

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');

  console.log(`[memory-pal] Exported ${data.count} memories to ${filePath}`);
  return { path: filePath };
}

module.exports = { handle };
```

### 5. Verify

Start OpenClaw, then long-press PTT on the R1 MemoryPal app and confirm. The R1 will show "Export Complete" and speak the file path. Check `~/Documents/MemoryPal/` for the dated JSON file.

## Output file format

```json
{
  "exported": "2026-06-14T10:23:45.000Z",
  "count": 42,
  "memories": [
    {
      "id": "m_1718359425000_abc12",
      "text": "Parked on level 3, space J-14",
      "type": "location",
      "expiry": "today",
      "ts": 1718359425000,
      "summary": "Saved parking spot: level 3, space J-14."
    }
  ]
}
```

### Memory types

| type     | meaning                                     |
|----------|---------------------------------------------|
| location | Parking spots, places, addresses            |
| task     | To-dos, reminders, questions to ask someone |
| fact     | Passwords, codes, general information       |
| date     | Birthdays, anniversaries, deadlines         |
| person   | Notes about specific people                 |

### Expiry values

| expiry | decay window    |
|--------|-----------------|
| today  | 24 hours        |
| week   | 7 days          |
| month  | 30 days         |
| never  | no expiry       |

## Privacy note

All memories are stored locally on the R1 device only. The export is an explicit user action (long-press PTT + confirmation). Nothing leaves the device until you initiate an export. The OpenClaw bridge uses local network shared storage — no cloud service is involved.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| R1 says "Export failed — is OpenClaw running?" | Start OpenClaw on your machine. Check it can reach R1 shared storage. |
| Export succeeds but file is missing | Check `~/Documents/MemoryPal/` — OpenClaw may have created it under a different home path. |
| R1 times out after 30 seconds | OpenClaw may be blocked by firewall or not polling. Restart OpenClaw. |
