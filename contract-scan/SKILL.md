---
name: contract-scan
description: OpenClaw skill for ContractScan R1 Creation. Captures a camera frame of a printed document page, extracts all visible text via OCR, and returns the raw text to the R1. The R1 then sends the text to the built-in LLM for contract analysis. Supports multi-page assembly across sequential captures.
version: 1.0.0
author: rabbit-r1-skillz
---

# ContractScan — OpenClaw Skill

ContractScan communicates with your local machine via the OpenClaw shared-storage bridge. This skill handles the camera-capture and OCR step. All LLM analysis (clause extraction, red flag detection, plain-language summary) happens on the R1 itself using the built-in `useLLM: true` message bridge — this skill is OCR only and is therefore stateless and lightweight.

## What This Skill Does

| Command | Trigger | Local Action |
|---|---|---|
| `ocr` | User presses PTT (scan page) or hold+PTT (add page) | Captures camera frame → runs OCR → returns extracted text string |

The R1 stores each page's text in `creationStorage.plain`, combines pages across multi-page captures, and submits the assembled text to the built-in LLM.

## Prerequisites

1. **OpenClaw** — Install and run the [OpenClaw](https://github.com/OpenClaw/openclaw) daemon on your local machine.

2. **Node.js 18+** — The skill handler is a Node.js script.

3. **Tesseract OCR** — Install [Tesseract](https://github.com/tesseract-ocr/tesseract) (v5+) on your local machine.
   - macOS: `brew install tesseract`
   - Linux: `sudo apt install tesseract-ocr`
   - Windows: Download the installer from [UB Mannheim](https://github.com/UB-Mannheim/tesseract/wiki)

4. **Camera access** — The skill needs access to either the R1's camera feed (via OpenClaw camera bridge) or a webcam pointed at the document. Grant camera permissions to the OpenClaw process.

5. No Anthropic API key is required — all LLM inference runs on-device via the R1 built-in.

## Installation

```bash
# Copy this skill into your OpenClaw skills directory
cp -r contract-scan/ ~/.openclaw/skills/contract-scan/

# Install Node.js dependencies
cd ~/.openclaw/skills/contract-scan/
npm install
```

## Configuration

Create `~/.openclaw/skills/contract-scan/config.json`:

```json
{
  "camera_source": "webcam",
  "webcam_index": 0,
  "ocr_language": "eng",
  "ocr_dpi": 300,
  "image_quality": 90,
  "max_page_chars": 8000,
  "camera_source_options": ["webcam", "r1", "file"]
}
```

**`camera_source`** options:
- `"webcam"` — Use your local machine's webcam (point it at the printed document)
- `"r1"` — Use the R1's built-in camera feed (requires OpenClaw camera bridge v0.4+)

**`ocr_language`** — Tesseract language code. Use `"eng"` for English. Add more: `"eng+fra"` for English + French.

**`max_page_chars`** — Truncates extracted text to this length before returning. Keeps the R1 LLM prompt within a reasonable window. Default 8000 covers most single pages at normal font sizes.

## `package.json`

```json
{
  "name": "contract-scan-skill",
  "version": "1.0.0",
  "description": "OpenClaw OCR skill for ContractScan R1 Creation",
  "main": "handler.js",
  "scripts": {
    "start": "node handler.js"
  },
  "dependencies": {
    "node-webcam": "^0.8.0",
    "node-tesseract-ocr": "^2.2.1",
    "sharp": "^0.33.0"
  }
}
```

## `handler.js` — Full Implementation

```js
"use strict";

/**
 * ContractScan OpenClaw Skill — handler.js
 *
 * Receives OCR commands from the R1 via the OpenClaw shared-storage bridge.
 * Captures a camera frame, runs Tesseract OCR, and returns the extracted text.
 *
 * Called by the OpenClaw daemon with the command payload as a JSON string
 * in process.argv[2].
 *
 * Exit: prints a single JSON line to stdout.
 * Format: { "status": "done", "ts": <epoch_ms>, "data": { "text": "<ocr_text>" } }
 *    or:  { "status": "error", "ts": <epoch_ms>, "data": { "error": "<message>" } }
 */

const fs      = require("fs");
const path    = require("path");
const os      = require("os");
const { execSync, execFileSync } = require("child_process");

// ── Load config ──────────────────────────────────────────────────────────────

const CONFIG_PATH = path.join(__dirname, "config.json");
let config = {
  camera_source:  "webcam",
  webcam_index:   0,
  ocr_language:   "eng",
  ocr_dpi:        300,
  image_quality:  90,
  max_page_chars: 8000,
};

try {
  const raw = fs.readFileSync(CONFIG_PATH, "utf8");
  config = { ...config, ...JSON.parse(raw) };
} catch (_) {
  // config.json missing — use defaults
}

// ── Parse command payload ─────────────────────────────────────────────────────

let payload = {};
try {
  payload = JSON.parse(process.argv[2] ?? "{}");
} catch (_) {
  respond("error", { error: "Invalid JSON payload" });
  process.exit(1);
}

const command = payload.command ?? "";
const params  = payload.params  ?? {};

// ── Dispatch ──────────────────────────────────────────────────────────────────

if (command === "ocr") {
  handleOcr(params);
} else {
  respond("error", { error: `Unknown command: ${command}` });
  process.exit(1);
}

// ── OCR handler ───────────────────────────────────────────────────────────────

async function handleOcr(params) {
  const tmpDir  = os.tmpdir();
  const imgPath = path.join(tmpDir, `contract-scan-${Date.now()}.jpg`);
  const ocrBase = path.join(tmpDir, `contract-scan-ocr-${Date.now()}`);

  try {
    // Step 1: Capture camera frame
    captureFrame(imgPath);

    // Step 2: Pre-process image for better OCR (grayscale + sharpen)
    preprocessImage(imgPath);

    // Step 3: Run Tesseract OCR
    execFileSync("tesseract", [
      imgPath,
      ocrBase,
      "-l", config.ocr_language,
      "--dpi", String(config.ocr_dpi),
      "txt",
    ], { stdio: ["ignore", "ignore", "ignore"] });

    const ocrTextPath = ocrBase + ".txt";
    let text = fs.readFileSync(ocrTextPath, "utf8").trim();

    // Cleanup temp files
    safeUnlink(imgPath);
    safeUnlink(ocrTextPath);

    // Truncate if needed
    if (text.length > config.max_page_chars) {
      text = text.slice(0, config.max_page_chars) +
        `\n\n[Text truncated at ${config.max_page_chars} characters]`;
    }

    if (!text) {
      respond("error", { error: "No text extracted from image" });
      return;
    }

    respond("done", { text });

  } catch (err) {
    safeUnlink(imgPath);
    safeUnlink(ocrBase + ".txt");
    respond("error", { error: err.message ?? String(err) });
  }
}

// ── Camera capture ────────────────────────────────────────────────────────────

function captureFrame(outputPath) {
  const source = config.camera_source;

  if (source === "r1") {
    // OpenClaw camera bridge: reads the latest frame from R1 camera feed.
    // Requires OpenClaw >= 0.4 with camera_bridge: true in openclaw.yaml.
    // The bridge exposes a local HTTP endpoint that returns a JPEG frame.
    const http = require("http");
    const buf  = [];
    const req  = http.get("http://127.0.0.1:7654/camera/frame.jpg", (res) => {
      res.on("data", (chunk) => buf.push(chunk));
      res.on("end",  () => fs.writeFileSync(outputPath, Buffer.concat(buf)));
    });
    req.on("error", (e) => { throw new Error("R1 camera bridge error: " + e.message); });
    // Block until response (synchronous approximation via execSync)
    execSync(
      `curl -sf http://127.0.0.1:7654/camera/frame.jpg -o "${outputPath}"`,
      { timeout: 10000 }
    );
    return;
  }

  if (source === "webcam") {
    // Platform-specific webcam capture
    const platform = process.platform;

    if (platform === "darwin") {
      // macOS: use imagesnap
      execFileSync("imagesnap", ["-d", String(config.webcam_index), outputPath], {
        timeout: 8000,
        stdio: ["ignore", "ignore", "ignore"],
      });
      return;
    }

    if (platform === "linux") {
      // Linux: use fswebcam
      execFileSync("fswebcam", [
        "-d", `/dev/video${config.webcam_index}`,
        "--no-banner",
        "-r", "1920x1080",
        outputPath,
      ], { timeout: 8000, stdio: ["ignore", "ignore", "ignore"] });
      return;
    }

    if (platform === "win32") {
      // Windows: use ffmpeg (must be in PATH)
      execFileSync("ffmpeg", [
        "-y",
        "-f", "dshow",
        "-i", `video=Integrated Camera`,
        "-frames:v", "1",
        "-q:v", "2",
        outputPath,
      ], { timeout: 10000, stdio: ["ignore", "ignore", "ignore"] });
      return;
    }

    throw new Error(`Unsupported platform for webcam capture: ${platform}`);
  }

  throw new Error(`Unknown camera_source: ${source}`);
}

