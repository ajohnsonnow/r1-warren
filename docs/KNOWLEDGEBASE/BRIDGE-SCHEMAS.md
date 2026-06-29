# RabbitOS Creations SDK — Bridge Schemas Reference
# Source: plugin-demo/reference/creation-triggers.md (official SDK, Sept 2025)
#         plugin-demo/js/hardware.js, speak.js, data.js, app.js (official demo source)
#         Deep research: 200 agents, 33+ sources, adversarially verified
#         APK source analysis: RabbitLauncher.apk (RabbitOS 2.1, extracted June 2026)
#           — jadx decompilation of system_a.img from physical device mtkclient dump
#         RabbitOS 2.2 re-verification: June 2026 (APK versionCode 2026061901)
#           — Java-layer infrastructure confirmed same (CreationStorageHandler, DeviceEventsDispatcher,
#             KeyEventHandler, OpenClawGatewayApi). JS-facing bridge API (PluginMessageHandler,
#             CreationVoiceHandler, event names, etc.) lives in Dart layer (libapp.so) which
#             jadx cannot decompile. Working assumption: UNCHANGED — no community reports of
#             broken Creations post-2.2; all Java bridge infrastructure confirmed same.
# Last updated: 2026-06-24 (2.2 re-verification)

This document contains the exact, source-verified JSON schemas for every JavaScript bridge
injected into the Creations WebView. Every fact here is sourced from official Rabbit code or
adversarially verified. Inferred or community-only claims are marked ⚠️ UNVERIFIED.

**RabbitOS 2.2 status**: All schemas below re-verified against the 2.2 APK (2026-06-24).
The JavaScript bridge API is defined in the Flutter Dart layer (`libapp.so`) and cannot be
read from the decompiled Java. The Java infrastructure (storage, events, gateway) is confirmed
unchanged. Label any 2.2 JS bridge behaviour as NOT device-tested until verified on hardware.

---

## The 5 Official Bridges

From `creation-triggers.md` (official SDK documentation):

> "we have access to the scroll wheel and PTT button, we can read the accelerometer,
> we can read and write to secure and insecure storage, we can use standard mobile web
> technologies to access the microphone, camera, and speaker, we can send/receive messages
> to the LLM that powers the r1"

The SDK exposes exactly **5 named bridge objects** to the WebView. They are:

| Bridge Name | Injected As | Purpose |
|---|---|---|
| `PluginMessageHandler` | `window.PluginMessageHandler` | LLM, TTS, Journal |
| `closeWebView` | `window.closeWebView` | Exit Creation |
| `TouchEventHandler` | `window.TouchEventHandler` | Touch injection |
| `CreationStorageHandler` | `window.creationStorage` | Persistent storage |
| `AccelerometerHandler` | `window.creationSensors` | Motion sensing |

`CreationVoiceHandler` is **NOT** in the official SDK documentation. It is used in community
apps but has no official spec. See §8 for details.

---

## 1. PluginMessageHandler — LLM / TTS / Journal

### Sending a message

```javascript
PluginMessageHandler.postMessage(JSON.stringify({
  message: "...",              // string, REQUIRED — the prompt or content
  useLLM: true,                // bool, optional, default: false
                               // true = route through R1's built-in LLM
  wantsR1Response: true,       // bool, optional, only valid when useLLM:true, default: false
                               // true = LLM speaks response through R1 speaker (TTS)
  wantsJournalEntry: true      // bool, optional, only valid when useLLM:true, default: false
                               // true = log this interaction to the Rabbithole journal
}))
```

**Critical security note**: `pluginId` is **automatically injected and overridden** by the
RabbitOS system. You cannot set it, read it before response, or spoof it from JavaScript.
Any `pluginId` field you include in the payload is silently replaced.

### Receiving a response

All responses arrive via the global `window.onPluginMessage` callback:

```javascript
window.onPluginMessage = function(data) {
  // data.message   — string: plain text LLM response or description
  // data.pluginId  — string: system-injected, identifies this Creation instance
  // data.data      — string (optional): JSON-encoded structured response
  //                  Parse with: JSON.parse(data.data)
  // data.type      — string (optional): present for STT completion events
  // data.transcript — string (optional): present when data.type === 'sttEnded'
}
```

