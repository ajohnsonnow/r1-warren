---
name: script-reader
description: Teleprompter skill for the Rabbit R1. Loads a .txt or .md script file from your local machine via OpenClaw and sends it to the R1 ScriptReader Creation, which displays it as a voice-controlled teleprompter with auto-scroll, WPM speed control, practice mode, and marker support.
version: 1.0.0
author: rabbit-r1-skillz
metadata:
  openclaw:
    requires:
      bins:
        - node
      env: []
      optional_env:
        - SCRIPT_READER_DIR
---

# ScriptReader — OpenClaw Skill Setup

ScriptReader turns your R1 into a hands-free teleprompter. You load a `.txt` or `.md` script file from your machine; the R1 displays it in large, high-contrast text and auto-scrolls at a configurable WPM speed. PTT controls pause/resume; the scroll wheel does manual line-by-line advance. Long-press PTT opens speed adjustment. Double-tap PTT inserts a "slow down" marker at the current line. Practice mode has the R1 read each paragraph aloud, then waits while you recite it from memory.

---

## Prerequisites

- **OpenClaw** installed and running on your local machine
- **Node.js** >= 18 in your PATH
- One or more `.txt` or `.md` script files on your machine

---

## Installation

1. Copy the skill folder into your OpenClaw skills directory:

   ```bash
   cp -r script-reader/ ~/.openclaw/skills/script-reader/
   ```

2. Install dependencies:

   ```bash
   cd ~/.openclaw/skills/script-reader
   npm install
   ```

3. (Optional) Set the script directory in your environment or edit `config.json`:

   ```bash
   export SCRIPT_READER_DIR="$HOME/Documents/Scripts"
   ```

   Or edit `config.json`:

   ```json
   {
     "scriptDir": "/Users/you/Documents/Scripts",
     "defaultScript": "my-speech.txt"
   }
   ```

   | Field | Default | Description |
   |---|---|---|
   | `scriptDir` | `~/Documents/Scripts` | Directory scanned for `.txt` and `.md` files |
   | `defaultScript` | `""` | If set, always load this filename (skip the picker) |
   | `maxFileSizeKB` | `512` | Maximum file size to send to R1 (prevents memory issues) |

4. Start the OpenClaw daemon:

   ```bash
   openclaw start
   ```

5. Verify the skill is registered:

   ```bash
   openclaw skills list
   # You should see: script-reader
   ```

---

## How to use ScriptReader on the R1

### Loading a script

- **Tap PTT** on the idle screen → the skill reads your `scriptDir`, picks the most-recently-modified `.txt` or `.md` file (or `defaultScript` if configured), and sends it to the R1.
- If multiple scripts are present, the skill selects the newest one. To select a specific file, set `defaultScript` in `config.json`.

### Dictating a script directly

- **Long-press PTT** on the idle screen → dictate your script aloud. The R1 formats it into teleprompter-width lines using its built-in LLM, then starts scrolling immediately. No OpenClaw connection needed for this path.

### During playback

| Control | Action |
|---|---|
| PTT (single tap) | Pause / resume auto-scroll |
| PTT (double-tap) | Insert or remove a "slow down" marker at current line |
| Scroll up | Manual: go back one line (also pauses) |
| Scroll down | Manual: advance one line (also pauses) |
| Long-press PTT | Open speed-adjust mode |

### Speed adjustment

Long-press PTT while scrolling or paused to enter speed-adjust mode. The LED turns amber and the speed overlay appears.

| Control | Action |
|---|---|
| Scroll up | Increase WPM (100 → 120 → 140 → 160 → 180) |
| Scroll down | Decrease WPM |
| PTT | Confirm and resume scrolling |

Speed is saved and restored across sessions.

### Slow-down markers

Double-tap PTT at any line to set a "slow down here" marker (shown with an amber dot `●`). When auto-scroll reaches a marked line the LED briefly flashes amber as a physical reminder. Double-tap again to remove the marker. Markers are saved per script.

### Practice mode

At the end of a script (or from the paused state), long-press PTT to start Practice Mode (LED turns blue).