// ── Image pre-processing ──────────────────────────────────────────────────────

function preprocessImage(imgPath) {
  // Use sharp for grayscale conversion — improves OCR accuracy on printed docs.
  // Falls back silently if sharp is unavailable (raw image still works).
  try {
    const sharp = require("sharp");
    const tmp   = imgPath + ".proc.jpg";
    // sharp is async; we use execSync workaround for sync context
    // In production, run the full handler as async and use await sharp().
    const sharpScript = `
      const sharp = require('sharp');
      sharp('${imgPath}')
        .grayscale()
        .normalize()
        .sharpen({ sigma: 1.5 })
        .jpeg({ quality: ${config.image_quality} })
        .toFile('${tmp}')
        .then(() => {
          require('fs').renameSync('${tmp}', '${imgPath}');
        });
    `.replace(/\n/g, " ");
    execSync(`node -e "${sharpScript}"`, { timeout: 10000 });
  } catch (_) {
    // Proceed with unprocessed image
  }
}

// ── Response helper ───────────────────────────────────────────────────────────

function respond(status, data) {
  process.stdout.write(
    JSON.stringify({ status, ts: Date.now(), data }) + "\n"
  );
}

// ── Cleanup helper ────────────────────────────────────────────────────────────

function safeUnlink(filePath) {
  try { fs.unlinkSync(filePath); } catch (_) {}
}
```

## How the Full Flow Works

```
R1 ContractScan                              OpenClaw (your machine)
─────────────────────────────────────────────────────────────────────
User presses PTT
  → R1.ocSend('contract-scan', 'ocr', { pageNumber: N })
  → writes { skill, command, params } to creationStorage "openclaw:cmd"

                                            OpenClaw polls "openclaw:cmd"
                                            → detects new command
                                            → runs handler.js with payload
                                            → captures camera frame (JPEG)
                                            → runs Tesseract OCR
                                            → returns { status:"done", data:{ text:"..." } }
                                            → writes response to "openclaw:resp"

