---
name: trigger-log
description: Receives shot-log CSV exports from the TriggerLog R1 Creation and saves them to the local machine. Responds to `save-csv` commands sent via the OpenClaw shared-storage bridge.
version: 1.0.0
author: rabbit-r1-skillz
---

# TriggerLog — OpenClaw Skill

TriggerLog runs on the R1 and tracks firearm performance drill-by-drill. When you long-press PTT to end a session (or from the Summary screen), the Creation sends the session as a CSV file over the OpenClaw bridge to your local machine.

## What this skill does

- Receives a `save-csv` command containing the session data as a CSV string
- Writes the CSV to a configurable output directory on your machine
- Responds with the saved file path so the R1 can confirm success
- All data stays local — nothing is uploaded to any cloud service

## Prerequisites

1. **OpenClaw** installed and running on your machine. See the OpenClaw README in the root of this repo.
2. Node.js 18+ (OpenClaw dependency).
3. The skill directory registered with OpenClaw (see Installation below).

## Installation

1. Copy or symlink this `trigger-log/` folder anywhere OpenClaw can see it, or register the skill path in your OpenClaw config:

   ```json
   // openclaw.config.json
   {
     "skills": [
       { "name": "trigger-log", "path": "./trigger-log/skill.js" }
     ]
   }
   ```

2. Create the output directory where CSVs will be saved (default: `~/Documents/TriggerLog/`). You can override this in `skill.js`.

3. Start OpenClaw:

   ```bash
   node openclaw.js
   ```

## Skill implementation (skill.js)

Create `trigger-log/skill.js` alongside this file:

```js
const fs   = require('fs');
const path = require('path');
const os   = require('os');

const OUTPUT_DIR = path.join(os.homedir(), 'Documents', 'TriggerLog');

module.exports = {
  name: 'trigger-log',

  async handle(command, params) {
    if (command !== 'save-csv') {
      return { error: 'Unknown command: ' + command };
    }

    const { filename, csv, sessionId } = params;
    if (!filename || !csv) {
      return { error: 'Missing filename or csv in params' };
    }

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const outPath  = path.join(OUTPUT_DIR, safeName);

    fs.writeFileSync(outPath, csv, 'utf8');

    return {
      saved:     true,
      path:      outPath,
      sessionId: sessionId || null,
    };
  },
};
```

## CSV format

Each exported file has one header row followed by one row per drill:

| Column | Description |
|---|---|
| Drill | Drill name (e.g., Mozambique) |
| Date | ISO datetime of drill start |
| Time (s) | Total drill time in seconds |
| Shots | Total rounds fired |
| Alpha | Count of A-zone hits |
| Beta | Count of B-zone hits |
| Charlie | Count of C-zone hits |
| Delta | Count of D-zone hits |
| Miss | Count of misses / procedurals |
| NoShoot | Count of no-shoot hits |
| Total Pts | Raw point total |
| Hit Factor | Points ÷ time (USPSA HF) |
| Alpha % | Alpha hits as percentage of total shots |
| Avg Split (ms) | Average split time in milliseconds |
| Best Split (ms) | Fastest split time in milliseconds |
| Scoring | Scoring system used (USPSA / IDPA / Custom) |

Example:

```
"Drill","Date","Time (s)","Shots","Alpha","Beta","Charlie","Delta","Miss","NoShoot","Total Pts","Hit Factor","Alpha %","Avg Split (ms)","Best Split (ms)","Scoring"
"Mozambique","2026-06-14 09:32:11","2.34","3","3","0","0","0","0","0","15","6.410","100","812","745","USPSA"
"Bill Drill","2026-06-14 09:35:48","1.87","6","5","1","0","0","0","0","29","15.508","83","281","243","USPSA"
```

## OpenClaw bridge protocol

The R1 Creation writes a command to shared storage key `openclaw:cmd` and polls `openclaw:resp` for the result. OpenClaw reads the command, dispatches to this skill's `handle()`, and writes the result back to `openclaw:resp`.

The bridge uses `window.creationStorage.plain` on the R1 side, which maps to the same storage namespace OpenClaw polls. No network calls are made — everything goes through R1's local shared storage API.

## Troubleshooting

**Export shows "Connect OpenClaw to export" on R1**
OpenClaw is not running or did not respond within 30 seconds. Start OpenClaw on your machine and try again.

**CSV not appearing in Documents/TriggerLog/**
Check that `skill.js` is registered and that Node has write permission to that directory.

**Session saved locally but OpenClaw offline**
The session is always archived in R1 device storage first (last 30 sessions kept). When OpenClaw is available, re-trigger the export from the Summary screen (Long PTT → Export).
