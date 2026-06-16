---
name: plant-doctor
description: OpenClaw skill for PlantDoctor R1 Creation. Captures camera frames, sends them to an LLM vision model for plant health diagnosis, generates species-specific care cards, compares historical diagnoses for progress tracking, and manages care-reminder scheduling.
version: 1.0.0
author: rabbit-r1-skillz
---

# PlantDoctor — OpenClaw Skill

The PlantDoctor R1 Creation communicates with your local machine via the OpenClaw shared-storage bridge. This skill listens for commands written by the R1 and responds with LLM-generated plant diagnoses, care cards, and trend comparisons.

## What This Skill Does

| Command | Trigger | Local Action |
|---|---|---|
| `diagnose` | User presses PTT on home screen | Captures camera frame → sends to vision LLM → returns structured diagnosis JSON |
| `carecard` | User long-presses roster item | Sends species name to LLM → returns structured care guide JSON |
| `compare` | Shown after diagnosis when history exists | Sends two diagnosis summaries to LLM → returns trend JSON |
| `schedule-reminder` | Automatically on new plant creation | Creates a system notification or calendar event 7 days out |
| `update-schedule` | On startup, for plants with care schedules | Updates reminder intervals per plant |

## Prerequisites

1. **OpenClaw** — Install and run the [OpenClaw](https://github.com/OpenClaw/openclaw) daemon on your local machine. It polls a shared R1 storage key and dispatches commands to skill handlers.

2. **Python 3.10+** or **Node.js 18+** — The skill handler runs as a local script.

3. **Anthropic API key** — Vision diagnosis and care card generation use Claude claude-sonnet-4-6 (or higher). Set `ANTHROPIC_API_KEY` in your environment.

4. **Camera access** — The skill needs access to your device camera or the R1's camera feed via the OpenClaw camera bridge. Grant camera permissions to the OpenClaw process.

## Installation

```bash
# Clone or copy this skill into your OpenClaw skills directory
cp -r plant-doctor/ ~/.openclaw/skills/plant-doctor/

# Install Python dependencies
pip install anthropic pillow requests

# Or Node.js
npm install @anthropic-ai/sdk sharp
```

## Configuration

Create `~/.openclaw/skills/plant-doctor/config.json`:

```json
{
  "anthropic_model": "claude-sonnet-4-6",
  "vision_model": "claude-sonnet-4-6",
  "camera_source": "r1",
  "reminder_backend": "system",
  "reminder_backends_available": ["system", "google_calendar", "none"],
  "diagnosis_history_days": 90
}
```

**`camera_source`** options:
- `"r1"` — Use the R1's built-in camera feed (requires OpenClaw camera bridge v0.4+)
- `"webcam"` — Use your local machine's webcam (user points device at plant)
- `"upload"` — Prompt user to upload a photo via a local web interface

**`reminder_backend`** options:
- `"system"` — macOS/Windows/Linux system notifications
- `"google_calendar"` — Creates calendar events (requires Google Calendar credentials)
- `"none"` — Disables reminders

## Skill Handler (`handler.py`)

The OpenClaw daemon calls `handler.py` with the command payload. A minimal implementation:

```python
import anthropic
import base64
import json
import sys

client = anthropic.Anthropic()

def diagnose(payload: dict) -> dict:
    """Capture plant image and run vision diagnosis."""
    image_b64 = capture_camera_frame(payload.get("camera_source", "r1"))
    system_prompt = payload["systemPrompt"]
    plant_name = payload.get("plantName", "the plant")
    species_hint = payload.get("speciesHint", "")
    history_hint = payload.get("historyHint", "")

    user_message = (
        f"Please diagnose the health of {plant_name} shown in this photo."
        f"{species_hint}{history_hint}"
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=512,
        system=system_prompt,
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": "image/jpeg",
                            "data": image_b64,
                        },
                    },
                    {"type": "text", "text": user_message},
                ],
            }
        ],
    )
    return {"result": response.content[0].text}


def carecard(payload: dict) -> dict:
    """Generate a species-specific care card."""
    species = payload.get("species", "houseplant")
    system_prompt = payload["systemPrompt"]

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=512,
        system=system_prompt,
        messages=[
            {"role": "user", "content": f"Generate a care card for: {species}"}
        ],
    )
    return {"result": response.content[0].text}


def compare(payload: dict) -> dict:
    """Compare two diagnoses and return trend."""
    prev = payload.get("prev", {})
    curr = payload.get("curr", {})
    system_prompt = payload["systemPrompt"]

    user_msg = (
        f"Previous diagnosis: {prev.get('type', 'unknown')} — {prev.get('summary', '')}\n"
        f"Current diagnosis: {curr.get('type', 'unknown')} — {curr.get('summary', '')}"
    )

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=128,
        system=system_prompt,
        messages=[{"role": "user", "content": user_msg}],
    )
    return {"result": response.content[0].text}


def schedule_reminder(payload: dict) -> dict:
    """Schedule a care reminder for a plant."""
    plant_name = payload.get("plantName", "your plant")
    interval_days = payload.get("intervalDays", 7)
    # Implement with your chosen reminder backend
    # e.g., macOS: subprocess.run(["osascript", "-e", f'display notification...'])
    return {"scheduled": True, "intervalDays": interval_days}


HANDLERS = {
    "diagnose": diagnose,
    "carecard": carecard,
    "compare": compare,
    "schedule-reminder": schedule_reminder,
    "update-schedule": lambda p: {"ok": True},
}

if __name__ == "__main__":
    payload = json.loads(sys.argv[1])
    command = payload.get("command")
    handler = HANDLERS.get(command)
    if handler:
        result = handler(payload.get("params", {}))
        print(json.dumps({"status": "done", "data": result}))
    else:
        print(json.dumps({"status": "error", "data": {"error": f"Unknown command: {command}"}}))
```

## Camera Frame Capture

The `capture_camera_frame()` function depends on your setup:

```python
def capture_camera_frame(source: str) -> str:
    """Return base64-encoded JPEG of the current camera view."""
    if source == "webcam":
        import cv2
        cap = cv2.VideoCapture(0)
        ret, frame = cap.read()
        cap.release()
        if not ret:
            raise RuntimeError("Webcam capture failed")
        _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
        return base64.b64encode(buf.tobytes()).decode()

    if source == "r1":
        # OpenClaw camera bridge: reads the latest frame from R1 camera feed
        # Requires OpenClaw >= 0.4 with camera_bridge enabled in openclaw.yaml
        from openclaw import camera_bridge
        frame_bytes = camera_bridge.latest_frame()
        return base64.b64encode(frame_bytes).decode()

    raise ValueError(f"Unknown camera source: {source}")
```

## Data Storage

PlantDoctor stores all data on the R1 itself via `window.storage`. No plant data is written to your local machine. The OpenClaw skill is stateless — it only processes and returns results. Diagnosis history, care cards, and the plant roster persist on-device.

## Privacy

- Camera frames are sent to the Anthropic API for vision analysis. They are not stored by this skill locally.
- Plant names and species are included in API prompts. Do not include personally identifying information in plant names.
- Review Anthropic's [privacy policy](https://www.anthropic.com/privacy) for data handling details.

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| "OpenClaw unavailable" toast | OpenClaw daemon not running | Start with `openclaw start` |
| Diagnosis returns "unknown" | Camera capture failed or dark image | Ensure good lighting; check camera permissions |
| Care card is generic | Species name not recognized | Use the common name (e.g., "pothos" not "Epipremnum aureum") |
| Reminder not firing | Reminder backend misconfigured | Check `config.json` and backend permissions |
| Timeout after 45s | Slow API response | Check network; Anthropic API status |
