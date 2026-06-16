---
name: print-monitor
description: 3D print job monitor — camera-based LLM vision analysis of print progress, filament level, quality issues, spaghetti failure detection, and optional VOC/CO air quality sensor integration
version: 1.0.0
author: rabbit-r1-skillz
---

# PrintMonitor — OpenClaw Skill

PrintMonitor uses your local machine as the processing backend. The R1 triggers camera captures of your print station, the skill runs LLM vision analysis to estimate progress, detect quality issues, and read air quality sensors. Critical failures (spaghetti, warping, layer separation) trigger immediate spoken alerts and push notifications.

## How it works

1. Press PTT on the R1 to trigger a manual scan
2. The skill captures a still frame from your configured camera (USB webcam, IP camera, or OrcaSlicer live view)
3. The frame is sent to an LLM vision API for analysis: progress %, filament spool level, quality issues
4. If a VOC/CO sensor is connected (optional), GPIO readings are taken simultaneously
5. Results are returned to the R1 — LED changes color, the R1 speaks a full status summary
6. Long-press PTT sets a check interval (1–60 min) — OpenClaw runs server-side cron so checks happen even when the R1 screen is off
7. Failures trigger push notifications via ntfy, Pushover, or Telegram (configurable)

## Prerequisites

### Required

- **Node.js 20+** on your local machine
- **OpenClaw CLI** installed and running (`openclaw serve`)
- An **Anthropic API key** for vision analysis (claude-sonnet-4-6 recommended for quality/cost balance)
- A **camera** pointed at your print station:
  - USB webcam (accessed via ffmpeg or `fswebcam`)
  - IP camera with RTSP or HTTP snapshot URL
  - OrcaSlicer / Bambu Studio with camera enabled

### Optional (but recommended)

- **VOC/CO2 sensor** connected via GPIO or USB (MH-Z19, SGP30, ENS160, or similar)
  - Raspberry Pi with GPIO pins works well as a bridge
  - USB serial sensors work on any machine with a COM/tty port
- **ntfy, Pushover, or Telegram bot** for push notification delivery on print failure
- **node-cron** for server-side scheduled checks independent of the R1 screen

## Local setup

### 1. Install dependencies

```bash
cd ~/.openclaw/skills/print-monitor
npm install @anthropic-ai/sdk node-cron sharp axios dotenv
# Optional: for USB camera capture
npm install fluent-ffmpeg
# Optional: for GPIO air quality sensors (Raspberry Pi only)
npm install serialport onoff
```

### 2. Configure environment

Create `~/.openclaw/skills/print-monitor/.env`:

```env
# Required
ANTHROPIC_API_KEY=sk-ant-...

# Camera — choose one:
CAMERA_TYPE=usb           # usb | ip | file | orca
CAMERA_USB_DEVICE=/dev/video0      # Linux  (e.g. /dev/video0)
# CAMERA_USB_DEVICE=0              # Windows device index
# CAMERA_IP_SNAPSHOT=http://192.168.1.100/snapshot.jpg
# CAMERA_IP_USERNAME=admin
# CAMERA_IP_PASSWORD=secret
# CAMERA_FILE_PATH=/tmp/print_cam.jpg   # OrcaSlicer saves here, skill reads it

# Air quality sensor — choose one or omit:
AQ_SENSOR_TYPE=none       # none | sgp30_serial | mhz19_serial | enhaiku | gpio
AQ_SERIAL_PORT=/dev/ttyUSB0       # Linux/Mac
# AQ_SERIAL_PORT=COM3              # Windows
AQ_VOC_WARN_PPM=500       # VOC PPM threshold for "elevated" alert
AQ_VOC_HIGH_PPM=1000      # VOC PPM threshold for "high" alert

# Push notifications — choose one or omit:
NOTIFY_TYPE=none          # none | ntfy | pushover | telegram
NTFY_URL=https://ntfy.sh/your-topic
# PUSHOVER_USER_KEY=...
# PUSHOVER_APP_TOKEN=...
# TELEGRAM_BOT_TOKEN=...
# TELEGRAM_CHAT_ID=...

# LLM model (override default)
VISION_MODEL=claude-sonnet-4-6
```

### 3. Register the skill

Add to `~/.openclaw/openclaw.config.json`:

```json
{
  "skills": [
    {
      "name": "print-monitor",
      "path": "~/.openclaw/skills/print-monitor/skill.js",
      "description": "3D print monitor — camera vision + air quality + failure alerts"
    }
  ]
}
```

