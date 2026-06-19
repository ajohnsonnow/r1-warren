# Bulk App Build Task — 150 New R1 Apps
## For: OpenCode / GLM-5.2 (or any capable code-gen model)
## Date: 2026-06-18

---

## DEVICE SPECS — READ BEFORE WRITING ANY CODE

- **Viewport:** 240×282 px portrait ONLY (not 370×370, not square)
- **Min touch target:** 44×44 px (max 5 columns on 240 px width)
- **Font:** body 13-14 px, headers 16-18 px, minimum 11 px
- **CPU:** MediaTek Helio P35 (budget 2018 chip) — no heavy loops, no large arrays
- **Animation:** use `transform`/`opacity` only (GPU-composited); never animate `top`/`left`

---

## R1 INPUT / SENSOR API

| Input | How to use |
|---|---|
| Side button (PTT) | `sideClick` event |
| Long-press start/end | `longPressStart` / `longPressEnd` events |
| Double side-click | `doubleSideClick` event |
| Scroll | `scrollUp` / `scrollDown` events |
| Touch | `pointerdown` / `pointermove` / `pointerup` events |
| Accelerometer | `devicemotion` → `e.accelerationIncludingGravity?.x??0` (guard required) |
| Compass | `deviceorientation` → `e.alpha??0` (0-360, guard required) |

**STT:**
```js
CreationVoiceHandler.postMessage('start'); // begin recording
CreationVoiceHandler.postMessage('stop');  // stop recording
window.onPluginMessage = (data) => {
  if (data.type === 'sttEnded') { /* data.transcript */ }
};
```

**Spotify (read-only):**
```js
window.onPluginMessage = (data) => {
  if (data.type === 'playerStatus') {
    // data.track, data.artist, data.bpm, data.isPlaying
    // data.progress_ms, data.duration_ms
  }
};
```

**Camera + LLM:**
```js
window.creation.captureImage().then(blob => {
  const reader = new FileReader();
  reader.onloadend = () => {
    window.creation.sendMessage({ type: 'llm', image: reader.result, prompt: 'describe this' });
  };
  reader.readAsDataURL(blob);
});
```

**TTS:** `speak(text)`

**LED:**
```js
R1.setLED('red' | 'green' | 'blue' | 'white' | 'off');
R1.blinkLED(color, pattern); // returns cleanup fn, NOT a Promise
```

**LLM (text):** `window.creation.sendMessage({ message: 'your prompt', wantsR1Response: false })`

**Fetch:** HTTPS named domains only. No WebSocket.

**Storage:** `R1.storageGet(key)` / `R1.storageSet(key, value)` — NOT localStorage

---

## MANDATORY RULES — EVERY VIOLATION CRASHES OR CORRUPTS THE APP

1. **IIFE wrap** — all code must be inside:
   ```js
   (function(){"use strict"; ... function init(){} init(); })();
   ```
   This prevents global name collision with `speak`, `clamp`, `formatTime`, `setLED`, etc.

2. **`getElementById('id')`** — never `getElementById('#id')` (the hash crashes silently)

3. **No whitespace in id strings** — `'my-el'` ok, `'my el'` will not find the element

4. **Fresh AudioContext + OscillatorNode per tone** — never restart a stopped oscillator; create new ones each time

5. **Guard sensors:**
   ```js
   e.alpha ?? 0
   e.accelerationIncludingGravity?.x ?? 0
   ```

6. **No keyboard-only controls** — device has no keyboard; every action needs a touch/PTT/tilt path

7. **`window.onPluginMessage` assigned directly** — not via `addEventListener`

8. **`R1.storageGet` / `R1.storageSet`** — not `localStorage`

---

## REQUIRED FILE SKELETON — every app must match this exactly

Save each app to: `E:\VS_Studio\rabbit-r1-skillz\<slug>\index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=240, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>App Name</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 240px; height: 282px; overflow: hidden;
      background: #0a0a0a; color: #f0f0f0;
      font-family: system-ui, sans-serif; font-size: 14px;
      display: flex; flex-direction: column; align-items: center;
    }
    /* min touch target: 44×44px */
  </style>
</head>
<body>

  <!-- UI here -->

  <script src="../../shared/r1-sdk-helpers.js"></script>
  <script src="../../shared/r1-stats-engine.js"></script>
  <script src="../../shared/r1-backend-client.js"></script>
  <script src="../../shared/r1-tipjar.js"></script>
  <script src="../../shared/r1-gamification.js"></script>
  <script>
  const R1StatsConfig = {
    appId: 'slug',        // lowercase-hyphen slug — must match folder name
    appName: 'App Name',
    version: '1.0.0',
    category: 'Category', // Games / Tools / Health / Music / Learning / etc.
    author: 'Anth'
  };
  (function(){"use strict";

    // --- state ---

    // --- helpers ---

    // --- init ---
    function init() {
      // attach event listeners
      // set up UI
    }

    init();
  })();
  </script>
</body>
</html>
```

---

## APPS ALREADY BUILT — DO NOT DUPLICATE

snake, tetris, breakout, asteroids, frogger, missile-command, flappy, 2048, checkers,
minesweep-r1, r1-legend, rabbitemon, burrow-knight, warren-keep, carrot-defense,
r1-rogue-cards, hop-kart, tilt-dodge, balance-beam, spin-catch, reflex-tap,
reaction-race, number-span, color-quest, simon-says, connect-four, quantum-dice,
infinite-runner, centipede, space-invaders, dodger, lunar-lander, tower-stacker,
whack-a-mole, text-extractor-pro, math-lens, plant-id-pro, pill-id, food-macro-cam,
whiteboard-reader, art-appraiser, landmark-id, receipt-scanner, wine-label, bug-id,
rock-id, sign-translator, outfit-rater, plank-timer, pushup-counter, stretch-flow,
wall-sit-timer, string-tuner, interval-trainer, tap-tempo, tone-gen, sleep-mixer,
finger-drum, morse-code-trainer, nato-phonetic, brew-ratio, bake-converter,
serve-scaler, rice-ratio, resistor-decoder, times-table, knot-guide, unit-scale,
habit-snap, decision-coin, tally-counter, spin-picker, chore-roulette, pocket-compass,
planet-finder, ci-fire-alarm, word-lookup, iss-tracker, currency-live, trivia-quiz,
bpm-breathe, tilt-pour, bearing-hunter, speak-math, led-memory, safe-cracker,
slingshot-r1, field-memory, minstrel-dj, compass-r1, voice-calc, label-lens, r1-rogue-cards

---

## BUILD ORDER

Build in batches of 10. After each batch, verify before starting the next:

```
node tools/local-builder/verify-app.mjs slug1 slug2 ... slug10
```

Fix any failures before moving to the next batch.

---

## BATCH 1 — Text Adventures & Story Apps

**Verify command:**
```
node tools/local-builder/verify-app.mjs text-quest-r1 story-spark-r1 mystery-manor choose-your-fate dragon-tale noir-detective space-odyssey-r1 haunted-journal legend-of-warren time-traveler-r1
```

### 1. `text-quest-r1`
Classic text adventure. Fantasy setting. STT for commands, LLM generates responses, TTS narrates. Persistent state: current room, inventory, HP. Scroll to choose between displayed options. Long-press = speak a freeform command.
- State keys: `room`, `inventory` (array), `hp`
- R1.storageSet/Get for persistence across sessions
- Screen: room description (top 180 px, scrollable text), action choices (bottom strip)
- Category: Games

### 2. `story-spark-r1`
Story generator. User speaks a 2-word prompt (genre + protagonist). LLM builds a 5-chapter story. TTS reads chapter by chapter. `scrollDown` = advance to next chapter, `sideClick` = replay current chapter TTS.
- Show chapter number + title on screen
- Keep chapter text short enough for single TTS call (<300 chars per chapter)
- Category: Creative

### 3. `mystery-manor`
Murder mystery adventure. Player is a detective in a haunted manor. STT for investigation actions. LLM generates clues and revelation. LED flashes red briefly when danger mentioned in LLM response.
- Track: suspects_cleared (array), clues_found (array), case_solved (bool)
- R1.storageSet each update
- Category: Games

### 4. `choose-your-fate`
Branching narrative. No voice input needed. LLM generates a scene + 3 choices. `scrollUp`/`scrollDown` to highlight a choice. `sideClick` to confirm. TTS narrates each scene automatically on load.
- Display: scene text (top), 3 choice buttons (stacked, 44 px tall each)
- Category: Games

### 5. `dragon-tale`
Interactive fairy tale for children. Simple vocabulary, gentle story, happy outcomes. STT for child's input. LED glows blue when dragon character appears (detect "dragon" in LLM response).
- Sentence length max ~15 words for TTS pacing
- Category: Kids

### 6. `noir-detective`
1940s noir crime thriller. TTS pitch slightly lower (use Web Audio oscillator to layer a subtle hum under speak() calls for atmosphere — do NOT modify speak() itself). Crime scenes, suspects, deduction. STT for interrogating witnesses.
- State: current_scene, suspects (array), solved (bool)
- Category: Games

### 7. `space-odyssey-r1`
Sci-fi survival adventure. Crew member stranded. Survival decisions via STT. Weave in real space facts: fetch one fact from `https://en.wikipedia.org/api/rest_v1/page/summary/Space` on load and inject into LLM system prompt.
- Show oxygen/food/morale gauges (simple progress bars)
- Category: Games

### 8. `haunted-journal`
Horror short story generator. User speaks a fear (STT). LLM generates a personalized 3-scene horror story. TTS narrates scene by scene. LED pulses red (blink pattern) between scenes.
- `sideClick` = next scene
- Category: Creative

