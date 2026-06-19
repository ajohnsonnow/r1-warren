# Task: Build D&D Dungeon Master Suite for Rabbit R1

**Purpose:** Build a flagship D&D Dungeon Master app plus 9 themed variants for the Rabbit R1 device. Each is a self-contained `index.html` saved to its own slug folder.

**Executor:** OpenCode / GLM-5.2 (or any capable code-generation model)

---

## R1 Device Specs

- **Viewport:** 240×282 px portrait only — no landscape, no resize
- **Inputs:**
  - `sideClick` — PTT tap
  - `longPressStart` / `longPressEnd` — hold for STT
  - `doubleSideClick` — secondary action
  - `scrollUp` / `scrollDown` — list navigation
  - `pointerdown` / `pointermove` / `pointerup` — touch
  - `devicemotion` — accelerometer (`e.accelerationIncludingGravity?.x ?? 0`)
  - `deviceorientation` — compass (`e.alpha ?? 0`)
  - STT: `CreationVoiceHandler.postMessage('start')` / `'stop'` + `window.onPluginMessage` when `data.type === 'sttEnded'`
  - Spotify: `window.onPluginMessage` when `data.type === 'playerStatus'`
- **Outputs:**
  - `speak(text)` — TTS
  - `R1.setLED(color)` / `R1.blinkLED(color, {interval})` — LED
  - `window.creation.sendMessage({message, wantsR1Response: false})` — on-device LLM
  - `fetch()` — HTTPS named domains only (no WebSocket, no localhost)
- **Storage:** `R1.storageGet(key)` / `R1.storageSet(key, value)` — NOT localStorage

---

## Shared Scripts (5 required in every app)

Every `index.html` must include all five via `<script src>`:

```html
<script src="../tools/shared/r1-sdk-helpers.js"></script>
<script src="../tools/shared/r1-stats-engine.js"></script>
<script src="../tools/shared/r1-backend-client.js"></script>
<script src="../tools/shared/r1-tipjar.js"></script>
<script src="../tools/shared/r1-gamification.js"></script>
```

---

## Mandatory Bug Rules (from emulator testing — do not skip)

1. **IIFE wrap ALL inline scripts:** `(function(){"use strict"; ... init(); })();` — prevents global collision with shared helpers (`speak`, `clamp`, `formatTime`, `setLED`, etc.)
2. **`getElementById('id')` NOT `getElementById('#id')`** — no hash prefix
3. **No whitespace in id strings** — `'hp-bar'` not `'hp bar'`
4. **Fresh OscillatorNode per tone** — never restart a stopped one; always `new OscillatorNode()`
5. **Guard all sensor values:** `e.alpha ?? 0`, `e.accelerationIncludingGravity?.x ?? 0`
6. **No keyboard-only controls** — all actions must be reachable by touch or R1 buttons
7. **STT:** assign `window.onPluginMessage` directly; check `data.type === 'sttEnded'`
8. **LLM:** `window.creation.sendMessage({message: prompt, wantsR1Response: false})`

---

## R1StatsConfig (required in every app)

Place inside the IIFE, before `init()`:

```js
const R1StatsConfig = {
  appId: 'dungeon-master-r1',   // change per app
  appName: 'Dungeon Master',    // change per app
  version: '1.0.0',
  category: 'Games',
  author: 'Anth'
};
```

---

## Image Generation — Pollinations.ai (free, no API key)

```html
<img id="scene-img" src="" width="240" height="200" alt="scene">
```

```js
function buildImageUrl(prompt, seed) {
  const encoded = encodeURIComponent(prompt);
  return `https://image.pollinations.ai/prompt/${encoded}?width=240&height=200&nologo=true&seed=${seed}`;
}

// Set current scene image
document.getElementById('scene-img').src = buildImageUrl(imagePrompt, Math.floor(Math.random()*9999));

