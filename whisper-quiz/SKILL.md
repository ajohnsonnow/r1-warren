---
name: whisper-quiz
description: WhisperQuiz — voice-answered trivia game for Rabbit R1. Generates questions via the R1's built-in LLM, captures spoken answers via STT, and evaluates correctness with flexible LLM-based matching.
version: 1.0.0
author: whisper-quiz
---

# WhisperQuiz

WhisperQuiz is a voice trivia game built for the Rabbit R1 that works standalone without any local machine or external service. The R1's built-in LLM generates all questions and evaluates answers.

## Features

- Generates trivia questions on demand using the R1's on-device LLM
- Accepts spoken answers via PTT and evaluates them flexibly (synonyms, paraphrasing, partial answers accepted)
- Adaptive difficulty — escalates from Easy to Expert as your streak grows
- 8 preset categories plus a custom voice-dictated topic
- Long-press PTT generates a large 20-question pack for deeper play sessions
- Optional 20-second countdown timer with streak multipliers for bonus points
- High score and preferences saved to device storage

## How to Use

1. Scroll the scroll wheel to select a category
2. Press PTT to start the game — the R1 will generate and speak the first question
3. Press PTT again to answer, then speak your answer and release
4. Double-tap PTT while listening to skip a question
5. Long-press PTT to request a 20-question AI-generated pack for the current category

## Categories

| Category | Abbr |
|---|---|
| Military History | MIL |
| Science | SCI |
| Geography | GEO |
| Film | FILM |
| Music | MUS |
| Gaming | GAM |
| Technology | TECH |
| Nature | NAT |
| Custom (voice) | CSTM |

## Custom Category

Select the Custom category, then long-press PTT and speak your topic. The R1 will generate questions for any subject you describe.

## Scoring

| Condition | Multiplier |
|---|---|
| Streak 2 | 1.5× |
| Streak 3–4 | 2× |
| Streak 5–7 | 3× |
| Streak 8+ | 4× |

With the 20s timer enabled, answering quickly adds up to +50% bonus on top of the streak multiplier.

## Large AI Pack (Long-Press PTT)

Long-pressing PTT on the category or game screen triggers generation of a 20-question pack using the R1's LLM. This takes longer than a standard 5-question game but produces more varied difficulty (easy through expert) and is cached in device storage so repeat plays on the same topic are instant.

## No External Dependencies

WhisperQuiz requires no OpenClaw, no local server, no API keys, and no network connection beyond what the R1 already uses for its built-in LLM. Everything runs on device.
