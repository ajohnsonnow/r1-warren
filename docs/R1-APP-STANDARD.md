# R1 App Quality Standard

The bar every Creation in this repo must clear. It encodes what the full-repo audit and the emulator
sweeps taught us (see [`EMULATOR-LESSONS-LEARNED.md`](EMULATOR-LESSONS-LEARNED.md)) into one checklist a
human or an agent can verify. The [`app-template/`](../app-template/index.html) already embodies it; the
[`NEW_APP_CHECKLIST.md`](../NEW_APP_CHECKLIST.md) is the per-app workflow.

> **One sentence:** an R1 app boots clean, is operable with *no keyboard*, is readable at arm's length on a
> 2.88″ screen, persists its state, exits gracefully, and earns its place on an *AI box* — without
> over-engineering a thing that should stay simple.

---

## The 8 requirements

### 1. Boots clean (no global collisions)
The shared scripts (`shared/r1-sdk-helpers.js` …) leak top-level globals (`speak`, `clamp`, `led`,
`setLED`, `formatTime`, `R1`, …). An app that re-declares one with `const`/`let`/`class` at top level
throws `Identifier 'x' has already been declared` and the **whole script dies**.
**Rule:** wrap the app's main inline script in an IIFE — `(function () { "use strict"; … init(); })();`.
Bare calls like `setLED(...)` still resolve to the globals; your own names are now function-scoped.
*(See Lessons Class 1.)*

### 2. On-device-operable (the R1 has no keyboard)
The only inputs are: **scroll wheel, side button (PTT), the touchscreen, the accelerometer/gyro, and the
mic.** There is **no keyboard.** An app whose primary action is bound to `keydown`/`keyCode` is dead on
the device even though it works in a desktop browser. Use the **control vocabulary** below. Keyboard
handlers are allowed *only* as a desktop/emulator convenience, never as the only path. *(See Lessons
Class 6.)*

| Intent | R1 input | Event |
|---|---|---|
| Navigate / aim / adjust | scroll wheel | `scrollUp` / `scrollDown` |
| **Primary** action | PTT tap | `sideClick` |
| Secondary / menu | PTT hold | `longPressStart` / `longPressEnd` |
| Tertiary (undo, mode) | double-PTT | `R1.onDoublePTT(onDouble, onSingle)` |
| Direct manipulation | touch | `pointerdown`/`move`/`up` — **never `preventDefault`** |
| Tilt / heading | accelerometer / gyro | `R1.onTilt` / `devicemotion` / `deviceorientation` |
| Re-orient UI | rotate | `R1.onRotate` (detail = 0–3) |
| Back / exit | back gesture | `R1.onBackHome` → `R1.exitCreation()` |

**Touch rule (hard constraint):** the WebView **crashes ~3 s after `preventDefault()` on a touch/pointer
event.** Read coordinates and act; never call `preventDefault`/`return false` on `touch*`/`pointer*`.

### 3. Readable (WCAG AA on a tiny screen)
Body text ≥ **4.5:1** contrast against its actual background; large/bold text ≥ **3:1**. Min font ~9px and
only for hints; primary text ≥ 12px. The emulator's contrast probe (`report().contrast`) and
`tools/r1-emulator/fix-contrast.mjs` enforce this. Don't ship dim grey-on-near-black (the single biggest
readability defect found across the repo). Reuse the template's vetted palette.

### 4. Persists state
Save what the user would hate to lose to `R1.storageGet/Set` (plain) — values are JSON, the helper
Base64-encodes per SDK spec. Use `R1.secureGet/Set` (hardware-encrypted) for **tokens, PINs, keys**.
Load on boot, save on change. Never block boot on storage (guard with `try/catch`, default sensibly).

### 5. Exits gracefully
Provide a "done → home": `R1.onBackHome(() => R1.exitCreation())`, or an explicit exit action when the
task is complete. Don't trap the user in a Creation.

### 6. Fits 240×282, portrait
The logical viewport is **240 × 282 px, portrait-only**. Layout must not overflow or assume landscape.
If the app uses `rotate`, swap to the 282 × 240 logical box at 90°/270°. Test at the real viewport in the
emulator, throttled (the harness CPU-throttles ×4 to model the MediaTek P35).

### 7. Gives feedback (LED + voice)
Use the LED for state (`R1.setLED('blue')`, `R1.blinkLED(...)`) and `R1.speak(text)` / `wantsR1Response`
for eyes-free confirmation. The screen is small and often glanced at — sound and light carry load.

### 8. Earns the AI box (when it adds value)
The R1 is an AI device. Where it *helps*, reach for: **LLM** (`R1.sendToLLM`), **camera→VLM**
(`creation.sendMessage` with an image), **STT** (`CreationVoiceHandler` → `sttEnded`), **TTS**, the
**journal** (`wantsJournalEntry: true`), or the **self-hosted backend** (`R1BackendClient`) for heavy
generation. **Do not** bolt AI onto a thing that should stay a deterministic calculator (see
*Category-aware enrichment*).

---

## Category-aware enrichment ("enriched & capable", not over-engineered)

Match ambition to the app's job. Over-engineering a unit converter is as much a defect as a shallow game.

| Category | "Fully enriched" means | Leave it alone when |
|---|---|---|
| **Games** | On-device-playable controls, LED/audio feedback, persisted high score, clean exit | — |
| **Calculators / converters** | Instant, correct, readable; scroll to adjust; persist last input | don't add an LLM to add two numbers |
| **Vision tools** | camera→VLM with a tight prompt; speak the result; LED while thinking | — |
| **Reference** | fast lookup, scroll nav, offline-friendly; AI only for fuzzy queries | a static table needs no model |
| **Trackers / journals** | persist state, write to the **journal**, summarize with the LLM on demand | — |
| **Gags / toys** | delightful, instant, LED+sound; one idea done well | keep it a one-liner |

---

## How to verify (before "done")

```bash
# Boots clean + operable + readable, per app or whole repo:
node tools/r1-emulator/audit.mjs <slug-substring>     # operability scorecard + KB refresh
node tools/r1-emulator/_verify.mjs <slug> …           # quick FATAL check
node tools/r1-emulator/server.mjs                      # open http://localhost:8787, drive it by hand
```

A passing app shows **OK** (or WARN only for known-acceptable reasons), **0 FATAL**, **0 contrast fails**,
**0 fidelity warnings**, and is **not** on the `keyboardOnly` list. The repo-wide invariant we hold:
**0 FATAL, 0 keyboard-only.**

---

## Capability frontier (build these to "use every single thing")

The catalog ([`R1-CAPABILITY-CATALOG.md`](KNOWLEDGEBASE/R1-CAPABILITY-CATALOG.md)) tracks coverage. The
canonical reference that exercises the under-used capabilities — **double-PTT, secure storage, clean exit,
journal, rotate, compass** — is [`capability-demo/`](../capability-demo/index.html). Copy its wiring when
you build orientation-aware tools, anything holding a secret, or habit/log apps.