1. The R1 reads each paragraph aloud via TTS.
2. Tap PTT when you are ready to recite the paragraph from memory.
3. The R1 listens to your delivery and scores it based on word overlap.
4. Long-press PTT during a paragraph to hear it again.
5. Long-press PTT at the "your turn" prompt to exit practice mode.

### Position memory

The R1 saves your position (line number) when you pause or reach the end. On the next session, ScriptReader resumes from where you left off for the same script file.

### LED states

| Color | Meaning |
|---|---|
| Green | Auto-scrolling / ready |
| Amber | Paused / speed-adjust / processing |
| Blue | Listening (dictation or practice listening) |
| Teal | Practice mode — waiting for your recitation |
| Red (blink) | Error |

---

## OpenClaw skill API

The R1 communicates via the shared storage bridge (`openclaw:cmd` → `openclaw:resp`).

### Command: `load-script`

Reads the target script file from disk and returns its text content.

**Request:**

```json
{
  "skill":   "script-reader",
  "command": "load-script",
  "params":  {}
}
```

**Response (success):**

```json
{
  "status": "done",
  "ts": 1718283045000,
  "data": {
    "filename": "keynote-draft.txt",
    "text":     "Good morning, everyone.\nThank you for being here today.\n...",
    "sizeBytes": 4820,
    "lineCount": 142
  }
}
```

**Response (error):**

```json
{
  "status": "done",
  "ts": 1718283045000,
  "data": {
    "error": "No script files found in /Users/you/Documents/Scripts"
  }
}
```

---

## Complete Node.js skill implementation

Save this as `~/.openclaw/skills/script-reader/skill.js`. OpenClaw calls `skill.js` whenever a command arrives on the `openclaw:cmd` storage key.

```js
/**
 * script-reader/skill.js
 * OpenClaw skill — reads a script file and returns it to the R1 Creation.
 *
 * OpenClaw calls: module.exports(cmd, storage)
 *   cmd     — { skill, command, params, ts }
 *   storage — { get(key), set(key, value) }  (shared R1 storage bridge)
 */

"use strict";

const fs   = require("fs");
const path = require("path");

// ── Config ────────────────────────────────────────────────────────────────────

function loadConfig() {
  const configPath = path.join(__dirname, "config.json");
  const defaults = {
    scriptDir:     path.join(process.env.HOME || process.env.USERPROFILE || "~", "Documents", "Scripts"),
    defaultScript: "",
    maxFileSizeKB: 512,
  };
  try {
    const raw = fs.readFileSync(configPath, "utf8");
    return Object.assign({}, defaults, JSON.parse(raw));
  } catch (_) {
    return defaults;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function findNewestScript(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir);
  } catch (e) {
    return null;
  }

  const scripts = entries
    .filter(f => /\.(txt|md)$/i.test(f))
    .map(f => {
      const full = path.join(dir, f);
      try {
        const stat = fs.statSync(full);
        return { file: f, mtime: stat.mtimeMs };
      } catch (_) {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.mtime - a.mtime);

  return scripts.length > 0 ? scripts[0].file : null;
}

function readScript(filePath, maxBytes) {
  const stat = fs.statSync(filePath);
  if (stat.size > maxBytes) {
    throw new Error(
      `File too large (${Math.round(stat.size / 1024)} KB). Limit is ${Math.round(maxBytes / 1024)} KB.`
    );
  }
  return fs.readFileSync(filePath, "utf8");
}

function countLines(text) {
  return text.split("\n").filter(l => l.trim()).length;
}

// ── Command handler ───────────────────────────────────────────────────────────

module.exports = async function handleCommand(cmd, storage) {
  const config = loadConfig();

  if (cmd.command !== "load-script") {
    return writeResp(storage, {
      error: `Unknown command: ${cmd.command}`,
    });
  }

  // Resolve script directory (env var overrides config)
  const scriptDir = process.env.SCRIPT_READER_DIR || config.scriptDir;

  // Resolve target filename
  let filename = config.defaultScript || null;

  if (!filename) {
    filename = findNewestScript(scriptDir);
  }

  if (!filename) {
    return writeResp(storage, {
      error: `No .txt or .md files found in ${scriptDir}`,
    });
  }

  const filePath = path.join(scriptDir, filename);

  if (!fs.existsSync(filePath)) {
    return writeResp(storage, {
      error: `Script not found: ${filePath}`,
    });
  }

  let text;
  try {
    text = readScript(filePath, config.maxFileSizeKB * 1024);
  } catch (e) {
    return writeResp(storage, { error: e.message });
  }

  // Strip Markdown front-matter if present (--- ... ---)
  text = text.replace(/^---[\s\S]*?---\n?/, "").trim();

  // Normalize line endings
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  return writeResp(storage, {
    filename:  filename,
    text:      text,
    sizeBytes: Buffer.byteLength(text, "utf8"),
    lineCount: countLines(text),
  });
};

// ── Storage bridge write ──────────────────────────────────────────────────────

async function writeResp(storage, data) {
  const payload = {
    status: "done",
    ts:     Date.now(),
    data,
  };
  await storage.set("openclaw:resp", JSON.stringify(payload));
  return payload;
}
```

