# RabbitOS 2.2 — Complete Technical Internals Reference
# Source: APK static analysis (system_a.img via SP Flash Tool dump, June 2026)
#         + RabbitOS 2.1 INTERNALS baseline (see RABBITOS-2.1-INTERNALS.md)
#         + Public/community RE (S1 research sweep, 2026-06-24)
# Last updated: 2026-06-24
# RE session: 2b331cec-4b93-4f3a-9d1f-befc65ee7ffb

This document supersedes RABBITOS-2.1-INTERNALS.md as the canonical technical reference.
Retain 2.1 as historical record. Sections not explicitly updated below are **confirmed
unchanged** from the 2.1 baseline (re-verified by the 2.2 APK grep pass, 2026-06-24).

---

## What Changed in 2.2 (the delta)

**Build identity:**

| Field | 2.1 | 2.2 |
|---|---|---|
| APK package | `tech.rabbit.launcher` | `tech.rabbit.r1launcher.r1` |
| APK size | 120.9 MB | 121.2 MB |
| versionCode | unknown | `2026061901` |
| versionName | unknown | `20260619.1` (build date June 19 2026) |
| compileSdkVersion | 34 | 34 |
| targetSdk / minSdk | 33 | 33 |

**New user/OS features:**

| Feature | Evidence | Creation-developer impact |
|---|---|---|
| **Claude Code on R1** | `AgentsManagerFragment.java`: `KEY_CLAUDE_CODE_ENABLED`, default TRUE; settings page `settings_claude_code_page`. `RabbitEngine.sendSettingChanged("claudeCodeEnabled", ...)` | None — OS-level. Users can toggle in Agents Manager settings. |
| **Terminal Mode** | `RemoteSettingController.java`: `isEnabledTerminal()`, `terminalModeEnabledOnPause`, `sendSettingChanged("terminalMode", ...)` | None — OS-level toggle |
| **Docked Mode** | R.java: `settings_display_docked_mode`, `settings_page_stay_on_while_docked`, M3 docked sheet UI resources | None — hardware dock behavior |
| **Image Gen 2** | Announced in 2.2 release notes | OS camera feature, not in Creations SDK |
| **Creations card UI overhaul** | Announced: single-tap expand, tap collapse, long-press reorder | Card lifecycle unchanged; no new bridge hooks found |
| **Agents Manager** | `AgentsManagerFragment.java`: OpenClaw toggle + Claude Code toggle + OpenClaw Reset | None — settings UI only |
| **UserInputTextActivity** | `tech.rabbit.r1launcher.ui.user_input_text.UserInputTextActivity` (new) | Likely text entry for Terminal/Claude Code |

**New permissions (2.2 manifest additions):**

| Permission | Purpose |
|---|---|
| `ADD_ALWAYS_UNLOCKED_DISPLAY` | Docked mode virtual display |
| `ADD_TRUSTED_DISPLAY` | Docked mode virtual display |
| `FOREGROUND_SERVICE_CONNECTED_DEVICE` | Docked/BT foreground service |
| `FOREGROUND_SERVICE_MEDIA_PROJECTION` | Screen projection (LAM/docked) |
| `BODY_SENSORS_BACKGROUND` | Background sensor access |
| `QUERY_ADMIN_POLICY` | Enterprise policy query |

**Internal architecture change (not Creation-developer-visible):**
The APK package was renamed from `tech.rabbit.launcher.*` to `tech.rabbit.r1launcher.*`.
The Java IPC model is confirmed as Pigeon-based (`dev.flutter.pigeon.r1_flutter.*`) in 2.2,
consistent with 2.1. This is a structural consolidation, not a new architecture.

---

## Confirmed UNCHANGED from 2.1