### 9. `legend-of-warren`
R1-lore adventure. Player is a rabbit warrior in the Warren Kingdom (ties to R1/rabbit branding). Scroll to navigate warren tunnels (direction choices). LLM generates warren lore and encounters.
- Show a simple ASCII-art tunnel map (3×3 grid, current position marked)
- Category: Games

### 10. `time-traveler-r1`
Time travel adventure. Scroll to pick an era (list: Ancient Egypt, Medieval, Renaissance, Wild West, 1960s Space Race, Far Future). STT to interact with historical figures (LLM-generated). Fetch a Wikipedia summary for the selected era and inject into LLM prompt.
- Show era name + year range on screen
- Category: Games

---

## BATCH 2 — Music & Sound Apps

**Verify command:**
```
node tools/local-builder/verify-app.mjs beat-sequencer chord-machine soundscape-r1 voice-looper theremin-r1 bpm-counter scale-trainer ear-trainer drum-kit-r1 ambient-composer
```

### 11. `beat-sequencer`
2-track step sequencer. 8 steps wide, 2 rows (melody + drums). Each cell = 28×44 px (fits 240 px: 8×30 = 240, so 30 px wide × 44 px tall). Touch to toggle on/off. `scrollUp`/`scrollDown` = move playhead cursor highlight. `sideClick` = play/stop. Web Audio: melody = square wave oscillator, drums = filtered noise burst.
- BPM default 120, adjustable via long-press + scroll
- Category: Music

### 12. `chord-machine`
Guitar chord finder and player. User speaks a chord name (STT: "C major", "F minor 7"). LLM returns the notes. Play each note arpeggiated via Web Audio (sine wave, ~100ms between notes). Show chord name large on screen and a text fingering diagram (e.g. "x32010").
- `scrollUp`/`scrollDown` = browse chord families
- Category: Music

### 13. `soundscape-r1`
Ambient soundscape mixer. 4 vertical touch strips (each 60×200 px, filling 240 px width). Touch Y position on each strip sets volume 0-100% for: rain (filtered noise), wind (slow LFO noise), fire (irregular noise bursts), ocean (sine wave + noise). All generated via Web Audio.
- Show strip label at bottom of each strip
- Category: Ambient

### 14. `voice-looper`
Voice memo looper for speech rehearsal. `sideClick` = start recording (STT). On `sttEnded`, store transcript. TTS replays transcript in a loop (re-calling speak() after each completion via a flag). `longPressStart` = stop loop. Shows transcript on screen.
- Loop counter shown (iteration N)
- Category: Tools

### 15. `theremin-r1`
Tilt-controlled theremin. `devicemotion` Y-axis tilt (beta equivalent, use `accelerationIncludingGravity.y`) = pitch (200-2000 Hz). X-axis (`accelerationIncludingGravity.x`) = volume (0-1 gain). Single continuous oscillator (sine wave), started on `sideClick`, stopped on `longPressStart`. Show pitch Hz and volume % live.
- Guard: `e.accelerationIncludingGravity?.y ?? 0`
- Category: Music

### 16. `bpm-counter`
BPM tapper. `sideClick` repeatedly to tap tempo. Calculate BPM from average interval of last 8 taps. Show BPM large (32 px). Suggest time signature (4/4, 3/4, 6/8) based on BPM. If `window.onPluginMessage` receives `playerStatus`, display Spotify BPM alongside manual BPM.
- Reset taps after 3 seconds of no tap
- Category: Music

### 17. `scale-trainer`
Music scale trainer. Shows scale name and root note. `scrollUp`/`scrollDown` = cycle through scales (Major, Minor, Pentatonic, Blues, Dorian, Mixolydian, etc.). `sideClick` = play the scale note-by-note via Web Audio (sine wave, 300ms per note). Quiz mode (toggle via `doubleSideClick`): plays scale, user speaks the name, LLM validates.
- Show 8 note names on screen for the current scale
- Category: Learning

### 18. `ear-trainer`
Interval ear training. App plays two notes via Web Audio (sine wave, 500ms gap). TTS asks "what interval is this?" User speaks answer (STT). LLM validates (accepts fuzzy: "fifth", "perfect fifth", "P5"). Shows correct answer after attempt. Tracks score.
- Intervals: m2, M2, m3, M3, P4, TT, P5, m6, M6, m7, M7, P8
- Category: Learning

### 19. `drum-kit-r1`
Virtual drum kit. 4 large touch zones stacked 2×2 (each 120×70 px, fitting 240×140 px). Labels: Kick (bottom-left), Snare (bottom-right), Hi-Hat (top-left), Crash (top-right). Each zone synthesizes percussion via Web Audio on touch. Accelerometer adds dynamic variation (louder tap = more motion). Show hit flash animation (opacity pulse via CSS transition).
- Kick: low sine burst (~60 Hz, 150ms decay)
- Snare: noise burst + sine transient
- Hi-Hat: high-pass noise, short decay
- Crash: noise burst + ring, long decay
- Category: Music

### 20. `ambient-composer`
Generative ambient music. On init, start a looping interval (1-4 seconds random) that plays random notes from a pentatonic scale (C, D, E, G, A, two octaves) via Web Audio sine oscillator with slow attack and long release. Notes overlap for pad-like texture. `scrollUp`/`scrollDown` = adjust tempo (slow/medium/fast). `sideClick` = pause/resume. No other interaction needed.
- Category: Ambient

---

## BATCH 3 — Fitness & Body

**Verify command:**
```
node tools/local-builder/verify-app.mjs rep-counter posture-coach breathing-box hrv-tapper walk-pace flexibility-timer hydration-alarm vision-rest calorie-voice sleep-tracker
```

### 21. `rep-counter`
Automatic rep counter using accelerometer. Detect lift/lower motion: watch `devicemotion` for `accelerationIncludingGravity.y` crossing a threshold (positive peak then negative = one rep). Debounce 500ms between reps. TTS announces each rep number. Shows: reps (large), set number, rest timer. `sideClick` = start new set. `longPressStart` = reset.
- Store set history in `R1.storageSet('rep-history', ...)`
- Category: Health

### 22. `posture-coach`
Tilt-based posture monitor. `sideClick` = calibrate (store current accelerometer values as "upright" baseline). On `devicemotion`, compare current tilt to baseline. If deviation > 15 degrees equivalent, LED red + TTS "straighten up". If good, LED green. Show tilt angle on screen. Check every 2 seconds.
- Category: Health

### 23. `breathing-box`
Box breathing guide: 4-4-4-4 pattern (inhale 4s, hold 4s, exhale 4s, hold 4s). Canvas-drawn square expands/contracts (sides grow during inhale phase). LED color per phase: blue=inhale, white=hold, green=exhale, off=hold2. TTS counts "inhale 2 3 4". `sideClick` = start/stop.
- Use `setInterval` at 1s ticks, not a loop
- Category: Health

### 24. `hrv-tapper`
Heart rate via tap timing. `sideClick` for each heartbeat. Collect 30 taps (or 30 seconds). Calculate: BPM = 60000 / avg interval ms. HRV = standard deviation of RR intervals in ms. Store result with timestamp. Show trend (last 7 readings as small canvas bars).
- Category: Health

### 25. `walk-pace`
Walking pace coach. `scrollUp`/`scrollDown` = set target cadence (60-120 steps/min). App plays a metronome click via Web Audio (short sine burst) at the target rate. `devicemotion` detects steps (vertical acceleration spike > threshold, debounced 300ms). Shows: target cadence, detected cadence, sync status (ahead/behind/on-pace). TTS announces when cadence drifts >10%.
- Category: Health

### 26. `flexibility-timer`
Stretch timer. Muscle groups: neck, shoulders, chest, hamstrings, quads, calves, hip flexors, lower back (scroll to pick). On `sideClick` = start 30-second hold. Canvas progress arc. TTS counts down at 10s, 5s, done. LED dims from bright to dim as time runs out. `doubleSideClick` = +15 more seconds.
- Category: Health

### 27. `hydration-alarm`
Drink water reminder. `scrollUp`/`scrollDown` = set interval (30/45/60/90 min). `sideClick` = start. At each interval: LED blue flash + TTS "Time to drink water!" `longPressStart` = log a drink (increment counter, store). Show: daily drink count, next reminder in MM:SS.
- `R1.storageSet('hydration-log', ...)` with date key
- Category: Health

### 28. `vision-rest`
20-20-20 rule eye strain timer. Every 20 minutes: LED white glow + TTS "Look 20 feet away" + 20-second countdown. After countdown: TTS "Good job, eyes refreshed." Tracks total sessions. `sideClick` = start/pause. Show: time to next break (MM:SS large), session count.
- Category: Health

### 29. `calorie-voice`
Voice food logger. `sideClick` = start STT. User speaks what they ate. LLM estimates calories and macro breakdown. Add to daily running total. `doubleSideClick` = TTS reads daily total and top 3 items. `R1.storageSet` with today's date as key. Show: today's total calories (large), last logged item.
- Category: Health

### 30. `sleep-tracker`
Sleep onset logger. `sideClick` at bedtime = log bedtime. `sideClick` at wake = log wake time. Calculate duration. Store rolling 30-day log. Show: last night's sleep (hours:min, large), 7-day average, sleep debt vs 8h goal. `doubleSideClick` = TTS reads your sleep score.
- Category: Health

---

## BATCH 4 — Learning & Education

**Verify command:**
```
node tools/local-builder/verify-app.mjs vocab-builder typing-tuner capital-quiz math-drill periodic-table sign-learn flag-quiz poem-reciter constellation-guide language-coach
```