// Pre-load next scene images WHILE TTS plays
function preloadImages(prompts) {
  prompts.forEach((p, i) => {
    const img = new Image();
    img.src = buildImageUrl(p, i + Date.now());
    imageCache[p] = img.src;
  });
}
```

Cache in a JS object keyed by scene prompt string: `const imageCache = {};`

---

## LLM Response Format

Ask the device LLM to respond as JSON via the system prompt. Parse with try/catch; fall back to treating the full response as narration text.

**Request the following JSON schema:**

```json
{
  "narration": "You push open the iron door and step into the torchlit hall...",
  "sfx": "door_creak",
  "imagePrompt": "dark stone throne room dusty beams of light torches",
  "nextImagePrompts": ["treasure chest glowing dungeon", "secret passage torches flickering"],
  "choices": ["Approach the throne", "Search the room", "Go back to the corridor"],
  "hp": 18,
  "gold": 25
}
```

**Parse code:**

```js
function parseResponse(raw) {
  try {
    const json = JSON.parse(raw);
    return {
      narration: json.narration ?? raw,
      sfx: json.sfx ?? null,
      imagePrompt: json.imagePrompt ?? '',
      nextImagePrompts: Array.isArray(json.nextImagePrompts) ? json.nextImagePrompts : [],
      choices: Array.isArray(json.choices) ? json.choices : ['Continue'],
      hp: typeof json.hp === 'number' ? json.hp : state.hp,
      gold: typeof json.gold === 'number' ? json.gold : state.gold
    };
  } catch {
    return {
      narration: raw,
      sfx: null,
      imagePrompt: '',
      nextImagePrompts: [],
      choices: ['Continue'],
      hp: state.hp,
      gold: state.gold
    };
  }
}
```

---

## Sound Effects via Web Audio (no files needed)

```js
function playSFX(type) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  const sfxMap = {
    sword:     { type: 'sawtooth', startFreq: 800,  endFreq: 100,  duration: 0.3, gainVal: 0.3 },
    footstep:  { type: 'sine',     startFreq: 80,   endFreq: 80,   duration: 0.1, gainVal: 0.15 },
    magic:     { type: 'sine',     startFreq: 2000, endFreq: 4000, duration: 0.5, gainVal: 0.2 },
    door_creak:{ type: 'sawtooth', startFreq: 200,  endFreq: 60,   duration: 1.0, gainVal: 0.2 },
    victory:   { type: 'sine',     startFreq: 523,  endFreq: 784,  duration: 0.6, gainVal: 0.25 },
    hurt:      { type: 'sawtooth', startFreq: 300,  endFreq: 80,   duration: 0.2, gainVal: 0.3 },
    gold:      { type: 'sine',     startFreq: 1046, endFreq: 1046, duration: 0.15,gainVal: 0.2 }
  };

  const s = sfxMap[type] ?? sfxMap.footstep;
  osc.type = s.type;
  osc.frequency.setValueAtTime(s.startFreq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(s.endFreq, ctx.currentTime + s.duration);
  gain.gain.setValueAtTime(s.gainVal, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + s.duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + s.duration);
}

// Ambient drone (started once, stored as reference)
let ambientCtx = null;
let ambientOsc = null;
function startAmbient(freq) {
  if (ambientCtx) return;
  ambientCtx = new (window.AudioContext || window.webkitAudioContext)();
  ambientOsc = ambientCtx.createOscillator();
  const gain = ambientCtx.createGain();
  ambientOsc.connect(gain);
  gain.connect(ambientCtx.destination);
  ambientOsc.type = 'sine';
  ambientOsc.frequency.value = freq;
  gain.gain.value = 0.04;
  ambientOsc.start();
}
function stopAmbient() {
  if (ambientOsc) { try { ambientOsc.stop(); } catch {} }
  ambientCtx = null;
  ambientOsc = null;
}
```

---

## LED Health Scheme

```js
function updateLED(hp, maxHp) {
  const pct = hp / maxHp;
  if (hp <= 0) {
    R1.setLED('off');
  } else if (pct >= 0.75) {
    R1.setLED('green');
  } else if (pct >= 0.40) {
    R1.setLED('yellow');
  } else if (pct >= 0.15) {
    R1.blinkLED('red', { interval: 1000 });
  } else {
    R1.blinkLED('red', { interval: 300 });
  }
}
```

Variants may override this function with a theme-specific LED scheme (see per-app notes below).

---

## Controls

| Input | Action |
|-------|--------|
| `longPressStart` | Start STT — player speaks their action |
| `longPressEnd` | Stop STT |
| `sideClick` | Repeat last narration (call `speak(lastNarration)`) |
| `doubleSideClick` | Toggle character sheet overlay |
| `scrollUp` | Highlight previous choice |
| `scrollDown` | Highlight next choice |
| `pointerdown` on choice button | Select that choice and send to LLM |

---

## Screen Layout (240×282)

```
┌────────────────────────┐  ← 240px wide
│                        │
│   Scene Image (full    │  200px tall
│   width Pollinations)  │
│                        │
│  [Scene Name overlay]  │
├────────────────────────┤
│  HP ████ 18/20  G:25  │  32px — semi-transparent strip
├────────────────────────┤
│  [Choice 1]  44px tall │  50px zone, scrollable
│  [Choice 2]            │
└────────────────────────┘
```

**Character sheet overlay** (toggled by doubleSideClick): absolute-positioned div covering the full viewport, background rgba(0,0,0,0.9), showing HP / Gold / Level / XP / Inventory / Class. Close on tap.

---

## Campaign State

Persist to R1 storage after every scene. Key: `'state_' + R1StatsConfig.appId`

```js
const DEFAULT_STATE = {
  hp: 20,
  maxHp: 20,
  gold: 0,
  level: 1,
  xp: 0,
  location: 'tavern',
  inventory: [],
  questFlags: {},
  log: [],         // last 5 scene narrations for LLM context
  characterClass: 'adventurer'
};

