---
name: pocket-debater
description: >
  PocketDebater — a debate practice app for the Rabbit R1. Generates opponent arguments,
  scores exchanges, and delivers a coaching debrief using the R1 built-in LLM.
version: 1.1.0
author: rabbit-r1-skillz
---

# PocketDebater

PocketDebater is a self-contained debate practice app that runs entirely on the R1 device.
All argument generation, scoring, and debrief analysis use the R1 built-in LLM via
`PluginMessageHandler`. No local machine, bridge, or external service is required.

---

## How it works

1. The user picks a debate format (Socratic, Steel Man, Devil's Advocate, Cross Examination, or Street Fighter).
2. The user speaks their argument via PTT. STT transcription arrives as `sttEnded`.
3. The app builds a format-specific prompt and sends it to the R1 LLM (`useLLM: true`, `wantsR1Response: false`).
4. The LLM response is spoken back using TTS and displayed in the debate bubble.
5. If scoring is enabled, a second LLM call scores the exchange and returns JSON with `humanScore`, `r1Score`, and a rationale sentence.
6. After all rounds complete, a third LLM call generates a structured debrief (strongest argument, weakest point, coach tip).

---

## No external dependencies

PocketDebater has no OpenClaw dependency and no network calls beyond the R1 LLM API.
All state is stored in `creationStorage` under the keys below.

---

## Storage keys used

| Key | Purpose |
|-----|---------|
| `pocketdebater:stats` | Lifetime debate statistics (debates, wins, losses, avg score) |
| `pocketdebater:history` | Last 30 debate records (topic, format, scores, result) |
| `pocketdebater:best-arg` | Best-scored argument saved for the stats screen |

All storage uses `creationStorage.plain` (per-pluginId isolation).

---

## Security notes

- All prompts are constructed from the user's own spoken arguments and the app's built-in system prompts.
- There is no web-fetch or external data ingestion, so the lethal-trifecta risk (private data + untrusted content + external comms) does not apply.
- Do not log debate transcripts to external services without explicit user consent.