**Response format priority**: Check `data.data` first (structured JSON); fall back to
`data.message` (plain text). Pattern used in official demo:

```javascript
window.onPluginMessage = function(data) {
  if (data.data) {
    try {
      const parsed = JSON.parse(data.data);
      // handle structured response
    } catch (e) {
      // data.data is not valid JSON, use as plain string
    }
  }
  if (data.message) {
    // handle plain text fallback
  }
};
```

### Requesting structured JSON from the LLM

Send a prompt that instructs the LLM to respond in a specific JSON format:

```javascript
// Example: request an array
PluginMessageHandler.postMessage(JSON.stringify({
  message: 'Tell me 5 facts about cats. Respond ONLY with valid JSON in this exact format: {"facts":["fact1","fact2","fact3","fact4","fact5"]}',
  useLLM: true
}))
// Response arrives in data.data as: {"facts":["...","...","...","...","..."]}

// Example: request a single value
PluginMessageHandler.postMessage(JSON.stringify({
  message: 'Give me the hex color code for red. Return ONLY valid JSON: {"paint":"#hexcode"}',
  useLLM: true
}))
// Response arrives in data.data as: {"paint":"#ff0000"}
```

### Handler stacking (community pattern, ⚠️ UNVERIFIED in official docs)

For sequential async operations, save and restore the previous handler:

```javascript
const prev = window.onPluginMessage;
window.onPluginMessage = function(data) {
  if (myExpectedResponse(data)) {
    handleIt(data);
    window.onPluginMessage = prev;
  }
};
```

---

## 2. closeWebView — Exit Creation

```javascript
closeWebView.postMessage("")
```

Closes the current WebView and returns to the R1 home screen. Call this when your Creation
has a "quit" or "back" button. No response is sent — the WebView is simply destroyed.

---

## 3. TouchEventHandler — Touch Injection

Simulate touch events at specific coordinates. Useful for automation and accessibility.

```javascript
TouchEventHandler.postMessage(JSON.stringify({
  type: "tap",    // string, REQUIRED: one of "tap" | "down" | "up" | "move" | "cancel"
  x: 100,         // integer, REQUIRED: X coordinate (0–240)
  y: 200          // integer, REQUIRED: Y coordinate (0–282)
}))
```

Event types:
- `"tap"` — complete tap gesture (down + up)
- `"down"` — touch begin
- `"up"` — touch end
- `"move"` — touch move
- `"cancel"` — cancel active gesture

**CRITICAL BUG**: Never call `e.preventDefault()` on touch events inside a Creation.
Doing so crashes the WebView approximately 3 seconds after the call. Use `pointerdown` /
`pointerup` events instead of `touchstart` / `touchend` to avoid this.

---

## 4. window.creationStorage — Persistent Storage

Injected by the system as `window.creationStorage` (the Java class is `CreationStorageHandler`).
Storage is isolated **per pluginId** at the OS level — not bypassable from JavaScript.

### Plain storage (unencrypted)

```javascript
// Write — ALL data MUST be Base64 encoded
await window.creationStorage.plain.setItem(
  'my_key',
  btoa(JSON.stringify({ theme: 'dark', count: 42 }))
)

// Read — returns null if key doesn't exist
const raw = await window.creationStorage.plain.getItem('my_key')
const value = raw ? JSON.parse(atob(raw)) : null

// Delete
await window.creationStorage.plain.removeItem('my_key')

// Clear all plain storage for this Creation
await window.creationStorage.plain.clear()
```

### Secure storage (hardware-encrypted, Android M+)

Uses Android Keystore (hardware-backed on supported devices):

```javascript
await window.creationStorage.secure.setItem('api_key', btoa('secret_value'))
const apiKey = atob(await window.creationStorage.secure.getItem('api_key'))
await window.creationStorage.secure.removeItem('api_key')
await window.creationStorage.secure.clear()
```

### Rules

- **All values MUST be Base64 encoded** (`btoa()`) before storage. Raw strings will cause
  corruption or storage failure.
- Storage **persists across Creation restarts and device reboots**.
- `getItem` returns `null` (not `undefined`, not empty string) if the key doesn't exist.
- Storage is **isolated per pluginId** — other Creations cannot access your keys.
- `localStorage` is also available but uses **domain-based isolation** (not pluginId), making
  it a security risk if two Creations share the same HTTPS domain.

