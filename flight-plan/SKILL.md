# FlightPlan — OpenClaw Skill

**Skill name:** `flight-plan`
**Version:** 1.0.0
**Author:** rabbit-r1-skillz
**Description:** Drone pre-flight checklist assistant with airspace authorization query (FAA LAANC / AirMap) and METAR/TAF weather brief.

---

## Overview

FlightPlan is an R1 Creation that assists UAV pilots with:
- Pre-flight and post-flight checklists (voice-driven, PTT per item)
- Airspace clearance check via spoken location (FAA LAANC, AirMap, or B4UFLY)
- METAR/TAF weather brief for the nearest aviation weather station
- Incident logging via voice during flight
- Drone profile management and persistent flight logs

The R1 Creation sends commands to this OpenClaw skill via shared storage. OpenClaw runs on the paired machine and handles the network I/O.

---

## OpenClaw Commands

The Creation sends commands via `R1.ocSend('flight-plan', COMMAND, params)` and reads responses via `R1.ocReceive()`.

### 1. `airspace-check`

Check airspace class and authorization status for a spoken location.

**Request params:**
```json
{
  "location": "Griffith Park, Los Angeles"
}
```

**Response `data`:**
```json
{
  "class": "G",
  "ceiling": 400,
  "auth": "none",
  "summary": "Class G airspace below 400 feet. No authorization required for recreational flight.",
  "nearest": null,
  "coords": { "lat": 34.1341, "lng": -118.2941 }
}
```

**`auth` values:**
| Value | Meaning |
|---|---|
| `"none"` | No authorization required (Class G / E < 400 ft) |
| `"required"` | LAANC authorization needed before flight |
| `"blocked"` | Flight prohibited (0-foot ceiling, TFR, restricted) |

**`class` values:** `G`, `E`, `D`, `C`, `B`, `A`, `restricted`, `TFR`

For restricted airspace with `auth: "blocked"`, include:
```json
{
  "nearest": "2.3 miles northeast — Class G, 400 feet available"
}
```

---

### 2. `weather-brief`

Fetch METAR and TAF for the nearest aviation weather station.

**Request params:**
```json
{
  "location": "Santa Monica, CA"
}
```

**Response `data`:**
```json
{
  "station": "KSMO",
  "time": "2026-06-14 14:52Z",
  "wind": "8 kts from 250°",
  "windOk": true,
  "visibility": "10 miles",
  "visOk": true,
  "ceiling": "Few clouds at 3500 ft",
  "ceilOk": true,
  "precip": "None",
  "precipOk": true,
  "temp": "22°C / 72°F",
  "verdict": "go",
  "summary": "Excellent conditions. Light winds from the southwest, clear visibility."
}
```

**`verdict` values:**
| Value | Condition |
|---|---|
| `"go"` | Wind < 15 kts, vis > 3 mi, ceiling > 500 ft, no precip |
| `"caution"` | Wind 15–25 kts, vis 1–3 mi, or ceiling 200–500 ft |
| `"nogo"` | Wind > 25 kts, vis < 1 mi, ceiling < 200 ft, or active precip |

**`windOk` / `visOk` / `ceilOk` / `precipOk`:** `true` = safe, `"warn"` = marginal, `false` = unsafe

---

## Full OpenClaw Implementation