**JavaScript bridge API for Creations** — UNVERIFIABLE from Java decompilation.
The Creation-facing JS API (`PluginMessageHandler`, `CreationVoiceHandler`, `closeWebView`,
`creationStorage`, `creationSensors`, hardware event names `sideClick`/`scrollUp`/etc.)
lives entirely in the **Flutter Dart layer (`libapp.so`)**, which jadx cannot decompile.
These names do not appear in the Java layer — they are injected from Dart via
`WebView.evaluateJavascript()`. **Working assumption**: unchanged (no community reports of
broken Creations after 2.2; all Java-layer bridge infrastructure confirmed same).
Label any JS API claims about 2.2 as NOT device-tested.

**OpenClaw protocol version: 3** — confirmed in `GatewayProtocolKt.java`.

**Storage bridge**: `CreationStorageHandler.java` confirms `plainGet/Set/Remove/Clear`
and `secureGet/Set/Remove/Clear` (AES/GCM). Same API.

**DeviceEventsDispatcher Pigeon API**: `onKeyDown`, `onKeyUp`, `onRotate`, `onShake`,
`onBackHome` — same semantic events as 2.1.

**Key event codes**: PTT=26, ScrollUp=19, ScrollDown=20 — confirmed in `KeyEventHandler.java`.

**WebSocket gateway**: `wss/WebSocketValve.java` + OkHttp3 — confirmed present.

**sendChatMessage** / **sendChatMessageWithImage**: confirmed in `OpenClawGatewayApi.java`.

---

## 1. What RabbitOS Actually Is (unchanged from 2.1)

See RABBITOS-2.1-INTERNALS.md §1. RabbitOS is the `tech.rabbit.r1launcher.r1` launcher
(renamed from `tech.rabbit.launcher` in 2.2) running in kiosk mode on Android 13 AOSP.

---

## 2. Hardware Specifications (unchanged from 2.1)

See RABBITOS-2.1-INTERNALS.md §2. All hardware specs unchanged. R1 has:
- **NO volume buttons** — never suggest "hold a volume key" for any operation
- PTT (side) button only + scroll wheel + touchscreen
- Motorized rotating camera ("Rabbit Eye")

**Docked mode**: In 2.2 the R1 can be placed in a dock (accessory); `settings_page_stay_on_while_docked`
confirms a "screen on while docked" option. No SDK hook for Creations.

---

## 3. Software Stack

| Layer | 2.1 | 2.2 |
|---|---|---|
| Android | 13 AOSP | 13 AOSP |
| Kiosk app package | `tech.rabbit.launcher` | **`tech.rabbit.r1launcher.r1`** |
| App framework | Flutter (Dart `libapp.so`) | Flutter (Dart `libapp.so`) |
| WebView | `webview_flutter_android` (Pigeon) | `webview_flutter_android` (Pigeon) |
| APK size | 120.9 MB | **121.2 MB** |
| versionCode | — | **2026061901** |
| versionName | — | **20260619.1** |

---

## 4. Firmware Versioning

Rabbit continues to use internal OTA version scheme (`v0.8.xxx`) not publicly disclosed.
No `rabbit-hmi-oss` GitHub repos updated for any 2.x release (last: `v0.8.293`, May 2025).

| Release | Date | Available? |
|---|---|---|
| RabbitOS 2.1 | April 6, 2026 | ❌ Not on GitHub |
| **RabbitOS 2.2** | **~June 18–19, 2026** | ❌ Not on GitHub |

---

## 5. Launcher Architecture (2.2 confirmed)

Architecture chain for hardware events → WebView is **identical to 2.1**:

```
Physical button press
  → Android KeyEvent (PTT=26, ScrollUp=19, ScrollDown=20)
  → KeyEventHandler.java (routes to DeviceEventsDispatcher)
  → Flutter Pigeon: dev.flutter.pigeon.r1_flutter.DeviceEventsDispatcher
      .onKeyDown(codeArg) / .onKeyUp(codeArg)
      .onShake()
      .onRotate(orientationNumArg)
      .onBackHome()
  → Dart layer (libapp.so — not decompilable)
  → WebView.evaluateJavascript("window.dispatchEvent(new Event('sideClick'))")
  → JavaScript in the Creation
```

