---
name: lang-spark
description: >
  LangSpark is a self-contained R1 language learning Creation. All AI features
  run via the R1 built-in LLM — no local skill or external bridge required.
version: 1.0.0
author: LangSpark
---

# LangSpark — Skill Notes

LangSpark runs entirely on the R1 device. No local machine, no OpenClaw bridge,
and no external API key are needed.

## Features and how they run

| Feature | Runs on |
|---|---|
| Conversation mode | R1 built-in LLM (via `R1.sendToLLM`) |
| Scenario mode — AI-generated scenarios | R1 built-in LLM (via `R1.sendToLLM`) |
| Scenario mode — built-in fallback bank | On-device (no network) |
| Translation mode | On-device prompt bank |
| Vocabulary / spaced repetition | On-device (SM-2 algorithm) |
| Response evaluation and scoring | R1 built-in LLM (via `R1.sendToLLM`) |
| Streak tracking and XP | On-device (`R1.storageSet` / `R1.storageGet`) |
| Text-to-speech prompts and feedback | `R1.speak` |

## Scenario generation

When the user enters a Scenario session, LangSpark sends a one-sentence
generation prompt to the R1 built-in LLM and uses the response as the scenario
description. If the LLM call fails or returns empty text, LangSpark
automatically falls back to its built-in bank of 24 level-appropriate prompts
across all six CEFR levels. No error is shown to the user in either case.

## Storage keys

| Key | Contents |
|---|---|
| `langspark:progress` | Language index, level, mode, streak, XP, vocab deck, session history |

## No local setup required

This Creation needs no Node.js, no API keys, and no OpenClaw configuration.
Install it on the R1 and it works immediately.
