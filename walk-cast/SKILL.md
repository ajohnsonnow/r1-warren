---
name: walk-cast
description: Walking podcast production skill. Receives raw audio metadata and transcript from the R1, removes long pauses, applies noise reduction and normalization, generates AI chapter titles and episode metadata via LLM, and uploads the final episode to your configured podcast RSS host (Spotify for Podcasters / Anchor, Podbean, Buzzsprout, RSS.com, or any FTP-accessible feed).
version: 1.0.0
author: rabbit-r1-skillz
---

# WalkCast — OpenClaw Skill Setup

WalkCast turns walks into finished podcast episodes. The R1 app records audio segments and tracks chapter markers; this OpenClaw skill handles all post-production: silence removal, noise reduction, audio normalization, LLM metadata generation, and RSS upload.

---

## How it works

1. You walk and talk. PTT starts/pauses recording. Each pause creates a chapter marker.
2. Double-tap PTT during recording to add an edit annotation ("too rambly here").
3. Long-press PTT to end the session and send it to this skill.
4. OpenClaw receives the audio, runs the production pipeline, and returns episode metadata to the R1.
5. The R1 reads back your episode details. Long-press to publish to your RSS feed.

---

## Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| **OpenClaw** | latest | bridge daemon that runs this skill |
| **Node.js** | ≥ 18 | skill runtime |
| **FFmpeg** | ≥ 6.0 | silence removal, noise gate, normalization |
| **noisereduce** (Python) | ≥ 3.0 | spectral noise reduction (optional, better quality) |
| **Python** | ≥ 3.10 | only needed if using noisereduce |

FFmpeg must be in your system `PATH`. Install it via your package manager:

```
# macOS
brew install ffmpeg

# Ubuntu / Debian
sudo apt install ffmpeg

# Windows (via winget)
winget install Gyan.FFmpeg
```

---

## Installation

1. Copy the skill directory into your OpenClaw skills folder:
   ```
   cp -r walk-cast/ ~/.openclaw/skills/walk-cast/
   ```

2. Install Node dependencies:
   ```
   cd ~/.openclaw/skills/walk-cast
   npm install
   ```

3. Configure the skill by editing `config.json` (see Configuration below).

4. Start or restart the OpenClaw daemon:
   ```
   openclaw restart
   ```

---

## Configuration (`config.json`)

```json
{
  "showName": "Your Show Name",
  "showDescription": "A podcast about your walks and thoughts.",
  "outputDir": "~/podcasts/walk-cast",
  "platform": "anchor",
  "rssConfig": {
    "platform":   "anchor",
    "apiKey":     "YOUR_API_KEY_HERE",
    "showId":     "YOUR_SHOW_ID_HERE",
    "feedUrl":    ""
  },
  "audio": {
    "silenceThresholdDb":   -40,
    "silenceMinDurationMs": 3000,
    "silenceCollapsedMs":   1000,
    "noiseReductionDb":     12,
    "targetLufs":          -16,
    "outputFormat":         "mp3",
    "outputBitrate":        "128k"
  },
  "llm": {
    "model": "gpt-4o",
    "apiKey": "YOUR_OPENAI_KEY",
    "maxTokens": 1024
  }
}
```

### Platform options

| `platform` value | Host |
|---|---|
| `anchor` | Spotify for Podcasters (Anchor) — requires API key + show ID |
| `podbean` | Podbean — requires API key + show ID |
| `buzzsprout` | Buzzsprout — requires API token + podcast ID |
| `rss.com` | RSS.com — requires API key |
| `ftp` | Any host via FTP — requires `ftpHost`, `ftpUser`, `ftpPass`, `ftpPath` |
| `local` | Save only locally, no upload |

For `local` mode no API key is required. The produced MP3 is saved to `outputDir` and the R1 reports "saved locally" instead of an upload URL.

---

## OpenClaw skill API

The R1 app communicates via the shared storage bridge (`openclaw:cmd` / `openclaw:resp` keys). All payloads conform to the standard OpenClaw envelope.

### Command: `produce`

Receives session metadata and runs the full production pipeline.

**Request params:**

```json
{
  "durationSec":      842,
  "segmentCount":     4,
  "transcript":       "Full concatenated STT transcript from all segments...",
  "pauseTimestamps":  [187, 394, 601],
  "editNotes":        [
    { "atSec": 245, "note": "too rambly, consider cutting" }
  ],
  "rssConfig":        { "platform": "anchor", "apiKey": "...", "showId": "..." },
  "showName":         "My Walking Podcast",
  "recordedAt":       "2026-06-14T09:22:00.000Z"
}
```

**Response data:**

```json
{
  "episodeTitle":          "The Problem with Perfection",
  "description":           "Two-sentence episode summary for the RSS description field.",
  "showNotes":             "Full show notes markdown (optional, if LLM generates them).",
  "tags":                  ["productivity", "walking", "perfectionism", "habits"],
  "chapterTitles":         ["Finding the Problem", "The Cost of Perfection", "What Works Instead"],
  "processedDurationSec":  782,
  "audioUrl":              "",
  "localPath":             "/Users/you/podcasts/walk-cast/episode-2026-06-14.mp3"
}
```

The `audioUrl` field is populated after the `publish` command completes. During `produce`, only `localPath` is guaranteed.

---

### Command: `publish`

Uploads the produced episode to the configured RSS host.

**Request params:**

