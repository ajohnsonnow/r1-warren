/**
 * r1-sdk-helpers.js — Shared R1 Creations SDK utility wrappers
 * Used by every app in rabbit-r1-skillz.
 *
 * R1 hardware available via SDK:
 *   PTT button    → window events: 'sideClick', 'longPressStart', 'longPressEnd'
 *   Scroll wheel  → window events: 'scrollUp', 'scrollDown'
 *   Accelerometer → creationSensors.accelerometer.start() / .stop()
 *   TTS / LLM     → window.creation.sendMessage({ wantsR1Response: true/false })
 *   Storage       → window.storage.get/set/delete/list
 *   Display       → 240×282px browser window, min touch target 44×44px
 *
 * Import in your creation's JS:
 *   <script src="../../shared/r1-sdk-helpers.js"></script>
 */

"use strict";

// ─── PTT (Push-To-Talk) ────────────────────────────────────────────────────

/**
 * Register PTT handlers.
 * @param {{ onPress?: Function, onRelease?: Function, onLong?: Function }} handlers
 */
function onPTT({ onPress, onRelease, onLong } = {}) {
  if (onPress)   window.addEventListener("sideClick",     onPress);
  if (onRelease) window.addEventListener("longPressEnd",  onRelease);
  if (onLong)    window.addEventListener("longPressStart", onLong);
}

/** Remove all PTT handlers */
function offPTT({ onPress, onRelease, onLong } = {}) {
  if (onPress)   window.removeEventListener("sideClick",     onPress);
  if (onRelease) window.removeEventListener("longPressEnd",  onRelease);
  if (onLong)    window.removeEventListener("longPressStart", onLong);
}

// ─── SCROLL WHEEL ─────────────────────────────────────────────────────────

/**
 * Register scroll wheel handlers.
 * @param {{ onUp?: Function, onDown?: Function }} handlers
 */
function onScroll({ onUp, onDown } = {}) {
  if (onUp)   window.addEventListener("scrollUp",   onUp);
  if (onDown) window.addEventListener("scrollDown", onDown);
}

function offScroll({ onUp, onDown } = {}) {
  if (onUp)   window.removeEventListener("scrollUp",   onUp);
  if (onDown) window.removeEventListener("scrollDown", onDown);
}

// ─── TOUCH / SWIPE ────────────────────────────────────────────────────────
// Swipe = the delta between pointerdown and pointerup. NEVER call preventDefault
// on a touch/pointer event — it crashes the R1 WebView ~3s later. Below the
// distance threshold the gesture is a tap (so tap handlers still fire); single
// pointer only (multi-touch ignored).

/**
 * Register a 4-direction swipe handler — the primary way to move a character on R1.
 * @param {(dir: 'up'|'down'|'left'|'right') => void} callback
 * @param {{ threshold?: number, maxTimeMs?: number, target?: EventTarget }} options
 * @returns {() => void} cleanup function
 */
function onSwipe(callback, { threshold = 24, maxTimeMs = 800, target } = {}) {
  const el = target || document;
  let sx = 0, sy = 0, st = 0, pid = null;
  const down = (e) => { pid = e.pointerId; sx = e.clientX; sy = e.clientY; st = Date.now(); };
  const up = (e) => {
    if (pid === null || e.pointerId !== pid) return;
    pid = null;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Date.now() - st > maxTimeMs) return;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;   // tap, not a swipe
    if (Math.abs(dx) > Math.abs(dy)) callback(dx > 0 ? "right" : "left");
    else callback(dy > 0 ? "down" : "up");
  };
  const cancel = () => { pid = null; };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", cancel);
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", cancel);
  };
}

// ─── SYSTEM EVENTS (source-verified from APK: DeviceEventsDispatcher) ─────

/**
 * Register a handler for when the user navigates away from this Creation.
 * Use this to save state before teardown. Undocumented but APK-verified.
 * @param {Function} handler
 */
function onBackHome(handler) {
  window.addEventListener("backHome", handler);
  return () => window.removeEventListener("backHome", handler);
}

/**
 * Register a handler for device rotation events.
 * Undocumented but verified in DeviceEventsDispatcher APK source.
 * @param {(orientation: number) => void} handler
 */
