---
name: local-lore
description: Historical sites skill for LocalLore R1 Creation. Provides GPS coordinates from the local machine, queries historical databases (Wikipedia, OpenHistoricalMap, Wikidata, and optionally a custom SQLite database) for nearby sites, synthesizes 60-second narrative histories via LLM, and routes architecture/building identification via LLM vision.
version: 1.0.0
author: rabbit-r1-skillz
---

# LocalLore — OpenClaw Skill Setup

LocalLore turns your R1 into a pocket historian. Point it at a location, and it tells you what happened there. Walk a neighborhood and it narrates history as you pass significant sites. Hold the PTT button and point at a building to identify its architectural style and era.

This skill runs on your local machine via OpenClaw and provides three services:

1. **GPS bridge** — reads your machine's location (via IP geolocation or a connected GPS receiver) and returns coordinates to the R1
2. **Historical database** — queries Wikipedia, OpenHistoricalMap, Wikidata, and an optional local SQLite DB for nearby sites
3. **Building analysis** — routes camera/description input through an LLM vision model to identify architectural style and period

---

## How it works

1. Press PTT on the R1 → it asks this skill for your GPS coordinates and nearby historical sites
2. The skill queries the historical database for sites within 500 m of your location
3. Results are returned to the R1 along with brief facts and period information
4. The R1 speaks a 60-second history and shows the site name and period on screen
5. Walking tour mode: the R1 polls this skill every 20 seconds for your current location; when you pass within 50 m of a listed site, it announces it automatically
6. Building identification: you describe a building (or the R1 passes camera metadata) and this skill asks an LLM vision model to identify architectural style, era, and notable features

---

## Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| **OpenClaw** | latest | bridge daemon that runs this skill |
| **Node.js** | >= 18 | skill runtime |
| **sqlite3** | system package | optional local history DB |
| Python geocoder (optional) | any | fallback IP-based location |

---

## Installation

1. Copy the skill directory into your OpenClaw skills folder:

   ```
   cp -r local-lore/ ~/.openclaw/skills/local-lore/
   ```

2. Install Node dependencies:

   ```
   cd ~/.openclaw/skills/local-lore
   npm install
   ```

3. Edit `config.json` with your API keys (see Configuration below).

4. Start or restart OpenClaw:

   ```
   openclaw restart
   ```

---

## Configuration (`config.json`)

```json
{
  "location": {
    "provider": "ip",
    "gpxDevice": "",
    "manualLat": null,
    "manualLng": null
  },
  "history": {
    "wikipedia": true,
    "wikidata": true,
    "openHistoricalMap": true,
    "localDbPath": "",
    "searchRadiusM": 500,
    "maxSites": 20
  },
  "llm": {
    "provider": "openai",
    "model": "gpt-4o",
    "apiKey": "YOUR_OPENAI_KEY",
    "visionModel": "gpt-4o",
    "maxTokensNarrative": 600,
    "maxTokensBuilding": 300
  },
}
```

### Location providers

| `provider` value | Description |
|---|---|
| `ip` | IP-based geolocation (accurate to ~1 km, no hardware needed) |
| `gpx` | Read from a connected USB/serial GPS receiver outputting NMEA |
| `manual` | Fixed coordinates from `manualLat` / `manualLng` (useful for testing) |
| `macos-location` | macOS CoreLocation via a helper script (requires location permission) |

For walking tour GPS triggers to work reliably you need a real GPS device or CoreLocation. IP geolocation is accurate enough to find nearby sites but not for the 50 m arrival trigger.

### Local SQLite database (optional)

If you have a local database of historical sites (e.g., a city heritage registry, a custom dataset), set `localDbPath` to the path of the SQLite file. The schema must have:

```sql
CREATE TABLE sites (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  lat         REAL NOT NULL,
  lng         REAL NOT NULL,
  period      TEXT,
  brief       TEXT,
  fact        TEXT,
  full_history TEXT
);
```

