# R1 Creations — Lessons Learned (runtime bug knowledgebase)

A living record of the bug classes that pass the static build gate (eslint + ClawHound + dom-lint)
but **break at runtime on a real device or in the emulator**. The point of this file: every time the
emulator/Playwright sweep finds a new class, add it here with a *detection rule* and a *fix*, so it
never ships again.

> **Why the gate misses these:** the build gate lints each app's inline script *in isolation* and
> never executes it. It cannot see (a) errors that only occur when the `../../shared/` scripts actually
> load, (b) `getElementById` returning `null` at runtime, or (c) anything that needs the DOM/event loop.
> The emulator (`tools/r1-emulator`) loads the app exactly as the device does, so it catches all three.

How to reproduce any of these:

```bash
node tools/r1-emulator/server.mjs      # then open http://localhost:8787, pick the app, watch the console panel
# or sweep everything headless:
cd tools/r1-emulator && npm install && npx playwright install chromium && node sweep.mjs
```

---

## Class 1 — Global redeclaration collision (FATAL, whole script dies)

**Symptom:** `Uncaught SyntaxError: Identifier 'speak' has already been declared` (also `clamp`,
`truncate`, `formatTime`, `setLED`, `countdown`, `R1_W`, `LED_COLORS` …). The *entire* inline script
fails to parse, so nothing runs — the app looks dead with no obvious cause.

**Root cause:** `shared/r1-sdk-helpers.js` is a classic (non-module) script, so its top-level
`function speak(){}` / `const clamp = …` declarations leak into the **global scope**. An app that also
declares `const speak` / `const clamp` at the top level of its own classic `<script>` collides →
`GlobalDeclarationInstantiation` throws a SyntaxError.

**Why it hides:** it only fires when the shared helpers actually load. If the app is hosted somewhere
the `../../shared/` paths 404, the helper globals never exist and there's no collision — so it "works"
in a broken hosting setup and dies in a correct one. eslint lints the app file alone and never sees the
helper's globals.

**Detect:** runtime (emulator/sweep) → `/has already been declared/`. Static approximation: intersect
the app's top-level `const`/`let`/`function`/`class` names with the union of top-level names declared
across `shared/*.js`.

**Fix:** wrap the app's inline script in an IIFE so its declarations are function-scoped:
`(function () { "use strict"; … init(); })();`. This isolates the app's names without removing the
helper globals, so bare calls like `setLED(...)` still resolve. *(Applied to `r1-legend`.)*

**Prevent:** ship the app template's main script already IIFE-wrapped; never re-declare a shared-helper
name at top level.

---

## Class 2 — `getElementById('#id')` returns null (FATAL, kills `init()`)

**Symptom:** `Cannot read properties of null (reading 'classList' / 'getContext' / 'addEventListener')`,
thrown from `init()` or a screen-switch helper — so the app never starts.

**Root cause:** a `$ = (id) => document.getElementById(id)` helper called with a CSS-style `'#id'`.
`getElementById` wants a **bare** id; `getElementById('#thing')` returns `null`.

**Detect:** gated by `tools/local-builder/dom-lint.mjs` rule **GEBI-HASH** (in `verify-app.mjs` +
`build-app.mjs`). Runtime: `/Cannot read properties of null/`.

**Fix:** make `$` tolerant — `id[0] === '#' ? id.slice(1) : id` — or pass bare ids. *(44 apps fixed historically.)*