function loadState() {
  const raw = R1.storageGet('state_' + R1StatsConfig.appId);
  if (!raw) return Object.assign({}, DEFAULT_STATE);
  try { return JSON.parse(raw); } catch { return Object.assign({}, DEFAULT_STATE); }
}

function saveState(s) {
  R1.storageSet('state_' + R1StatsConfig.appId, JSON.stringify(s));
}
```

---

## System Prompt Template

Each app injects its own theme into `SYSTEM_PROMPT`. The prompt must instruct the LLM to respond in the JSON schema defined above.

```js
const SYSTEM_PROMPT = `You are a Dungeon Master for a ${THEME} tabletop RPG.
The player's character: Class=${state.characterClass}, HP=${state.hp}/${state.maxHp}, Gold=${state.gold}, Level=${state.level}.
Recent events: ${state.log.slice(-3).join(' | ')}

Respond ONLY as valid JSON matching this schema exactly:
{"narration":"string","sfx":"string|null","imagePrompt":"string","nextImagePrompts":["string","string"],"choices":["string","string","string"],"hp":number,"gold":number}

sfx must be one of: sword, footstep, magic, door_creak, victory, hurt, gold, null.
imagePrompt: vivid scene description for image generation in style: ${IMAGE_STYLE}.
nextImagePrompts: 2 prompts for likely next scenes (pre-load).
choices: 2-3 player options (max 30 chars each).
Maintain continuity with recent events. Keep narration under 120 words.`;
```

---

## Full HTML Skeleton

Use this skeleton for every app. Substitute the ALL_CAPS placeholders.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=240, initial-scale=1.0, user-scalable=no">
  <title>APP_TITLE</title>
  <script src="../tools/shared/r1-sdk-helpers.js"></script>
  <script src="../tools/shared/r1-stats-engine.js"></script>
  <script src="../tools/shared/r1-backend-client.js"></script>
  <script src="../tools/shared/r1-tipjar.js"></script>
  <script src="../tools/shared/r1-gamification.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 240px; height: 282px; overflow: hidden; background: #111; color: #eee; font-family: sans-serif; }

    #scene-img { display: block; width: 240px; height: 200px; object-fit: cover; }

    #scene-label {
      position: absolute; top: 170px; left: 0; right: 0;
      text-align: center; font-size: 11px; font-weight: bold;
      color: #fff; text-shadow: 0 1px 3px #000;
      padding: 2px 4px;
    }

    #status-bar {
      position: absolute; top: 200px; left: 0; right: 0; height: 32px;
      background: rgba(0,0,0,0.7);
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 8px; font-size: 11px;
    }
    #hp-text { color: #4f4; }
    #gold-text { color: #fc0; }

    #choices {
      position: absolute; top: 232px; left: 0; right: 0; bottom: 0;
      overflow-y: auto; background: #181818;
    }
    .choice-btn {
      display: block; width: 100%; min-height: 44px; padding: 10px 8px;
      background: #222; border: none; border-bottom: 1px solid #333;
      color: #eee; font-size: 11px; text-align: left; cursor: pointer;
    }
    .choice-btn.active { background: #334; color: #8af; }
    .choice-btn:active { background: #446; }

    #sheet-overlay {
      display: none; position: absolute; inset: 0;
      background: rgba(0,0,0,0.92); padding: 12px; overflow-y: auto;
      font-size: 11px; line-height: 1.6; z-index: 10;
    }
    #sheet-overlay h2 { font-size: 13px; margin-bottom: 8px; color: ACCENT_COLOR; }
    #sheet-close {
      display: block; width: 100%; min-height: 44px; margin-top: 12px;
      background: #333; border: none; color: #eee; font-size: 12px; cursor: pointer;
    }

    #loading {
      display: none; position: absolute; inset: 0;
      background: rgba(0,0,0,0.6); align-items: center; justify-content: center;
      font-size: 12px; color: #aaa; z-index: 5;
    }
    #loading.show { display: flex; }
  </style>
</head>
<body>

  <img id="scene-img" src="" alt="scene" width="240" height="200">
  <div id="scene-label">APP_TITLE</div>

  <div id="status-bar">
    <span id="hp-text">HP: 20/20</span>
    <span id="loc-text">STARTING_LOCATION</span>
    <span id="gold-text">G:0</span>
  </div>

  <div id="choices"></div>

  <div id="sheet-overlay">
    <h2>Character Sheet</h2>
    <div id="sheet-content"></div>
    <button id="sheet-close">Close</button>
  </div>

  <div id="loading">Thinking...</div>

<script>
(function() {
  "use strict";

  const R1StatsConfig = {
    appId: 'APP_SLUG',
    appName: 'APP_TITLE',
    version: '1.0.0',
    category: 'Games',
    author: 'Anth'
  };

  const THEME = 'THEME_DESCRIPTION';
  const IMAGE_STYLE = 'IMAGE_STYLE_STRING';
  const AMBIENT_FREQ = AMBIENT_HZ;
  const STARTING_LOCATION = 'STARTING_LOCATION_STRING';

  // ── State ──────────────────────────────────────────────────────────────────
  const DEFAULT_STATE = {
    hp: 20, maxHp: 20, gold: 0, level: 1, xp: 0,
    location: STARTING_LOCATION,
    inventory: [], questFlags: {}, log: [],
    characterClass: 'adventurer'
  };

  let state = loadState();
  let lastNarration = '';
  let selectedChoice = 0;
  let choices = [];
  let imageCache = {};
  let sheetOpen = false;

  function loadState() {
    const raw = R1.storageGet('state_' + R1StatsConfig.appId);
    if (!raw) return Object.assign({}, DEFAULT_STATE);
    try { return JSON.parse(raw); } catch { return Object.assign({}, DEFAULT_STATE); }
  }

  function saveState() {
    R1.storageSet('state_' + R1StatsConfig.appId, JSON.stringify(state));
  }

  // ── Audio ──────────────────────────────────────────────────────────────────
  let ambientCtx = null;
  let ambientOsc = null;

  function startAmbient() {
    if (ambientCtx) return;
    try {
      ambientCtx = new (window.AudioContext || window.webkitAudioContext)();
      ambientOsc = ambientCtx.createOscillator();
      const gain = ambientCtx.createGain();
      ambientOsc.connect(gain);
      gain.connect(ambientCtx.destination);
      ambientOsc.type = 'sine';
      ambientOsc.frequency.value = AMBIENT_FREQ;
      gain.gain.value = 0.04;
      ambientOsc.start();
    } catch {}
  }

  function playSFX(type) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const sfxMap = {
        sword:      { type: 'sawtooth', startFreq: 800,  endFreq: 100,  dur: 0.3, g: 0.3  },
        footstep:   { type: 'sine',     startFreq: 80,   endFreq: 80,   dur: 0.1, g: 0.15 },
        magic:      { type: 'sine',     startFreq: 2000, endFreq: 4000, dur: 0.5, g: 0.2  },
        door_creak: { type: 'sawtooth', startFreq: 200,  endFreq: 60,   dur: 1.0, g: 0.2  },
        victory:    { type: 'sine',     startFreq: 523,  endFreq: 784,  dur: 0.6, g: 0.25 },
        hurt:       { type: 'sawtooth', startFreq: 300,  endFreq: 80,   dur: 0.2, g: 0.3  },
        gold:       { type: 'sine',     startFreq: 1046, endFreq: 1046, dur: 0.15,g: 0.2  }
      };
      const s = sfxMap[type] ?? sfxMap.footstep;
      osc.type = s.type;
      osc.frequency.setValueAtTime(s.startFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(s.endFreq, 1), ctx.currentTime + s.dur);
      gain.gain.setValueAtTime(s.g, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + s.dur);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + s.dur);
    } catch {}
  }

  // ── LED ───────────────────────────────────────────────────────────────────
  function updateLED() {
    const pct = state.hp / state.maxHp;
    if (state.hp <= 0)     { R1.setLED('off'); }
    else if (pct >= 0.75)  { R1.setLED('green'); }
    else if (pct >= 0.40)  { R1.setLED('yellow'); }
    else if (pct >= 0.15)  { R1.blinkLED('red', { interval: 1000 }); }
    else                   { R1.blinkLED('red', { interval: 300 }); }
  }

  // ── Images ────────────────────────────────────────────────────────────────
  function buildImageUrl(prompt, seed) {
    const encoded = encodeURIComponent(prompt + ', ' + IMAGE_STYLE);
    return `https://image.pollinations.ai/prompt/${encoded}?width=240&height=200&nologo=true&seed=${seed}`;
  }

  function setSceneImage(prompt) {
    const url = imageCache[prompt] ?? buildImageUrl(prompt, Math.floor(Math.random() * 9999));
    imageCache[prompt] = url;
    document.getElementById('scene-img').src = url;
  }

  function preloadImages(prompts) {
    (prompts || []).forEach((p, i) => {
      if (!imageCache[p]) {
        const img = new Image();
        const url = buildImageUrl(p, Date.now() + i);
        img.src = url;
        imageCache[p] = url;
      }
    });
  }

  // ── UI ────────────────────────────────────────────────────────────────────
  function updateStatus() {
    document.getElementById('hp-text').textContent = `HP:${state.hp}/${state.maxHp}`;
    document.getElementById('gold-text').textContent = `G:${state.gold}`;
    document.getElementById('loc-text').textContent = state.location.slice(0, 14);
  }

  function renderChoices(list) {
    choices = list || ['Continue'];
    selectedChoice = 0;
    const container = document.getElementById('choices');
    container.innerHTML = '';
    choices.forEach((text, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (i === 0 ? ' active' : '');
      btn.textContent = text;
      btn.setAttribute('data-index', String(i));
      btn.addEventListener('pointerdown', () => selectChoice(i));
      container.appendChild(btn);
    });
  }

  function highlightChoice(idx) {
    selectedChoice = Math.max(0, Math.min(choices.length - 1, idx));
    document.querySelectorAll('.choice-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === selectedChoice);
    });
  }

  function selectChoice(idx) {
    if (idx < 0 || idx >= choices.length) return;
    playSFX('footstep');
    sendToLLM(choices[idx]);
  }

  function showLoading(on) {
    document.getElementById('loading').classList.toggle('show', on);
  }

  function toggleSheet() {
    sheetOpen = !sheetOpen;
    const overlay = document.getElementById('sheet-overlay');
    overlay.style.display = sheetOpen ? 'block' : 'none';
    if (sheetOpen) {
      document.getElementById('sheet-content').innerHTML = `
        <b>Class:</b> ${state.characterClass}<br>
        <b>Level:</b> ${state.level} &nbsp; <b>XP:</b> ${state.xp}<br>
        <b>HP:</b> ${state.hp}/${state.maxHp}<br>
        <b>Gold:</b> ${state.gold}<br>
        <b>Location:</b> ${state.location}<br>
        <b>Inventory:</b> ${state.inventory.join(', ') || 'empty'}
      `;
    }
  }

  // ── LLM ──────────────────────────────────────────────────────────────────
  function buildSystemPrompt(playerAction) {
    return `You are a Dungeon Master for a ${THEME} tabletop RPG.
Player: Class=${state.characterClass}, HP=${state.hp}/${state.maxHp}, Gold=${state.gold}, Level=${state.level}, Location=${state.location}.
Recent events: ${state.log.slice(-3).join(' | ')}
Player action: ${playerAction}

Respond ONLY as valid JSON:
{"narration":"string","sfx":"string|null","imagePrompt":"string","nextImagePrompts":["string","string"],"choices":["string","string","string"],"hp":number,"gold":number}

sfx: one of sword/footstep/magic/door_creak/victory/hurt/gold or null.
imagePrompt: vivid scene description (style: ${IMAGE_STYLE}).
nextImagePrompts: 2 prompts for likely next scenes.
choices: 2-3 options max 30 chars each.
Narration under 120 words. Maintain continuity.`;
  }

  function parseResponse(raw) {
    try {
      const json = JSON.parse(raw);
      return {
        narration: json.narration ?? raw,
        sfx: json.sfx ?? null,
        imagePrompt: json.imagePrompt ?? '',
        nextImagePrompts: Array.isArray(json.nextImagePrompts) ? json.nextImagePrompts : [],
        choices: Array.isArray(json.choices) && json.choices.length ? json.choices : ['Continue'],
        hp: typeof json.hp === 'number' ? json.hp : state.hp,
        gold: typeof json.gold === 'number' ? json.gold : state.gold
      };
    } catch {
      return {
        narration: raw,
        sfx: null,
        imagePrompt: '',
        nextImagePrompts: [],
        choices: ['Continue'],
        hp: state.hp,
        gold: state.gold
      };
    }
  }

  function sendToLLM(playerAction) {
    showLoading(true);
    renderChoices([]);
    const prompt = buildSystemPrompt(playerAction);
    window.creation.sendMessage({ message: prompt, wantsR1Response: false });
  }

  function handleLLMResponse(raw) {
    showLoading(false);
    const r = parseResponse(raw);

    // Update state
    state.hp = Math.max(0, Math.min(r.hp, state.maxHp));
    state.gold = Math.max(0, r.gold);
    state.log.push(r.narration.slice(0, 80));
    if (state.log.length > 5) state.log.shift();
    saveState();

    // UI
    updateStatus();
    updateLED();
    lastNarration = r.narration;
    document.getElementById('scene-label').textContent = state.location;

    // Image
    if (r.imagePrompt) setSceneImage(r.imagePrompt);

    // Audio
    if (r.sfx) playSFX(r.sfx);
    speak(r.narration);

    // Pre-load next images while TTS plays
    preloadImages(r.nextImagePrompts);

    renderChoices(r.choices);
  }

  // ── STT ──────────────────────────────────────────────────────────────────
  window.onPluginMessage = function(data) {
    if (data && data.type === 'sttEnded') {
      const text = (data.text || '').trim();
      if (text) sendToLLM(text);
    }
  };

  // ── R1 Button Events ──────────────────────────────────────────────────────
  document.addEventListener('longPressStart', () => {
    try { CreationVoiceHandler.postMessage('start'); } catch {}
  });
  document.addEventListener('longPressEnd', () => {
    try { CreationVoiceHandler.postMessage('stop'); } catch {}
  });
  document.addEventListener('sideClick', () => {
    if (lastNarration) speak(lastNarration);
  });
  document.addEventListener('doubleSideClick', () => {
    toggleSheet();
  });
  document.addEventListener('scrollUp', () => {
    highlightChoice(selectedChoice - 1);
  });
  document.addEventListener('scrollDown', () => {
    highlightChoice(selectedChoice + 1);
  });

  document.getElementById('sheet-close').addEventListener('pointerdown', toggleSheet);

  // ── Init ──────────────────────────────────────────────────────────────────
  function init() {
    updateStatus();
    updateLED();
    startAmbient();
    speak(`Welcome to ${R1StatsConfig.appName}. Long press to speak your action. Side click to repeat. Double click for character sheet.`);
    sendToLLM(`Begin the adventure. The player arrives at ${state.location}. Set the scene vividly.`);
  }

  init();

})();
</script>
</body>
</html>
```

---

## The 10 Apps — Per-App Configuration Table

Build each app by substituting the values below into the skeleton. Save to `e:\VS_Studio\rabbit-r1-skillz\<SLUG>\index.html`.

---

### App 1: dungeon-master-r1 (FLAGSHIP — build most thoroughly)

| Field | Value |
|-------|-------|
| **Slug** | `dungeon-master-r1` |
| **Title** | `Dungeon Master` |
| **Accent color** | `#c8a400` |
| **Theme** | `classic high fantasy D&D — dungeons, dragons, magic, swords, dark castles, elven forests` |
| **Image style** | `fantasy RPG digital art dramatic lighting epic dark fantasy` |
| **Ambient Hz** | `40` |
| **Starting location** | `The Prancing Pony tavern in Millhaven` |
| **Character class** | `adventurer` |
| **LED scheme** | Standard (green/yellow/red as above) |
| **Extra SFX** | Add `dragon_roar` variant: square wave 120→60Hz 1.5s |
| **Notes** | Full image pre-loading, character sheet, campaign persistence. This is the reference implementation. |