### 31. `vocab-builder`
Fetch word of the day from `https://api.dictionaryapi.dev/api/v2/entries/en/<random-from-curated-list>`. On load, pick a random word from a 50-word curated list (hardcoded). Fetch definition. TTS: pronounces word, reads definition, reads example sentence. `scrollDown` = next word. `sideClick` = add to favorites (`R1.storageSet`). Show word large, part of speech, phonetic.
- Category: Learning

### 32. `typing-tuner`
Morse code trainer via PTT tapping. Show a letter on screen. User taps `sideClick` (dot = short tap <300ms, dash = long tap >300ms via `longPressStart`). App shows dots/dashes being entered. On `longPressEnd` after > 800ms = letter submit. Validate against morse table. Score streak. Build up from letters to words.
- Category: Learning

### 33. `capital-quiz`
World capitals quiz. App picks a random country from a 50-country hardcoded list. Shows country name. `sideClick` = start STT. User speaks capital. LLM validates (accepts fuzzy spelling). TTS: correct/wrong + the right answer. Score and streak shown. `scrollDown` = skip.
- Category: Learning

### 34. `math-drill`
Arithmetic drills. `scrollUp`/`scrollDown` = difficulty (Easy: +/- to 20, Medium: ×/÷ to 12, Hard: mixed with fractions). `sideClick` = start 30-problem timed session (2 min). LLM generates problem text if needed, or use local generation for speed. STT for answer. TTS confirms right/wrong. Show: score, time remaining, current problem.
- Generate problems locally (random number math) for speed — no LLM needed per problem
- Category: Learning

### 35. `periodic-table`
Element explorer. Show atomic number (large) and element name. `scrollUp`/`scrollDown` = change element (1-118). `sideClick` = TTS reads: element name, symbol, atomic weight, group, common uses, one fun fact. Fetch additional detail from `https://en.wikipedia.org/api/rest_v1/page/summary/<ElementName>` for the fun fact.
- Hardcode a minimal elements array (name, symbol, number) for display
- Category: Learning

### 36. `sign-learn`
ASL fingerspelling tutor. Show a large letter (A-Z). Text description of hand shape (from hardcoded table). `sideClick` = quiz mode: LLM asks "What letter is this hand shape?" (describe shape), STT for answer, LLM validates. `scrollUp`/`scrollDown` = next/prev letter. Build to words.
- Category: Learning

### 37. `flag-quiz`
Country flag quiz. Hardcode 50 countries with flag emoji + color/pattern description. Show flag emoji (large) + color description. `sideClick` = STT guess. LLM validates. Or `scrollUp`/`scrollDown` = scroll through multiple choice list of 4. Score + streak.
- Category: Learning

### 38. `poem-reciter`
Poetry memorization aid. Fetch from `https://poetrydb.org/random` for a random short poem. TTS reads full poem first. Then switch to memorization mode: show poem line by line with blanks. User recites current line (STT). LLM checks accuracy. Progress through all lines.
- Show: current line number / total lines
- Category: Learning

### 39. `constellation-guide`
Night sky constellation guide. Hardcode 15 major constellations (name, mythology summary, how to find it, best months). `scrollUp`/`scrollDown` = browse list. `sideClick` = TTS reads mythology + finding guide. Show current compass bearing from `deviceorientation` and tell user which direction to look for the constellation.
- Category: Science

### 40. `language-coach`
Quick phrasebook coach. Pick language via `scrollUp`/`scrollDown` (Spanish, French, Japanese, German, Portuguese, Italian). `sideClick` = start STT. User speaks English phrase. LLM translates to selected language and returns phonetic pronunciation. TTS speaks the translation using speak(). Show: target language phrase large, phonetic below.
- Category: Learning

---

## BATCH 5 — Social & Creative

**Verify command:**
```
node tools/local-builder/verify-app.mjs compliment-cannon would-you-rather joke-machine haiku-poet roast-machine affirmation-alarm story-starter debate-me lip-sync-battle truth-or-dare
```

### 41. `compliment-cannon`
Fires a random compliment via TTS on `sideClick`. Maintain a shuffled list of 200+ compliments (hardcoded). Never repeat until all used (track index in `R1.storageSet`). LED glows warm white for 2 seconds after each compliment. Show compliment text on screen. `scrollDown` = next without TTS.
- Write at least 30 diverse compliments inline; LLM fills remaining dynamically if list exhausted
- Category: Social

### 42. `would-you-rather`
Party game. `sideClick` = TTS reads a "Would you rather" scenario. `sideClick` again = choose option A (PTT). `scrollDown` = choose option B. LLM generates endless dilemmas on demand. Show "A:" and "B:" options on screen. Track choices (A vs B tallies). `doubleSideClick` = stats.
- Category: Social

### 43. `joke-machine`
Dad joke / pun delivery. `sideClick` = hear joke setup (TTS). 2-second pause. `sideClick` again = hear punchline (TTS). `scrollUp`/`scrollDown` = cycle categories (puns, tech, animal, food, classic). Rate jokes: `longPressStart` on punchline = thumbs up (stored). Worst-rated jokes filtered out over time.
- Use LLM to generate fresh jokes per category on demand; cache in `R1.storageSet`
- Category: Social

### 44. `haiku-poet`
Haiku generator. `sideClick` = start STT. User speaks a theme word. LLM generates a haiku (strict 5-7-5). TTS reads it with deliberate pauses between lines (use setTimeout between three speak() calls). LED fades in slowly (white → off) for zen effect via `blinkLED`. Show haiku text on screen (3 lines, centered).
- Category: Creative

### 45. `roast-machine`
Good-natured roast generator. `sideClick` = start STT. User speaks their name and job. LLM generates a short, playful, non-mean roast. TTS delivers with comedic timing (short text, punchy). LED flashes briefly. Show roast text on screen. `doubleSideClick` = generate a new roast with same input.
- System prompt to LLM: "Roast this person gently and playfully. Never be mean, offensive, or target protected characteristics."
- Category: Social

### 46. `affirmation-alarm`
Morning affirmation. `scrollUp`/`scrollDown` = set wake time (hour, then minute). `sideClick` = arm/disarm. At trigger time: LED brightens slowly (white `blinkLED` with slow pattern), TTS speaks 3 affirmations (hardcoded list, rotating), gentle Web Audio tone. Show: armed status, next alarm time, countdown.
- Use `setInterval` every 30 seconds to check current time vs alarm time
- Category: Wellness

### 47. `story-starter`
Creative writing prompt generator. `sideClick` = LLM generates a new story starter sentence (TTS reads it). `longPressStart` = start STT. User speaks a 30-second story continuation. On `sttEnded`, LLM rates the continuation on creativity + coherence (1-10) and gives brief feedback (TTS). Track daily score.
- Category: Creative

### 48. `debate-me`
Pick a debate topic via `scrollUp`/`scrollDown` (hardcoded 20 topics: e.g. "Pineapple on pizza", "Remote work is better"). `sideClick` = take the listed side, LLM argues the opposite. `longPressStart` = STT your rebuttal. LLM judges who made stronger points (TTS verdict). 3 rounds per debate.
- Category: Social

### 49. `lip-sync-battle`
Spotify-synced lip sync game. Requires Spotify playing. `window.onPluginMessage` for `playerStatus`. Show track name + artist. Generate lyrics stubs via LLM (or show word-by-word placeholder text). LED flashes every beat (calculate beat interval from `data.bpm`). `sideClick` = score yourself. LED flashes show on-beat timing.
- Beat detection: `setInterval(beatInterval)` where `beatInterval = 60000 / bpm`
- Category: Social

### 50. `truth-or-dare`
Party game. `sideClick` = truth question (TTS reads it). `longPressStart` = dare (more intense TTS). `scrollDown` = skip. LLM generates endless fresh content. Show question type ("TRUTH" or "DARE") large. Track per-player streaks if players named.
- Category: Social

---

## BATCH 6 — Nature & Outdoors

**Verify command:**
```
node tools/local-builder/verify-app.mjs tide-clock moon-phase bird-call-id weather-mood plant-water-calc sunrise-sunset trail-notes forager-guide cloud-spotter campfire-timer
```

### 51. `tide-clock`
Fetch tidal data. Use `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=r1&date=today&datum=MLLW&time_zone=lst_ldt&interval=hilo&units=english&format=json&station=8518750` (Battery, NY default station). Parse next 2 high/low tide times and heights. TTS announces next tide on load. Show: next tide type, time, height. `scrollDown` = next tide. `sideClick` = TTS full today's tide schedule.
- Category: Outdoors

### 52. `moon-phase`
Calculate current moon phase from date math (no API needed). Use the known new moon date (2000-01-06) and 29.53059-day cycle. Calculate phase angle. Map to: New, Waxing Crescent, First Quarter, Waxing Gibbous, Full, Waning Gibbous, Last Quarter, Waning Crescent. Show phase name, illumination %, and a simple canvas moon illustration. LED: full moon = white, new moon = off, others = dim white. `sideClick` = TTS reads phase and rise/set time (fetch from `https://api.sunrise-sunset.org/json?lat=40.71&lng=-74.01`).
- Category: Nature

### 53. `bird-call-id`
Bird call library. Hardcode 20 common North American birds (name, habitat, description of call). `scrollUp`/`scrollDown` = browse list. Show bird name + simple text description of call. `sideClick` = synthesize an approximation of the call via Web Audio (each bird uses different oscillator shape: robin = sine glissando, crow = harsh noise burst, etc.). STT: speak bird name to jump to it.
- Category: Nature

