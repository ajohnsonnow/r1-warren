# OpenCode Task — GLM-5.2 R1 App Builder

You are building apps for the **Rabbit R1** pocket AI device.
R1 Creations are single `index.html` files hosted at an HTTPS origin and loaded in the device's WebView.

---

## SCREEN SIZE — CRITICAL (was wrong in earlier drafts, corrected here)

**WebView viewport: 240×282 px, portrait only.** NOT 370×370. NOT square.

- Physical display: 2.88" IPS, 640×480 native hardware resolution
- Apps only see 240×282 logical pixels in the WebView
- Constants in shared helpers: `R1_W = 240`, `R1_H = 282`
- **Never hardcode 240px** — use `100vw` / `100vh` / `%`
- Min touch target: **44×44 px** — on 240px width that's max 5 columns
- Font: body 13–14px, headers 16–18px, minimum 11px
- You get ~28–30 chars per line, ~16–18 lines visible
- Portrait only — no landscape support
- CPU: MediaTek Helio P35 (2018-class budget chip) — no heavy JS loops, no large arrays, no per-frame GC pressure
- Always use `transform`/`opacity` for animation (GPU-accelerated), never `top`/`left`

**Design implication: the screen is ambient/atmosphere. Voice (TTS + STT) carries the experience. Every app should be usable with eyes closed.**

---

## R1 Capability Envelope (VERIFIED — build only what's in this list)

### Input
| Input | API |
|---|---|
| Scroll wheel | `window.addEventListener('scrollUp' / 'scrollDown', ...)` |
| PTT button tap | `window.addEventListener('sideClick', ...)` |
| PTT long-press | `longPressStart` / `longPressEnd` custom events |
| Double-PTT | `doubleSideClick` custom event |
| Touchscreen | `pointerdown`, `pointermove`, `pointerup` (NOT mouse events) |
| Accelerometer | `window.addEventListener('devicemotion', e => { e.accelerationIncludingGravity.x/y/z })` |
| Compass | `window.addEventListener('deviceorientation', e => { e.alpha /* 0–360 heading */ })` |
| STT (voice) | `CreationVoiceHandler.postMessage('start'/'stop')` → transcript on `window.onPluginMessage` when `data.type === 'sttEnded'` |
| Camera | `window.creation.captureImage()` → FileReader.readAsDataURL → send to LLM |
| Spotify | `window.onPluginMessage` when `data.type === 'playerStatus'` → `data.track/artist/album/isPlaying/progress_ms/duration_ms/bpm` |

### Output
| Output | API |
|---|---|
| Screen | 240×282 px portrait WebView (NOT 370×370) |
| TTS | `speak(text)` (shared helper) |
| LED | `R1.setLED('red'/'green'/'blue'/'white'/'off')` / `R1.blinkLED(color, pattern)` — blinkLED returns a cleanup fn, NOT a Promise |
| LLM text | `window.creation.sendMessage({ message, wantsR1Response: false })` |
| LLM+vision | `window.creation.sendMessage({ type:'llm', image: dataUrl, prompt })` |

### Network
- `fetch()` to **HTTPS named domains only** — no http, no localhost, no bare IPs
- NO WebSocket (prohibited by ClawHound)
- Storage: `R1.storageGet(key)` / `R1.storageSet(key, value)` — NOT localStorage

---

## MANDATORY BUG-PREVENTION RULES (from emulator testing — every class crashes real apps)

### Rule 1 — IIFE wrap (prevents global collision)
```js
(function () {
  "use strict";
  // ALL app code here
  init();
})();
```
ALWAYS wrap. `shared/r1-sdk-helpers.js` leaks `speak`, `clamp`, `formatTime`, `setLED`, etc. into global scope.
Re-declaring any of these at the top level causes `SyntaxError: Identifier already declared` — the whole script dies.

### Rule 2 — bare IDs only
`document.getElementById('myId')` — never `getElementById('#myId')`.
If using `$ = id => document.getElementById(id)`, make it tolerant:
```js
const $ = id => document.getElementById(id[0] === '#' ? id.slice(1) : id);
```

### Rule 3 — no whitespace in id strings
`$('screen-start')` not `$(' screen-start')` (leading space → null).

### Rule 4 — Fresh oscillator per tone
```js
function playTone(freq, duration) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  osc.connect(ctx.destination);
  osc.frequency.value = freq;
  osc.start();
  setTimeout(() => { osc.stop(); ctx.close(); }, duration);
}
```
NEVER call `.start()` twice on the same oscillator. NEVER `.catch()` on `R1.blinkLED()`.

### Rule 5 — Guard all sensor values
```js
const heading = e.alpha ?? 0;
const x = e.accelerationIncludingGravity?.x ?? 0;
const bpm = data.bpm ?? 120;
const el = document.getElementById('foo');
if (!el) return;
```

### Rule 6 — No keyboard-only controls
The R1 has NO keyboard. Every action MUST be reachable via scroll/PTT/touch/tilt.
Keyboard bindings are desktop-only fallbacks, never primary.

### Rule 7 — Correct STT pattern
```js
function startSTT() { CreationVoiceHandler.postMessage('start'); }
function stopSTT()  { CreationVoiceHandler.postMessage('stop');  }
window.onPluginMessage = function(data) {
  if (data.type === 'sttEnded') processVoice(data.transcript);
  // handle other types in the same handler
};
```
NOT `addEventListener('onPluginMessage', ...)` — assign to `window.onPluginMessage` directly.

### Rule 8 — Correct Spotify pattern
```js
window.onPluginMessage = function(data) {
  if (data.type === 'playerStatus') {
    const { track, artist, isPlaying, progress_ms, duration_ms, bpm } = data;
    updateNowPlaying(track, artist, isPlaying, progress_ms, duration_ms, bpm ?? 120);
  }
};
```