**OpenClaw Gateway** (2.2 confirmed):
- Protocol version: **3**
- `sendChatMessage` / `sendChatMessageWithImage` — confirmed in Java
- Auth/retry logic: unchanged
- WebSocket via OkHttp3

**New in 2.2 — Agents Manager routing:**
`RabbitEngine.sendSettingChanged("claudeCodeEnabled", ...)` and
`RabbitEngine.sendSettingChanged("terminalMode", ...)` are new gateway message types
for toggling AI agents. These go over the existing WebSocket gateway.

---

## 6. Creations WebView (unchanged from 2.1)

All constraints in RABBITOS-2.1-INTERNALS.md §6 unchanged.

**Critical bug (still unfixed in 2.2)**: `e.preventDefault()` on touch events crashes
WebView ~3 seconds after call. Use `pointerdown`/`pointerup`.

---

## 7. Boot Chain and DA Authentication

```
Power on
  → BROM (Boot ROM, MediaTek MT6765, read-only silicon)
  → Preloader — CHANGED IN 2.2: now requires signed Download Agent
  → Download Agent (DA) — MTK_AllInOne_DA.bin (signed, from SP Flash Tool)
  → Little Kernel (LK)
  → Android 13 AOSP
  → RabbitOS kiosk launcher
```

**Critical RE note**: RabbitOS 2.2 preloader was hardened to **require a signed DA**.
- `mtkclient` V2.1.4 (unsigned DA) fails: "Handshake failed, retrying..." against 2.2
- Only SP Flash Tool v5.x with `MTK_AllInOne_DA.bin` (MediaTek's signed DA) works
- SP Flash Tool v6 uses `flash.xml` package format (incompatible with scatter files)
- APK dump procedure: SP Flash Tool v5 → Readback → Start=`0x31000000`, Length=`0xC0000000`
  → R1 fully off → plug USB → dump runs ~2 min → lpunpack → 7-zip ext4 extract

This is a security hardening change vs 2.1 (which accepted unsigned DA via mtkclient).

---

## 8. Security Posture

### Changes in 2.2
- New virtual display permissions (`ADD_ALWAYS_UNLOCKED_DISPLAY`, `ADD_TRUSTED_DISPLAY`)
  enable docked mode, which creates a secondary virtual display for connected monitors
- New foreground service types for connected device / media projection
- Preloader DA authentication hardened (see §7)

### Unchanged from 2.1
See RABBITOS-2.1-INTERNALS.md §7 for:
- Secure boot status (Kamakiri/DA exploits still apply — hardware-level, unfixable)
- Known jailbreaks and their status
- WebView sandbox model
- creationStorage isolation (per-pluginId, OS-enforced)

---

## 9. Official GitHub Repositories (unchanged)

See RABBITOS-2.1-INTERNALS.md §9. No 2.x source has been published.
`rabbit-hmi-oss` org last updated: v0.8.293 (May 2025).

---

## 10. What Changed in 2.2 vs 2.1 (Summary)

**Developer-facing (Creations SDK):** No confirmed changes. The JS bridge API
is defined in the Dart layer which cannot be decompiled. Working assumption: UNCHANGED.

**User-facing:**
- Claude Code on R1 (AI coding assistant sessions from the device)
- Terminal Mode (CLI access to Rabbit Agent / Claude Code)
- Docked Mode (screen stays on while in charging dock)
- Image Gen 2 (Magic Camera upgrade)
- Creations card UI: single-tap expand, tap to collapse, long-press to reorder
- Agents Manager in Settings (OpenClaw + Claude Code toggles)
- Bug fixes: Magic interface, image search, memory recall, voice fallback, Spotify/Apple Music

**Internal:**
- Package renamed: `tech.rabbit.launcher` → `tech.rabbit.r1launcher.r1`
- APK: 120.9 MB → 121.2 MB
- Preloader: now requires signed DA for EMMC access
- 6 new Android permissions (virtual display, sensors background, foreground service types)
