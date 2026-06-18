#!/usr/bin/env node
// Game-tuned forge driver — builds an R1 *game* on the local coder (qwen3-coder:30b @ :11501),
// feeding the full constraint stack: R1 hard rules + R1-BUILD-BEST-PRACTICES + the EMULATOR
// runtime-bug lessons (esp. Class 1 IIFE-wrap, Class 2 tolerant $, Class 6 no-keyboard-only) +
// a correct R1 game-control skeleton. Then writes the app and runs the gates.
//
// Usage:  node tools/local-builder/forge-zzt.mjs
// Env:    MODEL (default qwen3-coder:30b), OLLAMA (default http://localhost:11501),
//         NUM_CTX (24576), NUM_PREDICT (16000), FORCE (1 = overwrite existing dir).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import http from 'node:http';

const ROOT     = 'e:/VS_Studio/rabbit-r1-skillz';
const OLLAMA   = process.env.OLLAMA || 'http://localhost:11501';
const MODEL    = process.env.MODEL  || 'qwen3-coder:30b';
const NUM_CTX  = +(process.env.NUM_CTX || 24576);
const NUM_PRED = +(process.env.NUM_PREDICT || 16000);
const FORCE    = process.env.FORCE === '1';

const SLUG = 'zzt-r1';
const bestPractices = readFileSync(`${ROOT}/tools/local-builder/R1-BUILD-BEST-PRACTICES.md`, 'utf8');

// Curated runtime lessons (distilled from docs/EMULATOR-LESSONS-LEARNED.md) — the classes that
// pass the static gate but break on a real device. These are MANDATORY for a game.
const RUNTIME_LESSONS = `RUNTIME LESSONS — these bugs pass linting but BREAK ON THE DEVICE. Obey all:
1. WRAP your entire app <script> in an IIFE: (function(){ "use strict"; ...; init(); })();
   The shared helpers declare globals (speak, clamp, setLED, R1_W...). A top-level "const speak"/"const clamp"
   in your script collides → "Identifier 'speak' has already been declared" kills the WHOLE script. The IIFE
   function-scopes your names. Do NOT re-declare any shared-helper name (speak, clamp, truncate, formatTime,
   setLED, blinkLED, countdown, R1_W, R1_H, LED_COLORS) at top level.
2. The $ helper MUST tolerate a leading '#': const $ = (id) => document.getElementById(id[0]==='#'?id.slice(1):id);
   getElementById('#thing') returns null and crashes init(). Also never put a stray space inside an id lookup.
3. CONTROLS — THE R1 HAS NO KEYBOARD. Movement/primary action bound only to key events is DEAD on-device.
   Wire the canonical SDK events and the touchscreen for ALL gameplay:
     - Touch tap on the canvas -> ONE 4-directional step (pick the dominant axis from tap position vs the
       player's on-screen cell). One step per tap; never per animation frame.
     - sideClick (PTT) = primary action (shoot / interact).
     - scrollUp / scrollDown = secondary (cycle facing or selection).
     - longPressStart/longPressEnd = tertiary; backHome = quit/menu.
   Keep keydown(arrows) ONLY as a desktop/emulator convenience (one step per press; ignore auto-repeat).
4. Guard every getElementById and every sensor/data lookup before use (a screen's element may not exist yet;
   board[key] may be undefined). Never index an array with a fractional value.
5. Web Audio: an OscillatorNode starts once; create a fresh oscillator per sound. (Prefer speak() for feedback.)
6. Move on a discrete tick (setInterval), not "every frame while held". No preventDefault on touch/pointer.`;