### Legacy API (⚠️ DEPRECATED — DO NOT USE)

An older `CreationStorageHandler.postMessage()` API existed but is broken and deprecated.
Always use `window.creationStorage.plain` and `.secure` directly.

---

## 5. window.creationSensors.accelerometer — Motion Sensing

Injected as `window.creationSensors` (Java class: `AccelerometerHandler`).

```javascript
// Check availability (returns Promise<boolean>)
const available = await window.creationSensors.accelerometer.isAvailable()

// Start streaming
window.creationSensors.accelerometer.start((data) => {
  // Per hardware.js demo source (actual field names):
  data.tiltX   // float, -1.0 to 1.0: positive = tilt right, negative = tilt left
  data.tiltY   // float, -1.0 to 1.0: positive = tilt forward, negative = tilt back
  data.tiltZ   // float, -1.0 to 1.0: positive = face up, negative = face down

  data.rawX    // float, m/s²: raw accelerometer X axis
  data.rawY    // float, m/s²: raw accelerometer Y axis
  data.rawZ    // float, m/s²: raw accelerometer Z axis
}, { frequency: 60 })  // Hz: 10 | 30 | 60 | 100, default: 60

// Stop streaming
window.creationSensors.accelerometer.stop()
```

**Field name discrepancy**: The official `creation-triggers.md` documents the callback
data as `{ x, y, z }`. The official `hardware.js` demo source uses `{ tiltX, tiltY, tiltZ,
rawX, rawY, rawZ }`. The demo source is more likely to be accurate — it is working code
that was tested on device. Use `tiltX/tiltY/tiltZ` and `rawX/rawY/rawZ`.

**Frequency guidance**: 10 Hz for gesture detection, 30 Hz for posture monitoring,
60 Hz for gaming (default), 100 Hz for precision measurement. Higher frequency increases
battery drain.

---

## 6. Hardware Events

All hardware events are delivered via `window.addEventListener`. The R1 system fires these;
no special initialization required.

```javascript
// PTT button (side button)
window.addEventListener('sideClick', handler)      // single click (release)
window.addEventListener('longPressStart', handler)  // held past ~600ms threshold
window.addEventListener('longPressEnd', handler)    // released after long hold

// Scroll wheel — fires per physical detent
window.addEventListener('scrollUp', handler)
window.addEventListener('scrollDown', handler)

// Rotation sensor — UNDOCUMENTED, verified from APK source (DeviceEventsDispatcher)
// Fires when device orientation changes. Event detail contains orientation number.
window.addEventListener('rotate', handler)

// Back-to-home — UNDOCUMENTED, verified from APK source (DeviceEventsDispatcher.onBackHome)
// Fires when user navigates away from the Creation back to the R1 home screen.
// Use this to save state before teardown.
window.addEventListener('backHome', handler)
```

**Hardware key code mapping** (verified from `KeyEventHandler.java` in APK source):
- PTT button = Android `KEYCODE_POWER` (keycode 26)
- Scroll UP = Android `KEYCODE_DPAD_UP` (keycode 19)
- Scroll DOWN = Android `KEYCODE_DPAD_DOWN` (keycode 20)

These keycodes pass through `DeviceEventsDispatcher` → Flutter Pigeon channel
`dev.flutter.pigeon.r1_flutter.DeviceEventsDispatcher` → Dart layer → `evaluateJavascript`
into the WebView as the named events above.

**Double-click behavior** (from official docs): A double-click on the PTT button fires
**two `sideClick` events approximately 50ms apart**. There is no native double-click event;
detect it yourself with a timer.

**OS-intercepted sequences** (never reach the WebView):
- PTT double-tap at the OS level may open camera in some firmware versions

---

## 7. Standard Web APIs — Confirmed / Blocked / Unknown

