---
name: escape-artist
description: >
  AI escape room teammate for the Rabbit R1. Uses the device camera to scan
  puzzles and return hints at three configurable levels (nudge, clue, solve).
  Also lets players voice-log discovered clues and runs AI pattern analysis to
  find hidden connections between logged clues.
version: 1.0.0
author: rabbit-r1-skillz
---

# EscapeArtist — Skill Reference

EscapeArtist is an OpenClaw skill that acts as an AI teammate during escape
room sessions. The Rabbit R1 captures what the camera sees and sends it to
the skill daemon for vision analysis. The daemon returns a hint calibrated to
the player's chosen depth — a gentle nudge, a real clue, or the full
solution. Players can also voice-log discovered items and request AI pattern
analysis to surface connections across all tagged clues.

---

## Commands

| Command | Trigger | Timeout | Purpose |
|---|---|---|---|
| `vision-hint` | PTT on Home screen | 45 000 ms | Analyze camera image and return a hint at the active level |
| `clue-note` | After voice clue confirmed | 20 000 ms | Add a brief LLM annotation to a voice-logged clue |
| `pattern-analyze` | PTT on Pattern/Connect screen | 50 000 ms | Find hidden connections across all logged clues |

---

## Prerequisites

- **Node.js 18+** on the host machine running the OpenClaw daemon.
- **OpenClaw daemon** installed and paired with the R1.
  See the OpenClaw Hardening guide at `docs/KNOWLEDGEBASE/OPENCLAW-HARDENING.md`.
- **Vision-capable LLM API key.** The skill sends a multimodal prompt that
  includes the camera image. Any API that accepts a base64-encoded image in
  the message payload works (Claude, OpenAI GPT-4o, etc.). Set the key in the
  environment variable `ESCAPE_ARTIST_API_KEY` and configure the endpoint in
  `skill.config.json` (see Configuration below).
- **HTTPS endpoint.** The R1 WebView requires HTTPS for all network calls.
  The OpenClaw daemon must expose its bridge over a TLS-terminated connection
  or localhost tunnel.

---

## Skill Installation

1. Copy the `escape-artist/` directory into your OpenClaw skills folder:

   ```
   cp -r escape-artist/ ~/.openclaw/skills/escape-artist/
   ```

2. Register the skill in your OpenClaw `config.json`:

   ```json
   {
     "skills": [
       { "name": "escape-artist", "entry": "skill.js" }
     ]
   }
   ```

3. Create `~/.openclaw/skills/escape-artist/skill.config.json` (see
   Configuration section below).

4. Restart the OpenClaw daemon:

   ```
   openclaw restart
   ```

5. Install `escape-artist/index.html` as a Rabbit R1 Creation via the
   Creations SDK developer flow. The Creation loads `shared/r1-sdk-helpers.js`
   from the shared helpers path — ensure that file is in place at
   `shared/r1-sdk-helpers.js` relative to the Creation root.

---

## How Each Command Works

### `vision-hint`

**Goal:** Point the R1 at a lock, symbol, or puzzle element and receive a
hint calibrated to the active hint level.

**Step-by-step:**

1. The player presses PTT on the Home screen. The Creation calls
   `R1.ocSend('escape-artist', 'vision-hint', params)` where `params` is:

   ```json
   {
     "prompt": "<level label + instruction text + recent clue context>",
     "systemPrompt": "<expert escape room AI persona>",
     "hintLevel": "nudge",
     "ts": 1718000000000
   }
   ```

2. The Creation immediately transitions to the Scanning screen and starts the
   animated arc ring so the player knows the request is in flight.

3. The OpenClaw daemon receives the command via the `OC_CMD_KEY` shared
   storage key and dispatches it to `escape-artist/skill.js`.

4. `skill.js` reads the camera snapshot from the R1 (delivered as part of the
   OpenClaw vision pipeline), constructs a multimodal LLM request containing:
   - The base64-encoded camera frame.
   - `systemPrompt` as the LLM system role.
   - `prompt` as the user turn, which already contains the hint-level
     instruction and up to five previously logged clues for context.

5. The LLM returns a text response. The skill trims it and writes the result
   to `OC_RESP_KEY`:

   ```json
   {
     "data": {
       "text": "The three symbols here correspond to Roman numerals. Count the strokes.",
       "puzzleType": "cipher-numeral"
     }
   }
   ```

6. The Creation's `R1.ocReceive({ timeoutMs: 45000 })` call resolves. It
   extracts `resp.data.text`, stores the hint entry in `creationStorage.plain`
   under `ea:hints:v1`, speaks the text aloud via `R1.speak()`, sets the LED
   to the hint-level color, and shows a hint card on the Home screen.