// A correct, copyable R1 game skeleton (teaches the model the right idioms).
const GAME_SKELETON = `R1 GAME CONTROL SKELETON — match this shape exactly:
<canvas id="board"></canvas>
<script>
(function () {
  "use strict";
  window.R1StatsConfig = { appName: 'ZZT', appIcon: '🙂' };
  const $ = (id) => document.getElementById(id[0] === '#' ? id.slice(1) : id);
  const cv = $('board'), ctx = cv.getContext('2d');
  const COLS = 16, ROWS = 13, CELL = 14;
  cv.width = COLS * CELL; cv.height = ROWS * CELL;
  const G = { px: 1, py: 1, dir: [1,0], health: 100, gems: 0, score: 0, over: false };

  function step(dx, dy) { /* collision + interaction + redraw; one cell */ }

  // TOUCH: tap -> dominant-axis 4-dir step (one per tap)
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect();
    const dx = (e.clientX - r.left) - (G.px + 0.5) * CELL;
    const dy = (e.clientY - r.top)  - (G.py + 0.5) * CELL;
    if (Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? 1 : -1, 0); else step(0, dy > 0 ? 1 : -1);
  });
  window.addEventListener('sideClick',  () => shoot());      // PTT = shoot
  window.addEventListener('scrollUp',   () => cycleFacing(-1));
  window.addEventListener('scrollDown', () => cycleFacing(1));
  // desktop/emulator only:
  window.addEventListener('keydown', (e) => {
    const m = { ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0] }[e.key];
    if (m) step(m[0], m[1]);
  });

  setInterval(() => { if (!G.over) enemyTick(); }, 320);     // enemies move on a tick
  async function init() { await loadState(); render(); setLED('green'); }
  init();
})();
</script>`;

const SYSTEM = `You are an expert front-end game developer building a single-file game for the Rabbit R1 device (240x282 px portrait touchscreen, a push-to-talk (PTT) side button, a scroll wheel — and NO keyboard).

HARD RULES — follow exactly:
- Output ONE complete HTML document and NOTHING else. No prose, no markdown fences. First chars = "<!DOCTYPE html>", last = "</html>".
- Frontend-only. NO network, NO fetch/XHR, NO backend. Bundle ALL game data (boards, glyphs) locally in the script.
- Before your own <script>, include these five shared scripts VERBATIM, in this order and exact paths:
    <script src="../../shared/r1-sdk-helpers.js"></script>
    <script src="../../shared/r1-tipjar.js"></script>
    <script src="../../shared/r1-tipjar-integration.js"></script>
    <script src="../../shared/r1-stats-engine.js"></script>
    <script src="../../shared/r1-stats-integration.js"></script>
- Immediately after "use strict"; set: window.R1StatsConfig = { appName: 'ZZT', appIcon: '🙂' };
- Persist state ONLY with await R1.storageGet(key) / await R1.storageSet(key, value) — NEVER localStorage.
- Do NOT build a custom tip-jar or stats UI; the shared modules auto-wire the PTT long-hold for that.
- Dark theme, the WHOLE UI must fit inside 240x282 with NO scrolling of the page body. Use speak(text) for short audio cues. setLED(color) for the border LED.

${RUNTIME_LESSONS}

${GAME_SKELETON}

${bestPractices}`;

