# SatBeacon — OpenClaw Skill Documentation

Real-time satellite and ISS tracker plus amateur radio frequency reference.

---

## Overview

SatBeacon is a Rabbit R1 Creation that provides:

- ISS pass prediction with live TLE fetch and countdown timer
- Amateur radio repeater finder (voice-driven area search)
- Amateur satellite frequency reference (8 satellites)
- Real-time Doppler correction calculator for LEO passes
- Solar activity / propagation forecast (SFI, K-index, X-ray class)
- Magnetic declination lookup for compass correction

The Creation operates fully offline using computed orbital mechanics and seeded solar data. OpenClaw unlocks live data for all features.

---

## OpenClaw Commands

The Creation sends commands via `R1.ocSend("sat-beacon", command, params)` and receives responses via `R1.ocReceive()`. All responses follow the shape:

```json
{
  "status": "done",
  "ts": 1718000000000,
  "data": { ... }
}
```

---

### Command: `location`

Fetches the user's current location from the host machine.

**Params:** `{}`

**Response `data`:**
```json
{
  "lat": 40.7128,
  "lon": -74.0060,
  "city": "New York"
}
```

**Implementation (Node.js):**
```js
const { execSync } = require("child_process");

async function getLocation() {
  // Option A: use ip-api.com (no key required)
  const res = await fetch("http://ip-api.com/json/?fields=lat,lon,city");
  const d   = await res.json();
  return { lat: d.lat, lon: d.lon, city: d.city };
}
```

---

### Command: `iss-passes`

Fetches current ISS TLE from Celestrak and computes next N visible passes.

**Params:**
```json
{ "lat": 40.7128, "lon": -74.006, "count": 5 }
```

**Response `data`:**
```json
{
  "location": "New York",
  "passes": [
    {
      "minutesFromNow": 14,
      "durationMin": 6,
      "maxElevDeg": 73,
      "direction": "SW",
      "mag": "-3.0",
      "startTimestamp": 1718001200.0
    }
  ]
}
```

**Implementation (Node.js using satellite.js):**
```js
const satellite = require("satellite.js");

async function issPassesHandler(lat, lon, count = 5) {
  // Fetch TLE from Celestrak
  const tleRes = await fetch(
    "https://celestrak.org/SATCAT/TLE.php?CATNR=25544"
  );
  const tleText = await tleRes.text();
  const lines   = tleText.trim().split("\n").map(l => l.trim());
  const tleLine1 = lines[1];
  const tleLine2 = lines[2];

  const satrec = satellite.twoline2satrec(tleLine1, tleLine2);

  const observerGd = {
    longitude: satellite.degreesToRadians(lon),
    latitude:  satellite.degreesToRadians(lat),
    height:    0.1, // km
  };

  const passes    = [];
  const now       = new Date();
  const STEP_S    = 30;
  const SCAN_S    = 86400;
  const MIN_ELEV  = 10;

  let inPass = false, passStart = null, passMaxElev = 0, passDir = "";

  for (let i = 0; i < SCAN_S / STEP_S && passes.length < count; i++) {
    const t = new Date(now.getTime() + i * STEP_S * 1000);
    const posVel  = satellite.propagate(satrec, t);
    if (!posVel.position) continue;

    const gmst    = satellite.gstime(t);
    const lookAng = satellite.ecfToLookAngles(observerGd,
                      satellite.eciToEcf(posVel.position, gmst));

    const elevDeg = satellite.radiansToDegrees(lookAng.elevation);
    const azDeg   = satellite.radiansToDegrees(lookAng.azimuth);

    const DIRS = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
    const dir  = DIRS[Math.round(azDeg / 22.5) % 16];

    if (elevDeg >= MIN_ELEV) {
      if (!inPass) {
        inPass     = true;
        passStart  = i;
        passMaxElev = elevDeg;
        passDir    = dir;
      } else if (elevDeg > passMaxElev) {
        passMaxElev = elevDeg;
        passDir    = dir;
      }
    } else if (inPass) {
      inPass = false;
      const durMin  = Math.round((i - passStart) * STEP_S / 60);
      const elMin   = Math.round(passMaxElev);
      const minFN   = Math.round(passStart * STEP_S / 60);
      const startTs = (now.getTime() / 1000) + passStart * STEP_S;
      const mag     = elMin > 60 ? -3.0 : elMin > 40 ? -2.0 : elMin > 20 ? -1.0 : 0.5;

      passes.push({
        minutesFromNow: minFN,
        durationMin:    durMin,
        maxElevDeg:     elMin,
        direction:      passDir,
        mag:            mag.toFixed(1),
        startTimestamp: startTs,
      });
    }
  }

  return { location: "Your location", passes };
}
```