---

### App 2: space-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `space-dm-r1` |
| **Title** | `Space DM` |
| **Accent color** | `#00cfff` |
| **Theme** | `sci-fi space opera — starships, aliens, laser weapons, space stations, wormholes` |
| **Image style** | `science fiction concept art neon lights space station interior dramatic` |
| **Ambient Hz** | `55` (sine, low electronic hum) |
| **Starting location** | `Docking Bay 7, Kepler Station` |
| **Character class** | `pilot` |
| **LED scheme** | `pct >= 0.75 → blue; pct >= 0.40 → white (use 'white' as proxy for purple); pct >= 0.15 → blinkLED('red',1000); else blinkLED('red',300)` — override updateLED() |
| **Notes** | Replace `sword` SFX with `laser`: sine 3000→100Hz 0.4s, gain 0.2 |

---

### App 3: horror-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `horror-dm-r1` |
| **Title** | `Horror DM` |
| **Accent color** | `#8844aa` |
| **Theme** | `cosmic Lovecraftian horror investigation — sanity mechanic (HP = sanity points), eldritch creatures, forbidden knowledge, 1920s setting` |
| **Image style** | `dark horror atmospheric fog gothic architecture ominous shadows Lovecraftian` |
| **Ambient Hz** | `38` + `41` simultaneously (two oscillators for dissonance) |
| **Starting location** | `Arkham, Massachusetts, 1923, outside the old Marsh estate` |
| **Character class** | `investigator` |
| **LED scheme** | On "discovering clues" event (gold increases): `blinkLED('white',500)`; on sanity loss: `blinkLED('red',400)`; normal: `setLED('off')` |
| **Notes** | Rename HP display to "Sanity". System prompt: sanity decreases when player sees eldritch things. At 0 sanity, character goes mad and game resets. |

