# Rabbit R1 — Hardware Spec & Dev Budget

Consolidated physical-hardware reference for the dev process. Sources are the repo's own docs
(`RABBITOS-2.2-INTERNALS.md`, `r1-platform/PLATFORM.md`, `rabbit-r1-official-reference.md`,
`WHAT-RABBIT-CAN-DO.md`, `SPRINT-PLAN.md`). The point: **factor the hardware budget into every app.**

**RabbitOS 2.2 addition**: Docked Mode — a charging dock accessory allows the R1 to keep its screen on
while charging (`settings_page_stay_on_while_docked`). No Creation SDK hook; this is an OS display policy.
Virtual display permissions added in 2.2 (`ADD_ALWAYS_UNLOCKED_DISPLAY`, `ADD_TRUSTED_DISPLAY`) support
connected external display in docked mode.

## Spec sheet (documented, with sources)

| Area | Spec | Source |
|---|---|---|
| SoC | MediaTek MT6765 (Helio P35), 8× ARM Cortex-A53, ARM64 | RABBITOS-2.2-INTERNALS.md:33-34 |
| RAM | 4 GB LPDDR4 | RABBITOS-2.2-INTERNALS.md:35 |
| Storage | 128 GB eMMC | RABBITOS-2.2-INTERNALS.md:36 |
| Display | 2.88″ IPS, **640×480 native, portrait-only** | RABBITOS-2.2-INTERNALS.md:37 |
| **Creation viewport** | **240×282 px** (usable WebView area, inset from native) | PLATFORM.md:16 |
| Camera | 8MP (3264×2448), motorized 360° "Rabbit Eye" | RABBITOS-2.2-INTERNALS.md:39 |
| Mic | **Hardware-gated — only live while PTT is held** | RABBITOS-2.2-INTERNALS.md:40 |
| Speaker | Mono | RABBITOS-2.2-INTERNALS.md:41 |
| Sensors | accelerometer (3-axis, 10–100 Hz), gyroscope, magnetometer/compass; GPS chip present but **not in SDK** | RABBITOS-2.2-INTERNALS.md:44-47 |
| Inputs | analog scroll wheel (Teenage Engineering), side PTT button, touchscreen | RABBITOS-2.2-INTERNALS.md:42-43 |
| Connectivity | Wi-Fi b/g/n/ac, Bluetooth (no SDK), SIM/cellular, USB-C | RABBITOS-2.2-INTERNALS.md:48-51 |
| Battery | ~1000 mAh (depletes fast under AI use) | RABBITOS-2.2-INTERNALS.md:52 |
| OS | Android 13 AOSP, kernel 4.19, Flutter kiosk launcher | RABBITOS-2.2-INTERNALS.md:61-66 |
| LED | 5px root border, full RGB (CSS-driven) | SPRINT-PLAN.md:21 |

## What this means for building apps (the budget)

- **Modest CPU (P35, 8×A53).** This is a budget 2018-class SoC, ~4–6× slower than a modern phone core.
  Keep apps light: avoid heavy `requestAnimationFrame` loops, large DOM, expensive layout, big JSON.
  Target 60fps for simple canvas; expect jank if a frame does real work. **The emulator CPU-throttles
  headless runs ×4 to surface this** (`R1_CPU_THROTTLE`), and the bridge counts main-thread long-tasks
  (`report().perf`).
- **240×282, portrait-only.** Design for the narrow portrait box; never hardcode 240px (use `100vw/vh`).
  Rotating the device fires the `rotate` event but the OS does **not** reflow to landscape — apps stay
  portrait and re-orient their own content if they choose.
- **~1000 mAh.** Battery-conscious: avoid tight polling/infinite audio/always-on sensors; flush state on
  `backHome` and exit.
- **Mic gated by PTT.** STT only captures while the PTT button is held — wire voice start to
  `longPressStart`, stop to `longPressEnd`.
- **8MP rotating camera.** Great for vision apps (`captureImage` → `sendMessage({image})`).
- **4GB RAM** is comfortable, but the WebView shares it with RabbitOS — don't leak.

## How the emulator models the hardware

- 240×282 portrait viewport (native 640×480 noted) · sensor bridges (accelerometer/gyro/compass) ·
  whole-device rotate firing the `rotate` event · **CPU throttle ×4 (P35-class)** in the headless harness ·
  **long-task perf probe** · active fidelity guards (preventDefault-crash / WebSocket / non-HTTPS fetch).
  Full mapping: `docs/R1-EMULATOR-FIDELITY.md`. Capability usage + frontier: `R1-CAPABILITY-CATALOG.md`.

## Gaps (not documented in repo, not dev-critical)

Case dimensions/weight, battery chemistry/charging profile, exact sensor ranges (±g, dps, µT), camera
lens/aperture/fps, IP rating, RAM/eMMC speed grades. None block app development; add if a use-case needs them.
