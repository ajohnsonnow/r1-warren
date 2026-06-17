R1 APP BUILD — BEST PRACTICES & LEARNED CORRECTIONS
(Study these before writing code. Every wrong→right pair below is a real bug that broke a past app. Never repeat them.)

== WRONG → RIGHT (the exact mistakes that have broken builds) ==

1) Template strings use BACKTICKS — never a Python f-string.
   WRONG:  el = $(f'screen-${name}');
   RIGHT:  el = $(`screen-${name}`);
   (A letter before a quote, like f'...', is a syntax error that kills the entire script.)

2) A variable you reassign must be `let`, never `const`.
   WRONG:  const value = a * b;  if (value > 1000) value /= 1000;
   RIGHT:  let value = a * b;    if (value > 1000) value /= 1000;
   (Reassigning a const throws "Assignment to constant variable" and the app dies.)

3) No top-level `await` — your <script> is a CLASSIC script, not a module.
   WRONG:  await loadState();  render();
   RIGHT:  async function init() { await loadState(); render(); }  init();
   (Put every await INSIDE an async function. Call init() normally; do not await it at top level.)

4) Pure JavaScript keywords — never Python.
   WRONG:  if (x is None): / running = True / for k in items:
   RIGHT:  if (x === null) {} / let running = true / for (const k of items) {}
   (No True/False/None, no is/and/or/not, no elif, no def, no print(), no len().)

5) Straight ASCII quotes only — never curly/smart quotes.
   WRONG:  const msg = ‘it’s ready’;
   RIGHT:  const msg = "it's ready";
   (Curly quotes ‘ ’ “ ” cause "Unexpected token" parse errors.)

6) Never repeat a key in an object literal.
   WRONG:  const o = { gain: a, gain: b };
   RIGHT:  const o = { gain: a, gainB: b };

7) An `else if` must test a NEW condition; never duplicate an earlier one.
   WRONG:  if (s === "run") {} else if (s === "run") {}
   RIGHT:  if (s === "run") {} else if (s === "idle") {}

8) A function declaration you reassign must be a `let` variable.
   WRONG:  function next() {}  ...  next = () => {};
   RIGHT:  let next = () => {}; ...  next = () => {};

9) If you build a `systemPrompt`, you MUST pass it to the LLM call. Building it and not sending it is a silent bug:
   the model never receives its persona/instructions, so the app "works" but ignores everything you told it.
   WRONG:  const systemPrompt = `You are a sommelier...`;
           await window.creation.sendMessage({ message: userPrompt, wantsR1Response: false });
   RIGHT:  const systemPrompt = `You are a sommelier...`;
           await window.creation.sendMessage({ message: userPrompt, systemPrompt, wantsR1Response: false });
   (The bridge honours a `systemPrompt` field; shared/r1-sdk-helpers.js:191-198 forwards it. The June-2026 audit found
    ~60 apps that built a systemPrompt and never sent it. If you use the helper: sendToLLM(userPrompt, { systemPrompt }).)

== R1 SDK ESSENTIALS ==
- Persist state with `await R1.storageGet(key)` / `await R1.storageSet(key, val)` INSIDE async functions. Never localStorage.
- Hardware events: window.addEventListener('sideClick' | 'scrollUp' | 'scrollDown' | 'longPressStart' | 'longPressEnd', handler). If a handler awaits, mark it `async`.
- speak(text) for audio. Keep all UI inside 240x282, dark theme. Bundle every table/dataset locally.
- Right after "use strict"; set window.R1StatsConfig = { appName: '<Title>', appIcon: '<emoji>' }. Do not build your own tip-jar or stats UI.

== FINAL SELF-CHECK (do this before you output) ==
Re-read your <script> top to bottom. Confirm: valid JavaScript; balanced () {} [] and backticks; no f-strings; no top-level await; no Python; no smart quotes; no duplicate keys. If anything is off, fix it before finishing.