### 4. Create the skill file

Create `~/.openclaw/skills/print-monitor/skill.js`:

```javascript
"use strict";
require("dotenv").config({ path: __dirname + "/.env" });

const Anthropic  = require("@anthropic-ai/sdk");
const fs         = require("fs");
const path       = require("path");
const { execSync } = require("child_process");
const axios      = require("axios");
const cron       = require("node-cron");

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

let scheduledTask = null;
let r1Callback    = null; // set by OpenClaw runtime to push back to R1

// ── Entry point called by OpenClaw ────────────────────────────────────────────
module.exports = async function printMonitor(command, params, storage, pushToR1) {
  r1Callback = pushToR1 || r1Callback;

  switch (command) {
    case "capture_frame":     return captureFrame(params);
    case "analyze_frame":     return analyzeFrame(params);
    case "read_aq_sensor":    return readAQSensor();
    case "probe_sensors":     return probeSensors();
    case "set_schedule":      return setSchedule(params, storage);
    case "push_notification": return sendPushNotification(params);
    default:
      return { error: `Unknown command: ${command}` };
  }
};

// ── Camera capture ────────────────────────────────────────────────────────────
async function captureFrame() {
  const type   = process.env.CAMERA_TYPE || "usb";
  const tmpOut = path.join(require("os").tmpdir(), `pm_frame_${Date.now()}.jpg`);

  try {
    if (type === "usb") {
      // Use ffmpeg to grab a single frame from USB webcam
      const device = process.env.CAMERA_USB_DEVICE || "0";
      const isLinux = process.platform === "linux";
      const input   = isLinux
        ? `-f v4l2 -i ${device}`
        : `-f dshow -i video="${device}"`;
      execSync(
        `ffmpeg -y ${input} -frames:v 1 -q:v 2 "${tmpOut}" 2>/dev/null`,
        { timeout: 10000 }
      );
    } else if (type === "ip") {
      const url  = process.env.CAMERA_IP_SNAPSHOT;
      const auth = process.env.CAMERA_IP_USERNAME
        ? { username: process.env.CAMERA_IP_USERNAME, password: process.env.CAMERA_IP_PASSWORD }
        : undefined;
      const resp = await axios.get(url, { responseType: "arraybuffer", auth, timeout: 8000 });
      fs.writeFileSync(tmpOut, Buffer.from(resp.data));
    } else if (type === "file" || type === "orca") {
      const src = process.env.CAMERA_FILE_PATH;
      if (!src || !fs.existsSync(src)) throw new Error("Camera file not found: " + src);
      fs.copyFileSync(src, tmpOut);
    } else {
      throw new Error("Unknown CAMERA_TYPE: " + type);
    }

    const imageData = fs.readFileSync(tmpOut);
    const base64    = imageData.toString("base64");
    fs.unlinkSync(tmpOut);

    return { frameBase64: base64, frameUrl: null };

  } catch (err) {
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    return { error: `Camera capture failed: ${err.message}` };
  }
}

// ── LLM vision analysis ───────────────────────────────────────────────────────
async function analyzeFrame({ frameBase64, frameUrl }) {
  if (!frameBase64 && !frameUrl) {
    return { error: "No frame provided" };
  }

  const imageSource = frameUrl
    ? { type: "url", url: frameUrl }
    : { type: "base64", media_type: "image/jpeg", data: frameBase64 };

  const prompt = `You are analyzing a photograph of a 3D FDM printer. Examine the image carefully and return a JSON object with these exact fields:

{
  "printActive": boolean,           // true if a print appears to be in progress
  "progressPercent": number,        // 0-100 visual estimate from layer height vs total Z
  "spoolLevel": string,             // "full" | "high" | "half" | "low" | "empty" | "unknown"
  "issues": [                       // array of detected quality problems, empty if none
    {
      "label": string,              // short label e.g. "Stringing", "Warping", "Spaghetti", "Layer Sep"
      "severity": "minor" | "major",// major = catastrophic (spaghetti, total warp, layer delamination)
      "description": string         // one sentence spoken description for TTS
    }
  ],
  "confidence": "low" | "medium" | "high"
}

Severity guide:
- major: spaghetti failure, print knocked off bed, severe warping lifting corners >5mm, complete layer separation
- minor: light stringing, slight elephant foot, minor surface roughness, small gaps