```json
{
  "episode": {
    "title":          "The Problem with Perfection",
    "description":    "Episode summary for RSS.",
    "showNotes":      "Full show notes.",
    "tags":           ["productivity", "walking"],
    "chapterTitles":  ["...", "...", "..."],
    "durationSec":    782,
    "localPath":      "/Users/you/podcasts/walk-cast/episode-2026-06-14.mp3",
    "recordedAt":     "2026-06-14T09:22:00.000Z"
  },
  "rssConfig": {
    "platform": "anchor",
    "apiKey":   "...",
    "showId":   "..."
  }
}
```

**Response data:**

```json
{
  "uploaded":    true,
  "episodeUrl":  "https://anchor.fm/yourshow/episodes/the-problem-with-perfection-e1abc2d",
  "platform":    "anchor",
  "publishedAt": "2026-06-14T10:05:33.000Z"
}
```

---

## Audio pipeline (what runs locally)

All audio processing uses FFmpeg. The pipeline runs in sequence:

1. **Silence removal** — pauses longer than `silenceMinDurationMs` (default 3 s) are collapsed to `silenceCollapsedMs` (default 1 s). Uses `silenceremove` FFmpeg filter.
2. **Noise reduction** — if Python + noisereduce are available, a spectral noise gate is applied at `noiseReductionDb` (default 12 dB reduction). Falls back to a simple FFmpeg high-pass filter if Python is unavailable.
3. **Normalization** — audio is normalized to `targetLufs` (default −16 LUFS) using the `loudnorm` filter, suitable for podcast distribution.
4. **Edit note sections** — timestamps marked with edit notes are flagged in the console output. The skill does not automatically cut them; it inserts a short audio beep at each edit-note timestamp as a cue for manual editing. The transcript from that section is excluded from LLM metadata generation.
5. **Encoding** — output as MP3 at `outputBitrate` (default 128 kbps).

---

## LLM metadata generation

The skill uses your configured LLM (OpenAI by default, configurable) to generate:

- **Episode title** — 6 words or fewer, evocative and specific to the content
- **Chapter titles** — one title per pause marker, derived from the transcript context around each pause
- **Episode description** — 2–3 sentences for the RSS description field
- **Tags** — 4–8 tags relevant to the episode content
- **Show notes** (optional, when requested via the R1 AI) — richer multi-section notes with takeaways and call to action

The transcript is segmented by pause timestamps before being sent to the LLM. Edit-note segments are excluded from title/chapter generation but included in a separate "flagged sections" note in the console.

If no LLM key is configured, fallback titles are generated from the first 8 words of each chapter's transcript segment.

---

## Storage

Produced files are stored in `outputDir` with the naming pattern:

```
episode-YYYY-MM-DD-HHmm.mp3
episode-YYYY-MM-DD-HHmm.json   (full metadata)
```

The JSON file contains the full episode record including all chapter markers, edit notes, raw transcript, processed transcript, and upload receipt.

---

## Enhanced show notes (R1 built-in AI)

When the user scrolls to the bottom of the review screen and scrolls again, the R1 app calls the built-in LLM directly via `PluginMessageHandler` to generate richer show notes. No external skill or API key is required for this step — it uses R1's on-device AI. The OpenClaw `walk-cast` skill is not involved in this step.

---

## Supported RSS platforms — API setup

### Spotify for Podcasters (Anchor)

1. Go to [podcasters.spotify.com](https://podcasters.spotify.com)
2. Settings → API → Generate API Key
3. Copy your Show ID from the show's URL: `podcasters.spotify.com/pod/show/YOUR-SHOW-ID/`
4. Set `platform: "anchor"`, `apiKey`, and `showId` in `config.json`

### Podbean

1. Go to [podbean.com → API Keys](https://www.podbean.com/site/developerApi)
2. Generate a Client ID and Secret
3. Set `platform: "podbean"`, `apiKey` (Base64 of `clientId:secret`), `showId`

### Buzzsprout

1. Go to your Buzzsprout dashboard → API Access
2. Copy your API token and Podcast ID
3. Set `platform: "buzzsprout"`, `apiKey`, `showId`

### Local only (no upload)

Set `platform: "local"`. The R1 will report "saved locally" after production. Use this during testing or if you publish manually.

---

## Security notes

- API keys are stored in `config.json` on your local machine only. They are never transmitted to the R1 or stored on Rabbit's servers.
- The OpenClaw bridge uses per-pluginId storage isolation — no other Creation can read WalkCast's storage.
- Audio is processed and stored locally. Only the final produced MP3 is uploaded to your chosen platform.
- The `publish` command requires explicit long-press confirmation on the R1 — no accidental uploads.
- Transcripts sent to the LLM for metadata generation are subject to your LLM provider's data policy. Use `local` mode if transcript privacy is a concern.

---

## Troubleshooting

**"Production failed. Check that walk-cast skill is running."**
- Run `openclaw status` to verify the daemon is active
- Check `~/.openclaw/logs/walk-cast.log` for errors
- Verify FFmpeg is in PATH: `ffmpeg -version`

**Episode title is generic ("Walking Episode")**
- LLM key may be missing or invalid in `config.json`
- Transcript may be empty — STT requires an HTTPS context on the R1

**Upload fails with auth error**
- Re-check API key and show ID for your platform
- Confirm the API key has write/publish permissions

**Audio sounds noisy after production**
- Increase `noiseReductionDb` in config (try 18–24 for noisy environments)
- Or install Python + `pip install noisereduce soundfile` for spectral reduction

**Chapter count is wrong**
- Each PTT pause creates a chapter marker. If you tapped PTT to pause and resume multiple times, each pause becomes a chapter. Long-press ends the session without creating a final marker.

**Edit notes not flagged in output**
- Double-tap PTT (two quick taps) during recording to enter edit-note mode
- Speak your annotation, then PTT fires automatically when STT completes
- Flagged timestamps appear in the produced JSON and in a console warning during editing