function onRotate(handler) {
  window.addEventListener("rotate", (e) => handler(e.detail ?? 0));
  return () => window.removeEventListener("rotate", handler);
}

/**
 * Close the current Creation and return to the R1 home screen.
 * Wraps the official closeWebView bridge.
 */
function exitCreation() {
  try { closeWebView.postMessage(""); } catch (_) {}
}

// ─── ACCELEROMETER ────────────────────────────────────────────────────────

const _accelListeners = new Set();
let   _accelActive    = false;

/**
 * Start streaming accelerometer data.
 * @param {(data: {x: number, y: number, z: number}) => void} callback
 * @param {{ frequencyHz?: number }} options
 */
function startAccel(callback, { frequencyHz = 60 } = {}) {
  _accelListeners.add(callback);
  if (!_accelActive) {
    _accelActive = true;

    const dispatch = (x, y, z) => _accelListeners.forEach(fn => fn({ x, y, z }));

    // PRIMARY: creationSensors.accelerometer — official R1 bridge (source-verified from hardware.js)
    // Correct field names: rawX/rawY/rawZ for m/s², tiltX/tiltY/tiltZ for normalized -1..1
    // Use rawX/Y/Z for gesture detection (consistent scale with devicemotion)
    try {
      if (window.creationSensors?.accelerometer?.start) {
        window.creationSensors.accelerometer.start((d) => {
          const x = d.rawX ?? d.x ?? 0;
          const y = d.rawY ?? d.y ?? 0;
          const z = d.rawZ ?? d.z ?? 0;
          if (x !== 0 || y !== 0 || z !== 0) dispatch(x, y, z);
        }, { frequency: frequencyHz });
      }
    } catch (_) {}

    // FALLBACK: standard devicemotion — confirmed working on R1 hardware (rabbitOS 2.1, assumed same in 2.2)
    // Fires when creationSensors callback doesn't (hardware-dependent behavior)
    window.addEventListener("devicemotion", (e) => {
      const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity;
      if (a) dispatch(a.x ?? 0, a.y ?? 0, a.z ?? 0);
    });
  }
}

/** Stop accelerometer for a specific callback (stops hardware when last listener removed) */
function stopAccel(callback) {
  _accelListeners.delete(callback);
  if (_accelListeners.size === 0 && _accelActive) {
    _accelActive = false;
    window.creationSensors?.accelerometer?.stop?.();
  }
}

/**
 * Detect shake gesture (magnitude spike above threshold).
 * @param {(magnitude: number) => void} onShake
 * @param {{ threshold?: number, cooldownMs?: number }} options
 * @returns cleanup function
 */
function onShake(onShake, { threshold = 15, cooldownMs = 1000 } = {}) {
  let lastShake = 0;
  const handler = ({ x, y, z }) => {
    const mag = Math.sqrt(x*x + y*y + z*z);
    const now = Date.now();
    if (mag > threshold && now - lastShake > cooldownMs) {
      lastShake = now;
      onShake(mag);
    }
  };
  startAccel(handler);
  return () => stopAccel(handler);
}

/**
 * Detect tilt angle from vertical (degrees).
 * @param {(deg: number) => void} callback
 */
function onTilt(callback, { frequencyHz = 5 } = {}) {
  const handler = ({ x, y, z }) => {
    const deg = Math.round(Math.atan2(Math.sqrt(x*x + y*y), Math.abs(z)) * 180 / Math.PI);
    callback(deg);
  };
  startAccel(handler, { frequencyHz });
  return () => stopAccel(handler);
}

/**
 * Detect flat placement (device set on table).
 * @param {() => void} onFlat
 * @param {() => void} onLift
 */
function onFlatChange(onFlat, onLift, { threshold = 2 } = {}) {
  let wasFlat = false;
  const handler = ({ x, y, z }) => {
    const lateral = Math.sqrt(x*x + y*y);
    const isFlat  = lateral < threshold;
    if (isFlat && !wasFlat) { wasFlat = true;  onFlat?.(); }
    if (!isFlat && wasFlat) { wasFlat = false; onLift?.(); }
  };
  startAccel(handler, { frequencyHz: 5 });
  return () => stopAccel(handler);
}