If the printer is not visible or the image is unclear, set printActive=false and confidence="low".
Respond with ONLY the JSON object — no other text.`;

  try {
    const msg = await anthropic.messages.create({
      model:      process.env.VISION_MODEL || "claude-sonnet-4-6",
      max_tokens: 512,
      messages: [{
        role:    "user",
        content: [
          { type: "image", source: imageSource },
          { type: "text",  text: prompt },
        ],
      }],
    });

    const text   = msg.content[0]?.text?.trim() || "{}";
    const result = JSON.parse(text);

    // Sanitize
    result.progressPercent = Math.min(100, Math.max(0, Number(result.progressPercent) || 0));
    if (!Array.isArray(result.issues)) result.issues = [];
    result.sensorAvailable = false;

    return result;

  } catch (err) {
    return { error: `Vision analysis failed: ${err.message}` };
  }
}

// ── Air quality sensor ────────────────────────────────────────────────────────
async function readAQSensor() {
  const type = process.env.AQ_SENSOR_TYPE || "none";
  if (type === "none") return { level: "none", voc: null };

  const warnPPM = Number(process.env.AQ_VOC_WARN_PPM) || 500;
  const highPPM = Number(process.env.AQ_VOC_HIGH_PPM) || 1000;

  try {
    let voc = null;

    if (type === "sgp30_serial" || type === "mhz19_serial" || type === "enhaiku") {
      // Read from serial sensor
      const { SerialPort } = require("serialport");
      const port = new SerialPort({
        path: process.env.AQ_SERIAL_PORT || "/dev/ttyUSB0",
        baudRate: 9600,
        autoOpen: false,
      });

      voc = await new Promise((resolve, reject) => {
        port.open(err => {
          if (err) { reject(err); return; }
          const chunks = [];
          port.on("data", d => chunks.push(d));
          setTimeout(() => {
            port.close();
            const raw = Buffer.concat(chunks).toString("utf8").trim();
            // Most cheap sensors output "VOC:NNN" or just a decimal number
            const match = raw.match(/(\d+(?:\.\d+)?)/);
            resolve(match ? parseFloat(match[1]) : null);
          }, 2000);
        });
        port.on("error", reject);
      });
    }

    if (voc === null) return { level: "unknown", voc: null };

    const level = voc >= highPPM ? "high"
                : voc >= warnPPM ? "elevated"
                : voc >= 200     ? "moderate"
                : "good";

    return { level, voc: Math.round(voc) };

  } catch (err) {
    console.error("AQ sensor read error:", err.message);
    return { level: "none", voc: null };
  }
}

async function probeSensors() {
  const type = process.env.AQ_SENSOR_TYPE || "none";
  return { aqSensor: type !== "none" };
}

// ── Server-side cron scheduling ───────────────────────────────────────────────
async function setSchedule({ intervalMinutes }, storage) {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }

  await storage.setItem("schedule_interval", String(intervalMinutes || 0));

  if (!intervalMinutes || intervalMinutes <= 0) {
    return { scheduled: false };
  }

  // node-cron expression
  const cronExpr = intervalMinutes < 60
    ? `*/${intervalMinutes} * * * *`
    : `0 */${Math.floor(intervalMinutes / 60)} * * *`;

  scheduledTask = cron.schedule(cronExpr, async () => {
    try {
      const captureResult = await captureFrame({});
      if (captureResult.error) throw new Error(captureResult.error);

      const scanResult = await analyzeFrame({ frameBase64: captureResult.frameBase64 });
      if (scanResult.error) throw new Error(scanResult.error);

      const aqResult = await readAQSensor();
      scanResult.aqLevel = aqResult.level;
      scanResult.aqVOC   = aqResult.voc;
      scanResult.ts      = Date.now();

      // Push result back to R1 via OpenClaw
      if (r1Callback) {
        r1Callback({ type: "scheduled_scan_result", scan: scanResult });
      }

      // If critical failure, also send push notification
      const hasMajor = (scanResult.issues || []).some(i => i.severity === "major");
      const aqDanger = aqResult.level === "elevated" || aqResult.level === "high";

      if (hasMajor) {
        const issue = scanResult.issues.find(i => i.severity === "major");
        await sendPushNotification({
          type:  "failure",
          title: "Print Failure Detected",
          body:  issue ? issue.description : "Critical print issue — check printer.",
        });
      } else if (aqDanger) {
        await sendPushNotification({
          type:  "aq_alert",
          title: "Air Quality Alert",
          body:  `Elevated VOC at print station${aqResult.voc ? ` (${aqResult.voc} ppm)` : ""}.`,
        });
      }
    } catch (err) {
      console.error("PrintMonitor scheduled check error:", err.message);
    }
  });

  return { scheduled: true, cronExpr };
}

// ── Push notifications ────────────────────────────────────────────────────────
async function sendPushNotification({ type, title, body }) {
  const notifyType = process.env.NOTIFY_TYPE || "none";
  if (notifyType === "none") return { sent: false };

  try {
    if (notifyType === "ntfy") {
      await axios.post(process.env.NTFY_URL, body, {
        headers: {
          Title:    title,
          Priority: type === "failure" ? "urgent" : "high",
          Tags:     type === "failure" ? "rotating_light,printer" : "warning,factory",
        },
      });

    } else if (notifyType === "pushover") {
      await axios.post("https://api.pushover.net/1/messages.json", {
        token:    process.env.PUSHOVER_APP_TOKEN,
        user:     process.env.PUSHOVER_USER_KEY,
        title,
        message:  body,
        priority: type === "failure" ? 1 : 0,
      });

    } else if (notifyType === "telegram") {
      const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
      await axios.post(url, {
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text:    `*${title}*\n${body}`,
        parse_mode: "Markdown",
      });
    }

    return { sent: true };
  } catch (err) {
    console.error("Push notification failed:", err.message);
    return { sent: false, error: err.message };
  }
}
```