---

### App 4: pirate-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `pirate-dm-r1` |
| **Title** | `Pirate DM` |
| **Accent color** | `#d4a017` |
| **Theme** | `golden age of piracy — ships, treasure, sea battles, port towns, mutiny, the Spanish Main` |
| **Image style** | `pirate age oil painting style nautical dramatic sea golden sunset` |
| **Ambient Hz** | `45` with slow LFO: `osc.frequency.value` oscillates ±5Hz at 0.1Hz via a second LFO oscillator |
| **Starting location** | `Port Royal tavern, Caribbean, 1698` |
| **Character class** | `pirate captain` |
| **LED scheme** | On gold increase: `setLED('white')` for 2s then return to health scheme |
| **Notes** | Add "Plunder" SFX: metallic triangle-wave 800Hz burst 0.1s. Inventory can include ship names. |

---

### App 5: western-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `western-dm-r1` |
| **Title** | `Western DM` |
| **Accent color** | `#c87941` |
| **Theme** | `1880s American frontier — gunfights, saloons, outlaws, sheriffs, gold rush, Native American encounters` |
| **Image style** | `western movie cinematic dust golden hour frontier town cowboys dramatic` |
| **Ambient Hz** | `35` (dry low wind) |
| **Starting location** | `Dusty Creek Saloon, Arizona Territory, 1882` |
| **Character class** | `gunslinger` |
| **LED scheme** | Standard health scheme |
| **Notes** | Replace `sword` SFX with `gunshot`: white noise burst via bufferSource, 0.15s, high gain then rapid cutoff. |

