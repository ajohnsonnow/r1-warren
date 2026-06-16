---
name: chord-whisper
description: ChordWhisper — R1 music theory companion. Circle of fifths navigation, ear training, songwriting with AI-assisted chord suggestions, chord theory deep-dives, BPM counter, and saved progressions.
version: 1.1.0
author: ChordWhisper
---

# ChordWhisper

ChordWhisper is a self-contained R1 Creation app. All features work entirely on-device using the R1's built-in LLM and voice capabilities. No local machine setup or external services are required.

---

## Features

| Feature | How to access |
|---|---|
| Circle of Fifths | Home screen — scroll to navigate keys, PTT to hear chord info |
| Ear Training | Mode menu → Ear Training |
| Songwriting | Mode menu → Songwriting |
| Chord Theory | Mode menu → Chord Theory |
| BPM Counter | Mode menu → BPM Counter |
| Saved Progressions | Mode menu → Saved Progressions |

---

## AI-Assisted Chord Generation (Songwriting Mode)

When you short-hold PTT (under 1.5 seconds) in Songwriting mode while idle or after a transcription, ChordWhisper calls the R1's built-in LLM to generate a creative chord progression and melody suggestion for your detected key and melody.

- No external setup needed — uses `PluginMessageHandler` with `useLLM: true`.
- The result is spoken aloud and displayed in the progression area.
- Long-hold (1.5 seconds or more) activates the Scale Finder instead.

---

## Songwriting Workflow

1. Press PTT to start recording your hummed or sung melody.
2. Long-press PTT to stop recording.
3. ChordWhisper transcribes notes and suggests progressions via the R1 LLM.
4. Short-hold PTT to request a richer AI-generated progression.
5. Double-tap PTT to save the progression to local storage.

---

## No External Dependencies

ChordWhisper does not use OpenClaw, shared storage bridges, or any personal local AI service. It relies only on:

- `PluginMessageHandler` — LLM + TTS
- `CreationVoiceHandler` — STT (speech-to-text)
- `R1.*` SDK helpers — storage, LED, speak, shake
