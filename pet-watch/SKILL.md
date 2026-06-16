---
name: pet-watch
description: OpenClaw skill for PetWatch — pet food bowl monitor. Captures camera images, runs vision AI analysis for bowl fill level and pet presence, reads weight scales, triggers GPIO relay for treat dispenser, and runs scheduled checks.
version: 1.0.0
author: rabbit-r1-skillz
---

# PetWatch — OpenClaw Skill

PetWatch uses your local machine's camera (via OpenClaw) to analyze your pet's food bowl, detect pet presence, read weight scales, and optionally trigger a treat dispenser relay. The R1 device sends capture commands; this skill handles image capture, vision AI, and GPIO.

---

## Prerequisites

- **Python 3.10+** on your local machine
- **OpenClaw** installed and running (`openclaw serve`)
- **OpenCV** (`pip install opencv-python`) for camera capture
- **Pillow** (`pip install Pillow`) for image encoding
- An **OpenAI API key** (or local LLM with vision support) for bowl analysis
- **RPi.GPIO** or **gpiozero** if you want the treat dispenser (Raspberry Pi only)
- A USB webcam or laptop camera pointed at your pet's bowl

---

## Setup

### 1. Install Python dependencies

```bash
pip install opencv-python Pillow openai
# For treat dispenser on Raspberry Pi:
pip install gpiozero
```

### 2. Set environment variables

```bash
export OPENAI_API_KEY="sk-..."      # Your OpenAI key for vision analysis
export PETWATCH_CAMERA_INDEX=0      # Camera index (0 = first webcam)
export PETWATCH_GPIO_PIN=17         # BCM pin for treat dispenser relay (Pi only)
```

### 3. Place the skill file

Copy `petwatch_skill.py` (below) into your OpenClaw skills directory, typically `~/.openclaw/skills/pet-watch.py`.

### 4. Restart OpenClaw

```bash
openclaw serve --reload
```

---

## Skill Implementation (petwatch_skill.py)

```python
import base64, io, os, time, json
import cv2
from PIL import Image

# Optional GPIO for treat dispenser
try:
    from gpiozero import OutputDevice
    _GPIO_AVAILABLE = True
except ImportError:
    _GPIO_AVAILABLE = False

from openai import OpenAI

_client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY", ""))
_cam_index = int(os.environ.get("PETWATCH_CAMERA_INDEX", "0"))
_gpio_pin  = int(os.environ.get("PETWATCH_GPIO_PIN", "17"))


def capture_frame():
    """Capture a single frame from the default camera."""
    cap = cv2.VideoCapture(_cam_index)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH,  1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
    time.sleep(0.5)  # allow auto-exposure to settle
    ret, frame = cap.read()
    cap.release()
    if not ret:
        raise RuntimeError("Camera capture failed — check PETWATCH_CAMERA_INDEX")
    # Convert BGR → RGB
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(rgb)
    # Resize thumbnail for embedding
    thumb = pil.copy()
    thumb.thumbnail((160, 120))
    buf = io.BytesIO()
    pil.save(buf, format="JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def analyze_image(b64_image: str, prompt: str) -> str:
    """Send image to OpenAI vision API and return text response."""
    response = _client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{b64_image}",
                            "detail": "low",   # saves tokens for simple bowl reads
                        },
                    },
                ],
            }
        ],
        max_tokens=120,
    )
    return response.choices[0].message.content.strip()


def dispense_treat():
    """Trigger GPIO relay for treat dispenser (100ms pulse)."""
    if not _GPIO_AVAILABLE:
        raise RuntimeError("gpiozero not installed — GPIO unavailable on this machine")
    relay = OutputDevice(_gpio_pin, active_high=False, initial_value=False)
    relay.on()
    time.sleep(0.1)
    relay.off()
    relay.close()


# ─── OpenClaw command handlers ─────────────────────────

def handle(command: str, params: dict) -> dict:
    """Entry point called by OpenClaw for every incoming command."""

    if command == "vision-analyze":
        mode   = params.get("mode", "bowl")
        prompt = params.get("prompt", "Describe what you see.")
        try:
            b64 = capture_frame()
            text = analyze_image(b64, prompt)
            return {"status": "ok", "text": text, "thumbnail": ""}
        except Exception as e:
            return {"status": "error", "error": str(e), "text": "UNKNOWN\nCamera or API error."}

    elif command == "dispense-treat":
        try:
            dispense_treat()
            return {"status": "ok", "success": True, "message": "Relay pulsed — treat dispensed!"}
        except Exception as e:
            return {"status": "error", "success": False, "message": str(e)}

    elif command == "scheduled-check":
        # Called by external scheduler (cron / OpenClaw scheduler)
        # Runs a bowl check and pushes result back via storage
        prompt = (
            "Look at this image of a pet food bowl. "
            "Reply with ONLY one of: FULL, HALF, QUARTER, EMPTY, UNTOUCHED on the first line. "
            "On the second line, one short sentence (max 15 words) describing what you see."
        )
        try:
            b64  = capture_frame()
            text = analyze_image(b64, prompt)
            lines = [l.strip() for l in text.split("\n") if l.strip()]
            level = lines[0].upper() if lines else "UNKNOWN"
            desc  = lines[1] if len(lines) > 1 else ""
            return {"status": "ok", "level": level, "desc": desc, "type": "petwatch-scheduled-check"}
        except Exception as e:
            return {"status": "error", "level": "UNKNOWN", "desc": str(e)}

    return {"status": "error", "error": f"Unknown command: {command}"}
```

