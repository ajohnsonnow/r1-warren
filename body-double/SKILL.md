---
name: body-double
description: OpenClaw skill for BodyDouble. Reads a script file from your local machine and delivers the full text to the R1 app so the device can parse characters and rehearse dialogue turns without the user having to speak the scene aloud first.
version: 1.0.0
author: rabbit-r1-skillz
---

# BodyDouble — OpenClaw Skill

BodyDouble is a script rehearsal Creation for the Rabbit R1. The device reads every character's lines aloud via TTS except the user's own, turning the R1 into a scene partner. Scripts can be loaded two ways: the user speaks the scene into the R1 and the on-device LLM structures it, or the user loads a pre-written script file from their local machine via the OpenClaw bridge. This skill handles the second path — it watches for a `load-script` command, reads a `.txt` script file from a configured directory on the local machine, and returns the raw text so the R1 app can parse characters and dialogue turns.

## Commands

| Command | What you do |
|---|---|
| `load-script` | Long-press PTT on the BodyDouble idle screen to trigger file load. The R1 sends this command automatically; the skill reads the configured script file and returns its text. |

## Prerequisites

- **Node.js 18+** on your local machine
- **OpenClaw daemon** installed and running (`openclaw serve`)
- A plain-text script file on your local machine (see Script Format below)

## Installation

### 1. Copy the skill directory

```sh
cp -r path/to/rabbit-r1-skillz/body-double ~/.openclaw/skills/body-double
npm install --prefix ~/.openclaw/skills/body-double
```

### 2. Register the skill

Add to `~/.openclaw/openclaw.config.json`:

```json
{
  "skills": [
    {
      "name": "body-double",
      "path": "~/.openclaw/skills/body-double/skill.js",
      "description": "BodyDouble — delivers script text to the R1 for dialogue rehearsal"
    }
  ]
}
```

The `"name"` field must be exactly `body-double` — this is the skill identifier the R1 app passes to `R1.ocSend()`.

### 3. Configure the script path

Create `~/.openclaw/skills/body-double/config.json`:

```json
{
  "scriptPath": "~/Documents/body-double/current-script.txt"
}
```

Change `scriptPath` to point at whatever script file you want to rehearse. The skill always reads whichever file is at that path when the command arrives, so swapping scripts is as simple as replacing the file.

### 4. Create the skill file

Create `~/.openclaw/skills/body-double/skill.js`:

```javascript
"use strict";

const fs   = require("fs");
const path = require("path");
const os   = require("os");

let config = {};
try {
  const raw = fs.readFileSync(path.join(__dirname, "config.json"), "utf8");
  config = JSON.parse(raw);
} catch (_) {
  // Fall through — will error at command time with a clear message.
}

function resolvePath(p) {
  if (!p) return null;
  return p.startsWith("~") ? path.join(os.homedir(), p.slice(1)) : p;
}

/**
 * body-double OpenClaw skill handler.
 *
 * @param {object}   cmd          - Command object from shared storage
 * @param {string}   cmd.command  - Always "load-script"
 * @param {object}   cmd.params   - {} (empty — no parameters needed)
 * @param {function} respond      - Call with the response payload
 */
async function handle(cmd, respond) {
  const { command } = cmd;

  if (command !== "load-script") {
    return respond({ text: null, error: "Unknown command: " + command });
  }

  const filePath = resolvePath(config.scriptPath);

  if (!filePath) {
    return respond({
      text:  null,
      error: "scriptPath not set in config.json",
    });
  }

  if (!fs.existsSync(filePath)) {
    return respond({
      text:  null,
      error: "Script file not found: " + filePath,
    });
  }

  try {
    const text = fs.readFileSync(filePath, "utf8").trim();

    if (!text) {
      return respond({ text: null, error: "Script file is empty" });
    }

    console.log("[body-double] Loaded script from:", filePath, "—", text.length, "chars");
    respond({ text });
  } catch (err) {
    console.error("[body-double] Read failed:", err.message);
    respond({ text: null, error: err.message });
  }
}

module.exports = { handle };
```

### 5. Start OpenClaw

```sh
openclaw serve
```

Confirm the output lists `body-double` under registered skills before opening BodyDouble on the R1.

## How the skill works