### 54. `weather-mood`
Fetch current weather from `https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&current=temperature_2m,weathercode,windspeed_10m&temperature_unit=fahrenheit`. Display conditions. TTS describes weather poetically (pass to LLM: "Describe this weather poetically in one sentence: [conditions]"). LED reflects sky: clear=blue, cloudy=white dim, rain=blue blink, storm=red blink.
- Show: temperature (large), conditions, wind speed
- Category: Outdoors

### 55. `plant-water-calc`
Plant watering calculator. Scroll through plant types: succulent, tropical, herb, vegetable, flower, fern, cactus. Then scroll soil: sandy, loam, clay. Then pot size: small/medium/large. Calculate watering frequency (lookup table). Show: frequency recommendation, next water date (calculate from today). `sideClick` = set reminder (stores plant + schedule).
- Hardcode a 7×3×3 lookup table of watering frequencies
- Category: Home

### 56. `sunrise-sunset`
Sunrise/sunset times. Hardcode 30 major world cities with lat/lon. `scrollUp`/`scrollDown` = pick city. Fetch from `https://api.sunrise-sunset.org/json?lat=<lat>&lng=<lon>&formatted=0`. Display: sunrise, sunset, golden hour, day length. `sideClick` = TTS reads times. Show countdown to next sunrise or sunset.
- Category: Outdoors

### 57. `trail-notes`
Hiking trail note taker. `sideClick` = start STT. On `sttEnded`, auto-attach: compass bearing (from `deviceorientation`), timestamp. Store note as object in array. Max 20 notes (`R1.storageSet`). `scrollUp`/`scrollDown` = browse saved notes. `longPressStart` = delete current note. `doubleSideClick` = TTS reads all notes (one by one).
- Show note text, bearing, time on screen
- Category: Outdoors

### 58. `forager-guide`
Wild food foraging guide. Hardcode 30 edible plants with: name, season (spring/summer/fall/winter), habitat, identification description, how to prepare, safety warning. `scrollUp`/`scrollDown` = browse. Filter by current month automatically (show in-season plants first). `sideClick` = TTS reads full plant description. Camera mode: `doubleSideClick` = capture photo, LLM identifies plant (with safety caveat).
- Add prominent "Always verify with an expert before eating" text at top
- Category: Outdoors

### 59. `cloud-spotter`
Cloud type identifier via camera. `sideClick` = capture sky image via `window.creation.captureImage()`. Send to LLM with prompt: "Identify the cloud type in this image (cumulus, stratus, cirrus, cumulonimbus, altostratus, altocumulus, etc.) and briefly explain what weather it predicts." TTS speaks identification. Show cloud type name + weather prediction text. Hardcode a quick-reference cloud guide (scrollable) for offline use.
- Category: Nature

### 60. `campfire-timer`
Campfire management timer. `sideClick` = start fire session (log start time). `scrollUp`/`scrollDown` = set "add wood" interval (15/20/30/45 min). At each interval: LED red flash + TTS "Time to add wood." Track total burn time. `longPressStart` = end session (log total time, store in history). Background crackle: Web Audio pink noise with random amplitude variation (low volume).
- Category: Outdoors

---

## BATCH 7 — Utility & Tools

**Verify command:**
```
node tools/local-builder/verify-app.mjs qr-reader-r1 color-match decibel-meter unit-converter-voice tip-calculator-voice barcode-lookup pocket-translator password-gen roman-numerals timezone-world
```

### 61. `qr-reader-r1`
QR code description via camera. `sideClick` = capture image via `window.creation.captureImage()`. Send image + prompt to LLM: "Describe the contents of this QR code. What URL or text does it encode? Read it directly." TTS speaks the URL or content. Show decoded content on screen. `doubleSideClick` = open URL description again.
- Note: LLM may not perfectly decode all QR codes — show "may not be accurate" disclaimer
- Category: Tools

### 62. `color-match`
Color matching tool for decorating. `sideClick` = capture image via camera. Send to LLM: "Identify the dominant color in this image. Give the closest standard paint color name and its approximate hex code." TTS speaks color name. Show a full-screen background of the matched hex color on screen. `scrollDown` = save to favorites.
- Category: Tools

### 63. `decibel-meter`
Approximate noise level indicator. Use `devicemotion` `accelerationIncludingGravity` variance as a proxy for vibration/noise. Calculate rolling variance over last 10 samples. Map to 0-100 "noise level." Show large number + bar graph. LED: green (0-40), yellow (white blink) for 41-70, red above 70. `sideClick` = TTS reads current level. Note: not a calibrated dB meter, just an approximation.
- Category: Tools

### 64. `unit-converter-voice`
Voice unit converter. `sideClick` = start STT. User speaks conversion request ("convert 5 miles to kilometers", "how many cups in a gallon"). LLM parses, converts, and returns result. TTS speaks result. Show: input phrase, result (large). `R1.storageSet` last 5 conversions. `scrollDown` = browse history.
- Category: Tools

### 65. `tip-calculator-voice`
Voice tip calculator. `sideClick` = STT. User speaks "bill is forty-five dollars, twenty percent tip, split three ways". LLM parses bill amount, tip %, and party size. Calculates total, tip amount, per-person amount. TTS speaks result. Show breakdown on screen. `R1.storageSet('tip-pref', ...)` preferred tip % for next time.
- Category: Tools

### 66. `barcode-lookup`
Barcode scanner via camera. `sideClick` = capture image. Send to LLM: "Extract the barcode number from this image. Return only the digits." Then fetch from `https://world.openfoodfacts.org/api/v0/product/<barcode>.json`. Parse product name, calories per serving, main allergens. TTS reads nutrition summary. Show product name + key nutrition facts.
- Handle 404 gracefully: TTS "Product not found in database"
- Category: Tools

### 67. `pocket-translator`
Quick travel translator. `scrollUp`/`scrollDown` = select target language (Spanish, French, Japanese, Mandarin, German, Arabic, Portuguese, Italian, Korean, Hindi). `sideClick` = start STT. Speak English phrase. LLM translates and returns: translation text + phonetic pronunciation. TTS speaks the translation. Show both languages on screen.
- Category: Tools

### 68. `password-gen`
Secure password generator. `scrollUp`/`scrollDown` = adjust length (8-32 chars). `longPressStart`/`End` = toggle character classes (uppercase, numbers, symbols — cycle through). `sideClick` = generate. Show generated password character-by-character with 150ms reveal delay. `doubleSideClick` = TTS reads it slowly letter by letter. Store last 3 passwords (`R1.storageSet`) in case needed.
- Generate locally using `crypto.getRandomValues()` — never send to LLM
- Category: Tools

### 69. `roman-numerals`
Roman numeral converter. `sideClick` = STT. Speak a number (1-3999) or Roman numeral. LLM converts and returns both forms. TTS speaks: "Fifteen is XV. In 15 AD, that was the year Augustus Caesar was establishing the Roman Empire." Historical context from LLM. Show both number forms large on screen. `scrollUp`/`scrollDown` = manually browse 1-100.
- Category: Tools

### 70. `timezone-world`
World time zones. Hardcode 30 major cities with UTC offset and DST rules. `scrollUp`/`scrollDown` = browse cities. Show city name + current local time (calculated from `Date.now()` + UTC offset + DST). Update every second. `sideClick` = TTS announces the time. `doubleSideClick` = compare two cities (pick second city via scroll).
- Category: Tools

---

## BATCH 8 — Games (Tilt/Physics)

**Verify command:**
```
node tools/local-builder/verify-app.mjs marble-maze pendulum-physics egg-balance bubble-level-game compass-quest gyro-painter shake-dice letter-avalanche orbit-tap grid-lights
```

### 71. `marble-maze`
Tilt-controlled marble maze. Canvas 240×240 px (leave 42 px for status bar). Draw maze walls as lines. Marble = 12 px radius circle. Accelerometer X/Y controls marble velocity (add acceleration to velocity, cap velocity at max, apply friction). 5 maze levels (hardcode wall coordinates). Collision detection: basic AABB with wall segments. Web Audio tone on goal reached. LED green on level complete.
- Levels increase wall density and path narrowness
- Category: Games

### 72. `pendulum-physics`
Pendulum physics simulation. Canvas-drawn pendulum (pivot at top-center, bob at bottom). `devicemotion` Y-axis tilt drives pendulum angle. Damping coefficient = 0.99. Show target swing frequency (from hardcoded challenge list). User must match frequency. Score = how closely angle oscillation matches target frequency over 10 seconds. TTS announces score.
- Category: Games

### 73. `egg-balance`
Balance a virtual egg on screen. Canvas: egg shape at center, moves with accelerometer X/Y (treat as ball on a tilting surface). If egg hits any edge (0 or 240/282), crack animation (red flash, Web Audio crack sound), reset. High score = longest time in seconds without cracking. Store in `R1.storageSet`. TTS announces new high score.
- Egg should be ~40×55 px oval shape drawn on canvas
- Category: Games

### 74. `bubble-level-game`
Bubble level puzzle. Canvas-drawn circular spirit level (220 px diameter). Bubble = 30 px circle. Position calculated from accelerometer X/Y. Target zone = red circle, 20 px diameter, shown at random canvas position. Get bubble inside target for 2 seconds to score a point. Target moves after each score. 10 targets total per game. Web Audio beep when on target. LED green when on-target.
- Category: Games

### 75. `compass-quest`
Compass treasure hunt. App shows a random bearing (0-360 degrees) as the target. User rotates device. `deviceorientation` `e.alpha` gives current heading. Show needle indicator and current heading. When within ±5 degrees of target: LED flash + Web Audio chime + score point. 10 bearings per round. Timer shows completion time.
- Guard: `e.alpha ?? 0`
- Category: Games