---

### App 6: cyberpunk-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `cyberpunk-dm-r1` |
| **Title** | `Cyberpunk DM` |
| **Accent color** | `#00ffcc` |
| **Theme** | `near-future megacity — hackers, cyberware augmentations, megacorporations, neon-lit streets, black market, dystopian underworld` |
| **Image style** | `cyberpunk neon rain wet streets blade runner style dramatic night` |
| **Ambient Hz** | `60` (electronic pulse synth drone, square wave) |
| **Starting location** | `Neon District, Neo Tokyo, 2087` |
| **Character class** | `street samurai` |
| **LED scheme** | `pct >= 0.75 → blue; pct >= 0.40 → blue (dim); pct >= 0.15 → blinkLED('blue',800); else blinkLED('red',300)` |
| **Notes** | Replace `magic` SFX with `hack`: glitchy rapid arpeggiation, use multiple short tones via setTimeout chain. |

---

### App 7: wasteland-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `wasteland-dm-r1` |
| **Title** | `Wasteland DM` |
| **Accent color** | `#8b7355` |
| **Theme** | `nuclear wasteland survival — mutants, raiders, scavenging, faction politics, radiation sickness, vault dwellers` |
| **Image style** | `post-apocalyptic wasteland dramatic sky ruins dust toxic fog survivors` |
| **Ambient Hz** | N/A — use bufferSource with white noise at gain 0.03 for wind howl effect |
| **Starting location** | `Vault 7 exit, The Badlands, Year 2287` |
| **Character class** | `survivor` |
| **LED scheme** | Add radiation mechanic: track `state.radiation` (0-100). `radiation > 80 → blinkLED('green',500)` as warning |
| **Notes** | Add radiation field to DEFAULT_STATE. System prompt asks LLM to also return `"radiation": number`. |