### 5. Start OpenClaw

```bash
openclaw serve
```

Confirm `print-monitor` appears in the registered skills list.

## Camera setup guides

### USB webcam (Linux)

```bash
# Find your device
v4l2-ctl --list-devices
# Test a capture
ffmpeg -f v4l2 -i /dev/video0 -frames:v 1 /tmp/test.jpg && xdg-open /tmp/test.jpg
```

Set `CAMERA_USB_DEVICE=/dev/video0` in `.env`.

### USB webcam (Windows)

```bash
# List DirectShow devices
ffmpeg -list_devices true -f dshow -i dummy 2>&1 | grep -A2 video
# Capture test
ffmpeg -f dshow -i video="Integrated Camera" -frames:v 1 test.jpg
```

Set `CAMERA_USB_DEVICE=Integrated Camera` (the device name string, not an index).

### IP camera (RTSP/HTTP snapshot)

Most IP cameras and OrcaSlicer's built-in camera streaming expose an HTTP snapshot endpoint:
- Generic: `http://camera-ip/snapshot.jpg`
- Wyze Cam (via Docker bridge): `http://localhost:5000/snapshot`
- OrcaSlicer: enable Camera in Printer Settings, note the snapshot URL

Set `CAMERA_TYPE=ip` and `CAMERA_IP_SNAPSHOT=<url>`.

### OrcaSlicer / Bambu shared file

OrcaSlicer can save periodic JPEGs to a local folder (configure in Preferences → Camera). Set `CAMERA_TYPE=file` and `CAMERA_FILE_PATH` to that folder + filename.

## Air quality sensor wiring

### SGP30 (VOC + eCO2) via I2C — Raspberry Pi

```
SGP30 VCC → 3.3V (Pin 1)
SGP30 GND → GND  (Pin 6)
SGP30 SDA → GPIO2 SDA (Pin 3)
SGP30 SCL → GPIO3 SCL (Pin 5)
```

Install `pip3 install adafruit-circuitpython-sgp30` then wrap it with a small serial bridge script that outputs `VOC:NNN` to stdout, read by the skill via stdin pipe. Or use `AQ_SENSOR_TYPE=gpio` with a custom bridge if you want direct Python→Node IPC.

### MH-Z19 (CO2) via UART

```
MH-Z19 5V  → 5V
MH-Z19 GND → GND
MH-Z19 TX  → GPIO15 RX (Pin 22)
MH-Z19 RX  → GPIO14 TX (Pin 8)
```

Outputs decimal ppm via serial at 9600 baud. Set `AQ_SENSOR_TYPE=mhz19_serial` and `AQ_SERIAL_PORT=/dev/ttyAMA0`.

### USB VOC stick (ENS160, BSEC, etc.)

Many USB VOC sensors enumerate as `/dev/ttyUSB0` (Linux) or `COM3` (Windows) and emit text lines with ppm values. Set `AQ_SENSOR_TYPE=sgp30_serial` and `AQ_SERIAL_PORT` to match.

## Command reference

### `capture_frame`

Triggered by the R1 before analysis. Returns a base64-encoded JPEG.