### 76. `gyro-painter`
Tilt to paint on canvas. Start with white dot at center (120, 141). Each `devicemotion` event: move dot by (x-accel × 2, y-accel × 2). Leave a colored trail. Color = hue mapped from tilt magnitude (Math.sqrt(x²+y²)). `sideClick` = change brush size. `longPressStart` = clear canvas. `doubleSideClick` = save masterpiece (convert canvas to data URL, speak "Masterpiece saved!").
- Use `requestAnimationFrame` to limit draw calls
- Category: Creative

### 77. `shake-dice`
Dice roller via device shake. Detect shake: `devicemotion` spike > 15 m/s² on any axis = roll. `scrollUp`/`scrollDown` = change die type (d4/d6/d8/d10/d12/d20). Show die type and last result (large). TTS announces result ("You rolled a twelve on the d20!"). LED flash on roll. Track last 5 rolls in a mini log. `sideClick` = manual roll (no shake needed).
- Debounce shakes: min 1 second between rolls
- Category: Games

### 78. `letter-avalanche`
Letters fall from the top of the canvas. Spawn one letter every 1.5 seconds (decreasing as score rises). Each letter has a target word it's part of. Touch the letter to "catch" it. If letter reaches bottom, lose a life (3 lives). Form words by catching letters in order. Web Audio blip per catch, fanfare on word complete. Show lives, score, current word target.
- Letters: 18×18 px boxes, falling at 1 px/frame (requestAnimationFrame)
- Category: Games

### 79. `orbit-tap`
Planets orbit a central star on canvas. Draw: star at center (120,141), 3 planets in circular orbits (radii 60, 90, 110 px). Each planet orbits at different speed (period 3s, 5s, 8s). A "target zone" arc appears on each orbit. Tap a planet when it overlaps the target zone. Score if within ±15 degrees. Web Audio note per planet (low/mid/high pitch). LED flash on hit.
- Category: Games

### 80. `grid-lights`
Classic "Lights Out" puzzle. 5×5 grid. Each cell = 44×44 px (fits exactly: 5×44=220, margin 10 px each side). Touch a cell to toggle it and its 4 neighbors. Goal: all lights off. 20 preset solvable starting configurations (hardcoded). Show puzzle number. `sideClick` = TTS hint (how many cells from solution). `doubleSideClick` = skip puzzle. Track completions.
- Category: Games

---

## BATCH 9 — Ambient & Always-On

**Verify command:**
```
node tools/local-builder/verify-app.mjs spotify-visualizer mood-lamp pomodoro-r1 focus-drone rain-machine clock-art fortune-teller gratitude-journal affirmation-loop color-of-day
```

### 81. `spotify-visualizer`
Spotify now-playing visualizer. `window.onPluginMessage` for `playerStatus`. Draw pulsing concentric circles (canvas) synced to BPM. Pulse scale = Math.sin(beatPhase) mapped to circle radius. Track name (16 px) and artist (13 px) shown. LED: fast BPM (>120) = red, medium (80-120) = green, slow (<80) = blue. Update beat phase via `setInterval(60000/bpm)`.
- Show progress bar at bottom (progress_ms / duration_ms)
- Category: Ambient