R1 polls "openclaw:resp" via R1.ocReceive()
  → receives { status:"done", data:{ text: "<full page text>" } }
  → appends text to state.pages[]
  → assembles all pages
  → calls PluginMessageHandler.postMessage({ message: <prompt+text>, useLLM: true, wantsR1Response: false })

R1 built-in LLM processes the prompt
  → returns structured JSON analysis via window.onPluginMessage
  → R1 parses JSON → renders summary, key terms, red flags, sections
  → TTS speaks the summary
```

## OpenClaw Daemon Configuration (`openclaw.yaml`)

```yaml
skills:
  - name: contract-scan
    path: ~/.openclaw/skills/contract-scan/handler.js
    runtime: node
    timeout_ms: 60000
    commands:
      - ocr

# Optional: enable R1 camera bridge
camera_bridge:
  enabled: false        # set true if using camera_source: "r1"
  port: 7654
```

## System Requirements by Platform

| Platform | Webcam Tool | Install Command |
|---|---|---|
| macOS | imagesnap | `brew install imagesnap` |
| Linux | fswebcam | `sudo apt install fswebcam` |
| Windows | ffmpeg | [ffmpeg.org/download](https://ffmpeg.org/download.html) |

All platforms require Tesseract OCR v5+.

## OCR Quality Tips

Good OCR quality depends on image conditions:

- **Lighting** — Even, bright, diffused light. Avoid shadows across the page.
- **Angle** — Point camera straight down or directly at the document. Skew under 10 degrees.
- **Distance** — Fill at least 70% of the frame with the document.
- **Resolution** — A 1080p webcam at 30cm distance gives ~150 DPI on A4/Letter.
- **Contrast** — Black text on white paper works best. Colored paper may reduce accuracy.

If the extraction returns empty or garbled text, ContractScan will show a toast and ask the user to retry.

## Privacy

- Camera frames are processed locally by Tesseract on your machine. No image is uploaded to any external service.
- Extracted text is written to `creationStorage.plain` on the R1 and sent to the R1's built-in LLM. The R1 handles its own data retention.
- No document text or page content is stored on your local machine by this skill — it is returned to the R1 immediately and the temp files are deleted.
- The built-in LLM's data handling follows Rabbit's privacy policy.

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| "Capture failed" toast | OpenClaw not running or skill not registered | Run `openclaw start` and verify `contract-scan` is listed in `openclaw list` |
| "No text found" toast | Dark image, skewed angle, or very small font | Better lighting, straighter angle, closer distance |
| Ring animation never completes | OpenClaw response timeout | Check OpenClaw logs: `openclaw logs contract-scan` |
| Garbled text extraction | Low-contrast document or decorative font | Use `ocr_dpi: 400` in config and ensure good lighting |
| `imagesnap` / `fswebcam` not found | Webcam tool not installed | Install platform tool (see table above) |
| `tesseract` not found | Tesseract not in PATH | Add Tesseract to PATH or provide full path in config |
| LLM analysis is generic / wrong | Text truncated | Increase `max_page_chars` or capture fewer pages at once |