---

### App 8: steampunk-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `steampunk-dm-r1` |
| **Title** | `Steampunk DM` |
| **Accent color** | `#b87333` |
| **Theme** | `Victorian steampunk — airships, clockwork automata, mad inventors, class struggle, British Empire with steam-powered technology` |
| **Image style** | `steampunk Victorian brass gears airship dramatic clouds industrial` |
| **Ambient Hz** | `45` + harmonic at `90Hz` (two oscillators for mechanical clicking feel) |
| **Starting location** | `The Cogsworth Airship Terminal, Neo-London, 1887` |
| **Character class** | `tinker` |
| **LED scheme** | On invention crafted (specific quest flag): `blinkLED('white',250)` for 3s |
| **Notes** | Inventory can include gadget names. SFX: add `gear_click` — short metallic sine 1200Hz 0.05s. |

---

### App 9: mythos-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `mythos-dm-r1` |
| **Title** | `Mythos DM` |
| **Accent color** | `#c0a060` |
| **Theme** | `ancient Greek mythology — Olympian gods, legendary heroes, mythological monsters, heroic quests, divine favor mechanic` |
| **Image style** | `ancient Greek mythology dramatic classical painting heroes gods Olympus marble` |
| **Ambient Hz** | `50` (lyrical sine, like a distant lyre) |
| **Starting location** | `The Oracle at Delphi, Ancient Greece` |
| **Character class** | `hero` |
| **LED scheme** | Track `state.divineF` (divine favor 0-100). High favor `> 70 → setLED('white')`; normal → standard health |
| **Notes** | Add `divineF` field to DEFAULT_STATE (default 50). System prompt: LLM returns `"divineF": number`. Gods may intervene based on favor. |

