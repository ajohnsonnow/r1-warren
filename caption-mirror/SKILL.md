---
name: caption-mirror
description: Ambient sound monitoring bridge for CaptionMirror. Listens on the local machine's microphone for configurable sound events (alarms, doorbells, name detection) and signals the R1 to flash LED alert patterns via the OpenClaw shared storage bridge.
version: 1.0.0
author: rabbit-r1-skillz
---

# CaptionMirror — OpenClaw Skill

CaptionMirror's core captioning and phrase-speaking features work fully on-device without this skill. This skill adds **ambient sound monitoring**: your local machine listens for environmental sounds (alarms, doorbells, your name being called, phone rings) and signals the R1 to flash its LED in a distinctive pattern — giving deaf and hard-of-hearing users a visual alert even when they aren't actively looking at the screen.

## What this skill does

The R1 app polls OpenClaw shared storage every 3 seconds with a `poll_alerts` command. This local script checks whether any configured sound events were detected and writes a response. The R1 reads the response and fires the matching LED blink pattern.

Supported alert types and their LED patterns:

| Alert       | Pattern                  | LED Color |
|-------------|--------------------------|-----------|
| Alarm/Siren | Rapid blink × 8, 150ms   | Red       |
| Doorbell    | Slow pulse × 4, 500ms    | Green     |
| Name called | Pulse × 6, 300ms         | Blue      |
| Phone ring  | Flash × 4, 400ms         | Amber     |
| Door knock  | Blink × 3, 300ms         | Teal      |

Each alert type can be enabled or disabled from the Alerts screen inside the R1 app.

## Prerequisites

1. **Python 3.9+** installed and on your PATH.
2. **PyAudio** for microphone access:
   ```
   pip install pyaudio
   ```
3. **SpeechRecognition** for ambient speech detection (name detection):
   ```
   pip install SpeechRecognition
   ```
4. **librosa** and **sounddevice** for non-speech sound classification:
   ```
   pip install librosa sounddevice numpy
   ```
5. **OpenClaw** daemon running on your local machine and paired with your R1.

If you prefer a lighter setup without sound classification, you can use the manual trigger mode described below.

## Installation

1. Clone or copy `caption-mirror-skill/` to your OpenClaw skills directory (typically `~/.openclaw/skills/caption-mirror/`).
2. Register the skill in your OpenClaw config (`~/.openclaw/config.json`):
   ```json
   {
     "skills": [
       { "name": "caption-mirror", "entry": "skills/caption-mirror/monitor.py" }
     ]
   }
   ```
3. Restart the OpenClaw daemon:
   ```
   openclaw restart
   ```

## Directory layout

```
caption-mirror-skill/
├── monitor.py          # Main skill entry point
├── detectors/
│   ├── alarm.py        # Frequency-band alarm/siren detector
│   ├── doorbell.py     # Doorbell tone pattern matcher
│   ├── name.py         # Speech-based name detection
│   └── phone.py        # Phone ring frequency detector
├── config.json         # User configuration (your name, sensitivity)
└── requirements.txt    # Python dependencies
```

## Configuration

Edit `config.json` before starting:

```json
{
  "your_name": "Alex",
  "sensitivity": 0.7,
  "microphone_device_index": null,
  "cooldown_seconds": 5,
  "enabled_alerts": ["alarm", "doorbell", "name", "phone"]
}
```

- `your_name`: The name to listen for (used by the name detector).
- `sensitivity`: Detection threshold 0.0–1.0. Lower = more sensitive (more false positives). Default 0.7 is a good starting point.
- `microphone_device_index`: Leave `null` to use system default, or set to a specific device index from `python -m sounddevice`.
- `cooldown_seconds`: Minimum seconds between repeated alerts for the same type.
- `enabled_alerts`: Array of alert IDs to activate. These are overridden per-session by whatever you enable in the R1 app.

## How it communicates with the R1

OpenClaw uses a shared storage key (`openclaw:cmd` / `openclaw:resp`) as a lightweight pub/sub bus between the R1 WebView and your local machine. The R1 writes a command, this skill reads it and writes back a response.

Commands this skill handles:

| Command         | Description                                              |
|-----------------|----------------------------------------------------------|
| `monitor_start` | Begin ambient monitoring. Params: `alerts` (string[]).   |
| `poll_alerts`   | Return any triggered alert since last poll.              |
| `monitor_stop`  | Stop ambient monitoring.                                 |

Response format for `poll_alerts`:
```json
{
  "status": "done",
  "ts": 1718000000000,
  "data": {
    "triggered": "alarm"
  }
}
```
`triggered` is the alert ID string, or `null` if nothing triggered since the last poll.

## Manual trigger mode (no microphone required)

If you do not want to run a local microphone listener, you can manually trigger LED alerts from your machine using the OpenClaw CLI:

```bash
# Trigger a doorbell alert on the R1
openclaw write openclaw:resp '{"status":"done","ts":TIMESTAMP,"data":{"triggered":"doorbell"}}'
```

Replace `TIMESTAMP` with the current Unix milliseconds. This is useful for testing or for integrating your own smart-home events (e.g., from Home Assistant or Node-RED).

## Privacy and security

- Audio is processed **entirely locally** — nothing is sent to any server or third-party service.
- The microphone stream is never recorded; only the detection result (a string ID) is written to shared storage.
- Shared storage is local to your machine and the paired R1 device.
- No private data, credentials, or personal information leave your local machine.

## Troubleshooting

**Alerts not triggering:**
- Confirm OpenClaw daemon is running: `openclaw status`
- Check that the skill is registered: `openclaw skills list`
- Run `monitor.py` directly and check stdout for detection logs.
- Verify your microphone is working: `python -c "import sounddevice; print(sounddevice.query_devices())"`

**Too many false positives:**
- Increase `sensitivity` in `config.json` (e.g., 0.85).
- Increase `cooldown_seconds` to reduce repeated alerts.

**Name detection not working:**
- Ensure `SpeechRecognition` is installed and your machine has internet access (it uses Google STT for name detection by default).
- For offline name detection, configure `name_detector_backend: "vosk"` and install the Vosk model.

**PyAudio install fails on Windows:**
- Download the prebuilt wheel from https://www.lfd.uci.edu/~gohlke/pythonlibs/#pyaudio and install with `pip install <wheel_file>.whl`.