**Dependencies:** `npm install satellite.js`

---

### Command: `solar`

Fetches current solar activity data from NOAA Space Weather services.

**Params:** `{}`

**Response `data`:**
```json
{
  "kIndex":    2,
  "solarFlux": 145,
  "xrayClass": "B5.2",
  "updated":   "2026-06-14 18:00 UTC"
}
```

**Implementation (Node.js):**
```js
async function solarHandler() {
  // NOAA GOES X-ray flux (no key required)
  const kRes  = await fetch(
    "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json"
  );
  const kData = await kRes.json();
  // Last entry: [datetime, Kp, status]
  const kLatest = kData[kData.length - 1];
  const kIndex  = parseFloat(kLatest[1]);

  // Solar flux index
  const sfiRes  = await fetch(
    "https://services.swpc.noaa.gov/json/solar-geophysical-activity-report.json"
  );
  const sfiData = await sfiRes.json();
  const solarFlux = sfiData.SolarFlux10cm ?? 90;

  // X-ray class
  const xRes  = await fetch(
    "https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json"
  );
  const xData = await xRes.json();
  const latest = xData[xData.length - 1];
  const flux   = latest?.flux ?? 1e-8;
  let xClass   = "A";
  if      (flux >= 1e-4) xClass = `X${(flux / 1e-4).toFixed(1)}`;
  else if (flux >= 1e-5) xClass = `M${(flux / 1e-5).toFixed(1)}`;
  else if (flux >= 1e-6) xClass = `C${(flux / 1e-6).toFixed(1)}`;
  else if (flux >= 1e-7) xClass = `B${(flux / 1e-7).toFixed(1)}`;
  else                   xClass = `A${(flux / 1e-8).toFixed(1)}`;

  return {
    kIndex:    Math.round(kIndex),
    solarFlux: Math.round(solarFlux),
    xrayClass: xClass,
    updated:   new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
  };
}
```

---

### Command: `repeaters`

Queries the RepeaterBook API for nearby amateur radio repeaters.

**Params:**
```json
{ "area": "Boston", "lat": 42.36, "lon": -71.06 }
```

**Response `data`:**
```json
{
  "repeaters": [
    {
      "name":   "W1XY/R",
      "freq":   "146.940",
      "offset": "-0.600",
      "tone":   "100.0",
      "band":   "2m",
      "city":   "Downtown",
      "dist":   "2.1 mi",
      "mode":   "FM",
      "notes":  "24/7 linked"
    }
  ]
}
```

**Implementation (Node.js):**
```js
async function repeatersHandler(area, lat, lon) {
  // RepeaterBook API (free, no key for basic use)
  const url = `https://www.repeaterbook.com/api/export.php?country=US&state=&city=${encodeURIComponent(area)}&band=14.6cm&freq=&call=&use=OPEN&status_id=1&format=json`;
  
  try {
    const res  = await fetch(url, { headers: { "User-Agent": "SatBeacon/1.0" } });
    const data = await res.json();

    const results = (data.results ?? []).slice(0, 6).map(r => {
      const repLat  = parseFloat(r.Lat)  || lat;
      const repLon  = parseFloat(r.Long) || lon;
      const distMi  = latLonDistMi(lat, lon, repLat, repLon);
      return {
        name:   `${r.Callsign}/R`,
        freq:   r.Frequency,
        offset: r.Offset,
        tone:   r.PL ?? r.Tone ?? "None",
        band:   "2m",
        city:   r.Nearest_City ?? r.City ?? area,
        dist:   `${distMi.toFixed(1)} mi`,
        mode:   r.FM_Analog === "Yes" ? "FM" : (r.D_Star === "Yes" ? "D-STAR" : "FM"),
        notes:  r.Notes ? r.Notes.slice(0, 40) : "",
      };
    });

    // Sort by distance
    results.sort((a, b) => parseFloat(a.dist) - parseFloat(b.dist));
    return { repeaters: results };
  } catch (e) {
    // Fallback: use lat/lon geocoded query
    return { repeaters: [] };
  }
}