---

## Hardware: Treat Dispenser Wiring (optional)

This is only needed if you want the treat dispenser feature. It requires a Raspberry Pi with GPIO access.

**Parts needed:**
- 1× 5V single-channel relay module
- 1× servo motor or small DC motor to activate your treat dispenser
- Jumper wires

**Wiring (BCM pin 17 = physical pin 11):**
```
Pi GPIO 17  →  Relay IN
Pi 5V       →  Relay VCC
Pi GND      →  Relay GND
Relay COM   →  Motor power +
Relay NC    →  not connected
Relay NO    →  Motor power in
```

When the relay fires (100ms pulse), it briefly connects power to the motor, spinning a wheel that drops a treat.

**Alternative:** Use a servo-based dispenser with `gpiozero.Servo` instead of `OutputDevice`.

---

## Scheduled Checks via OpenClaw Scheduler

To run automatic scheduled checks (matching what the R1 app sets), configure the OpenClaw scheduler:

```yaml
# ~/.openclaw/scheduler.yaml
jobs:
  - skill: pet-watch
    command: scheduled-check
    params: {}
    schedule: "@every 4h"    # Match what you set in PetWatch on R1
    push_type: petwatch-scheduled-check
```

The R1 app also sets up its own in-app timer while open. The OpenClaw scheduler runs checks even when the R1 app is closed, pushing results via the shared storage bridge.

---

## Camera Placement Tips

- Mount camera above the bowl at a 45° angle for best fill-level visibility
- Ensure consistent lighting — avoid windows that cause bright glare
- Bowl should fill at least 40% of the camera frame
- Test with `python -c "import cv2; cv2.imwrite('test.jpg', cv2.VideoCapture(0).read()[1])"` to verify camera works

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Camera capture failed" | Check `PETWATCH_CAMERA_INDEX` — try 0, 1, 2 |
| Vision returns UNKNOWN always | Improve lighting; make sure bowl is in frame |
| OpenAI API errors | Verify `OPENAI_API_KEY` is set and has billing |
| GPIO not available | Install `gpiozero` on Raspberry Pi; not available on Mac/Windows |
| OpenClaw timeout | Check `openclaw serve` is running; check firewall |
| Relay fires but no treat | Check motor wiring; verify relay NO/COM orientation |