const USER = `Build "ZZT" — a faithful miniature clone of Tim Sweeney's 1991 game ZZT (Epic MegaGames), adapted to the R1's 240x282 touchscreen. Directory slug: ${SLUG}. appIcon: 🙂.

ZZT is a tile-based top-down adventure rendered as colored ASCII glyphs on a grid. The player (a white smiley ☺) walks a board collecting gems and keys, pushing boulders, opening doors, avoiding/shooting enemies, and stepping through passages to the next board. Recreate that feel.

RENDER:
- A <canvas id="board"> grid, COLS=16 x ROWS=13, CELL=14px (224x182). Draw each tile as a centered monospace glyph in its color on a near-black cell. Above the board, a compact one-line stats bar: ♥health  ♦gems  ⚷keys  ►ammo  ★score. Below it, a one-line message area (for events like "You need the blue key!"). A small hint line at the very bottom: "tap = move · PTT = shoot · scroll = turn".

TILE SET (glyph / color / behavior):
- ☺ player (white). █ wall (gray, blocks). ▓ breakable wall (brown, a shot destroys it). ♦ gem (cyan, +1 gem +10 score). § ammo (gray, +5 ammo). ▲ key (colored red/blue/green; collect into keys). ╬ door (matching color; opens & disappears only if you hold that color key, consuming it). O boulder (brown; pushes one cell if the cell beyond is empty, else blocks). ~ water (blue, blocks walking but bullets fly over). Ω lion / enemy (red; moves toward the player on each tick, deals 10 damage on contact, dies to a bullet, +20 score). ☼ exit/passage (yellow; stepping on it advances to the next board). · empty floor (very dark).

GAMEPLAY:
- Player moves ONE cell per input via the touch/scroll/PTT scheme in the skeleton (NOT keyboard-only). Moving into a wall/closed door/boulder-with-no-space does nothing. Moving onto a gem/ammo/key/exit collects/triggers it.
- PTT (sideClick) shoots a bullet in the current facing direction (G.dir, set by your last move and by scroll to turn in place). Bullets travel cell by cell until they hit a wall/breakable/enemy/water-edge. Shooting costs 1 ammo; ignore if ammo is 0. Bullets kill lions (+20 score) and destroy breakable walls.
- Enemies (lions) move on a setInterval tick toward the player (greedy step on the larger axis, only into empty cells). Contact costs 10 health.
- Health starts at 100. At 0 -> GAME OVER screen (show score; PTT restarts from board 1). Stepping on the exit of the LAST board -> YOU WIN screen (PTT plays again).
- Include at least 3 hand-authored boards as arrays of 13 strings of length 16 (use the glyphs above; ' ' = empty). Make them solvable: gems to collect, a locked door needing a key, a boulder puzzle, a couple of lions, and an exit. Board 1 should be gentle; later boards harder.
- Save the best score with R1.storageSet('zzt_best', best) and load it on start; show it on the title/win screens.
- LED: green = playing, amber = board cleared/transition, red = took damage (briefly), teal = win, red = game over. speak() a short line on board enter ("Board 2"), win, and game over.
- A title screen first: name, best score, "PTT to start". Screen states: title, play, win, over.

Keep it ONE self-contained file, dark ZZT-style palette, everything inside 240x282. Make the code clean and complete — no TODOs, no placeholder functions. Remember the IIFE wrap and the tolerant $ helper.`;

function postChat(messages) {
  const payload = JSON.stringify({
    model: MODEL, messages, stream: false, keep_alive: '30m',
    options: { num_ctx: NUM_CTX, num_predict: NUM_PRED, temperature: 0.35 },
  });
  const u = new URL('/api/chat', OLLAMA);
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data).message?.content || ''); }
        catch (e) { reject(new Error('bad json: ' + data.slice(0, 300))); }
      });
    });
    req.setTimeout(1800000, () => req.destroy(new Error('socket timeout')));
    req.on('error', reject);
    req.write(payload); req.end();
  });
}

function extractHtml(raw) {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```[a-zA-Z]*\n?/g, '').replace(/```/g, '');
  const a = s.indexOf('<!DOCTYPE'); const b = s.lastIndexOf('</html>');
  return (a >= 0 && b >= 0) ? s.slice(a, b + 7) : null;
}

if (!FORCE && existsSync(`${ROOT}/${SLUG}/index.html`)) {
  console.log(JSON.stringify({ slug: SLUG, status: 'skip-exists (set FORCE=1 to overwrite)' }));
  process.exit(0);
}

console.log(`[forge-zzt] model=${MODEL} @ ${OLLAMA}  ctx=${NUM_CTX} predict=${NUM_PRED}`);
console.log('[forge-zzt] requesting (first call loads ~18.6GB across GPU0+1, ~30-60s)...');
const t0 = Date.now();
let content;
try { content = await postChat([{ role: 'system', content: SYSTEM }, { role: 'user', content: USER }]); }
catch (e) { console.error('[forge-zzt] request failed: ' + e.message); process.exit(1); }
const secs = ((Date.now() - t0) / 1000).toFixed(0);
const html = extractHtml(content);
if (!html) {
  writeFileSync(`${ROOT}/tools/local-builder/_zzt-raw.txt`, content);
  console.error(`[forge-zzt] no HTML extracted in ${secs}s — raw saved to tools/local-builder/_zzt-raw.txt (first 300: ${content.slice(0,300)})`);
  process.exit(1);
}
if (!existsSync(`${ROOT}/${SLUG}`)) mkdirSync(`${ROOT}/${SLUG}`, { recursive: true });
writeFileSync(`${ROOT}/${SLUG}/index.html`, html);
console.log(`[forge-zzt] wrote ${SLUG}/index.html — ${html.length} bytes in ${secs}s`);
console.log('[forge-zzt] next: node tools/local-builder/verify-app.mjs ' + SLUG);
