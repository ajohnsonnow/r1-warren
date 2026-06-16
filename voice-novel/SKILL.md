---
name: voice-novel
description: Local machine skill for VoiceNovel — handles story export to disk.
version: 1.0.0
author: rabbit-r1-skillz
commands:
  - export-story
---

# VoiceNovel — OpenClaw Skill

This skill bridges the VoiceNovel R1 Creation to your local machine. It handles one responsibility:

1. **Story export** — saves your collaborative novel as a `.txt` file on your machine when you long-press PTT from the chapter list.

---

## Setup

### 1. Install OpenClaw

Follow the main `clawhound` skill documentation to install and run the OpenClaw polling daemon on your machine. The daemon watches `openclaw:cmd` in the R1's shared storage and dispatches commands to registered skills.

### 2. Register this skill

Place this directory (or a symlink to it) in your OpenClaw skills folder, typically:

```
~/.openclaw/skills/voice-novel/
```

Or register via the OpenClaw config file:

```json
{
  "skills": [
    { "name": "voice-novel", "path": "/absolute/path/to/voice-novel/skill/" }
  ]
}
```

### 3. Create the skill handler

Create a file at `~/.openclaw/skills/voice-novel/handler.js` (or `.py` if you prefer Python — see below):

```js
// handler.js — Node.js OpenClaw skill handler for voice-novel
const fs = require("fs");
const path = require("path");
const os = require("os");

const EXPORT_DIR = path.join(os.homedir(), "Documents", "VoiceNovel");

module.exports = async function voiceNovelHandler(command, params) {
  if (command === "export-story") {
    const { filename, content } = params;
    if (!filename || !content) {
      return { error: "Missing filename or content" };
    }

    // Sanitize filename
    const safeName = filename.replace(/[^a-zA-Z0-9\-_.]/g, "_");
    const dir = EXPORT_DIR;

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const filePath = path.join(dir, safeName);
    fs.writeFileSync(filePath, content, "utf8");

    return { path: filePath };
  }

  return { error: `Unknown command: ${command}` };
};
```

**Python alternative** (`handler.py`):

```python
import os
import re
from pathlib import Path

EXPORT_DIR = Path.home() / "Documents" / "VoiceNovel"

def handle(command, params):
    if command == "export-story":
        filename = params.get("filename", "")
        content = params.get("content", "")
        if not filename or not content:
            return {"error": "Missing filename or content"}

        safe_name = re.sub(r"[^a-zA-Z0-9\-_.]", "_", filename)
        EXPORT_DIR.mkdir(parents=True, exist_ok=True)
        file_path = EXPORT_DIR / safe_name
        file_path.write_text(content, encoding="utf-8")
        return {"path": str(file_path)}

    return {"error": f"Unknown command: {command}"}
```

---

## Story export location

By default, stories are saved to:

- **macOS / Linux**: `~/Documents/VoiceNovel/`
- **Windows**: `%USERPROFILE%\Documents\VoiceNovel\`

Filenames follow the pattern: `voice-novel-{genre}-{timestamp}.txt`

---

## Security notes

- This skill only writes files to the configured export directory.
- It does not read arbitrary files, execute shell commands from story content, or make network requests.
- The `content` field passed from the R1 is plain story text — it is written verbatim with no code execution.
- Filenames are sanitized before use: only alphanumerics, hyphens, underscores, and dots are preserved.