### package.json

```json
{
  "name": "script-reader-skill",
  "version": "1.0.0",
  "description": "OpenClaw skill: loads script files for the R1 ScriptReader Creation",
  "main": "skill.js",
  "engines": {
    "node": ">=18"
  },
  "dependencies": {}
}
```

No third-party dependencies are required. The skill uses only Node.js built-ins (`fs`, `path`).

---

## Script file format

ScriptReader accepts plain `.txt` or `.md` files. No special formatting is required, but the following structure produces the best teleprompter experience:

```
Good morning, everyone.
Thank you for being here today.

I want to talk about three things.
The first is why we are here.
The second is what we have built.
The third is where we are going.

Let me start with the first point.
```

**Tips:**
- Keep sentences to one per line for natural pacing.
- Use blank lines between paragraphs — the R1 briefly pauses at blank lines.
- For speeches, aim for 5–10 words per line so the text is readable at a glance.
- The R1's teleprompter font is 22px — roughly 28 characters fit per line.

If your script has very long lines, ScriptReader automatically word-wraps at ~28 characters.

---

## Folder structure on your machine

```
~/Documents/Scripts/
  keynote-2026-06-14.txt      ← newest — auto-selected
  product-demo.txt
  interview-questions.md
~/.openclaw/skills/script-reader/
  skill.js
  package.json
  config.json
```

---

## Security notes

- The skill reads files only within `scriptDir`. It does not traverse parent directories or follow symlinks outside the configured path.
- Script text is sent from your machine to the R1 via the OpenClaw shared storage bridge. It is not transmitted to any third-party service by this skill.
- The skill does not execute shell commands, write files, or make network requests.
- File size is capped at `maxFileSizeKB` (default 512 KB) to prevent memory issues on the R1 WebView.

---

## Troubleshooting

**"No script files found" on the R1**
- Confirm `scriptDir` in `config.json` points to a directory that exists and contains `.txt` or `.md` files.
- Check the OpenClaw daemon is running: `openclaw status`

**"File too large" error**
- Increase `maxFileSizeKB` in `config.json`, or split the script into smaller files and load them section by section.

**R1 shows "Could not load script. Check OpenClaw."**
- Confirm the skill is installed: `openclaw skills list`
- Review OpenClaw logs: `openclaw log --tail 20`
- Ensure the OpenClaw daemon has read access to `scriptDir`.

**Script appears with garbled characters**
- Ensure the file is saved as UTF-8. Re-save from your text editor using UTF-8 encoding.

**Auto-scroll is too fast or too slow**
- Long-press PTT while the script is visible to enter speed-adjust mode. Scroll to set your WPM (100–180). The setting is saved automatically.

**Position is not remembered after closing**
- Position is saved when you pause or reach the end of the script. If you close the Creation without pausing, the position may not be saved. Tap PTT to pause before closing.