// ─── COMPASS (DEVICEORIENTATION) ────────────────────────────────────────────
// R1 runs Android/Chromium. `deviceorientation` alpha is relative to an
// arbitrary boot-time reference unless `event.absolute === true`. The
// `deviceorientationabsolute` event (Chromium WebView, Chrome for Android)
// guarantees magnetic-north heading and is preferred when available.
// webkitCompassHeading (iOS) is used as the deviceorientation fallback.

const _compassListeners = new Set();
let _compassAbsHandler = null;
let _compassRelHandler = null;
let _compassHasAbsolute = false;

/**
 * Start receiving compass heading updates.
 * Prefers `deviceorientationabsolute` (guaranteed magnetic north on Android/Chromium)
 * over `deviceorientation` (may be relative on Android without the absolute event).
 * @param {(heading: number) => void} callback - heading in degrees [0, 360), 0 = North
 * @returns {() => void} cleanup function
 */
function startCompass(callback) {
  const isFirst = _compassListeners.size === 0;
  _compassListeners.add(callback);

  if (isFirst) {
    _compassAbsHandler = (e) => {
      if (e.alpha === null || e.alpha === undefined) return;
      _compassHasAbsolute = true;
      const h = Number(e.alpha);
      if (!Number.isNaN(h)) _compassListeners.forEach(fn => fn(h));
    };
    window.addEventListener("deviceorientationabsolute", _compassAbsHandler);

    _compassRelHandler = (e) => {
      if (_compassHasAbsolute) return;
      const raw = typeof e.webkitCompassHeading === "number" ? e.webkitCompassHeading : e.alpha;
      if (raw === null || raw === undefined) return;
      const h = Number(raw);
      if (!Number.isNaN(h)) _compassListeners.forEach(fn => fn(h));
    };
    window.addEventListener("deviceorientation", _compassRelHandler);
  }

  return () => stopCompass(callback);
}

/** Remove a compass heading callback (stops hardware when last listener removed) */
function stopCompass(callback) {
  _compassListeners.delete(callback);
  if (_compassListeners.size === 0) {
    if (_compassAbsHandler) {
      window.removeEventListener("deviceorientationabsolute", _compassAbsHandler);
      _compassAbsHandler = null;
    }
    if (_compassRelHandler) {
      window.removeEventListener("deviceorientation", _compassRelHandler);
      _compassRelHandler = null;
    }
    _compassHasAbsolute = false;
  }
}

// ─── TTS / LLM ────────────────────────────────────────────────────────────

/**
 * Send a message to the R1 LLM.
 * @param {string} text - User message / prompt
 * @param {{ speak?: boolean, systemPrompt?: string }} options
 * @returns Promise<string> - LLM response text
 */
async function sendToLLM(text, { speak = true, systemPrompt } = {}) {
  const payload = { message: text, useLLM: true, wantsR1Response: speak };
  if (systemPrompt) payload.systemPrompt = systemPrompt;

  if (typeof PluginMessageHandler !== "undefined") {
    return new Promise((resolve) => {
      const handler = (evt) => {
        window.removeEventListener("onPluginMessage", handler);
        try {
          const outer = JSON.parse(evt.data ?? "{}");
          const inner = (typeof outer.data === "string") ? JSON.parse(outer.data) : (outer.data ?? outer);
          resolve(inner?.message ?? outer?.message ?? "");
        } catch (e) { console.warn("R1 LLM: response parse error", e); resolve(""); }
      };
      window.addEventListener("onPluginMessage", handler);
      PluginMessageHandler.postMessage(JSON.stringify(payload));
    });
  }

  // Emulator fallback
  if (window.creation?.sendMessage) {
    const response = await window.creation.sendMessage({ message: text, wantsR1Response: speak, ...(systemPrompt ? { systemPrompt } : {}) });
    return response?.content ?? response?.text ?? String(response ?? "");
  }

  console.warn("R1 SDK: no LLM bridge available");
  return "";
}

/**
 * Speak text aloud via TTS without LLM processing.
 * @param {string} text
 */
async function speak(text) {
  if (typeof PluginMessageHandler !== "undefined") {
    PluginMessageHandler.postMessage(JSON.stringify({ message: text, useLLM: false, wantsR1Response: true }));
    return;
  }
  if (window.creation?.speak) { await window.creation.speak(text); return; }
  await window.creation?.sendMessage?.({ message: text, wantsR1Response: true });
}