```python
"""
flight-plan OpenClaw skill
Handles: airspace-check, weather-brief
"""

import json
import os
import time
import requests
from geopy.geocoders import Nominatim

AIRNOW_API_KEY  = os.environ.get("AIRNOW_API_KEY", "")      # optional
AVWX_API_KEY    = os.environ.get("AVWX_API_KEY", "")         # aviation weather
AIRMAP_API_KEY  = os.environ.get("AIRMAP_API_KEY", "")       # AirMap/Kittyhawk

geocoder = Nominatim(user_agent="flightplan-r1")


def geocode(location: str) -> tuple[float, float] | None:
    """Convert a spoken location to (lat, lng)."""
    try:
        loc = geocoder.geocode(location, timeout=10)
        if loc:
            return loc.latitude, loc.longitude
    except Exception:
        pass
    return None


# ── Airspace check ─────────────────────────────────────────────────────────

def check_airspace(location: str) -> dict:
    coords = geocode(location)
    if not coords:
        return {
            "class": "unknown",
            "ceiling": None,
            "auth": "required",
            "summary": "Could not determine location. Verify airspace manually before flight.",
        }

    lat, lng = coords

    # Primary: AirMap / Kittyhawk API
    if AIRMAP_API_KEY:
        return _airmap_check(lat, lng)

    # Fallback: FAA DroneZone public data (no key needed)
    return _faa_b4ufly_check(lat, lng)


def _airmap_check(lat: float, lng: float) -> dict:
    """Query AirMap Airspace API."""
    url = f"https://api.airmap.com/airspace/v2/search?latitude={lat}&longitude={lng}&radius=500"
    headers = {"X-API-Key": AIRMAP_API_KEY, "Accept": "application/json"}
    try:
        r = requests.get(url, headers=headers, timeout=10)
        r.raise_for_status()
        data = r.json().get("data", {})
        # Parse airspace classes from AirMap response
        airspaces = data.get("airspaces", [])
        classes = [a["type"] for a in airspaces]

        if "prohibited" in classes or "restricted" in classes:
            return {
                "class": "restricted",
                "ceiling": 0,
                "auth": "blocked",
                "summary": "Restricted airspace. Flight prohibited without explicit FAA waiver.",
                "nearest": _find_nearest_flyable(lat, lng),
            }
        if "controlled_airspace" in classes:
            # Check ceiling — if 0ft LAANC limit, blocked
            ceil = _get_laanc_ceiling(airspaces)
            if ceil == 0:
                return {
                    "class": "B",
                    "ceiling": 0,
                    "auth": "blocked",
                    "summary": "Class B airspace with 0-foot ceiling. LAANC authorization required.",
                    "nearest": _find_nearest_flyable(lat, lng),
                }
            return {
                "class": "D",
                "ceiling": ceil,
                "auth": "required",
                "summary": f"Controlled airspace. LAANC authorization required. Ceiling {ceil} feet.",
            }
        return {
            "class": "G",
            "ceiling": 400,
            "auth": "none",
            "summary": "Class G airspace below 400 feet. No authorization required for recreational flight.",
        }
    except Exception as e:
        return _fallback_response(str(e))


def _faa_b4ufly_check(lat: float, lng: float) -> dict:
    """Query FAA B4UFLY API (public, no key)."""
    url = f"https://b4ufly.aloft.ai/api/v1/briefing?lat={lat}&lon={lng}"
    try:
        r = requests.get(url, timeout=10)
        r.raise_for_status()
        data = r.json()
        status = data.get("status", "").upper()

        if status == "RED":
            return {
                "class": "restricted",
                "ceiling": 0,
                "auth": "blocked",
                "summary": data.get("advisory", "Flight not permitted in this area."),
                "nearest": _find_nearest_flyable(lat, lng),
            }
        if status == "YELLOW":
            return {
                "class": "D",
                "ceiling": data.get("ceiling_feet", 200),
                "auth": "required",
                "summary": data.get("advisory", "Authorization or notification required before flight."),
            }
        return {
            "class": "G",
            "ceiling": 400,
            "auth": "none",
            "summary": "No restrictions detected. Class G airspace, recreational flight below 400 feet permitted.",
            "coords": {"lat": lat, "lng": lng},
        }
    except Exception as e:
        return _fallback_response(str(e))


def _get_laanc_ceiling(airspaces: list) -> int:
    for a in airspaces:
        if "ceiling" in a.get("properties", {}):
            return int(a["properties"]["ceiling"])
    return 400


def _find_nearest_flyable(lat: float, lng: float) -> str:
    """Very rough heuristic — for real implementation, query nearest Class G polygon."""
    return "Approximately 2–5 miles from current location. Verify with B4UFLY app."


def _fallback_response(err: str) -> dict:
    return {
        "class": "unknown",
        "ceiling": None,
        "auth": "required",
        "summary": f"Airspace data unavailable ({err[:60]}). Consult FAA B4UFLY or AirMap before flying.",
    }


# ── Weather brief ─────────────────────────────────────────────────────────

def weather_brief(location: str) -> dict:
    coords = geocode(location)
    if not coords:
        return {
            "station": "unknown",
            "time": "",
            "verdict": "caution",
            "summary": "Could not find location. Check weather manually via aviationweather.gov.",
            "wind": "unknown", "windOk": "warn",
            "visibility": "unknown", "visOk": "warn",
            "ceiling": "unknown", "ceilOk": "warn",
            "precip": "unknown", "precipOk": "warn",
            "temp": "unknown",
        }

    lat, lng = coords

    # Use AVWX for clean structured METAR
    if AVWX_API_KEY:
        return _avwx_brief(lat, lng)

    # Fallback: aviationweather.gov ADDS API (public)
    return _adds_metar_brief(lat, lng)


def _avwx_brief(lat: float, lng: float) -> dict:
    """Fetch METAR via AVWX (avwx.rest)."""
    url = f"https://avwx.rest/api/metar/{lat},{lng}?options=info,translate"
    headers = {"Authorization": f"BEARER {AVWX_API_KEY}"}
    try:
        r = requests.get(url, headers=headers, timeout=10)
        r.raise_for_status()
        d = r.json()
        t = d.get("translate", {})
        info = d.get("info", {})

        wind_spd  = d.get("wind_speed", {}).get("value", 0) or 0
        vis_miles = _vis_to_miles(d.get("visibility", {}).get("value", 10))
        clouds    = d.get("clouds", [])
        ceil_ft   = _ceiling_from_clouds(clouds)
        has_precip = any(w.get("value","") in ("RA","SN","DZ","GR","GS","PL","IC","FG","BR")
                         for w in d.get("wx_codes", []))

        wind_ok  = True if wind_spd < 15 else ("warn" if wind_spd < 25 else False)
        vis_ok   = True if vis_miles >= 3 else ("warn" if vis_miles >= 1 else False)
        ceil_ok  = True if ceil_ft > 500 else ("warn" if ceil_ft > 200 else False)
        prec_ok  = not has_precip

        verdict = _score_verdict(wind_ok, vis_ok, ceil_ok, prec_ok)

        return {
            "station": info.get("icao", d.get("station", "METAR")),
            "time": d.get("time", {}).get("repr", ""),
            "wind": t.get("wind", f"{wind_spd} kts"),
            "windOk": wind_ok,
            "visibility": t.get("visibility", f"{vis_miles} mi"),
            "visOk": vis_ok,
            "ceiling": t.get("clouds", f"{ceil_ft} ft") if clouds else "Clear",
            "ceilOk": ceil_ok,
            "precip": "Present" if has_precip else "None",
            "precipOk": prec_ok,
            "temp": t.get("temperature", ""),
            "verdict": verdict,
            "summary": _build_summary(wind_spd, vis_miles, ceil_ft, has_precip, verdict),
        }
    except Exception as e:
        return _wx_error(str(e))


def _adds_metar_brief(lat: float, lng: float) -> dict:
    """Fallback to NOAA ADDS TextDecoder via aviationweather.gov."""
    url = (
        f"https://aviationweather.gov/api/data/metar"
        f"?ids=&format=json&bbox={lat-1},{lng-1},{lat+1},{lng+1}&hours=2"
    )
    try:
        r = requests.get(url, timeout=10)
        r.raise_for_status()
        data = r.json()
        if not data:
            raise ValueError("No METAR stations found near location")

        # Pick closest station (first result)
        m = data[0]
        wind_spd  = m.get("wspd", 0) or 0
        vis_miles = float(m.get("visib", "10").replace("+","")) if m.get("visib") else 10
        ceil_ft   = int(m.get("cldBas1", 9999) or 9999)
        sky       = m.get("skyCond", "")
        has_precip = any(c in (m.get("wxString","") or "") for c in ["RA","SN","DZ","FZRA","GR","TS"])

        wind_ok  = True if wind_spd < 15 else ("warn" if wind_spd < 25 else False)
        vis_ok   = True if vis_miles >= 3 else ("warn" if vis_miles >= 1 else False)
        ceil_ok  = True if ceil_ft > 500 else ("warn" if ceil_ft > 200 else False)
        prec_ok  = not has_precip

        verdict = _score_verdict(wind_ok, vis_ok, ceil_ok, prec_ok)

        return {
            "station": m.get("stationId", "METAR"),
            "time": m.get("reportTime", ""),
            "wind": f"{wind_spd} kts from {m.get('wdir', '?')}°",
            "windOk": wind_ok,
            "visibility": f"{vis_miles} miles",
            "visOk": vis_ok,
            "ceiling": f"{ceil_ft} ft" if ceil_ft < 9000 else "Clear",
            "ceilOk": ceil_ok,
            "precip": "Present" if has_precip else "None",
            "precipOk": prec_ok,
            "temp": f"{m.get('temp', '?')}°C",
            "verdict": verdict,
            "summary": _build_summary(wind_spd, vis_miles, ceil_ft, has_precip, verdict),
        }
    except Exception as e:
        return _wx_error(str(e))


def _vis_to_miles(val) -> float:
    if val is None: return 10.0
    try: return float(val) * 0.000621371 if float(val) > 100 else float(val)
    except: return 10.0


def _ceiling_from_clouds(clouds: list) -> int:
    broken_or_ovc = [c for c in clouds if c.get("type","") in ("BKN","OVC")]
    if not broken_or_ovc: return 9999
    return min(int(c.get("altitude",{}).get("value",9999) or 9999) for c in broken_or_ovc) * 100


def _score_verdict(wind_ok, vis_ok, ceil_ok, prec_ok) -> str:
    bad  = [x for x in [wind_ok, vis_ok, ceil_ok] if x is False]
    warn = [x for x in [wind_ok, vis_ok, ceil_ok] if x == "warn"]
    if not prec_ok or len(bad) >= 2: return "nogo"
    if len(bad) == 1 or len(warn) >= 2: return "caution"
    return "go"


def _build_summary(wind_spd, vis_miles, ceil_ft, has_precip, verdict) -> str:
    parts = [f"Wind {wind_spd} knots", f"visibility {vis_miles:.0f} miles"]
    if ceil_ft < 9000: parts.append(f"ceiling {ceil_ft} feet")
    if has_precip: parts.append("precipitation present")
    base = ", ".join(parts) + "."
    tail = {
        "go":      " Acceptable for most consumer drones.",
        "caution": " Use caution — marginal conditions.",
        "nogo":    " Not recommended for UAV flight.",
    }[verdict]
    return base + tail


def _wx_error(err: str) -> dict:
    return {
        "station": "unavailable",
        "time": "",
        "verdict": "caution",
        "summary": f"Weather data unavailable: {err[:60]}. Check aviationweather.gov manually.",
        "wind": "unknown", "windOk": "warn",
        "visibility": "unknown", "visOk": "warn",
        "ceiling": "unknown", "ceilOk": "warn",
        "precip": "unknown", "precipOk": "warn",
        "temp": "unknown",
    }


# ── OpenClaw dispatch ──────────────────────────────────────────────────────

def handle_command(cmd: dict) -> dict:
    """Called by OpenClaw runtime with the parsed command dict."""
    command = cmd.get("command")
    params  = cmd.get("params", {})

    if command == "airspace-check":
        data = check_airspace(params.get("location", ""))
        return {"status": "done", "ts": int(time.time() * 1000), "data": data}

    if command == "weather-brief":
        data = weather_brief(params.get("location", ""))
        return {"status": "done", "ts": int(time.time() * 1000), "data": data}

    return {"status": "error", "ts": int(time.time() * 1000), "data": {"error": f"Unknown command: {command}"}}
```