---

## Required file structure for EVERY app

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>App Name</title>
  <style>
    /* ... */
  </style>
</head>
<body>
  <!-- UI -->
  <script src="../../shared/r1-sdk-helpers.js"></script>
  <script src="../../shared/r1-stats-engine.js"></script>
  <script src="../../shared/r1-backend-client.js"></script>
  <script src="../../shared/r1-tipjar.js"></script>
  <script src="../../shared/r1-gamification.js"></script>
  <script>
    const R1StatsConfig = {
      appId: 'your-app-slug',
      appName: 'Your App Name',
      version: '1.0.0',
      category: 'category',
      author: 'Anth'
    };
    (function () {
      "use strict";
      // ALL APP CODE HERE
      function init() { /* ... */ }
      init();
    })();
  </script>
</body>
</html>
```

**Save path:** `e:\VS_Studio\rabbit-r1-skillz\<slug>\index.html`

---

## What's already been built (670 apps — do NOT duplicate)

Categories and coverage:
- **Games:** snake, tetris, breakout, asteroids, frogger, missile-command, flappy, 2048, checkers, minesweep-r1, r1-legend (RPG), rabbitemon, burrow-knight, warren-keep, carrot-defense, r1-rogue-cards, hop-kart, quantum-dice, color-quest, reaction-race, connect-four, reflex-tap, spin-catch, balance-beam, tilt-dodge, number-span, simon-says, infinite-runner, centipede, space-invaders, dodger, lunar-lander
- **Camera/Vision (14):** text-extractor-pro, math-lens, plant-id-pro, pill-id, food-macro-cam, whiteboard-reader, art-appraiser, landmark-id, receipt-scanner, wine-label, bug-id, rock-id, sign-translator, outfit-rater
- **Fitness:** plank-timer, pushup-counter, stretch-flow, wall-sit-timer, string-tuner, interval-trainer
- **Music/Sound:** tap-tempo, tone-gen, sleep-mixer, finger-drum, morse-code-trainer, nato-phonetic
- **Kitchen/Food:** brew-ratio, bake-converter, serve-scaler, rice-ratio
- **Reference:** resistor-decoder, times-table, knot-guide, unit-scale
- **Productivity:** habit-snap, decision-coin, tally-counter, spin-picker, chore-roulette, pocket-compass, todo apps, calculators, converters
- **Fetch/API apps:** planet-finder, ci-fire-alarm, word-lookup, iss-tracker, currency-live, trivia-quiz
- And ~600 more across every common category

---

## YOUR TASK: Find the GAPS and Build 8 Amazing New Apps

Focus exclusively on things we have NOT done well yet. These are the most underexplored areas:

### Gap 1: Spotify-reactive apps
We have Spotify data (track, artist, bpm, progress, duration, isPlaying) but haven't built apps that REACT to it.
Think: lyrics racing game, BPM-synced breathing guide, mood-color visualizer that pulses to the beat, album art color extractor, playlist journey map, concert setlist predictor.

### Gap 2: Tilt-first physics games
Tilt-dodge exists but barely scratches the surface. The accelerometer has x/y/z.
Think: marble maze (tilt to guide ball), tilt-to-pour (virtual liquid), pendulum physics, gyroscope spinner, egg-balancing game.

### Gap 3: Compass + orientation adventures
pocket-compass exists as a utility. But we have no GAMES using the compass.
Think: orienteering challenge (point toward a bearing to score), treasure hunt with real compass headings, AR-style star finder (point at sky direction), north-pole race.

### Gap 4: Voice-FIRST apps
STT exists in a few apps but always as a supplement. What if voice IS the interface?
Think: voice-driven adventure game (describe actions out loud), verbal arithmetic (speak equations), voice diary with daily prompts, whisper game (STT + echo back), language practice (speak a phrase, get pronunciation feedback).

### Gap 5: LED as gameplay element
LED is used for decoration and status, never as a core game mechanic.
Think: LED Simon (color patterns to repeat), LED morse code tutor (flash patterns + decode), LED rhythm game (match blink patterns), LED health monitor (resting pulse → LED color).

### Gap 6: Scroll wheel as precision instrument
The scroll wheel is usually just navigation. It's a precision rotary encoder.
Think: safe-cracker game (dial combination lock with scroll), radio tuner (scroll frequency), telescope focus (scroll zoom level), DJ crossfader, lock-picking tension feedback.

### Gap 7: Long-press charge mechanics
Long-press is barely used. It's a natural "charge and release" interaction.
Think: slingshot physics game (hold = charge power, release = fire), archery (hold for steady aim, release PTT to shoot), fishing (hold for cast tension).

### Gap 8: Multi-sensor fusion
No app uses compass + accel + camera together.
Think: field recorder (compass bearing + tilt angle + camera photo + voice note = geo-tagged memory), orienteering logger.

---

## BUILD INSTRUCTIONS

1. Pick 8 apps from the gap areas above — choose the ones you find most exciting and technically feasible
2. Write complete, working `index.html` for each
3. Save each to `e:\VS_Studio\rabbit-r1-skillz\<slug>\index.html`
4. Every app must:
   - Use the 5 shared scripts
   - Have R1StatsConfig
   - Have IIFE-wrapped inline script
   - Use R1 controls (no keyboard-only)
   - Guard all sensor values
   - Use `R1.storageGet/Set` not localStorage
5. After writing each file, run: `node tools/local-builder/verify-app.mjs <slug>` to check it passes
6. Fix any issues the verify tool reports

Start with the app you think is most original and impressive. Work methodically through all 8.