// ─── PERSISTENT STORAGE ────────────────────────────────────────────────────
// Correct R1 API: window.creationStorage.plain (unencrypted) / .secure (hardware-encrypted)
// Values must be Base64-encoded per the Creations SDK spec.

/**
 * Get a stored value. Returns null if not found.
 * @param {string} key
 */
async function storageGet(key) {
  try {
    const raw = await window.creationStorage?.plain?.getItem(key);
    if (!raw) return null;
    return JSON.parse(atob(raw));
  } catch (e) { console.warn("R1 storage: read error", e); return null; }
}

/**
 * Set a stored value.
 * @param {string} key
 * @param {any} value
 */
async function storageSet(key, value) {
  try {
    await window.creationStorage?.plain?.setItem(key, btoa(JSON.stringify(value)));
    return true;
  } catch (_) { return false; }
}

/** Delete a stored key */
async function storageDel(key) {
  try {
    await window.creationStorage?.plain?.removeItem(key);
    return true;
  } catch (_) { return false; }
}

/** List keys with optional prefix */
async function storageList(prefix = "") {
  try {
    const keys = await window.creationStorage?.plain?.keys() ?? [];
    return prefix ? keys.filter(k => k.startsWith(prefix)) : keys;
  } catch (_) { return []; }
}

/**
 * Get/set using hardware-encrypted secure storage (for tokens, PINs, secrets).
 * @param {string} key
 */
async function secureGet(key) {
  try {
    const raw = await window.creationStorage?.secure?.getItem(key);
    return raw ? JSON.parse(atob(raw)) : null;
  } catch (_) { return null; }
}

async function secureSet(key, value) {
  try {
    await window.creationStorage?.secure?.setItem(key, btoa(JSON.stringify(value)));
    return true;
  } catch (e) { console.warn("R1 storage: secure write error", e); return false; }
}

// ─── LED / VISUAL FEEDBACK ────────────────────────────────────────────────

const LED_COLORS = { red: "#E24B4A", green: "#639922", amber: "#EF9F27", blue: "#378ADD", teal: "#1D9E75", off: "transparent" };

/**
 * Set the R1 border LED color (5px border around display).
 * R1 Creations SDK uses the body/root border for LED simulation.
 * @param {'red'|'green'|'amber'|'blue'|'teal'|'off'} color
 * @param {{ pulseMs?: number }} options - pulse then turn off
 */
function setLED(color, { pulseMs } = {}) {
  const hex = LED_COLORS[color] ?? LED_COLORS.off;
  document.documentElement.style.setProperty("--r1-led", hex);
  // Set on both html and body — R1 WebView renders the outermost html element's border
  document.documentElement.style.borderColor = hex;
  document.body.style.borderColor = hex;
  if (pulseMs) {
    setTimeout(() => setLED("off"), pulseMs);
  }
}

/**
 * Returns true if the user has requested reduced motion.
 * Check this before starting rAF loops or CSS animations in JS.
 * @returns {boolean}
 */