The skill queries local DB first, then augments with Wikipedia/Wikidata results.

---

## OpenClaw skill API

The R1 app communicates via the shared storage bridge (`openclaw:cmd` / `openclaw:resp` keys).

### Command: `get-location`

Returns the current GPS coordinates.

**Request params:** `{}` (no params needed)

**Response data:**

```json
{
  "lat": 40.7128,
  "lng": -74.0060,
  "accuracy": 15,
  "provider": "ip"
}
```

---

### Command: `nearby-sites`

Queries nearby historical sites within a radius.

**Request params:**

```json
{
  "lat": 40.7128,
  "lng": -74.0060,
  "radiusM": 500
}
```

**Response data:**

```json
{
  "sites": [
    {
      "id": "wikidata:Q60",
      "name": "Fraunces Tavern",
      "lat": 40.7034,
      "lng": -74.0113,
      "period": "Built 1719 · Revolutionary Era",
      "brief": "George Washington's farewell address to his officers, 1783.",
      "fact": "Originally a private residence, it became a tavern in 1762 and hosted Washington's farewell to the Continental Army."
    }
  ]
}
```

Each site object:
- `id` — unique identifier (prefix: `wiki:`, `wikidata:`, `ohm:`, `local:`)
- `name` — display name, max 40 characters
- `lat` / `lng` — site coordinates (for proximity detection)
- `period` — human-readable era string, max 40 characters
- `brief` — one sentence (40 words max) for the site card fact line
- `fact` — 2-3 sentences for spoken announcement

---

### Command: `get-history`

Returns a full narrative history for a specific site.

**Request params:**

```json
{
  "siteId": "wikidata:Q60",
  "siteName": "Fraunces Tavern",
  "useGateway": false
}
```

When `useGateway` is `true`, the skill generates a longer, more dramatic narrative (200-300 words) suitable for the extended narration overlay. When `false`, it returns a concise 100-150 word summary.

**Response data:**

```json
{
  "narrative": "Fraunces Tavern stands at 54 Pearl Street, one of the oldest surviving structures in New York City. Built as a residence for Etienne de Lancey in 1719 and converted to a tavern by Samuel Fraunces in 1762, it became a hub of colonial social and political life. On December 4, 1783, General George Washington gathered his officers here for an emotional farewell dinner, weeping openly as he embraced each man — a moment that marked the formal end of the Revolutionary War. A bomb planted by Puerto Rican nationalist group FALN killed four people here in 1975, scarring the building that had survived two centuries. Restored in 1907 and again after the bombing, it remains both a working restaurant and museum.",
  "sourceUrl": "https://en.wikipedia.org/wiki/Fraunces_Tavern"
}
```

---

### Command: `analyze-building`

Identifies architectural style and period from a description or camera feed.

**Request params:**

```json
{
  "description": "red brick building with decorative cornices, round arched windows, ornate iron railings",
  "locationContext": "{\"lat\": 40.7128, \"lng\": -74.0060}",
  "useCamera": false
}
```

When `useCamera` is `true`, the skill requests a camera capture from the R1 (if supported) and sends the image to the vision LLM. When `false`, it uses the text `description` only.

**Response data:**

```json
{
  "style": "Italianate",
  "period": "1850s–1880s",
  "description": "The decorative bracketed cornices, round-arched windows with hood moldings, and elaborate cast-iron details are characteristic of the Italianate style popular in American cities between 1850 and 1880. The red brick and asymmetric window placement suggest a commercial or row-house application."
}
```

---

## Data sources

### Wikipedia Geosearch API

Queries the Wikipedia geosearch API for articles with coordinates near a location. Automatically filters to articles with `architecture`, `history`, `landmark`, `building`, `historic`, `heritage`, or `memorial` in the page categories.

```
https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=LAT|LNG&gsradius=RADIUS&gslimit=20&format=json
```