---

### App 10: zombie-dm-r1

| Field | Value |
|-------|-------|
| **Slug** | `zombie-dm-r1` |
| **Title** | `Zombie DM` |
| **Accent color** | `#4a7c59` |
| **Theme** | `zombie apocalypse survival — scavenging supplies, building a base, managing survivor morale, zombie horde encounters, tough moral choices` |
| **Image style** | `zombie apocalypse dramatic dark abandoned city survivors barricades desperate` |
| **Ambient Hz** | N/A — mostly silent with rare distant moan: `setTimeout` loop at random interval 15-45s plays a low `sine 80→40Hz 2s` tone at gain 0.06 |
| **Starting location** | `Day 1: A shopping mall in suburban Ohio` |
| **Character class** | `survivor` |
| **LED scheme** | Standard health; add: horde nearby (quest flag) → `blinkLED('red',200)` |
| **Notes** | Add `morale` field to DEFAULT_STATE (default 50). System prompt returns `"morale": number`. At morale 0, survivors abandon camp (special game-over branch). |

---

## Build Sequence & Verification

Build in this order:

1. Build `dungeon-master-r1` as the complete reference. Confirm every feature works (image loading, STT, LLM JSON parsing, all R1 controls, character sheet, persistence, SFX, LED).
2. Build apps 2-10 using the same skeleton, substituting only the per-app values. Do NOT copy-paste bugs — apply the bug rules to each independently.
3. After each app, run the verifier:
   ```
   node tools/local-builder/verify-app.mjs <slug>
   ```
4. Fix any reported issues before moving to the next app.

### Verifier checks (what verify-app.mjs looks for)

- `getElementById('#` pattern → fail (bug rule 2)
- Missing IIFE wrap → fail (bug rule 1)
- `localStorage` usage → fail (must use R1.storageGet/Set)
- Missing R1StatsConfig → fail
- Missing `longPressStart` listener → fail
- Missing `window.onPluginMessage` assignment → fail
- Missing `window.creation.sendMessage` → fail
- File size 10-30KB → warn if outside range
- All 5 shared script tags present → fail if missing

---

## Quality Checklist (apply to every app before marking done)

- [ ] IIFE wraps entire inline script
- [ ] No `getElementById('#...')`  
- [ ] No `localStorage` — only `R1.storageGet/Set`
- [ ] `window.onPluginMessage` assigned directly inside IIFE
- [ ] `window.creation.sendMessage({message, wantsR1Response: false})` used for LLM
- [ ] All 5 shared `<script src>` tags present
- [ ] `R1StatsConfig.appId` matches folder slug exactly
- [ ] Pollinations image loads on first scene
- [ ] `preloadImages()` called after every LLM response
- [ ] `try/catch` around `JSON.parse` of LLM response
- [ ] `speak()` called with narration text
- [ ] LED updated after every hp change
- [ ] Campaign state saved to R1.storageGet/Set after every scene
- [ ] Character sheet accessible via doubleSideClick
- [ ] sideClick repeats last narration
- [ ] Choices navigable by scrollUp/scrollDown
- [ ] Min 44px touch targets on all interactive elements
- [ ] Sensor guards: `e.alpha ?? 0`, `?.x ?? 0` wherever used
- [ ] New OscillatorNode per SFX call (never restarted)
- [ ] File is 15-25KB (not stripped bare, not bloated)

---

## File Output Map

```
e:\VS_Studio\rabbit-r1-skillz\
  dungeon-master-r1\index.html     ← App 1 (FLAGSHIP)
  space-dm-r1\index.html           ← App 2
  horror-dm-r1\index.html          ← App 3
  pirate-dm-r1\index.html          ← App 4
  western-dm-r1\index.html         ← App 5
  cyberpunk-dm-r1\index.html       ← App 6
  wasteland-dm-r1\index.html       ← App 7
  steampunk-dm-r1\index.html       ← App 8
  mythos-dm-r1\index.html          ← App 9
  zombie-dm-r1\index.html          ← App 10
```