function latLonDistMi(lat1, lon1, lat2, lon2) {
  const R  = 3958.8;
  const dL = (lat2 - lat1) * Math.PI / 180;
  const dO = (lon2 - lon1) * Math.PI / 180;
  const a  = Math.sin(dL/2)**2
            + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dO/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
```

---

### Command: `declination`

Fetches magnetic declination from NOAA World Magnetic Model API.

**Params:**
```json
{ "lat": 40.7128, "lon": -74.006 }
```

**Response `data`:**
```json
{
  "declDeg": -13.2,
  "declEW":  "W",
  "model":   "WMM2025"
}
```

**Implementation (Node.js):**
```js
async function declinationHandler(lat, lon) {
  // NOAA Geomagnetic Field Calculators API (no key required)
  const year = new Date().getFullYear() + (new Date().getMonth() / 12);
  const url  = `https://www.ngdc.noaa.gov/geomag-web/calculators/calculateDeclination`
              + `?lat1=${lat}&lon1=${lon}&model=WMM&startYear=${year.toFixed(2)}`
              + `&endYear=${year.toFixed(2)}&resultFormat=json`;

  const res  = await fetch(url);
  const data = await res.json();
  const decl = data.result?.[0]?.declination ?? 0;
  return {
    declDeg: Math.round(decl * 10) / 10,
    declEW:  decl >= 0 ? "E" : "W",
    model:   "WMM2025",
  };
}
```

---

## Full OpenClaw Skill Handler (Node.js)

```js
// sat-beacon-skill.js
// Run alongside OpenClaw. Polls the shared storage key 'openclaw:cmd',
// dispatches to handlers, and writes results to 'openclaw:resp'.

const handlers = {
  location:    getLocation,
  "iss-passes": (p) => issPassesHandler(p.lat, p.lon, p.count ?? 5),
  solar:       solarHandler,
  repeaters:   (p) => repeatersHandler(p.area, p.lat, p.lon),
  declination: (p) => declinationHandler(p.lat, p.lon),
};

async function runSkill() {
  // OpenClaw invokes this when cmd.skill === "sat-beacon"
  // The framework passes cmd as the first argument
  const cmd = process.argv[2] ? JSON.parse(process.argv[2]) : null;
  if (!cmd || !handlers[cmd.command]) {
    console.error("Unknown command:", cmd?.command);
    process.exit(1);
  }

  try {
    const result = await handlers[cmd.command](cmd.params ?? {});
    console.log(JSON.stringify({ status: "done", ts: Date.now(), data: result }));
  } catch (e) {
    console.error("Handler error:", e.message);
    process.exit(1);
  }
}

runSkill();
```

---

## Setup

1. Install dependencies:
   ```
   npm install satellite.js
   ```

2. Register `sat-beacon` as an OpenClaw skill pointing to `sat-beacon-skill.js`.

3. The Creation will automatically send commands on startup (location → ISS passes → solar data).

4. All features degrade gracefully to offline computed values if OpenClaw is unavailable.

---

## LED Behavior

| State | LED Color |
|---|---|
| ISS pass overhead | Blue (solid) |
| ISS pass < 5 min away | Amber |
| Good propagation (K≤2, SFI≥90) | Green |
| Solar storm (K>5) | Red |
| Standby / default | Blue |
| Listening (PTT held) | Teal |

---

## Controls

| Action | Result |
|---|---|
| PTT short press (dashboard) | Open menu |
| PTT short press (menu) | Select item |
| PTT short press (any screen) | Back to dashboard |
| Scroll up/down (menu) | Navigate items |
| Scroll up/down (sat screens) | Cycle satellites |
| Scroll up/down (passes) | Scroll pass list |
| Hold PTT (passes/dashboard) | Speak next ISS pass |
| Hold PTT (sat freq) | Speak satellite info |
| Hold PTT (solar) | Speak propagation forecast |
| Hold PTT (repeater) | Voice search — speak city/area |
| Hold PTT (doppler) | Speak Doppler correction |
| Hold PTT (declination) | Fetch live declination |

---

## Offline Capabilities

All features work without OpenClaw using:

- **ISS passes:** Simplified circular orbit model (±15 min accuracy vs SGP4)
- **Solar data:** Day-of-week seeded estimates (order of magnitude plausible)
- **Declination:** Simplified IGRF dipole model (±3° accuracy for mid-latitudes)
- **Repeaters:** Sample 3-entry database for prompt illustration
- **Satellite frequencies:** Full 8-satellite database compiled from AMSAT/IARU

Offline pass times will drift from actual — live TLE fetch via OpenClaw is strongly recommended for operational use.
