---
name: sky-read
description: "Astronomy assistant for the Rabbit R1. Identifies stars, constellations, planets, and cloud types from camera images. Provides real-time ephemeris data, ISS pass predictions, moon phase tracking, satellite ID, and a nightly viewing plan."
version: 1.0.0
author: rabbit-r1-skillz
---

# SkyRead — OpenClaw Skill

SkyRead bridges the Rabbit R1 to your local machine for live astronomy data. The R1 handles display, TTS, and PTT interaction. OpenClaw on your machine handles camera vision analysis, ephemeris lookups, ISS predictions, and satellite identification.

---

## What SkyRead does

| Feature | How it works |
|---|---|
| Sky scan (day) | Camera frame → vision LLM → cloud type + weather forecast |
| Sky scan (night) | Camera frame → vision LLM → star/constellation/planet ID with overlay labels |
| Tonight's view | OpenClaw queries ephemeris API → nightly viewing plan with rise/set times |
| ISS tracker | OpenClaw fetches ISS TLE data → calculates next visible pass for your location |
| Satellite ID | R1 accelerometer + camera motion → OpenClaw matches against live TLE catalog |
| Moon phase | Computed on-device (no OpenClaw needed) |
| Observation log | Stored in R1 creationStorage — persists between sessions |

---

## Prerequisites

### 1. OpenClaw

Install and run OpenClaw on your local machine. OpenClaw is the bridge that polls `creationStorage` for commands and writes responses back.