### 82. `mood-lamp`
Color therapy lamp. Full-screen color fill. `scrollUp`/`scrollDown` = cycle moods: Energize (orange #FF6B2B), Calm (blue #2B6BFF), Focus (green #2BFF6B), Romance (red #FF2B6B), Rest (purple #6B2BFF), Sunrise (amber #FFB02B), Night (deep blue #0A1628). Smooth CSS transition (2s) between colors. LED matches. TTS announces mood name on change.
- Category: Ambient

### 83. `pomodoro-r1`
Pomodoro timer. Work = 25 min (LED green), Short break = 5 min (LED blue), Long break (every 4 pomodoros) = 15 min (LED white). TTS announces transitions ("Work session complete! Take a 5-minute break."). `scrollUp`/`scrollDown` = adjust work time (15/20/25/30/45 min). `sideClick` = start/pause. `longPressStart` = reset. Show: current phase, MM:SS remaining (large), pomodoro count.
- Category: Productivity

### 84. `focus-drone`
Focus/study drone sound generator. Two sine oscillators at slightly different frequencies to create binaural-like beating effect. `scrollUp`/`scrollDown` = frequency preset: Delta (2-4 Hz beat, for sleep), Theta (4-8 Hz, for creativity), Alpha (8-12 Hz, for relaxed focus), Beta (12-30 Hz, for active thinking). Show: wave type, base frequency, beat frequency. `sideClick` = start/stop. Timer overlay (how long you've been in focus).
- Both oscillators must be new instances each start
- Category: Ambient

### 85. `rain-machine`
Procedural rain sounds via Web Audio. White noise source filtered through a bandpass filter (center ~1000 Hz, Q=0.5). `scrollUp`/`scrollDown` = rain intensity (filter gain + noise gain). `sideClick` = thunder crack (noise burst through a different filter, ~500ms decay). `longPressStart` = toggle between rain/storm/drizzle presets. Visual: animated rain drops on canvas (simple vertical lines falling).
- Category: Ambient

### 86. `clock-art`
Artistic clock face. 5 different abstract canvas-drawn styles (cycle via `scrollDown`): (1) Binary clock, (2) Fibonacci spiral hands, (3) Color wheel (hue = hour×30, saturation = minute), (4) Dot matrix, (5) Pendulum clock. Update every second. `sideClick` = TTS speaks current time. Smooth second hand animation via `requestAnimationFrame`.
- Category: Ambient

### 87. `fortune-teller`
Daily fortune cookie. Seed LLM prompt with today's date as seed phrase for deterministic feel. On `sideClick`: LLM generates a fortune (2-3 sentences, mystical tone). TTS reads portentously. LED golden (white slow blink). Store 7 days of fortunes (`R1.storageSet`). Show fortune text on screen. `doubleSideClick` = request bonus fortune (track count per day, max 3 free per day).
- Category: Ambient

### 88. `gratitude-journal`
Daily gratitude prompt. On launch: TTS asks "What are you grateful for today?" `sideClick` = start STT. User speaks their answer. LLM generates a reflective follow-up question ("That's meaningful. Can you tell me why that matters to you?"). STT again for answer. Store both Q&A pairs with date in `R1.storageSet`. `scrollDown` = browse past entries. `doubleSideClick` = LLM weekly insight.
- Category: Wellness

### 89. `affirmation-loop`
Continuous positive affirmation player. On `sideClick` = start loop. Speak affirmations from a 50-item list (hardcoded) via TTS with 10-second gaps between. Gentle sine wave tone (low volume, 40 Hz) plays continuously underneath via Web Audio for ambiance. `sideClick` = pause/resume. `scrollDown` = skip to next affirmation. LED: soft white pulse. Session timer shown.
- Category: Wellness

### 90. `color-of-day`
Date-driven daily color. Calculate: day-of-year (1-365) → hue (0-360 degrees). Saturation = sin(day) mapped to 60-100%. Lightness = 40-60%. Full-screen background fill of that color. Show: color name (approximate from hue lookup table), hex code, emotional meaning (from a hardcoded 12-color meaning table interpolated). TTS reads meaning. `sideClick` = add to favorites (`R1.storageSet`).
- Category: Ambient

---

## BATCH 10 — Science & Reference

**Verify command:**
```
node tools/local-builder/verify-app.mjs element-quiz physics-calc dna-explainer space-facts math-visualizer light-speed-calc geography-trivia human-body-facts chemistry-lab astronomy-tonight
```

### 91. `element-quiz`
Periodic table quiz. LLM generates element questions in 3 modes (cycle via `scrollDown`): Name→Symbol, Symbol→Name, Guess Atomic Number. `sideClick` = start STT answer. LLM validates (fuzzy). TTS: "Correct! Gold has symbol AU and atomic number 79." Score, streak, and leaderboard (stored locally).
- Category: Learning

### 92. `physics-calc`
Physics calculator. `sideClick` = STT. User speaks a physics scenario ("a ball falls 10 meters, how long does it take?", "what force does 5kg at 3 m/s² need?"). LLM solves step-by-step: shows formula name, shows calculation, gives numeric answer. TTS reads answer. Show formula and result on screen.
- Category: Science

### 93. `dna-explainer`
DNA/genetics explainer. `sideClick` = STT. User speaks a gene, trait, or concept ("BRCA1", "why is the sky blue", "what is mitosis"). LLM explains in plain language (no jargon). TTS reads explanation. `scrollDown` = browse a hardcoded glossary of 30 genetics terms with brief definitions.
- Category: Science

### 94. `space-facts`
Space fact randomizer. `scrollUp`/`scrollDown` = select topic: Planets, Stars, Black Holes, Missions, Galaxies, Exoplanets. `sideClick` = LLM generates a fascinating fact on that topic. TTS reads fact. Show fact text on screen. Fetch real data when relevant from `https://en.wikipedia.org/api/rest_v1/page/summary/<topic>`. Store favorites via `doubleSideClick`.
- Category: Science

### 95. `math-visualizer`
Mathematical visualization. `sideClick` = STT. Speak "sine wave", "fibonacci", "prime spiral", "parabola", "circle packing", "mandelbrot". App renders a simple canvas visualization of the concept. For complex ones, LLM provides a simplified rendering algorithm description that the app interprets. `scrollDown` = cycle through 8 preset visualizations without STT.
- Implement at minimum: sine wave, circle, parabola, fibonacci spiral, prime dots in hardcode
- Category: Science

### 96. `light-speed-calc`
Relativistic speed calculator. `scrollUp`/`scrollDown` = set speed (0-99% of light, in 1% increments). Calculate in real-time: time dilation factor (γ = 1/√(1-v²/c²)), length contraction (L' = L/γ), relative mass factor. Show all three values updating as speed changes. `sideClick` = TTS explains what these numbers mean in plain English. At 99% c, TTS: "Time passes 7 times slower for you."
- Category: Science

### 97. `geography-trivia`
Geography trivia. LLM generates questions about countries, capitals, rivers, mountains, oceans, continents. `sideClick` = STT answer. LLM validates and gives a fun explanation. TTS reads question and feedback. 4 difficulty levels (scroll). Score and streak tracked. `doubleSideClick` = LLM gives today's geography lesson (a notable geographic fact).
- Category: Learning

### 98. `human-body-facts`
Human body random facts. `scrollUp`/`scrollDown` = select body system: Nervous, Circulatory, Digestive, Muscular, Skeletal, Endocrine, Immune, Respiratory. `sideClick` = LLM generates a fascinating fact about that system. TTS reads it. Hardcode 5 facts per system as fallback (40 total). Show fact text on screen. Store favorites.
- Category: Science

### 99. `chemistry-lab`
Virtual chemistry reactions. Scroll to select first substance (from list of 30: water, oxygen, sodium, chlorine, carbon, etc.). `sideClick` = confirm first substance. Scroll to select second substance. `sideClick` = react! LLM describes: reaction name, products, observable effects (color change, gas, heat), safety notes, real-world applications. TTS reads. Show reaction equation on screen.
- Category: Science

### 100. `astronomy-tonight`
Tonight's sky guide. Fetch from `https://api.open-meteo.com/v1/forecast?latitude=40.71&longitude=-74.01&current=cloudcover` to check if sky is clear. Calculate planet visibility based on current date (use simplified orbital mechanics or LLM). Fetch rise/set times from `https://api.sunrise-sunset.org/json?lat=40.71&lng=-74.01`. TTS walking tour: "Tonight you can see Jupiter in the southeast..." `scrollDown` = next object.
- Category: Science

---

## BATCH 11 — Fetch/API Apps

**Verify command:**
```
node tools/local-builder/verify-app.mjs joke-api cat-facts chuck-norris advice-slip dog-breeds dad-joke-api wikipedia-rabbit-hole art-daily open-library recipe-random
```

### 101. `joke-api`
Fetch from `https://official-joke-api.appspot.com/random_joke`. On `sideClick` = fetch + TTS setup text. 2-second pause. `sideClick` again = TTS punchline. Show setup text and then punchline text on screen. `scrollDown` = next joke (auto-fetch). Cache 5 jokes ahead via multiple fetches on load. LED flash on punchline.
- Category: Social

### 102. `cat-facts`
Fetch from `https://catfact.ninja/fact`. `sideClick` = fetch new fact. TTS reads it. Show fact text on screen. On each fetch, play a short "purr" sound (low-frequency noise burst via Web Audio). `scrollDown` = fetch and show without TTS. `doubleSideClick` = TTS "did you know" followed by previously stored favorite fact.
- Category: Fun

### 103. `chuck-norris`
Fetch from `https://api.chucknorris.io/jokes/random`. `sideClick` = fetch + TTS. `scrollUp`/`scrollDown` = change category (fetch `https://api.chucknorris.io/jokes/categories` on load, store list). Show joke text on screen. Exaggerated TTS delivery timing: speak in two parts (split at comma or "he" if long). LED flash on punch.
- Category: Fun

### 104. `advice-slip`
Fetch from `https://api.adviceslip.com/advice`. `sideClick` = new piece of advice (fetch + TTS). `longPressStart` = save to favorites (`R1.storageSet`). `doubleSideClick` = TTS reads all saved advice pieces one by one. Show advice text large on screen. Show advice ID number (from API).
- Category: Wellness

### 105. `dog-breeds`
Fetch random breed list from `https://dog.ceo/api/breeds/list/all`. Pick random breed. Fetch image from `https://dog.ceo/api/breed/<breed>/images/random`. Show breed name. Send image to LLM: "Describe this dog breed and what makes it special as a companion." TTS reads description. `sideClick` = next random breed. Store favorites.
- Category: Fun

### 106. `dad-joke-api`
Fetch from `https://icanhazdadjoke.com/` (set `Accept: application/json` header). `sideClick` = fetch + TTS. After TTS: play rimshot sound (Web Audio: snare hit = noise burst + sine transient). `scrollUp`/`scrollDown` = fetch joke by keyword (call `https://icanhazdadjoke.com/search?term=<word>` where word cycles through a hardcoded 20-word list). Show joke text.
- Category: Fun

### 107. `wikipedia-rabbit-hole`
Fetch random Wikipedia article `https://en.wikipedia.org/api/rest_v1/page/random/summary`. TTS reads title + first sentence. LLM extracts 3 article topics from the summary to "go deeper". Show 3 topic links as buttons. `scrollUp`/`scrollDown` to pick. `sideClick` = fetch that article summary. Track your rabbit hole path (up to 20 hops). `longPressStart` = go back one hop.
- Category: Fun

### 108. `art-daily`
Fetch from Art Institute of Chicago API: `https://api.artic.edu/api/v1/artworks?page=<random 1-100>&limit=1&fields=id,title,artist_display,date_display,medium_display,image_id`. Get artwork. Build image URL: `https://www.artic.edu/iiif/2/<image_id>/full/400,/0/default.jpg`. Send to LLM: "Describe this artwork by [artist], titled '[title]' ([date]). What is the mood, technique, and what makes it significant?" TTS reads description. Show title and artist.
- Category: Art

### 109. `open-library`
Book discovery via Open Library. `sideClick` = STT. User speaks book title or author. Fetch from `https://openlibrary.org/search.json?q=<query>&limit=1`. Get first result. Then fetch `https://openlibrary.org/works/<key>.json` for description. Show: title, author, year, first published. TTS reads description. `scrollDown` = next search result. `doubleSideClick` = TTS "Add to reading list" (store in `R1.storageSet`).
- Category: Tools

### 110. `recipe-random`
Fetch from `https://www.themealdb.com/api/json/v1/1/random.php`. Get recipe. Show meal name + category. TTS reads ingredient list, then cooking instructions step by step. `scrollDown` = next step (advance through steps array). `sideClick` = repeat current step. `doubleSideClick` = restart from step 1. `scrollUp` = go back one step. `longPressStart` = fetch new random meal.
- Category: Home

---

## BATCH 12 — Games Continued

**Verify command:**
```
node tools/local-builder/verify-app.mjs word-chain 20-questions would-i-lie memory-match number-guessing hangman-r1 crossword-mini riddle-me story-battle escape-room-r1
```

### 111. `word-chain`
Word chain game. LLM starts with a 4-letter word. `sideClick` = STT. User speaks a word that starts with the last letter of LLM's word. LLM continues the chain (and validates your word). 3 second time limit per turn (countdown shown). Fail conditions: repeated word, invalid word, too slow. Show chain history (last 5 words). LED red on fail, green on good turn.
- Category: Games

### 112. `20-questions`
LLM secretly picks something (animal/vegetable/mineral/person). User asks yes/no questions via STT. LLM answers "yes", "no", or "sometimes". LED counts down remaining questions (shows as 20-question dots that dim as used). `sideClick` = final guess (STT). LLM reveals what it was thinking of. `scrollDown` = hint (uses 2 questions).
- Show: remaining questions (large number), last answer (yes/no)
- Category: Games

### 113. `would-i-lie`
2 truths and 1 lie game. LLM generates 3 statements about a topic (animals, history, science — scroll to pick). `scrollUp`/`scrollDown` = highlight statement 1, 2, or 3. `sideClick` = pick the lie. LLM reveals which was the lie and explains why the other two are true. TTS reads explanation. Score tracked over 10 rounds.
- Category: Games

### 114. `memory-match`
4×4 card flip memory game. Each card = 55×60 px (4 cards × 60 px = 240 px). 8 pairs of matching emoji. Cards start face-down (gray). Touch to flip. If match: cards stay face-up (green border). If no match: flip back after 1 second. Web Audio: flip sound (noise click), match sound (chime), no-match sound (low buzz). Show: pairs found, moves made, time elapsed.
- Category: Games

### 115. `number-guessing`
Classic number guessing. LLM picks 1-100 (ask it via sendMessage on start, parse number from response). User guesses via STT (speak a number) or `scrollUp`/`scrollDown` (adjust displayed guess) + `sideClick` to confirm. LLM says higher/lower (also respond via sendMessage). LED moves from red (far) to green (close, within 10). TTS announces hints. Track guesses.
- Category: Games

### 116. `hangman-r1`
Hangman. LLM picks a word (category via scroll: animals/food/movies/countries). Reveals word length as underscores. `sideClick` = STT guess a letter. Or `scrollUp`/`scrollDown` = cycle alphabet on screen + `sideClick` to select. Correct letter fills in. Wrong letter = canvas hangman stage (6 stages). TTS reads progress. LED red on wrong, green on correct.
- Category: Games

### 117. `crossword-mini`
5×5 mini crossword. LLM generates a themed 5×5 crossword on load (theme: animals/cities/movies — scroll to pick). LLM returns: grid layout + clue for each word. Display 5×5 grid (each cell = 44×44 px, fills 220 px + 20 px margin). Touch to select a cell. `scrollUp`/`scrollDown` = cycle letter. `sideClick` = place letter. Show clues in small text below grid. 3 themed puzzles per session.
- Category: Games

### 118. `riddle-me`
Riddle game. LLM generates a riddle. TTS reads it. `sideClick` = STT to answer. LLM validates. `longPressStart` = give up (hear answer). `scrollUp`/`scrollDown` = difficulty (easy/medium/hard/expert). `doubleSideClick` = hear riddle again. Track: riddles solved/total, difficulty level. Show riddle text on screen (in case TTS missed).
- Category: Games

### 119. `story-battle`
Two-player story battle. `sideClick` = Player 1 records 30-second story scene (STT). `doubleSideClick` = Player 2 responds (30 seconds). LLM judges: rates each scene on creativity/drama/humor (1-10), announces winner. 3 rounds total. LLM keeps track of the story and asks each player to continue from where the other left off. Show: current round, scores P1 vs P2.
- Category: Social

### 120. `escape-room-r1`
Escape room puzzle. LLM generates a small room description with 3 items and 3 clues. 10-minute countdown (show timer). `sideClick` = STT to describe your solution attempt. LLM evaluates if it works. 3 solution attempts per room. LED counts down urgency (green → yellow → red as time runs low). On escape: LED flash + TTS celebration. On failure: TTS reveals answer.
- Category: Games

---

## BATCH 13 — Health & Wellness

**Verify command:**
```
node tools/local-builder/verify-app.mjs med-reminder water-intake mood-tracker anxiety-aid pain-log caffeine-tracker vitamin-reminder stress-pulse allergy-log bmi-voice
```

### 121. `med-reminder`
Medication reminder. `sideClick` = start STT. User speaks "add medication Metformin at 8 AM and 8 PM". LLM parses medication name and times. Store in `R1.storageSet`. `setInterval` checks current time every minute. At scheduled time: LED flash + TTS "[Med name] time!" `longPressStart` = confirm taken (log). `scrollDown` = see today's med schedule.
- Handle up to 8 medications and times
- Category: Health

### 122. `water-intake`
Water intake tracker. `sideClick` = log a glass (250ml default). `scrollUp`/`scrollDown` = adjust glass size (100ml increments). Show: today's total (large, in ml and oz), goal (2000ml), progress bar. TTS celebrates milestones: 500ml "You're hydrated!", 1000ml "Halfway!", 2000ml "Daily goal reached!". LED blue pulse when goal reached. `R1.storageSet` daily log.
- Category: Health

### 123. `mood-tracker`
Daily mood log. Show 1-10 scale as large number. `scrollUp`/`scrollDown` = adjust mood. `sideClick` = confirm + optionally add voice note (STT). Store with timestamp (`R1.storageSet`). Canvas: small bar graph of last 7 days' moods. `doubleSideClick` = LLM analyzes trend and TTS reads insight ("Your mood has been declining on Mondays...").
- Category: Health

### 124. `anxiety-aid`
Anxiety relief toolkit. 3 techniques (cycle via `scrollDown`): (1) 5-4-3-2-1 Grounding — TTS guides "Name 5 things you can see..." (2) Box Breathing — canvas square animation with LED phases. (3) Cold Water — TTS explains the cold water face technique for vagal nerve. Each technique is self-guided. `sideClick` = start current technique. `longPressStart` = stop.
- Category: Health

### 125. `pain-log`
Pain diary. `sideClick` = STT. Speak pain location and intensity (e.g. "lower back, 6 out of 10"). LLM parses location, intensity, and inferred type. Store with timestamp. `scrollDown` = view log (last 10 entries on screen). `doubleSideClick` = LLM generates a weekly summary formatted for sharing with a doctor. TTS reads summary.
- Category: Health

### 126. `caffeine-tracker`
Caffeine intake logger. `sideClick` = STT. Speak drink: "one espresso", "large coffee", "red bull". LLM estimates caffeine mg from a known database. Add to running total. Safe limit = 400mg/day. Show: today's total (mg), number of drinks, time since last caffeine. LED red if >400mg. TTS warns "You've reached your safe daily limit." `R1.storageSet` daily log.
- Category: Health

### 127. `vitamin-reminder`
Vitamin/supplement tracker. `sideClick` = STT. Speak supplement list ("vitamin D, magnesium, fish oil"). LLM parses and stores. Each morning (check time via setInterval), TTS reads supplement list. `sideClick` for each as taken (check off). Show: supplements remaining today, adherence streak. LED green when all taken.
- Category: Health

### 128. `stress-pulse`
Stress level measurement via tap patterns. `sideClick` to tap repeatedly for 10 seconds. Measure: tap count (rate), inter-tap interval standard deviation (regularity). High rate + high variance = stressed. Low rate + low variance = calm. Map to 1-10 stress score. TTS reads score + offers a technique from hardcoded list if >7. Store over time.
- Category: Health

### 129. `allergy-log`
Allergy symptom tracker. `sideClick` = STT. Speak symptoms ("runny nose, itchy eyes, sneezing"). LLM categorizes (food/environmental/seasonal/contact) and records. Note time and location description. LLM looks for patterns over time. `doubleSideClick` = LLM weekly pattern analysis. Store in `R1.storageSet`. `scrollDown` = browse log.
- Category: Health

### 130. `bmi-voice`
BMI calculator. `sideClick` = STT. Speak height and weight ("five feet ten, one hundred seventy pounds"). LLM parses and calculates BMI (weight(kg) / height(m)²). TTS reads: BMI value, category (underweight/normal/overweight/obese), brief context note. Stores readings over time. `scrollDown` = view BMI trend (canvas bar chart of last 10 readings).
- Category: Health

---

## BATCH 14 — Home & Life

**Verify command:**
```
node tools/local-builder/verify-app.mjs grocery-voice chore-tracker budget-voice gift-brainstorm name-picker meeting-timer packing-list argument-settler dinner-decider memory-palace
```

### 131. `grocery-voice`
Voice grocery list. `sideClick` = STT to add item. `longPressStart` = STT to remove specific item ("remove milk"). `doubleSideClick` = TTS reads full list. `scrollUp`/`scrollDown` = highlight item on screen. Show list (up to 8 items visible, scrollable). Items stored in `R1.storageSet`. Check off items with `sideClick` when selected (strikethrough style).
- Category: Home

### 132. `chore-tracker`
Weekly chore rotation. `sideClick` = STT to add chore + day ("vacuum on Monday"). Store in `R1.storageSet`. Today's chores shown on load. `sideClick` on highlighted chore = mark done (store completion time). LED green when all today's chores done, red if any overdue (past 8 PM uncompleted). `doubleSideClick` = TTS reads weekly summary ("3 of 5 chores done this week").
- Category: Home

### 133. `budget-voice`
Voice expense tracker. `sideClick` = STT. Speak "spent twelve dollars on lunch" or "paid fifty for gas". LLM parses amount, item, and auto-categorizes (food/transport/entertainment/utilities/other). Store in `R1.storageSet`. Show today's spend, this week's total, top category. TTS alert if over weekly budget (set via `scrollUp`/`scrollDown`).
- Category: Finance

### 134. `gift-brainstorm`
Gift idea generator. `sideClick` = STT. Speak recipient description ("my mom, 58, likes gardening and mystery novels, budget $50"). LLM generates 5 creative gift ideas with brief explanations. TTS reads them one by one (advance with `sideClick`). `longPressStart` = save current idea to favorites (`R1.storageSet`). `doubleSideClick` = generate 5 more ideas.
- Category: Social

### 135. `name-picker`
Random name picker for groups. `sideClick` = STT to add a name. Show running name list. `longPressStart` = STT to remove a name ("remove Sarah"). `doubleSideClick` = SPIN (shuffle list, dramatically count down 3-2-1 via TTS, pick random name, TTS announces winner, LED flash, optionally remove from list). `scrollDown` = view full list.
- Category: Tools

### 136. `meeting-timer`
Meeting time manager. `scrollUp`/`scrollDown` = set total meeting time (15/30/45/60/90 min). Then set participant count (2-10 via scroll). Calculates fair time per person. `sideClick` = start meeting. LED shows current speaker: green when speaking, transitions to yellow (30s left), red (10s left). TTS announces "Next speaker." Tracks total time.
- Category: Productivity

### 137. `packing-list`
Packing list assistant. `sideClick` = STT. Speak destination + duration ("beach vacation, 5 days"). LLM generates a categorized packing list (clothes/toiletries/electronics/documents/misc). TTS reads categories. `scrollDown` = see category. `sideClick` on item = check off (stored). Show: checked/total count. `doubleSideClick` = TTS reads unchecked items only.
- Category: Travel

### 138. `argument-settler`
Debate settler. `sideClick` = STT. Speak the argument ("we're arguing whether a hot dog is a sandwich"). LLM gives a structured neutral verdict: defines terms, presents both sides briefly, delivers a verdict with reasoning. TTS reads it. LED: blue for nuanced answer, green for clear winner. `doubleSideClick` = request a different perspective.
- Category: Social

### 139. `dinner-decider`
Dinner decision maker. Add restaurants/meals via STT (`sideClick`). `scrollUp`/`scrollDown` = filter by mood (from a small list: healthy/indulgent/quick/comfort). `longPressStart` = remove highlighted option. `doubleSideClick` = DECIDE (animate "spinning" through options via cycling display, land on random pick, TTS announces it, optionally remove so it won't repeat).
- Category: Home

### 140. `memory-palace`
Memory palace builder. `sideClick` = STT to set location ("my living room"). LLM describes 5 distinct "spots" in that location. For each item to memorize (`sideClick` + STT), LLM creates a vivid image linking the item to the next spot. TTS guides you through placing items. `scrollDown` = recall mode: LLM walks you through the palace to trigger memories.
- Category: Learning

---

## BATCH 15 — Creative Tools

**Verify command:**
```
node tools/local-builder/verify-app.mjs rap-battle poem-generator character-creator business-name band-name-gen plot-twist dialogue-writer world-builder superhero-creator bedtime-story
```

### 141. `rap-battle`
AI rap battle. `longPressStart`/`End` = record your verse (STT, max 30 seconds). On `sttEnded`, LLM generates a comeback rap verse. TTS delivers it with rhythm (split into short lines, use setTimeout for delivery). Score after 3 rounds: LLM judges both on rhymes/flow/content. LED flashes to BPM (90 BPM default, or use Spotify if playing). Show current round and scores.
- Category: Creative

### 142. `poem-generator`
Poem generator. `sideClick` = STT. Speak subject + emotion + style ("autumn, melancholy, haiku"). LLM generates the poem in exact style. TTS reads with dramatic pauses between stanzas (split by newline, 1-second gap between lines). Show poem text. `longPressStart` = save to collection (`R1.storageSet`, max 20 poems). `doubleSideClick` = hear saved poems.
- Category: Creative

### 143. `character-creator`
RPG character creator. Multi-step via scroll: (1) Race (Human/Elf/Dwarf/Orc/Halfling/Gnome), (2) Class (Warrior/Mage/Rogue/Cleric/Ranger/Paladin), (3) Alignment (Law/Neutral/Chaos × Good/Neutral/Evil). `sideClick` at each step to confirm. LLM generates: character name, backstory (2 sentences), personality trait, fatal flaw, motivation. TTS reveals each element dramatically.
- Category: Creative

### 144. `business-name`
Business name brainstorm. `sideClick` = STT. Speak business type, target audience, and vibe ("eco-friendly dog food brand, millennials, playful and green"). LLM generates 10 name ideas with one-sentence explanation each. TTS reads names one by one. `sideClick` = next name. `longPressStart` = star current name (`R1.storageSet`). `doubleSideClick` = hear starred names.
- Category: Creative

### 145. `band-name-gen`
Band name generator. `scrollUp`/`scrollDown` = cycle genre (Metal/Indie/Jazz/Country/Electronic/Classical/Punk/Soul). `sideClick` = generate 5 band names for that genre via LLM. TTS reads them one by one with flair. `longPressStart` = save current name. `doubleSideClick` = LLM generates band bio for current saved name. Show names list on screen.
- Category: Creative

### 146. `plot-twist`
Story plot twist generator. `sideClick` = STT. Speak a brief story premise ("a detective is investigating a jewel heist in Paris"). LLM generates 3 increasingly unexpected plot twists. TTS delivers each dramatically with a pause: "Twist one... [pause] ...The detective IS the jewel." LED flash on each twist reveal. `sideClick` = next twist. `doubleSideClick` = generate 3 more.
- Category: Creative

### 147. `dialogue-writer`
Character dialogue writer. `sideClick` = STT. Speak two character archetypes and a conflict scenario ("a wizard arguing with a thief about stolen magic items"). LLM writes a short dialogue (6-10 lines) with stage directions. TTS reads it with voice differentiation: Character A slightly higher pitch (Web Audio pitch shift via playback rate), Character B normal. Show dialogue on screen.
- Note: pitch effect via a secondary speech scheduling approach (two speak() calls with different contexts if possible, otherwise just label each line)
- Category: Creative

### 148. `world-builder`
Fantasy world building tool. Each `sideClick` reveals a new world detail, building a consistent world: (1) world name + size, (2) dominant geography, (3) major civilizations, (4) magic system, (5) history event, (6) current conflict, (7) major religion, (8) unusual feature. LLM keeps all details consistent using stored world data. TTS reads each revelation. Store world in `R1.storageSet`.
- Category: Creative

### 149. `superhero-creator`
Superhero identity generator. `scrollUp`/`scrollDown` = select origin: (Lab Accident / Alien / Ancient Magic / Government Program / Natural Mutation / Technology). `sideClick` = begin creation. LLM generates: hero name, powers (3 specific powers), nemesis name, catchphrase, civilian identity, and Achilles heel. TTS reveals each element with dramatic pause and LED flash. Show final character card.
- Category: Creative

### 150. `bedtime-story`
Personalized bedtime story. `sideClick` = STT. Speak child's name, favorite animal, and favorite color ("Emma, bunny, purple"). LLM generates a soothing 5-minute story (approx 600-800 words) with a gentle conclusion. TTS reads it softly. Break into 5 chapters, `sideClick` to advance. LED dims slowly from white to off as story progresses. At the end, LED off, TTS whispers "Sweet dreams."
- Category: Kids

---

## IMPLEMENTATION NOTES FOR OPENCODE/GLM-5.2

### Things GLM tends to get wrong — check these first

1. **Viewport tag** — must be `width=240`, not `device-width`. Double-check every file.
2. **`getElementById('#id')`** — the hash sign will silently break element lookup. Strip it.
3. **Stopped oscillators** — if you call `.start()` on an already-stopped `OscillatorNode`, it throws. Always `new OscillatorNode(ctx)` before each use.
4. **`window.onPluginMessage`** — assignment, not `addEventListener`. One per app.
5. **LED blinkLED** — returns a cleanup function, not a Promise. Never `await` it.
6. **`R1.storageGet`** is asynchronous in some SDK versions — always handle it with `.then()` or `async/await`, not synchronous read.
7. **Touch targets** — verify that every tappable element has `min-width: 44px; min-height: 44px`. Failing this makes the app unusable.
8. **IIFE** — every variable and function must be inside the IIFE. Nothing at module/global scope except `R1StatsConfig`.

### Audio pattern (copy this, don't vary)

```js
function playTone(freq, duration) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = freq;
  osc.type = 'sine';
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}
```

### Fetch error handling pattern

```js
fetch(url)
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => { /* use data */ })
  .catch(err => { speak('Could not load data. Please try again.'); });
```

### Sensor guard pattern

```js
window.addEventListener('devicemotion', function(e) {
  const x = e.accelerationIncludingGravity?.x ?? 0;
  const y = e.accelerationIncludingGravity?.y ?? 0;
  const z = e.accelerationIncludingGravity?.z ?? 0;
  // use x, y, z
});

window.addEventListener('deviceorientation', function(e) {
  const heading = e.alpha ?? 0;
  // use heading (0-360)
});
```

### STT pattern

```js
let waitingForSTT = false;

window.onPluginMessage = function(data) {
  if (data.type === 'sttEnded' && waitingForSTT) {
    waitingForSTT = false;
    const transcript = data.transcript || '';
    handleInput(transcript);
  }
  // handle other message types (playerStatus, etc.) in the same handler
};

document.addEventListener('sideClick', function() {
  if (!waitingForSTT) {
    waitingForSTT = true;
    CreationVoiceHandler.postMessage('start');
    speak('Listening...');
  }
});
```

---

## VERIFICATION AFTER ALL 150 APPS

Run a final sweep of all 150:

```
node tools/local-builder/verify-app.mjs \
  text-quest-r1 story-spark-r1 mystery-manor choose-your-fate dragon-tale \
  noir-detective space-odyssey-r1 haunted-journal legend-of-warren time-traveler-r1 \
  beat-sequencer chord-machine soundscape-r1 voice-looper theremin-r1 \
  bpm-counter scale-trainer ear-trainer drum-kit-r1 ambient-composer \
  rep-counter posture-coach breathing-box hrv-tapper walk-pace \
  flexibility-timer hydration-alarm vision-rest calorie-voice sleep-tracker \
  vocab-builder typing-tuner capital-quiz math-drill periodic-table \
  sign-learn flag-quiz poem-reciter constellation-guide language-coach \
  compliment-cannon would-you-rather joke-machine haiku-poet roast-machine \
  affirmation-alarm story-starter debate-me lip-sync-battle truth-or-dare \
  tide-clock moon-phase bird-call-id weather-mood plant-water-calc \
  sunrise-sunset trail-notes forager-guide cloud-spotter campfire-timer \
  qr-reader-r1 color-match decibel-meter unit-converter-voice tip-calculator-voice \
  barcode-lookup pocket-translator password-gen roman-numerals timezone-world \
  marble-maze pendulum-physics egg-balance bubble-level-game compass-quest \
  gyro-painter shake-dice letter-avalanche orbit-tap grid-lights \
  spotify-visualizer mood-lamp pomodoro-r1 focus-drone rain-machine \
  clock-art fortune-teller gratitude-journal affirmation-loop color-of-day \
  element-quiz physics-calc dna-explainer space-facts math-visualizer \
  light-speed-calc geography-trivia human-body-facts chemistry-lab astronomy-tonight \
  joke-api cat-facts chuck-norris advice-slip dog-breeds \
  dad-joke-api wikipedia-rabbit-hole art-daily open-library recipe-random \
  word-chain 20-questions would-i-lie memory-match number-guessing \
  hangman-r1 crossword-mini riddle-me story-battle escape-room-r1 \
  med-reminder water-intake mood-tracker anxiety-aid pain-log \
  caffeine-tracker vitamin-reminder stress-pulse allergy-log bmi-voice \
  grocery-voice chore-tracker budget-voice gift-brainstorm name-picker \
  meeting-timer packing-list argument-settler dinner-decider memory-palace \
  rap-battle poem-generator character-creator business-name band-name-gen \
  plot-twist dialogue-writer world-builder superhero-creator bedtime-story
```

Expected: 150 passes, 0 failures.