| Field | Type | Description |
|---|---|---|
| `camera` | string | Hint (`print_station`) — currently unused, all config via env |

**Response:**

| Field | Type | Description |
|---|---|---|
| `frameBase64` | string | Base64 JPEG of the captured frame |
| `frameUrl` | string\|null | URL to hosted image (null for local capture) |

### `analyze_frame`

Runs LLM vision analysis on a captured frame.

| Field | Type | Description |
|---|---|---|
| `frameBase64` | string | Base64 JPEG |
| `frameUrl` | string\|null | Hosted image URL (alternative to base64) |
| `printerProfile` | object | Currently unused; reserved for future printer-type hints |

**Response:**

| Field | Type | Description |
|---|---|---|
| `printActive` | boolean | Whether a print is in progress |
| `progressPercent` | number | 0–100 visual estimate |
| `spoolLevel` | string | `full` / `high` / `half` / `low` / `empty` / `unknown` |
| `issues` | array | `[{label, severity, description}]` |
| `confidence` | string | `low` / `medium` / `high` |

### `read_aq_sensor`

Reads the configured VOC/CO2 sensor.

**Response:**

| Field | Type | Description |
|---|---|---|
| `level` | string | `good` / `moderate` / `elevated` / `high` / `none` |
| `voc` | number\|null | Raw PPM reading (null if unavailable) |

### `probe_sensors`

Checks which sensors are configured without blocking.

**Response:**

| Field | Type | Description |
|---|---|---|
| `aqSensor` | boolean | Whether an AQ sensor is configured |

### `set_schedule`

Sets or clears the server-side cron for periodic scanning.

| Field | Type | Description |
|---|---|---|
| `intervalMinutes` | number | 0 = disable; 1–60 = check every N minutes |

### `push_notification`

Sends a push notification via the configured provider.

| Field | Type | Description |
|---|---|---|
| `type` | string | `failure` / `aq_alert` / `complete` |
| `title` | string | Notification title |
| `body` | string | Notification body |

## Push to R1 (server-initiated)

When a scheduled scan completes, the skill calls `pushToR1()` with:

```json
{
  "type": "scheduled_scan_result",
  "scan": {
    "printActive": true,
    "progressPercent": 62,
    "spoolLevel": "half",
    "issues": [],
    "aqLevel": "good",
    "aqVOC": 120,
    "ts": 1718300000000
  }
}
```

For AQ-only alerts (when no print is running):

```json
{
  "type": "aq_alert",
  "message": "Elevated VOC levels detected at print station.",
  "voc": 620
}
```

## Troubleshooting

**Camera capture fails**
- Confirm `ffmpeg` is installed (`ffmpeg -version`)
- On Linux, verify your user has access to `/dev/video0` (`sudo usermod -aG video $USER`)
- On Windows, use the exact device name string from `ffmpeg -list_devices`
- For IP cameras, test the snapshot URL in a browser first

**LLM vision returns low confidence**
- Position the camera so the print bed fills most of the frame
- Use consistent, direct lighting — avoid shadows across the bed
- A slightly elevated side-angle (30–45°) captures layer height and spool simultaneously

**Air quality sensor not detected**
- Check `AQ_SERIAL_PORT` matches the enumerated device (`ls /dev/tty*` on Linux, Device Manager on Windows)
- Verify the sensor baud rate matches your model's datasheet (most are 9600)
- Try `screen /dev/ttyUSB0 9600` to see raw output before configuring the skill

**Push notifications not arriving**
- ntfy: confirm the topic URL is correct and not blocked by your router
- Pushover: verify the app token and user key are not swapped
- Telegram: ensure the bot has been started in the chat and `TELEGRAM_CHAT_ID` is correct (use `@userinfobot` to find your ID)

**Scheduled scans not firing**
- Confirm `node-cron` is installed (`npm ls node-cron`)
- The OpenClaw process must remain running — use `pm2 start openclaw` for persistence across reboots
- If the R1 is off when a scheduled scan runs, results are queued and pushed when the R1 reconnects

## Security notes

- All analysis runs on your local machine. Frames are sent to Anthropic's API for vision analysis — do not point the camera at anything you do not want sent to a third-party LLM provider.
- Store `ANTHROPIC_API_KEY` and notification credentials in `.env` only — never in `skill.js` or committed to version control.
- The skill runs on localhost by default. Confirm your firewall blocks external access to the OpenClaw port before enabling IP camera features.
- For air quality sensors connected via GPIO or USB, the skill runs as your local user — no elevated privileges are required or requested.