- Repo: [OpenClaw](https://github.com/rabbit-r1-community/openclaw) (community project)
- Follow OpenClaw's setup instructions before configuring this skill.

### 2. Python dependencies

```bash
pip install requests ephem skyfield astropy
```

- `requests` — HTTP calls to ISS/ephemeris APIs
- `ephem` — fast astronomical computations
- `skyfield` — TLE-based satellite tracking
- `astropy` — coordinate transforms and time handling

### 3. Vision LLM access

Sky scan requires a vision-capable LLM. Recommended options:

**Option A — Claude claude-sonnet-4-6 (Anthropic API)**
```bash
export ANTHROPIC_API_KEY=your_key_here
```

**Option B — OpenAI GPT-4o**
```bash
export OPENAI_API_KEY=your_key_here
export SKYREAD_LLM=openai
```

**Option C — Ollama with LLaVA (fully local, no API key)**
```bash
ollama pull llava:13b
export SKYREAD_LLM=ollama
export SKYREAD_OLLAMA_MODEL=llava:13b
```

### 4. Camera access

OpenClaw must be able to capture a still frame from your camera when the R1 sends a `scan-sky` command. The camera should be facing the same direction as the R1 when you scan. Webcam or USB camera works.

```bash
# Test camera access
python -c "import cv2; c=cv2.VideoCapture(0); print(c.isOpened())"
```

If that prints `True`, you're set.

---

## OpenClaw skill registration

Create the file `~/.openclaw/skills/sky-read.py` (or wherever your OpenClaw looks for skills):

```python
"""
SkyRead OpenClaw skill — handles all sky-read commands from the R1.
"""

import os, json, base64, datetime, math, requests, cv2, tempfile
from pathlib import Path

# ── CONFIG ────────────────────────────────────────────────────────────────────
LLM_BACKEND = os.getenv('SKYREAD_LLM', 'anthropic')  # anthropic | openai | ollama
ANTHROPIC_KEY = os.getenv('ANTHROPIC_API_KEY', '')
OPENAI_KEY    = os.getenv('OPENAI_API_KEY', '')
OLLAMA_MODEL  = os.getenv('SKYREAD_OLLAMA_MODEL', 'llava:13b')

# ISS TLE source (no API key needed)
ISS_TLE_URL   = 'https://celestrak.org/SATCAT/TLE.php?CATNR=25544'
N2YO_API_KEY  = os.getenv('N2YO_API_KEY', '')   # optional — improves pass predictions
# Free key: https://www.n2yo.com/api/

SKILL_NAME = 'sky-read'


def handle(command: str, params: dict) -> dict:
    """Dispatch incoming commands from the R1."""
    if command == 'scan-sky':
        return cmd_scan_sky(params)
    elif command == 'tonight':
        return cmd_tonight(params)
    elif command == 'iss-pass':
        return cmd_iss_pass(params)
    elif command == 'sat-id':
        return cmd_sat_id(params)
    elif command == 'get-location':
        return cmd_get_location(params)
    else:
        return {'error': f'Unknown command: {command}'}


# ── SCAN SKY ─────────────────────────────────────────────────────────────────
def cmd_scan_sky(params: dict) -> dict:
    mode         = params.get('mode', 'night')
    system_prompt = params.get('systemPrompt', '')
    tilt_deg     = params.get('tiltDeg', 45)
    location     = params.get('location')

    # Capture camera frame
    img_b64 = capture_camera_frame()
    if not img_b64:
        return {'error': 'Camera capture failed'}

    # Add location context to prompt if available
    location_hint = ''
    if location and location.get('lat') and location.get('lon'):
        location_hint = f'\nObserver location: {location.get("name", "")} ({location["lat"]:.2f}°, {location["lon"]:.2f}°). '
        if mode == 'night':
            location_hint += f'Camera tilt: {tilt_deg}° from vertical.'

    full_prompt = system_prompt + location_hint

    # Send to vision LLM
    result = call_vision_llm(img_b64, full_prompt)
    return {'result': result}


def capture_camera_frame() -> str:
    """Capture a JPEG from the first available camera, return base64."""
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        return ''
    ret, frame = cap.read()
    cap.release()
    if not ret:
        return ''
    # Encode to JPEG, then base64
    success, buf = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
    if not success:
        return ''
    return base64.b64encode(buf.tobytes()).decode()


def call_vision_llm(img_b64: str, prompt: str) -> str:
    """Send image + prompt to the configured vision LLM, return raw text."""
    if LLM_BACKEND == 'anthropic':
        return _anthropic_vision(img_b64, prompt)
    elif LLM_BACKEND == 'openai':
        return _openai_vision(img_b64, prompt)
    elif LLM_BACKEND == 'ollama':
        return _ollama_vision(img_b64, prompt)
    else:
        return json.dumps({'error': 'No LLM backend configured'})


def _anthropic_vision(img_b64: str, prompt: str) -> str:
    resp = requests.post(
        'https://api.anthropic.com/v1/messages',
        headers={
            'x-api-key': ANTHROPIC_KEY,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
        },
        json={
            'model': 'claude-sonnet-4-6',
            'max_tokens': 1024,
            'messages': [{
                'role': 'user',
                'content': [
                    {'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': img_b64}},
                    {'type': 'text', 'text': prompt},
                ],
            }],
        },
        timeout=45,
    )
    resp.raise_for_status()
    return resp.json()['content'][0]['text']


def _openai_vision(img_b64: str, prompt: str) -> str:
    resp = requests.post(
        'https://api.openai.com/v1/chat/completions',
        headers={'Authorization': f'Bearer {OPENAI_KEY}', 'Content-Type': 'application/json'},
        json={
            'model': 'gpt-4o',
            'max_tokens': 1024,
            'messages': [{
                'role': 'user',
                'content': [
                    {'type': 'image_url', 'image_url': {'url': f'data:image/jpeg;base64,{img_b64}'}},
                    {'type': 'text', 'text': prompt},
                ],
            }],
        },
        timeout=45,
    )
    resp.raise_for_status()
    return resp.json()['choices'][0]['message']['content']


def _ollama_vision(img_b64: str, prompt: str) -> str:
    resp = requests.post(
        'http://localhost:11434/api/generate',
        json={
            'model': OLLAMA_MODEL,
            'prompt': prompt,
            'images': [img_b64],
            'stream': False,
        },
        timeout=90,
    )
    resp.raise_for_status()
    return resp.json()['response']


# ── TONIGHT'S VIEW ─────────────────────────────────────────────────────────
def cmd_tonight(params: dict) -> dict:
    """Generate a nightly viewing plan using ephem + current date."""
    location = params.get('location')
    ts       = params.get('timestamp', 0) / 1000

    try:
        import ephem
        events = build_tonight_events(location, ts)
        return {'events': events}
    except ImportError:
        return {'events': build_fallback_tonight()}


def build_tonight_events(location, ts) -> list:
    import ephem

    now = datetime.datetime.fromtimestamp(ts) if ts else datetime.datetime.utcnow()
    obs = ephem.Observer()

    if location and location.get('lat'):
        obs.lat  = str(location['lat'])
        obs.long = str(location['lon'])
    else:
        # Default: New York
        obs.lat  = '40.7128'
        obs.long = '-74.0060'

    obs.date = now
    obs.horizon = '-6'  # Civil twilight

    events = []

    # Sunset
    sun = ephem.Sun()
    sun.compute(obs)
    try:
        sunset_dt = ephem.localtime(obs.next_setting(sun))
        events.append({
            'name': 'Sunset',
            'icon': '🌅',
            'time': sunset_dt.strftime('%-I:%M %p'),
            'desc': 'Astronomical twilight ends ~90 minutes after sunset.',
            'type': 'event',
        })
    except Exception:
        pass

    # Moon
    moon = ephem.Moon()
    moon.compute(obs)
    illum_pct = round(moon.moon_phase * 100)
    try:
        moonrise_dt = ephem.localtime(obs.next_rising(moon))
        events.append({
            'name': 'Moon Rise',
            'icon': get_moon_phase_icon(illum_pct),
            'time': moonrise_dt.strftime('%-I:%M %p'),
            'desc': f'{illum_pct}% illuminated. Magnitude {moon.mag:.1f}.',
            'type': 'moon',
        })
    except Exception:
        events.append({
            'name': 'Moon',
            'icon': get_moon_phase_icon(illum_pct),
            'time': 'Overhead',
            'desc': f'{illum_pct}% illuminated.',
            'type': 'moon',
        })

    # Planets
    planet_map = [
        ('Jupiter', ephem.Jupiter(), '🪐'),
        ('Saturn',  ephem.Saturn(),  '🪐'),
        ('Mars',    ephem.Mars(),    '🔴'),
        ('Venus',   ephem.Venus(),   '⚪'),
    ]
    for name, body, icon in planet_map:
        body.compute(obs)
        alt_deg = math.degrees(float(body.alt))
        if alt_deg > 10:
            events.append({
                'name': name,
                'icon': icon,
                'time': 'Visible tonight',
                'desc': f'Altitude: {alt_deg:.0f}°. Magnitude {body.mag:.1f}. {"Excellent" if body.mag < 0 else "Good"} naked-eye visibility.',
                'type': 'planet',
            })

    # ISS pass (via TLE)
    iss_pass = get_iss_next_pass(location)
    if iss_pass:
        events.append(iss_pass)

    # Static constellations (season-based)
    for ev in get_seasonal_constellations(now):
        events.append(ev)

    return events[:8]  # Cap at 8 events


def get_moon_phase_icon(illum: int) -> str:
    if illum < 5:   return '🌑'
    if illum < 35:  return '🌒'
    if illum < 60:  return '🌓'
    if illum < 97:  return '🌔'
    return '🌕'


def get_seasonal_constellations(dt: datetime.datetime) -> list:
    month = dt.month
    if month in (11, 12, 1, 2):
        return [
            {'name': 'Orion', 'icon': '⭐', 'time': 'Evening',  'desc': 'The Hunter — belt stars visible high in the south.', 'type': 'constellation'},
            {'name': 'Pleiades', 'icon': '✨', 'time': 'All night', 'desc': 'Seven Sisters cluster high in the southwest.', 'type': 'cluster'},
        ]
    elif month in (3, 4, 5):
        return [
            {'name': 'Leo', 'icon': '⭐', 'time': 'Evening', 'desc': 'The Lion — Regulus marks the lion\'s heart in the south.', 'type': 'constellation'},
            {'name': 'Virgo', 'icon': '⭐', 'time': 'Midnight', 'desc': 'The Maiden — Spica is the brightest star, near Jupiter.', 'type': 'constellation'},
        ]
    elif month in (6, 7, 8):
        return [
            {'name': 'Scorpius', 'icon': '⭐', 'time': 'Evening',  'desc': 'The Scorpion — Antares glows red in the south.', 'type': 'constellation'},
            {'name': 'Summer Triangle', 'icon': '✨', 'time': 'All night', 'desc': 'Vega, Deneb, and Altair form this prominent asterism overhead.', 'type': 'asterism'},
        ]
    else:
        return [
            {'name': 'Pegasus', 'icon': '⭐', 'time': 'Evening', 'desc': 'The Great Square of Pegasus dominates the southern sky.', 'type': 'constellation'},
            {'name': 'Andromeda', 'icon': '🌌', 'time': 'Overhead', 'desc': 'M31 Andromeda Galaxy visible as a faint smudge to the naked eye under dark skies.', 'type': 'galaxy'},
        ]


def build_fallback_tonight() -> list:
    return [
        {'name': 'Sunset',       'icon': '🌅', 'time': '8:12 PM',  'desc': 'Astronomical twilight ends approximately 90 minutes after sunset.',            'type': 'event'},
        {'name': 'Moon Rise',    'icon': '🌔', 'time': '9:34 PM',  'desc': 'Waxing gibbous moon, 74% illuminated. Magnitude -11.',                          'type': 'moon'},
        {'name': 'Jupiter',      'icon': '🪐', 'time': 'All night', 'desc': 'Brightest point of light in the southeast. Magnitude -2.8. Cannot be missed.', 'type': 'planet'},
        {'name': 'Orion',        'icon': '⭐', 'time': '9:00 PM',  'desc': 'Rising in the east. The three belt stars are unmistakable.',                    'type': 'constellation'},
        {'name': 'ISS Pass',     'icon': '🛸', 'time': '10:23 PM', 'desc': 'Brief pass from northwest to southeast. 4-5 minutes visible. Magnitude -3.',   'type': 'satellite'},
        {'name': 'Pleiades',     'icon': '✨', 'time': '8:45 PM',  'desc': 'High in the southwest — the Seven Sisters open cluster.',                       'type': 'cluster'},
    ]


# ── ISS PASS PREDICTION ────────────────────────────────────────────────────
def cmd_iss_pass(params: dict) -> dict:
    location = params.get('location')
    result   = get_iss_next_pass(location)
    if result:
        return {'pass': {
            'nextPass':  result['time'],
            'details':   result['desc'],
            'secondary': 'Track from northwest. The ISS moves faster than any airplane — a continuous, non-blinking point of light.',
        }}
    return {'pass': None}


def get_iss_next_pass(location) -> dict | None:
    # Try N2YO API if key is configured
    if N2YO_API_KEY and location and location.get('lat'):
        try:
            url = (
                f'https://api.n2yo.com/rest/v1/satellite/visualpasses/25544/'
                f'{location["lat"]}/{location["lon"]}/0/2/300/'
                f'&apiKey={N2YO_API_KEY}'
            )
            resp = requests.get(url, timeout=10)
            resp.raise_for_status()
            passes = resp.json().get('passes', [])
            if passes:
                p = passes[0]
                start_dt = datetime.datetime.fromtimestamp(p['startUTC'])
                return {
                    'name': 'ISS Pass',
                    'icon': '🛸',
                    'time': start_dt.strftime('%-I:%M %p'),
                    'desc': (f'Visible for {p["duration"]}s. Max elevation: {p["maxEl"]:.0f}°. '
                             f'Magnitude: {p["maxEl"] / 10 - 4:.1f} (brighter at higher elevation).'),
                    'type': 'satellite',
                }
        except Exception:
            pass

    # Fallback: skyfield TLE calculation
    try:
        from skyfield.api import Topos, load, EarthSatellite
        from skyfield import api as sf_api

        tle_resp = requests.get(ISS_TLE_URL, timeout=10)
        tle_resp.raise_for_status()
        lines = [l.strip() for l in tle_resp.text.strip().splitlines() if l.strip()]
        if len(lines) >= 3:
            iss = EarthSatellite(lines[1], lines[2], lines[0])
            ts  = load.timescale()
            lat = float(location['lat']) if location and location.get('lat') else 40.71
            lon = float(location['lon']) if location and location.get('lon') else -74.01
            loc = sf_api.wgs84.latlon(lat, lon)
            t0  = ts.now()
            t1  = ts.tt_jd(t0.tt + 1)  # next 24 hours
            times, events = iss.find_events(loc, t0, t1, altitude_degrees=10)
            for ti, ev in zip(times, events):
                if ev == 0:  # rise
                    utc_dt  = ti.utc_datetime()
                    local_dt = utc_dt.replace(tzinfo=datetime.timezone.utc).astimezone()
                    return {
                        'name': 'ISS Pass',
                        'icon': '🛸',
                        'time': local_dt.strftime('%-I:%M %p'),
                        'desc': 'Pass calculated from TLE data. Visible for 3-8 minutes depending on orbital geometry.',
                        'type': 'satellite',
                    }
    except Exception:
        pass

    return None


# ── SATELLITE IDENTIFICATION ───────────────────────────────────────────────
def cmd_sat_id(params: dict) -> dict:
    """Identify a moving light using TLE data and accelerometer-derived heading."""
    accel_data = params.get('accelData', {})
    location   = params.get('location')
    ts         = params.get('timestamp', 0) / 1000

    # Derive rough heading from accelerometer (simplified)
    x = accel_data.get('x', 0)
    y = accel_data.get('y', 0)
    z = accel_data.get('z', -1)
    heading_deg = math.degrees(math.atan2(x, y)) % 360
    alt_deg     = 90 - math.degrees(math.atan2(math.sqrt(x*x + y*y), abs(z)))

    # Fetch active satellites and find candidates near that heading/altitude
    try:
        lat = float(location['lat']) if location and location.get('lat') else 40.71
        lon = float(location['lon']) if location and location.get('lon') else -74.01

        # Try common bright satellites
        candidates = fetch_bright_sats(lat, lon, ts, heading_deg, alt_deg)
        if candidates:
            sat = candidates[0]
            return {'satellite': {
                'name':  sat['name'],
                'desc':  sat['desc'],
                'speed': f'Speed: ~{sat["speed"]:,} km/h',
            }}
    except Exception:
        pass

    return {'satellite': {
        'name':  'Unknown LEO Satellite',
        'desc':  f'Moving object at approximately {alt_deg:.0f}° elevation, heading {heading_deg:.0f}°. Likely ISS or Starlink train.',
        'speed': 'Low Earth Orbit: ~27,600 km/h',
    }}


def fetch_bright_sats(lat, lon, ts, heading, alt) -> list:
    from skyfield.api import load, wgs84, EarthSatellite

    # Top bright satellites TLE source
    url  = 'https://celestrak.org/SATCAT/TLE.php?GROUP=visual&FORMAT=tle'
    resp = requests.get(url, timeout=8)
    resp.raise_for_status()
    lines = [l.strip() for l in resp.text.strip().splitlines() if l.strip()]

    sf_ts  = load.timescale()
    t0     = sf_ts.from_datetime(datetime.datetime.fromtimestamp(ts, tz=datetime.timezone.utc))
    obs_loc = wgs84.latlon(lat, lon)

    candidates = []
    i = 0
    while i + 2 < len(lines):
        name_line = lines[i]
        tle1      = lines[i+1]
        tle2      = lines[i+2]
        i += 3
        try:
            sat    = EarthSatellite(tle1, tle2, name_line)
            diff   = sat - obs_loc
            pos    = diff.at(t0)
            alt_r, az_r, _ = pos.altaz()
            sat_alt = alt_r.degrees
            sat_az  = az_r.degrees
            if sat_alt > 10:
                score = abs(sat_alt - alt) + abs((sat_az - heading) % 360)
                speed = 28000  # approximate LEO speed
                candidates.append({
                    'name':  name_line.strip(),
                    'alt':   sat_alt,
                    'az':    sat_az,
                    'score': score,
                    'speed': speed,
                    'desc':  f'Altitude {sat_alt:.0f}°, azimuth {sat_az:.0f}°. Orbital match based on current TLE data.',
                })
        except Exception:
            pass

    candidates.sort(key=lambda c: c['score'])
    return candidates[:3]


# ── LOCATION ──────────────────────────────────────────────────────────────
def cmd_get_location(params: dict) -> dict:
    """Return location from IP geolocation as a fallback (no GPS)."""
    try:
        resp = requests.get('https://ipinfo.io/json', timeout=6)
        resp.raise_for_status()
        data = resp.json()
        loc_str = data.get('loc', '40.7128,-74.0060')
        lat, lon = map(float, loc_str.split(','))
        return {'location': {
            'lat':  lat,
            'lon':  lon,
            'name': f"{data.get('city', '')}, {data.get('region', '')}",
        }}
    except Exception:
        return {'location': None}
```

---

## Registering the skill

In your OpenClaw config (`~/.openclaw/config.json` or equivalent), add:

```json
{
  "skills": [
    {
      "name": "sky-read",
      "path": "~/.openclaw/skills/sky-read.py",
      "entry": "handle",
      "commands": ["scan-sky", "tonight", "iss-pass", "sat-id", "get-location"]
    }
  ]
}
```

Then restart OpenClaw:

```bash
openclaw restart
```

---

## Environment variables summary

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | One of the three LLM options | Claude claude-sonnet-4-6 vision |
| `OPENAI_API_KEY`    | One of the three LLM options | GPT-4o vision |
| `SKYREAD_LLM`       | Optional (default: `anthropic`) | `anthropic`, `openai`, or `ollama` |
| `SKYREAD_OLLAMA_MODEL` | Only if using Ollama | e.g. `llava:13b` |
| `N2YO_API_KEY`      | Optional — improves ISS data | Free at n2yo.com/api |

---

## Offline mode

SkyRead works without OpenClaw using cached constellation data and on-device moon phase calculations. Features that degrade gracefully:

| Feature | Offline behavior |
|---|---|
| Sky scan | Shows a cached offline object from a curated list |
| Tonight's view | Shows a pre-built seasonal event list |
| ISS tracker | Shows estimated pass time (not location-specific) |
| Satellite ID | Shows generic LEO satellite description |
| Moon phase | Fully functional — computed on-device |
| Observation log | Fully functional — stored on R1 |

---

## Night sky red-light mode

SkyRead intentionally keeps the LED border off (`transparent`) during night sky use to protect dark adaptation. The LED briefly flashes amber on day-mode scan confirmations. This is intentional behavior for astronomical observation.

---

## Troubleshooting

**Camera not detected:**
- Check `SKYREAD_CAMERA_INDEX` (default 0) — try 1 or 2 if you have multiple cameras.
- On Linux: `ls /dev/video*` to list available cameras.

**LLM not responding:**
- Verify your API key is set and the model name is correct.
- Check network connectivity from the machine running OpenClaw.

**ISS pass times wrong:**
- Verify your location is being sent correctly (check OpenClaw logs).
- Register a free N2YO API key for more accurate predictions.

**Satellite ID returns generic result:**
- This feature depends on `skyfield` and live TLE data from Celestrak.
- Ensure `pip install skyfield` succeeded.
- TLE data requires internet access at identification time.
