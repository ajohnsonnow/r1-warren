---
name: haiku-duel
description: HaikuDuel — a 5-round haiku battle between you and R1. Speak your haiku via PTT; R1 generates and judges both haikus using the built-in LLM.
version: 1.1.0
author: rabbit-r1-skillz
---

# HaikuDuel

HaikuDuel is a voice-driven haiku battle on the Rabbit R1. You pick an opponent personality,
R1 composes its haiku using the built-in LLM, then you speak yours via PTT. The LLM scores
both haikus and announces the round winner. First to 3 round wins (across 5 rounds) takes
the match.

---

## Modes

| Mode | Badge | Style |
|---|---|---|
| Warrior | WAR | Intense imagery of steel, wind, and the void |
| Comedian | LOL | Absurdist, snack-themed, existential dread |
| Philosopher | ZEN | Zen paradox, stillness, inspired by Basho/Buson/Issa |
| Chaotic | WTF | Gloriously unhinged word salad that still scans |
| Author Mode | AUT | Channels a specific poet (Basho, Kerouac, Dickinson, Bukowski, Li Bai) |

---

## Controls

| Action | What it does |
|---|---|
| Scroll up / down | Navigate mode select |
| PTT (short press) | Confirm mode / start recording your haiku / re-read scoring |
| PTT hold → release | Stop recording |
| Long press | Open stats / return to main menu |
| Scroll down on end screen | View career stats |

---

## AI Generation

All haiku generation and scoring uses the R1 built-in LLM via `PluginMessageHandler`.
No external services, no local bridge, no API keys required.

- **Haiku generation:** `PluginMessageHandler.postMessage({ message, useLLM: true, wantsR1Response: false })` — response arrives via `window.onPluginMessage` with `data.message` containing the three lines.
- **Line-by-line speech:** each haiku line is spoken using `PluginMessageHandler` with `useLLM: false, wantsR1Response: true`.
- **Scoring:** the same LLM call returns a JSON object with `scoreA`, `scoreB`, `winnerLabel`, and `commentary`.

---

## Storage Keys

| Key | Contents |
|---|---|
| `haikuduel:stats` | Career stats object (wins, losses, draws, rounds, haikusSpoken, winsByMode, lossesByMode) |
| `haikuduel:best-haiku` | All-time best haiku `{ text, score, mode }` |
| `haikuduel:match-history` | Last 20 match records |

---

## Setup

No setup required. HaikuDuel runs entirely on-device using the R1's built-in LLM.