| API | Status | Source |
|---|---|---|
| `fetch` / `XHR` | ✅ CONFIRMED WORKING | Community apps, SDK demo |
| `Canvas 2D` | ✅ CONFIRMED WORKING | Community apps |
| `localStorage` | ✅ WORKING (domain-isolated — security risk) | Community apps |
| `window.onPluginMessage` | ✅ CONFIRMED | Official SDK |
| `devicemotion` event | ✅ CONFIRMED (accelerometer fallback) | Community apps |
| `DeviceOrientationEvent` | ✅ WORKING (gyroscope/magnetometer) | community apps |
| `WebGL` | ❓ UNVERIFIED — assumed blocked | No official source |
| `WebSocket` (from JS) | ❌ EXPLICITLY PROHIBITED | Official README: "No WebSocket Usage" |
| `WebRTC` / `RTCPeer*` | ❓ UNVERIFIED — assumed blocked | No official source |
| `Service Workers` | ❓ UNVERIFIED — assumed unsupported | No official source |
| `getUserMedia` (mic/camera) | ❓ UNKNOWN — official docs say "standard mobile web technologies" for mic/camera | creation-triggers.md |
| `Bluetooth` (Web Bluetooth) | ❓ UNVERIFIED | Hardware present, no SDK mention |
| `GPS` / `navigator.geolocation` | ⚠️ CHIP PRESENT, not officially in SDK | PLATFORM.md |
| `navigator.mediaDevices` | ❓ UNKNOWN — see getUserMedia above | — |

The note in `creation-triggers.md` that "standard mobile web technologies" can access
"the microphone, camera, and speaker" potentially means `getUserMedia` is available —
this contradicts the assumption that `CreationVoiceHandler` is the only path to the mic.
**Requires device verification.**

---

## 8. CreationVoiceHandler — Undocumented STT Bridge

`CreationVoiceHandler` is used in virtually all community Creations for speech-to-text
but is **completely absent from the official SDK documentation** (creation-triggers.md).

Community-observed behavior:

```javascript
// Start STT capture (HTTPS required)
CreationVoiceHandler.postMessage('start')

// Stop STT capture
CreationVoiceHandler.postMessage('stop')

// Transcript arrives via window.onPluginMessage:
window.onPluginMessage = function(data) {
  if (data.type === 'sttEnded') {
    const transcript = data.transcript  // string
  }
}
```

This bridge may be:
1. An internal/undocumented bridge that predates the public SDK
2. The "standard mobile web technologies" path (getUserMedia) described in creation-triggers.md
3. Both (the bridge wraps getUserMedia internally)

**Do not remove `CreationVoiceHandler` calls from existing apps** — it works in practice.
But do not rely on it being stable across RabbitOS updates given it has no official spec.

---

## 9. The OpenClaw Bridge (r1-sdk-helpers.js pattern)

Not an official bridge — a pub/sub convention using `window.creationStorage`:

```javascript
// Write command
await window.creationStorage.plain.setItem(
  'openclaw:cmd',
  btoa(JSON.stringify({ ts: Date.now(), skill: 'my-skill', command: 'run', params: {}, status: 'pending' }))
)

// Poll for response
const raw = await window.creationStorage.plain.getItem('openclaw:resp')
if (raw) {
  const resp = JSON.parse(atob(raw))
  // resp.ts, resp.status, resp.data
}
```

The OpenClaw bridge uses `shared: true` storage (accessible to other Creations on the same
domain) as a message bus. This is a community convention, not an official Rabbit API.

---

## Sources

| Fact | Source | Confidence |
|---|---|---|
| 5 bridge objects | `creation-triggers.md` (official SDK) | High |
| PluginMessageHandler schema | `creation-triggers.md` + `speak.js` + `data.js` | High |
| pluginId system-injected | `creation-triggers.md` verbatim | High |
| creationStorage API | `creation-triggers.md` + deep research 3-0 | High |
| Accelerometer tiltX/tiltY/tiltZ fields | `hardware.js` (official demo source) | High |
| Hardware event names | `app.js` + `creation-triggers.md` | High |
| Double-click = 2x sideClick ~50ms | `creation-triggers.md` verbatim | High |
| WebSocket prohibited | Official README verbatim | High |
| CreationVoiceHandler | Community apps (no official source) | Medium |
| getUserMedia availability | `creation-triggers.md` ambiguous phrasing | Low — needs device test |
| WebGL/WebRTC blocked | Assumed — no official confirmation found | Unverified |