function prefersReducedMotion() {
  return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** Blink LED at interval — check prefersReducedMotion() before calling if motion is decorative */
function blinkLED(color, { intervalMs = 500, count = 4 } = {}) {
  let i = 0;
  const t = setInterval(() => {
    setLED(i % 2 === 0 ? color : "off");
    if (++i >= count * 2) { clearInterval(t); setLED("off"); }
  }, intervalMs);
  return () => { clearInterval(t); setLED("off"); };
}

// ─── DISPLAY UTILS ────────────────────────────────────────────────────────

/** R1 display is always 240×282px */
const R1_W = 240;
const R1_H = 282;

/** Clamp a value between min and max */
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

/** Format seconds as mm:ss */
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Truncate text to fit narrow R1 display */
function truncate(text, maxChars = 24) {
  return text.length > maxChars ? text.slice(0, maxChars - 1) + "…" : text;
}

// ─── PTT DOUBLE-CLICK DETECTION ───────────────────────────────────────────
// Official SDK: double-click = two sideClick events ~50ms apart (no native dblclick event)

/**
 * Detect double-click on the PTT button.
 * @param {() => void} onDouble
 * @param {() => void} [onSingle] - called when a click is NOT followed by a second
 * @param {{ windowMs?: number }} options - detection window (default 150ms)
 * @returns cleanup function
 */
function onDoublePTT(onDouble, onSingle, { windowMs = 150 } = {}) {
  let pending = null;
  const handler = () => {
    if (pending === null) {
      pending = setTimeout(() => {
        pending = null;
        onSingle?.();
      }, windowMs);
    } else {
      clearTimeout(pending);
      pending = null;
      onDouble?.();
    }
  };
  globalThis.addEventListener("sideClick", handler);
  return () => globalThis.removeEventListener("sideClick", handler);
}

// ─── TIMER UTILITIES ───────────────────────────────────────────────────────

/**
 * Countdown timer.
 * @param {number} seconds
 * @param {{ onTick?: (remaining: number) => void, onDone?: () => void }} callbacks
 * @returns {{ stop: () => void, pause: () => void, resume: () => void }}
 */
function countdown(seconds, { onTick, onDone } = {}) {
  let remaining = seconds;
  let active = true;
  let paused = false;
  const tick = setInterval(() => {
    if (!active || paused) return;
    onTick?.(remaining);
    if (--remaining <= 0) {
      clearInterval(tick);
      onDone?.();
    }
  }, 1000);
  return {
    stop:   () => { active = false; clearInterval(tick); },
    pause:  () => { paused = true; },
    resume: () => { paused = false; },
  };
}

// ─── OPENCLAW BRIDGE ──────────────────────────────────────────────────────
// Creations can't call your local machine directly, but they can write to shared storage
// which the OpenClaw skill polls. This is the lightweight pub/sub bridge.

const OC_CMD_KEY  = "openclaw:cmd";
const OC_RESP_KEY = "openclaw:resp";

/**
 * Send a command to OpenClaw on your OpenClaw host via shared storage.
 * OpenClaw polls this key and executes the command.
 * @param {string} skill - target OpenClaw skill name
 * @param {string} command - command text
 * @param {any} params - additional params
 */
async function ocSend(skill, command, params = {}) {
  await storageSet(OC_CMD_KEY, {
    ts:      Date.now(),
    skill,
    command,
    params,
    status:  "pending",
  });
}

/**
 * Poll for OpenClaw response.
 * @param {{ timeoutMs?: number, intervalMs?: number }} options
 * @returns Promise<any>
 */
async function ocReceive({ timeoutMs = 30000, intervalMs = 500 } = {}) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const poll = setInterval(async () => {
      const r = await storageGet(OC_RESP_KEY);
      if (r && r.status === "done" && r.ts > start) {
        clearInterval(poll);
        resolve(r);
      }
      if (Date.now() - start > timeoutMs) {
        clearInterval(poll);
        reject(new Error("OpenClaw response timeout"));
      }
    }, intervalMs);
  });
}

// ─── EXPORTS ──────────────────────────────────────────────────────────────
// When loaded in browser (R1 Creation), these become globals.
// When required in Node (tests), export them.

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    onPTT, offPTT, onScroll, offScroll, onDoublePTT, onSwipe,
    onBackHome, onRotate, exitCreation,
    startAccel, stopAccel, onShake, onTilt, onFlatChange,
    startCompass, stopCompass,
    sendToLLM, speak,
    storageGet, storageSet, storageDel, storageList,
    secureGet, secureSet,
    setLED, blinkLED, LED_COLORS,
    R1_W, R1_H, clamp, formatTime, truncate,
    countdown, ocSend, ocReceive,
    prefersReducedMotion,
  };
} else {
  globalThis.R1 = {
    onPTT, offPTT, onScroll, offScroll, onDoublePTT, onSwipe,
    onBackHome, onRotate, exitCreation,
    startAccel, stopAccel, onShake, onTilt, onFlatChange,
    startCompass, stopCompass,
    sendToLLM, speak,
    storageGet, storageSet, storageDel, storageList,
    secureGet, secureSet,
    setLED, blinkLED, LED_COLORS,
    R1_W, R1_H, clamp, formatTime, truncate,
    countdown, ocSend, ocReceive,
    prefersReducedMotion,
  };
}