1. The user long-presses PTT on the BodyDouble idle screen and selects "Load from file."
2. The R1 app calls `R1.ocSend('body-double', 'load-script', {})` and immediately enters a processing screen.
3. OpenClaw receives the command, dispatches it to `skill.js`, and `handle()` is invoked with `command = "load-script"` and `params = {}`.
4. The skill resolves `config.scriptPath`, reads the file with `fs.readFileSync`, and calls `respond({ text })` where `text` is the full raw content.
5. The R1 app calls `R1.ocReceive({ timeoutMs: 30000 })` and reads `resp.data.text` (falling back to `resp.data.script` or `resp.data.content` if present).
6. The app passes the text into its on-device LLM, which structures it into characters and dialogue turns identical to the voice-spoken path.
7. The user then picks their character and begins rehearsal — the R1 speaks every other character's lines via TTS while the user delivers their own lines on cue.

The skill has a 30-second response window. A typical local file read takes under 100 ms, so the timeout is only relevant if OpenClaw is slow to start or the daemon is not running.

## Script format

The skill passes the raw file text to the R1's on-device LLM, which uses the same parsing logic as the voice-spoken path. The LLM is prompted to identify distinct speakers and produce ordered dialogue turns, so the file does not need to follow a rigid format. Plain dialogue works well:

```
HAMLET: To be, or not to be, that is the question.
HORATIO: My lord, 'tis not alone my inky cloak that seems.
HAMLET: Seems, madam? Nay, it is. I know not "seems."
```

Accepted forms include `CHARACTER: line`, `CHARACTER\nline`, or any consistent pattern where speaker names appear before their lines. The LLM will uppercase and normalize speaker names automatically. Aim for at least two distinct characters and at least one line per character.

Recommended file encoding: **UTF-8**. Maximum practical length: **~8,000 characters** (roughly 300–400 lines of dialogue). Longer scripts are accepted but the LLM parsing prompt truncates input beyond that range.

## Response shape

### Success

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "text": "HAMLET: To be, or not to be, that is the question.\nHORATIO: My lord, 'tis not alone..."
  }
}
```

The R1 app reads `resp.data.text`. The value is the full raw content of the script file as a UTF-8 string.

### Error

```json
{
  "status": "done",
  "ts": 1749876543210,
  "data": {
    "text": null,
    "error": "Script file not found: /Users/you/Documents/body-double/current-script.txt"
  }
}
```

When `text` is null or absent, the R1 app shows an error screen: "Could not load file. Make sure the BodyDouble OpenClaw skill is running."

## Configuration

`config.json` supports the following fields:

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `scriptPath` | string | yes | — | Absolute or `~`-relative path to the script text file. The skill reads this file on every `load-script` command. |

There are no API keys or network calls. The skill is read-only against the local filesystem.

## Security considerations

- The skill reads only the single file at `config.scriptPath`. It does not traverse directories, accept caller-supplied paths, or write to disk. The attack surface is limited to whoever can write a command to the OpenClaw shared-storage key.
- OpenClaw communicates over localhost by default. Do not expose the OpenClaw port on a public interface or shared network without authentication.
- Script files may contain personal creative writing or copyrighted material. The file never leaves the local machine — the R1 app receives the text in memory and stores the parsed structure in `creationStorage.plain` on-device. Nothing is sent to a third-party service.
- The `accountKey` used by the R1 for WebSocket connections is a static bearer credential. Treat it as a secret; do not share it. If you suspect it has been compromised, contact Rabbit support for rotation.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| R1 shows "Could not load file" immediately | OpenClaw is not running | Run `openclaw serve` and confirm `body-double` appears in the registered skills list |
| R1 shows "Could not load file" after waiting | `scriptPath` in `config.json` points to a non-existent file | Check the path, create the file, and try again |
| R1 shows "Could not load file" after the full 30 seconds | OpenClaw process crashed or network between R1 and machine is down | Restart `openclaw serve`; confirm both devices are on the same network |
| Script loads but the app says "No characters or turns found" | The script file contains only one speaker, or the LLM could not identify a consistent pattern | Add at least two characters with at least one line each; use `CHARACTER: line` format for clearest parsing |
| Script loads but characters have garbled names | Non-ASCII characters in speaker names | Limit speaker names to ASCII letters and spaces |
| Empty file error | `scriptPath` file exists but contains only whitespace | Add script content to the file |
| `config.json` parse error in console | Malformed JSON | Validate `config.json` with a JSON linter; confirm the file is saved as UTF-8 without BOM |