---

## Setup Instructions

### 1. Prerequisites

```bash
pip install requests geopy
```

Optionally install aviation weather API clients:
```bash
pip install avwx-engine   # for AVWX integration
```

### 2. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `AVWX_API_KEY` | Recommended | Free tier at [avwx.rest](https://avwx.rest/) — structured METAR/TAF |
| `AIRMAP_API_KEY` | Optional | [AirMap/Kittyhawk](https://airmap.com/) for precise LAANC data |
| `AIRNOW_API_KEY` | Optional | AirNow API for air quality supplement |

Without any API keys, the skill falls back to:
- **Airspace:** [FAA B4UFLY / Aloft.ai](https://b4ufly.aloft.ai/) — public, no key needed
- **Weather:** [NOAA Aviation Weather Center ADDS API](https://aviationweather.gov/data/api/) — public, no key needed

### 3. OpenClaw config (`~/.openclaw/skills/flight-plan.yaml`)

```yaml
name: flight-plan
version: "1.0.0"
description: Drone airspace and weather assistant for FlightPlan R1 Creation
runtime: python3
entrypoint: skill.py
commands:
  - airspace-check
  - weather-brief
poll_interval_ms: 500
timeout_ms: 30000
env:
  - AVWX_API_KEY
  - AIRMAP_API_KEY
```

### 4. Place the skill file

```
~/.openclaw/skills/flight-plan/skill.py   ← paste the Python code above
~/.openclaw/skills/flight-plan/skill.yaml ← paste the YAML above
```

### 5. Start OpenClaw

```bash
openclaw start
```

Verify it's running and the skill is loaded:
```bash
openclaw status
openclaw skills list
```

---

## Response Timing

| Command | Expected latency |
|---|---|
| `airspace-check` | 1–5 seconds (geocode + API) |
| `weather-brief` | 2–8 seconds (geocode + METAR fetch) |

The Creation shows a loading overlay and blue LED while waiting. The `ocReceive` timeout is 30 seconds.

---

## Airspace Classes — Pilot Reference

| Class | Authorization | Notes |
|---|---|---|
| G below 400 ft | None required | Default recreational airspace |
| G above 400 ft | None, near structures owned by pilot | 400 ft AGL limit for recreational |
| E | None (uncontrolled) | Some areas require LAANC |
| D, C, B | LAANC or manual approval | FAA DroneZone or AirMap |
| A | Prohibited | 18,000–60,000 ft MSL |
| Restricted / Prohibited | FAA waiver required | Military, security, national parks |
| TFR | Prohibited unless authorized | Temporary — check NOTAMs |

---

## Checklist Items Reference

### Pre-Flight (9 items)

| # | Item | Critical |
|---|---|---|
| 1 | Main Battery | Yes — min 80% |
| 2 | Controller Battery | Yes — min 50% |
| 3 | Propellers | Yes — no cracks/chips |
| 4 | Gimbal Calibration | No — verify horizon |
| 5 | Obstacle Sensors | No — test response |
| 6 | SD Card | No — free space check |
| 7 | Home Point Set | Yes — RTH requires it |
| 8 | GPS Lock | Yes — min 6 satellites |
| 9 | Compass Calibration | Yes — after transport |

### Post-Flight (6 items)

| # | Item | Notes |
|---|---|---|
| 1 | Safe Landing Confirmed | Motors disarmed |
| 2 | Battery Log | Record remaining %, cycles |
| 3 | Storage Charge | If >3 days until next flight |
| 4 | Post-flight Props | Inspect for flight damage |
| 5 | SD Card Offload | Confirm backup or note pending |
| 6 | Incident Review | Voice-log any anomalies |

---

## Storage Keys (R1 Creation local storage)

| Key | Contents |
|---|---|
| `flightplan:drones` | Array of drone profile objects |
| `flightplan:flight-logs` | Array of completed flight log entries |
| `flightplan:incidents` | Array of voice-logged incident transcripts |
| `flightplan:pilot` | Pilot name, cert number, cert class |
| `flightplan:cl:{droneId}:pre` | Most recent pre-flight checklist result |
| `flightplan:cl:{droneId}:post` | Most recent post-flight checklist result |

---

## R1 Control Reference

| Input | Context | Action |
|---|---|---|
| PTT (short) | Home | Start pre-flight checklist |
| PTT (short) | Checklist | Speak item + listen for response |
| PTT (short) | Airspace | Listen for location |
| PTT (short) | Weather | Listen for location |
| PTT (short) | Incident | Read last incident aloud |
| PTT (long) | Home | View flight log |
| PTT (long) | Checklist | Restart checklist (confirm required) |
| PTT (long) | Airspace | Refresh last location |
| PTT (long) | Incident | Start voice recording |
| PTT (long) | Post-flight | Restart post-flight checklist |
| Scroll up/down | Home | Select drone profile |
| Scroll up/down | Checklist | Navigate between items |
| Scroll up/down | Any view | Navigate between tabs |

## LED Colors

| Color | Meaning |
|---|---|
| Green | GO — all checks passed / airspace clear |
| Amber | In progress — checklist incomplete or caution |
| Red | NO-GO — failed item, restricted airspace, or recording incident |
| Blue | Querying external service (airspace / weather) |