**Variant 2b — null VALUE, not a null element.** Same `Cannot read/set properties of null` signature, but
the null is a **sensor reading or computed value**, not a DOM node: e.g. `angle.toFixed(0)` where the compass
heading is `null` before the first `deviceorientation` event, or `el.textContent = …` on an element that
exists in one screen but not another. Sweep examples: `compass-r1` (`angle.toFixed(0)`, heading null at boot —
note its `Number(event.alpha)||0` is guarded but `angle` isn't), `metronome-pro-r1` (unguarded `.textContent`).
**Fix:** guard sensor values (`(angle ?? 0).toFixed()`) and element lookups before use. *(Code fixes pending
the Part 3 repo-wide null-guard pass — documented here first so the pattern is recognized everywhere.)*

---

## Class 3 — Whitespace in an id lookup returns null (FATAL)

**Symptom:** identical to Class 2 (`Cannot read properties of null (reading 'classList')`), but the id
*looks* correct.

**Root cause:** a stray space inside the lookup string, e.g. `` $(` screen-${name}`) `` →
`getElementById(' screen-start')` (leading space) → `null`. **GEBI-HASH only checks for a leading `#`,
so this variant slips through.** *(Found in `2048-r1`, line 199.)*

**Detect:** runtime (emulator/sweep). Static: flag `getElementById(`/`querySelector(` /`$(` whose first
string char is whitespace.

**Fix:** remove the stray whitespace. **TODO:** extend `dom-lint.mjs` GEBI-HASH to also reject
leading/trailing whitespace in id lookups.

---

## Class 4 — Python f-string artifact (FATAL, historical)

**Symptom:** `SyntaxError` on `$(f'screen-${name}')` — a Python f-string copied into JS by the local
14B forge via the old app template.

**Detect/Prevent:** eslint syntax gate; `tools/local-builder/fix-apps.mjs` mass-fixer. *(79 apps fixed;
template corrected.)*

---

## Class 5 — Wrong-API & lifecycle crashes (FATAL, 13 apps fixed in the full audit pass)

The full operability audit found **13 apps dead at boot** — and notably the global-collision class (Class 1)
was **NOT** widespread (only `r1-legend`). Recurring root causes, each now fixed:

- **Non-existent / misremembered API.** `window.accelerometer.getAcceleration()` (no such global — use
  `creationSensors`/`devicemotion`); `R1.blinkLED(...).catch()` (blinkLED returns a *cleanup function*, not a
  promise); `rotate` event `event.detail.direction` (detail is an **orientation number** 0–3, not an object —
  compute CW/CCW from the delta). *(fitness-situp-counter, fractal-dj, tilt-keyboard)*
- **Web Audio lifecycle.** An `OscillatorNode` can be **started once**; after `stop()` it's dead. Calling
  `osc.start()`/`osc.stop()` on a null or already-started node throws ("cannot call start more than once").
  Fix: create a **fresh** oscillator per play; guard `stop()`. *(metronome-pro-r1, music-frequency-match)*
- **Scope: handler references an undeclared or nested identifier.** Functions/vars defined *inside* a
  function (e.g. `shootArrow` inside `initGame`, `logContent` local to `renderEpisodes`) or never declared
  (`scrollIndex`), but called from a top-level event handler → `X is not defined`. Fix: declare at module
  scope / assign to a hoisted `let`. *(sport-archery-aim, tv-episode-tracker, shipping-weight-calc)*
- **Unguarded value/data lookup.** `event.accelerationIncludingGravity.x` (null on device), `tideData[key]`
  (missing key → undefined), a number where a string is expected (`(0).split('x')`), and an inverted
  condition producing a **fractional array index** (`board[row + dRow/2]` with odd `dRow` → `[0.5]`). Fix:
  guard the value; fix the type/condition. *(lunar-lander-r1, tide-time-reference, mosaic-tile-counter,
  checkers-r1, quantum-dice)*

**Prevent:** all of these pass the static gate (they need the event loop / runtime). The emulator operability
audit (`node tools/r1-emulator/audit.mjs`) is the catch-all — run it before shipping; verify a fix with
`node tools/r1-emulator/_verify.mjs <slug>...`.

---

## Class 6 — Keyboard-bound or per-frame controls (on-device-INOPERABLE, not a crash)

The R1 has **no keyboard** and the only pointer path is the touchscreen. Apps wiring primary input to
key events are dead on-device even though they pass every static gate and boot clean in a desktop browser.
Two sub-patterns, both fixed in this pass:

- **Movement/primary action bound to keyboard.** `r1-legend` bound hero movement to held arrow keys
  (`keydown`/`keyup` → `moveDir`), with **no** device input for movement at all — so the hero literally
  could not move on-device. *Compounding bug:* `moveHero()` is a **discrete one-grid-cell step**, but the
  game loop called it **every animation frame** while a key was held (~60 cells/sec) — unplayable even on
  desktop. **Fix:** movement is now **one step per input via the touchscreen** (`canvas` `pointerdown` →
  pick a 4-dir from the tap position → `moveHero` once), scroll = aim, PTT = attack, double-PTT = shop,
  `backHome` = back. Keyboard kept for desktop/emulator only (one step per press; ignore auto-repeat).
- **PTT delivered only as a legacy keyCode.** `image-creator` gated its push-to-talk on
  `e.keyCode === 26` (an old side-button-as-key mapping) plus `wheel` — no canonical SDK events, so on a
  device that dispatches `sideClick`/`longPressStart`/`longPressEnd`/`scrollUp/Down` it did nothing.
  **Fix:** factor the press/release/wheel intents into shared functions and bind the canonical SDK events
  to them (`longPressStart`=talk, `longPressEnd`=stop, `sideClick`=tap-toggle, `scroll*`=stats); keep the
  keyCode path for desktop.

**Detect:** `node tools/r1-emulator/audit.mjs` → the `keyboardOnly` list (has a `keydown` listener and
**no** `sideClick`/`scroll`/`pointer`/`touch` listener). After this pass the repo-wide keyboard-only count
is **0**. **Prevent:** the app template ships the R1 control vocabulary (scroll=navigate/aim, PTT=primary,
long-press=secondary, double-PTT=tertiary, touch=direct manipulation, tilt=accelerometer); never make a
key event the only path to an action. See `docs/R1-APP-STANDARD.md`.

---

## App-specific logic bugs (not a class — found by feature-wiring audit)

These don't throw; they're wrong behavior the sweep won't catch. Only a feature-by-feature audit finds
them. Logged so the pattern is recognizable elsewhere.

- **Modal screen without a phase guard** (`r1-legend` shop): `openShop()` switched screens but never set
  `S.phase = 'shop'`, so the game kept running underneath and the back button (gated on
  `phase === 'explore'`) threw the player to the title instead of back to the game. Fix: set the phase
  when entering a modal screen; make the game loop early-return for it.
- **Per-frame listener registration** (`r1-legend` game-over): `addEventListener('keydown', …)` inside the
  render loop added a new listener every frame. Fix: register once, or rely on the existing global handler.

---

## Tooling & process lessons (so the harness itself doesn't repeat mistakes)

From this session's Playwright passes — meta-lessons about the test rig, not the apps:

- **Test the emulator SHELL (`/`), not just `/<app>/`.** A syntax error in `emulator.html` slipped through
  because the smoke test only loaded an app page; the shell's own inline script was never parsed in-browser.
  The smoke now loads `/` too. *Lesson: test the test rig.*
- **`node --check` beats eyeballing.** A mismatched quote (`":1'`) rendered as `":1"` in the editor, but
  `node --check` pinned the exact byte and line. When a parse error is reported on a line that "looks fine,"
  extract the inline `<script>` and `node --check` it.
- **"Dead control" detection is a screen, not proof — three fixes cut the false positives.** The probe
  fires each subscribed input and asks "did anything change?". It was wrong in three ways, each now fixed in
  `operability.mjs`/`bridge.js`:
  1. **Contextual controls on a title/menu look dead** (inert until START). Fix: `advanceIntro()` clicks a
     START/PLAY/CONTINUE button (or fires one `sideClick`) before probing — e.g. `r1-legend` went dead=5 →
     `OK`.
  2. **The canvas hash only sampled the top-left 48×48 corner**, but R1 apps draw their action
     *center-screen* — so aim arrows, selected glyphs and sprites read as static. Fix: `snapshot()` now
     hashes the **whole canvas** (strided). This also makes self-animating games reliably register as
     animated.
  3. **Audio/LLM-only controls have no visual change at all** (e.g. PTT that only `speak()`s the item name).
     Fix: the bridge counts app-initiated output (`tts`/`llm`/`plugin`/`stt`/`camera`/`exit`) as a
     **reaction** (`report().react` / `_react`); a control is "live" if it changes the snapshot **or** bumps
     the reaction counter.
  - **Still honest about limits:** if an app redraws on its own (`animated`), a snapshot diff can't attribute
    a change to an input, so the probe is **skipped** rather than guessed — animated games are covered by
    Tier-3 scenarios instead. Residual false-positives remain for *visual-only, state-dependent* controls
    (e.g. a 2048 move that's invalid in the current board, or `fire('rotate')` passing no orientation delta);
    treat a "dead inputs" WARN as "couldn't confirm liveness," not "definitely broken."
- **CPU-throttle to catch device-only jank.** Desktop hides the P35's slowness; the harness throttles ×4
  (`R1_CPU_THROTTLE`) and the bridge counts main-thread long-tasks (`report().perf`) so perf problems surface
  in the emulator instead of only on-device.
- **Runtime fidelity guards.** The bridge warns on device-incompatible patterns desktop tolerates:
  `preventDefault` on touch (WebView crash ~3s later), `WebSocket` (prohibited), `http`/localhost/bare-IP
  `fetch` (blocked on-device). See `docs/R1-EMULATOR-FIDELITY.md`.

The automated pipeline keeps this file fresh: `node tools/r1-emulator/audit.mjs` rewrites the **Sweep results**
block below and flags any UNDOCUMENTED error signature for promotion to a numbered Class above.

---

## Sweep results

_Populated by `tools/r1-emulator/sweep.mjs` — see `sweep-report.md` for the full per-app list._

<!-- SWEEP_RESULTS -->

### Latest audit — all apps

670 apps · **149 OK · 521 WARN · 0 BLANK · 0 FATAL**. Per-app detail: `tools/r1-emulator/operability-report.md`.

- error classes: none
- low-contrast apps: 0 · fidelity-warning apps: 0 · keyboard-only (on-device-inoperable): 0