7. If `ocReceive` times out or the daemon returns an error, the Creation falls
   back to a local bank of pre-written offline hints keyed to the active hint
   level. The fallback is spoken aloud and a toast reads "Offline — using
   built-in hints."

**Hint levels and their LLM instructions:**

| Level | LED color | Instruction sent to LLM |
|---|---|---|
| `nudge` | Green `#639922` | Point in the right direction. One sentence, max 20 words. Do not reveal the answer. |
| `clue` | Amber `#EF9F27` | Reveal a key insight without fully solving it. One–two sentences, max 30 words. |
| `solve` | Red `#E24B4A` | Give the complete solution — exactly what to enter or do. Two–three sentences. |

---

### `clue-note`

**Goal:** When a player voice-logs a discovered clue, the skill adds a brief
AI annotation suggesting what puzzle type the clue might connect to.

**Step-by-step:**

1. After the player speaks a clue and holds PTT to confirm, the Creation calls
   `R1.ocSend('escape-artist', 'clue-note', params)` where `params` is:

   ```json
   {
     "prompt": "A player in an escape room just found this clue: \"red triangle\". In one short sentence (max 12 words), suggest what escape room puzzle type this might connect to. Be specific. Example: \"Likely part of a color-sequence lock.\" Only output the sentence.",
     "systemPrompt": "<expert escape room AI persona>",
     "ts": 1718000001000
   }
   ```

2. The skill passes `prompt` and `systemPrompt` to the LLM (text only — no
   image for this command). The LLM returns one sentence, for example:
   `"Likely part of a color-sequence or semaphore puzzle."`

3. The skill writes to `OC_RESP_KEY`:

   ```json
   {
     "data": {
       "text": "Likely part of a color-sequence or semaphore puzzle."
     }
   }
   ```

4. The Creation's `R1.ocReceive({ timeoutMs: 20000 })` resolves. The
   annotation is stored as `llmNote` on the clue entry alongside the
   player's transcript. The clue is persisted to `ea:clues:v1` in
   `creationStorage.plain`. The note appears as a muted italic line
   beneath the clue text in the Clue Log screen.

5. On timeout or error, `llmNote` is set to `null` and the clue is saved
   without an annotation — the clue itself is never lost.

---

### `pattern-analyze`

**Goal:** Given the full list of voice-logged clues, find hidden connections
that might reveal a code, a theme, or a puzzle structure.

**Step-by-step:**

1. The player navigates to the Pattern/Connect screen (scroll down from Home)
   and presses PTT, then speaks their clues aloud and holds PTT to confirm.
   The Creation calls `R1.ocSend('escape-artist', 'pattern-analyze', params)`
   where `params` is:

   ```json
   {
     "prompt": "An escape room team has logged these discovered clues:\n1. \"red hourglass\"\n2. \"three moons\"\n3. \"anchor\"\n\nAnalyze these clues for hidden connections...",
     "systemPrompt": "<expert escape room AI persona>",
     "clues": ["red hourglass", "three moons", "anchor"],
     "ts": 1718000002000
   }
   ```

   The `clues` array contains every text transcript stored in
   `ea:clues:v1`, passed through so the daemon has them in structured form
   in addition to the freeform `prompt`.

2. The Creation shows the Pattern Thinking animation and sets the LED to blue.

3. The skill sends `prompt` and `systemPrompt` to the LLM (text only). The
   LLM is instructed to return one paragraph (max 60 words) describing the
   most likely connection, followed by a line starting with `KEY CLUES:` that
   names the two or three clues most strongly linked.

4. The skill writes to `OC_RESP_KEY`:

   ```json
   {
     "data": {
       "text": "All three clues reference maritime navigation. The anchor, compass rose, and hourglass likely spell a three-letter code using the first letter of each category they belong to.\nKEY CLUES: anchor, red hourglass, three moons"
     }
   }
   ```

5. The Creation splits the response on `\nKEY CLUES:`. The connection
   paragraph is stored in `S.patterns` (runtime only, not persisted between
   sessions) and displayed as a pattern card. The key-clues line appears in
   muted italic below the card. The connection is spoken aloud.

6. On timeout or error, the Creation generates an offline fallback message
   that instructs the player to look for matching colors, letters that spell
   words, or numbers that form a sequence. The LED shifts to amber and a
   toast reads "Offline pattern analysis."

---

## Response Shapes

All three commands return a JSON object written to `OC_RESP_KEY`. The
Creation reads it via `R1.ocReceive()`.

**`vision-hint` response:**

```json
{
  "data": {
    "text": "string — the hint text to speak and display",
    "puzzleType": "string | null — optional puzzle type label, e.g. \"caesar-cipher\""
  }
}
```

**`clue-note` response:**

```json
{
  "data": {
    "text": "string — one-sentence annotation, max ~15 words"
  }
}
```

