# Rabbit R1 — Master Capability Catalog

The definitive "**everything the orange box can do**" index: every SDK + hardware capability, its API,
whether it's verified, whether the **emulator models it**, **how many of the 983 apps actually use it**,
and the one-line pattern to use it. Coverage measured by repo grep (2026-06-24, RabbitOS 2.2 baseline).

**RabbitOS 2.2 note** (2026-06-24): JS bridge API confirmed unchanged. New OS features — Claude Code on R1,
Terminal Mode, Docked Mode, Agents Manager, Image Gen 2 — are OS-level and expose no new Creation SDK hooks.

Cross-refs: bridge contract `docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md` · hardware `R1-HARDWARE.md` ·
emulator fidelity `docs/R1-EMULATOR-FIDELITY.md` · helpers `shared/r1-sdk-helpers.js`.

## Capability matrix

| Capability | API (helper) | Verified | Emulator | Coverage /669 | Pattern |
|---|---|---|---|---|---|
| Scroll wheel | `scrollUp`/`scrollDown` (`R1.onScroll`) | ✅ | ✅ | **525** | navigate / aim / adjust value |
| PTT tap | `sideClick` (`R1.onPTT`) | ✅ | ✅ | **658** | primary action |
| Long-press | `longPressStart/End` (`R1.onPTT onLong`) | ✅ | ✅ | **540** | secondary / menu / hold-to-talk |
| Double-PTT | 2×`sideClick` ~50ms (`R1.onDoublePTT`) | ✅ | ✅ `doublePTT()` | **0** ← untapped | tertiary action |
| Touch / swipe | `pointerdown/up/move` (never preventDefault) | ✅ | ✅ tap/swipe | **72** | direct manipulation |
| Accelerometer | `creationSensors.accelerometer` (`R1.onShake/onTilt`) | ✅ | ✅ tilt/shake | **27** | shake/tilt games, level |
| Gyro / compass | `DeviceOrientationEvent` | ✅ | ✅ `orient()` | **4** ← untapped | heading, leveling |
| Rotate | `rotate` event (`R1.onRotate`) | ⚠️ APK | ✅ whole-device | **1** ← untapped | re-orient UI |
| backHome | `backHome` event (`R1.onBackHome`) | ⚠️ APK | ✅ | **28** | flush state on teardown |
| LLM (text) | `creation.sendMessage` / `PluginMessageHandler` (`R1.sendToLLM`) | ✅ | ⚠️ echo / local-model | **205** | AI reasoning/answers |
| Camera → VLM | `captureImage()` → `sendMessage({image})` | ✅ | ⚠️ capture, ❌ real VLM | **42** | vision: read/identify |
| STT (voice) | `CreationVoiceHandler` → `onPluginMessage` sttEnded | ✅ | ⚠️ Wizard-of-Oz | **318** | voice input |
| TTS / speak | `creation.speak` / `wantsR1Response` (`R1.speak`) | ✅ | ✅ logged | **663** | voice output |
| LED | root border color (`R1.setLED/blinkLED`) | ✅ | ✅ dot | **281** | status feedback |
| Plain storage | `creationStorage.plain` (`R1.storageGet/Set`) | ✅ | ✅ | **555** | persist state |
| Secure storage | `creationStorage.secure` (`R1.secureGet/Set`) | ✅ | ✅ | **0** ← untapped | tokens / secrets (hw-encrypted) |
| Clean exit | `closeWebView` (`R1.exitCreation`) | ✅ | ✅ | **0** ← untapped | return to home |
| Fetch / network | `fetch` HTTPS named domains only | ✅ | ✅ + guard | **16** | live data |
| Self-hosted backend | `R1BackendClient` | ✅ | ✅ | **2** ← untapped | heavy AI / private compute |
| Journal | `wantsJournalEntry:true` | ✅ | ⚠️ logged | **0** ← untapped | log to Rabbithole memory |

(❌ not exposed by SDK: GPS, Bluetooth, WebSocket, raw mic outside PTT.)

## The untapped frontier (build opportunities)

We use the **controls** heavily but barely touch several real capabilities — each is a new-app vector.
**[`capability-demo/`](../../capability-demo/index.html) ("Bearing Book") is now the canonical reference
exemplar** that exercises the five biggest gaps at once — copy its wiring:

- **Secure storage (1 — capability-demo).** Hardware-encrypted storage for tokens/PINs/keys/bearings —
  `R1.secureGet/Set`. Still an easy win for backend-connected and personal apps.
- **Clean exit (1 — capability-demo).** `R1.onBackHome(() => R1.exitCreation())` — every app should add a
  graceful "done → home". Wire it into the template default.
- **Double-PTT (1 — capability-demo).** Quick tertiary actions (undo, toggle, set). Note: `onDoublePTT`
  was defined in the helper but **missing from its exports** until this pass — `R1.onDoublePTT` now works.
- **Journal (1 — capability-demo).** `creation.sendMessage({ message, wantsJournalEntry: true })` writes to
  Rabbithole memory — habit/log/mood apps should persist there.
- **Rotate (2) & compass/gyro (5).** Orientation-aware apps (levels, AR-lite, compass tools) are wide open;
  capability-demo shows rotate-to-flip + a live compass heading.
- **Self-hosted backend (2).** Heavy AI (image/video/music gen, RAG) via `R1BackendClient` is barely used.
- **Camera→VLM (42) & fetch (16)** have lots of headroom for vision tools and live-data apps.

## Mastery checklist — "use every single thing"

To prove full utilization, the repo should have at least one exemplar app per capability:
controls (scroll/PTT/long/double/touch) · sensors (accel/gyro/compass/rotate) · AI (LLM/camera-VLM/STT/TTS)
· feedback (LED) · persistence (plain/secure storage) · lifecycle (backHome/exit) · network (fetch/backend)
· journal. The previously-missing exemplars (double-PTT, secure storage, exit, journal, rotate, compass)
are now seeded by [`capability-demo/`](../../capability-demo/index.html); extend with category-specific
references (a level using accel, a VLM vision tool, a backend-gen app) to fully close the matrix.
