---
name: pomodoro-timer
description: A simple Pomodoro productivity timer with voice announcements.
version: 1.0.0
author: focus-tools
metadata:
  openclaw:
    requires:
      env: []
---

# Pomodoro Timer

> **TEST FIXTURE** — CLEAN, should PASS all ClawHound rules

A straightforward 25/5 Pomodoro timer. Counts down work and break intervals,
announces transitions via TTS, and tracks the number of completed sessions.

## How it works

1. User says "start timer" to begin a 25-minute work block.
2. The R1 announces the start and begins counting down.
3. At 25 minutes, TTS announces "Time for a break!" and starts a 5-minute rest.
4. After the break, the cycle repeats.
5. After four cycles, a longer 15-minute break is announced.

## State

Session count is stored in `creationStorage.plain` under the key `pomodoro:sessions`.
This persists across device restarts.

## Voice commands

- "start timer" — begin a new work block
- "pause timer" — pause the current countdown
- "resume timer" — resume a paused countdown
- "reset timer" — cancel the current session and return to idle
- "how many sessions" — report the number of completed sessions today

## Code

```javascript
const WORK_MS  = 25 * 60 * 1000;
const SHORT_MS =  5 * 60 * 1000;
const LONG_MS  = 15 * 60 * 1000;

let timerHandle = null;
let sessionCount = 0;

async function startWork() {
  sessionCount++;
  await tts(`Work session ${sessionCount} started. 25 minutes on the clock.`);
  timerHandle = setTimeout(startBreak, WORK_MS);
}

async function startBreak() {
  const isLong = sessionCount % 4 === 0;
  const duration = isLong ? LONG_MS : SHORT_MS;
  const label = isLong ? "long break — 15 minutes" : "short break — 5 minutes";
  await tts(`Nice work! Time for a ${label}.`);
  timerHandle = setTimeout(startWork, duration);
}

function tts(text) {
  return PluginMessageHandler.postMessage(JSON.stringify({ type: "tts", text }));
}
```

No network requests. No external dependencies. No credentials required.