### Wikidata SPARQL

Runs a SPARQL query against Wikidata for nearby cultural heritage items, historic buildings, and monuments. Retrieves label, coordinates, inception date, and architectural style where available.

### OpenHistoricalMap (OHM)

Queries the Overpass API for OHM nodes/ways tagged `historic=*` within the search radius. Returns site names, types (castle, ruins, memorial, etc.), and coordinates.

### LLM narrative synthesis

Fact data from the above sources is fed to the configured LLM to synthesize a single coherent 60-second narrative that:
- Opens with the most engaging fact or event
- Gives context (who built it, when, why)
- Notes anything that happened there of significance
- Ends with current status

System prompt used for narrative generation:

```
You are a knowledgeable and engaging local historian. 
Write a narrative of exactly 120-150 words about the provided site. 
Use active, vivid language. Lead with the most dramatic or surprising fact.
Do not use bullet points, headers, or markdown.
Speak in present tense where possible ("The building stands...", "Visitors today...").
```

---

## Security notes

- LLM API keys are stored in `config.json` on your local machine only. They are never transmitted to the R1 or stored in Rabbit's cloud.
- GPS coordinates are sent to the LLM only as location context for building analysis — they are not logged or stored by the skill beyond the current session.
- Wikipedia and Wikidata queries are unauthenticated read-only requests to public APIs.
- The local SQLite database (if used) is read-only from this skill's perspective — no writes are made to it.
- The OpenClaw bridge uses per-pluginId storage isolation — no other Creation can read LocalLore's storage or location data.

---

## Troubleshooting

**"Could not get GPS location"**
- Verify the OpenClaw daemon is running: `openclaw status`
- Check `config.json` — ensure `provider` is set correctly
- For `ip` provider, confirm internet access from your machine
- Try `manual` provider with known coordinates to verify the bridge is working

**No sites found nearby**
- The search radius defaults to 500 m. For rural areas, increase `searchRadiusM` to 2000 or more in `config.json`
- Wikipedia geosearch coverage varies by region. Wikidata and OHM provide broader coverage
- Add your own sites to a local SQLite DB for guaranteed results in your area

**Building identification fails**
- Confirm `visionModel` is set to a model that supports vision (e.g., `gpt-4o`)
- Provide a detailed text description: material, window shape, roofline style, decorative elements, approximate height
- The skill works best with descriptions of facades rather than interiors

**Walking tour does not auto-announce**
- Auto-announce requires GPS accuracy better than 50 m. IP geolocation is too coarse
- For reliable tour triggers, use a USB GPS receiver outputting NMEA on a serial port and set `provider: "gpx"` with the `gpxDevice` path (e.g., `/dev/ttyUSB0` on Linux, `COM3` on Windows)
- Verify the tour poll interval (20 seconds) and arrival threshold (50 m) match your walking pace

**Narrative sounds generic**
- The LLM key or model may lack sufficient context about your region
- Check `maxTokensNarrative` is at least 600 to allow full responses
- Try `gpt-4o` or `claude-opus-4-8` for richer narratives; smaller models may produce thin results

---

## Custom tour routes

You can pre-define a walking tour route by creating a `tours/` directory inside the skill folder with JSON files:

```json
{
  "name": "Downtown Heritage Walk",
  "description": "A 1.2 km loop through the historic core.",
  "sites": [
    {
      "id": "local:city-hall",
      "name": "Old City Hall",
      "lat": 40.7128,
      "lng": -74.0060,
      "period": "Built 1883",
      "brief": "Served as city government headquarters for 78 years.",
      "fact": "The cornerstone was laid in a ceremony attended by President Chester Arthur. The building's clock tower, demolished in 1961, was considered the finest example of Victorian Gothic architecture in the region."
    }
  ]
}
```

When the R1 starts a walking tour, this skill first checks for pre-defined tour routes before falling back to live database results.
