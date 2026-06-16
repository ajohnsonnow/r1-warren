# Rabbit R1 — Official Developer Reference

> Consolidated reference for Rabbit's official open-source presence and the R1 Creations SDK API surface. Compiled June 2026. Community/third-party projects are listed separately and clearly marked.

---

> ⚠️ **Read this before trusting the API surface below.** This doc is a *provenance anchor* — it captures what Rabbit officially publishes (the `rabbit-hmi-oss` repos and the SDK's "Soon"/early-drop status). It paraphrases the DeepWiki auto-doc, so a few framings here are naive or incomplete. The corrections below override it:
>
> - **Display "240×282 px (immutable)" is misleading.** Hardware is 640×480; the WebView is inset by OS chrome. Do **not** hardcode `width:240px; height:282px` — use `width=device-width, initial-scale=1, viewport-fit=cover`.
> - **"Base64-encoded JSON" storage is a hard requirement, not a descriptor.** Raw strings corrupt `creationStorage`. Always `btoa(JSON.stringify(...))` / `JSON.parse(atob(...))`.
> - **The bridge list here is incomplete.** It omits three bridges we have full schemas for: `TouchEventHandler` (touch injection), `closeWebView` (exit), and `CreationVoiceHandler` (undocumented-but-universal STT).
> - **Critical bug absent from official docs:** never call `e.preventDefault()` on touch events — it crashes the WebView ~3s after open. Use `pointerdown`/`pointerup`.
> - **SoC:** the MT6765 is physically a **Helio P35** (marketed as G85), specifically MT6765V/WA.

---

## Official organization: `rabbit-hmi-oss`

Rabbit's official open-source GitHub org. The core RabbitOS app and LAM backend remain proprietary — the public repos cover firmware, kernel source, and the Creations SDK only.

**Org root:** https://github.com/rabbit-hmi-oss

| Repo | Purpose | Link |
|---|---|---|
| `creations-sdk` | R1 Creations docs/demos for devs (MIT) | https://github.com/rabbit-hmi-oss/creations-sdk |
| `firmware` | RabbitOS firmware releases | https://github.com/rabbit-hmi-oss/firmware |
| `android_kernel_rabbit_mt6765` | R1 kernel source | https://github.com/rabbit-hmi-oss/android_kernel_rabbit_mt6765 |
| `android_kernel_modules_rabbit_mt6765` | Kernel modules | https://github.com/rabbit-hmi-oss/android_kernel_modules_rabbit_mt6765 |
| `community-wiki` | Community docs (flashing, troubleshooting) | https://github.com/rabbit-hmi-oss/community-wiki |

Official Creations landing page: http://rabbit.tech/creations

**Status note:** `creations-sdk` is an early drop — README reads "Soon," 2 commits, MIT-licensed. Treat it as a starting point, not a mature SDK. Hardware platform is MediaTek MT6765; RabbitOS is a "bespoke AOSP" based on Android 13.

---

## `creations-sdk` contents

**Repo:** https://github.com/rabbit-hmi-oss/creations-sdk
**Languages:** JavaScript ~59% / HTML ~20% / CSS ~20% (web-based Creations)

Two folders:

- **`plugin-demo/`** — demonstrates the features available to R1 Creations. The substantive reference.
  https://github.com/rabbit-hmi-oss/creations-sdk/tree/main/plugin-demo
  Raw README: https://github.com/rabbit-hmi-oss/creations-sdk/blob/main/plugin-demo/README.md
- **`qr/`** — a simple self-hostable site to generate scannable codes.
  https://github.com/rabbit-hmi-oss/creations-sdk/tree/main/qr

**Auto-generated docs (DeepWiki):** https://deepwiki.com/rabbit-hmi-oss/creations-sdk
*(Generated from the README — method names reliable, surrounding prose paraphrases loosely. For hardcoding, trust the raw source files.)*

---

## R1 Creations SDK — API surface

All external communication goes through injected SDK JavaScript channels. No direct WebSocket usage.

### Communication primitives

| Type | SDK component | Usage |
|---|---|---|
| LLM requests | `PluginMessageHandler.postMessage()` | JSON-stringified payloads |
| Response handling | `window.onPluginMessage` | Dual format: `data.data` / `data.message` |
| Persistent storage | `window.creationStorage.plain` | Base64-encoded JSON |
| Sensor data | `window.creationSensors` | Real-time accelerometer streaming |

### Hardware events (native window events)

| Component | Event | Pattern |
|---|---|---|
| Scroll wheel up | `scrollUp` | `window.addEventListener('scrollUp', handleScrollUp)` |
| Scroll wheel down | `scrollDown` | `window.addEventListener('scrollDown', handleScrollDown)` |
| PTT button | `sideClick` | `window.addEventListener('sideClick', handleClick)` |
| PTT long press | `longPressStart` / `longPressEnd` | Long-press detection |
| Accelerometer | continuous stream | `creationSensors.accelerometer.start()` (configurable frequency) |

### Text-to-speech (`speak.js`)

Two modes controlled by the `wantsR1Response` parameter:
- **Voiced output** — round-trips through the device speaker
- **Silent processing** — processes without audio output

### LLM interaction patterns demonstrated

- **Structured JSON** ("Cat Facts") — requests + parses arrays
- **Dynamic theming** ("Paint Color") — extracts hex color codes
- **Unstructured text** ("Dinos") — simple text response handling

### Display constraints

- Fixed **240 x 282 px** (immutable)
- Minimum touch target **44 x 44 px**
- Dynamic **5px border** for visual feedback
- CSS Grid / Flexbox layout

### DeepWiki section links

- API reference: https://deepwiki.com/rabbit-hmi-oss/creations-sdk/3.6-r1-creations-sdk-api-reference
- Hardware integration: https://deepwiki.com/rabbit-hmi-oss/creations-sdk/3.3-hardware-integration
- LLM and data: https://deepwiki.com/rabbit-hmi-oss/creations-sdk/3.4-llm-and-data-integration
- Speech/TTS: https://deepwiki.com/rabbit-hmi-oss/creations-sdk/3.5-speech-and-tts-functionality

---

## Community / third-party projects

> Not affiliated with Rabbit. Using these may void warranty or violate Rabbit's ToS. Verify current status before relying on any of them.

| Project | What it is | Link |
|---|---|---|
| `sayhiben/awesome-rabbit-r1` | Curated list of R1 hacking resources/projects | https://github.com/sayhiben/awesome-rabbit-r1 |
| `RabbitHoleEscapeR1/r1_escape` | Jailbreak to run Android 13 on the device | https://github.com/RabbitHoleEscapeR1/r1_escape |
| `RabbitHoleEscapeR1/device_rabbit_r1` | GSI tree for the R1 | https://github.com/RabbitHoleEscapeR1/device_rabbit_r1 |
| `Pinball3D/Rabbit-R1` | Reverse-engineering the launcher for other Android devices | https://github.com/Pinball3D/Rabbit-R1 |
| `FantasyFish/AI-Rabbit-R1` | Open-source LM-computer OS (01 Project) for AI devices | https://github.com/FantasyFish/AI-Rabbit-R1 |
| GitHub topic | All repos tagged `rabbit-r1` | https://github.com/topics/rabbit-r1 |
| Unofficial API docs (gist) | Cloud auth/endpoint details, JA3 fingerprint notes | https://gist.github.com/DavidBuchanan314/aafce6ba7fc49b19206bd2ad357e47fa |

**Note on the unofficial API:** the R1 offloads nearly all work to the cloud; the device is largely a thin client. Rabbit's servers verify client authenticity via JA3 TLS fingerprint (AWS WAF) — mismatches return HTTP 403. This is documented in the community gist above, not by Rabbit.

---

*Sources: github.com/rabbit-hmi-oss and its repos; deepwiki.com/rabbit-hmi-oss/creations-sdk; community repositories as linked. Compiled June 2026 — verify links/status as the SDK is actively evolving.*