**`pattern-analyze` response:**

```json
{
  "data": {
    "text": "string — connection paragraph + newline + 'KEY CLUES: ...' (optional)"
  }
}
```

On any error or timeout the Creation falls back to offline behavior. The
`data` object may be absent or `null` — the Creation handles both cases.

---

## Configuration

Create `~/.openclaw/skills/escape-artist/skill.config.json`:

```json
{
  "visionEndpoint": "https://api.anthropic.com/v1/messages",
  "visionModel": "claude-haiku-4-5-20251001",
  "textEndpoint": "https://api.anthropic.com/v1/messages",
  "textModel": "claude-haiku-4-5-20251001",
  "maxTokens": 256
}
```

Set the API key in the environment before starting OpenClaw:

```
export ESCAPE_ARTIST_API_KEY="sk-ant-..."
openclaw start
```

`skill.js` reads `process.env.ESCAPE_ARTIST_API_KEY` and attaches it as
the `x-api-key` header on all outbound LLM requests. No key is ever
stored in `skill.config.json` or logged.

**Alternative: use the R1 built-in LLM**

If you configure OpenClaw to route `escape-artist` commands through the R1's
built-in `useLLM` bridge instead of an external API, remove the endpoint
fields and set:

```json
{
  "useLLM": true
}
```

Vision analysis quality will vary depending on the R1 firmware's built-in
model. The built-in LLM does not currently support image input, so
`vision-hint` will fall back to prompt-only analysis (no camera image)
when `useLLM` is `true`.

---

## Storage

The Creation uses `creationStorage.plain` (per-Creation, native isolation)
for three keys:

| Key | Contents | Notes |
|---|---|---|
| `ea:session:v1` | Active hint level, timer state | Restored on next open |
| `ea:clues:v1` | Array of voice-logged clue entries | Grows during session |
| `ea:hints:v1` | Array of up to 30 hint entries | Capped at 30, oldest dropped |

Pattern analysis results (`S.patterns`) are runtime-only and are not
persisted — they reset when the Creation is closed.

---

## Security

- `ESCAPE_ARTIST_API_KEY` must be set only in the daemon environment. It is
  never passed to the R1 WebView, never stored in `creationStorage`, and
  never included in any response payload.
- All camera image data flows from R1 to the OpenClaw daemon over the local
  shared-storage bridge. It is sent to the external LLM API from the daemon
  only, not from the WebView directly.
- The skill does not log image data to disk. Frames are held in memory for
  the duration of the LLM request and then discarded.
- Clue text entered by the player is stored only in `creationStorage.plain`
  on the R1. It is transmitted to the LLM API when `clue-note` or
  `pattern-analyze` is called. Do not log clues that contain sensitive
  information (room-specific codes, personal data, etc.).
- The `prompt` and `systemPrompt` fields in the `ocSend` payload are
  constructed by the Creation from static template strings and player-entered
  voice transcripts. They are treated as trusted input by the skill. The skill
  must not relay `prompt` or `systemPrompt` content to any third party other
  than the configured LLM endpoint.

---

## Troubleshooting

**Vision hint returns "I cannot see a clear puzzle."**
Point the R1 camera directly at the puzzle element (lock face, symbol board,
combination dial) in good lighting. The camera frame is captured at the
moment `ocSend` is called, so hold the device steady before pressing PTT.

**`ocReceive` times out on `vision-hint`.**
The 45-second timeout covers network latency, LLM inference, and the
OpenClaw round-trip. If you are on a slow connection or using a large model,
increase `timeoutMs` in the Creation source at the `R1.ocReceive` call for
`vision-hint`. Check that `ESCAPE_ARTIST_API_KEY` is set and valid.

**Clue annotation (`clue-note`) is missing or blank.**
This is non-fatal. The clue is saved without an annotation. Confirm the
daemon is running (`openclaw status`) and the text endpoint is reachable.

**Pattern analysis falls back to offline message every time.**
Check the daemon logs for HTTP errors on the `pattern-analyze` handler.
Ensure `textEndpoint` in `skill.config.json` is reachable and the API key
has sufficient quota. The 50-second timeout is generous — if your LLM is
consistently slower, increase it in the Creation source.

**LED stays blue after a cancelled scan.**
The Creation resets the LED color to the active hint level on cancel. If
the LED remains blue after pressing PTT to cancel, the `sideClick` event
may have fired before `scanActive` was set. Closing and reopening the
Creation resets all state.

**Timer does not resume after reopening the Creation.**
The timer start timestamp and elapsed accumulator are restored from
`ea:session:v1` on boot. If `creationStorage.plain` was cleared (factory
reset, reinstall), the timer resets to zero. This is expected behavior.
