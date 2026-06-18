# R1 Emulator — Fidelity & Component Map

Answers two questions: **(1) does the emulator match the real R1 spec closely enough that "passes in the
emulator" ≈ "works on device"?** and **(2) how do we make full use of every component of the device?**

The emulator mocks the decompiled-APK bridge contract (`docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md`,
`RABBITOS-2.1-INTERNALS.md`, `r1-platform/COMMUNITY-TIPS.md`). Where it can't reproduce device behavior,
it says so — and where an app does something that passes on desktop but **breaks on device**, the bridge
now emits a **FIDELITY warning** in the console panel.

---

## Component & sensor matrix

Fidelity: ✅ exact spec · ⚠️ approximate (logic OK, real signal differs) · ❌ can't emulate (needs device).

| Component | R1 API (verified) | Emulator mock | Fidelity | How to use it in an app |
|---|---|---|---|---|
| Screen | 240×282 px WebView, `viewport-fit=cover` | iframe fixed 240×282 | ✅ | layout in `100vw/100vh`; never hardcode 240px |
| Scroll wheel | `scrollUp` / `scrollDown` window events (per detent) | mouse-wheel over device + buttons → `emu.fire` | ✅ | `R1.onScroll({onUp,onDown})` — navigate / aim / adjust |
| PTT button | `sideClick`; `longPressStart`/`longPressEnd` (~600ms); double = 2×`sideClick` ~50ms | PTT rail + buttons; `emu.doublePTT()` (50ms) | ✅ | `R1.onPTT`, `R1.onDoublePTT` — primary / menu / tertiary |
| Touch | `pointerdown/move/up/cancel`; **never `preventDefault`** | native mouse → iframe pointer events; `emu.touch/swipe`; drag = swipe | ✅ | use `pointerdown/up`; tap/swipe for direct manipulation |
| Touch inject | `TouchEventHandler.postMessage({type,x,y})` tap/down/up/move/cancel @0–240/0–282 | implemented → synthesizes pointer events | ✅ | automation / scripted input |
| Accelerometer | `creationSensors.accelerometer.start(cb)` → `rawX/Y/Z` (m/s²), `tiltX/Y/Z` (−1..1); + `devicemotion` | tilt X/Y sliders + `shake`; both field sets fed; gravity rotates with orientation | ⚠️ | `R1.onShake`, `R1.onTilt` — shake/tilt gestures |
| Gyro / compass | `DeviceOrientationEvent` (alpha/beta/gamma) | compass slider → `emu.orient(alpha,beta,gamma)` | ⚠️ | `addEventListener('deviceorientation')` — heading/level |
| Rotate | `rotate` window event, `e.detail` = orientation | whole-device rotate-L/R, 4 orientations, fires `rotate` + rotates gravity | ✅ event ⚠️ behavior | `R1.onRotate(o=>…)` — re-orient UI |
| Camera → VLM | `window.creation.captureImage()` → blob → `sendMessage({type:'llm',image})` | `captureImage` returns a chosen file / placeholder | ⚠️ capture, ❌ real VLM | capture → base64 → `sendMessage` for vision |
| Mic / STT | `CreationVoiceHandler.postMessage('start'/'stop')` → `onPluginMessage` `data.type==='sttEnded'`, `data.transcript` | STT transcript box → `emu.fireSTT` | ⚠️ Wizard-of-Oz, ❌ real accuracy | hold PTT → start, release → stop → read transcript |
| Speaker / TTS | `creation.speak()` or `PluginMessageHandler` `wantsR1Response:true` | logged in panel | ✅ wiring, ❌ audio | `R1.speak(text)` |
| LLM | `PluginMessageHandler.postMessage({message,…})` → `onPluginMessage` (`data.data` JSON, then `data.message`) | auto-echo / manual / (local model — planned) | ⚠️ wiring, ❌ real answers | `R1.sendToLLM(text)` |
| LED | border color on `html`/`body` (5px) | LED dot reflects border color | ✅ | `R1.setLED('green')` / `blinkLED` |
| Storage | `creationStorage.plain/.secure`, **base64 required**, per-pluginId | localStorage, per-app namespaced, base64 passthrough | ✅ | `R1.storageGet/Set` (auto-base64) |
| Exit | `closeWebView.postMessage("")` | logs "Creation exited" | ✅ | `R1.exitCreation()` |
| backHome | `backHome` window event (save-before-teardown) | button → `emu.fire` | ✅ | `R1.onBackHome(saveState)` |
| GPS | chip present, **not in SDK** | not mocked | ❌ n/a | don't depend on `navigator.geolocation` |
| WebSocket | **prohibited** | shimmed → FIDELITY warn | guard | use fetch/XHR instead |
| Network | HTTPS named domains only (no http/localhost/bare-IP/odd-port) | allowed, but FIDELITY-warns on bad URLs | guard | fetch HTTPS named hosts only |
| getUserMedia mic/cam | works on device (community) | **not mocked** | ❌ | prefer the SDK camera/STT bridges |

---

## Active fidelity guards (emulator catches "works here, breaks there")

The bridge warns in the console panel the first time an app:
- calls **`preventDefault()` on a touch/pointer event** → crashes the real WebView ~3s later;
- opens a **WebSocket** → prohibited on device;
- **fetches `http://` / `localhost` / a bare IP** → blocked by device network rules.

Planned guards: base64-less `creationStorage` writes; `width=240px` hardcoding; `touchstart/end`
listeners (should be `pointer*`).

---

## Trust boundary

**Passing the emulator DOES verify:** boots with no script-killing error (collisions, getElementById,
syntax); fits 240×282; control wiring (scroll/PTT/touch/rotate/accelerometer reach handlers); screen
flow; storage round-trips; LED reachability; **text contrast (WCAG)**; canvas/game logic; that the app
doesn't trip a fidelity guard.

**Still REQUIRES a device smoke-test:** real LLM/VLM answer quality; real STT accuracy; real camera
capture; QR scannability; true accelerometer/gyro signal; `getUserMedia`; exact on-device WebView quirks
not yet modeled. Gate-clean + emulator-clean ≠ device-perfect — see `docs/EMULATOR-LESSONS-LEARNED.md`.

---

## Making full use of every component

A "fully capable" R1 app treats the device as *an AI box with sensors*. Reach for:
- **AI:** `sendToLLM` (text), camera→`sendMessage({image})` (vision), STT (voice in), TTS (voice out).
- **Sensors:** accelerometer (shake/tilt games, level), gyro/compass (heading), rotate (re-orient).
- **Controls:** scroll (navigate/aim), PTT tap/long/double (actions), touch tap/swipe (direct manipulation).
- **Feedback:** LED status, TTS, canvas.
- **Persistence:** `creationStorage` so state survives.

Helpers for all of the above live in `shared/r1-sdk-helpers.js`; the verified capability envelope is in
`docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md` and the project capability memory.
