# R1 Creation Tips & Tricks
# Source: andr3w-hilton/rabbit-r1-creations-public — R1_CREATION_TIPS.md (community)
# Hard-won knowledge from building: shopping-list, todo, notes, calendar,
# spirit-level, dice-roller, rep-tracker, r1-buddy, and Intern app deep-dive.
# MUST READ before writing any R1 Creation. These correct the official docs.

---

## 1. Screen & viewport (critical — get this wrong and nothing works)

- **Fixed size**: 240×282px. Design ONLY for this, not the browser window.
- **Correct viewport meta tag**:
  `<meta name="viewport" content="width=240, initial-scale=1.0, user-scalable=no">`
  The Intern app uses `width=240,height=282,user-scalable=no` — both work.
- Set `body { width: 240px; height: 282px; overflow: hidden; }` — NEVER let content overflow.
- **No scrollable body** — implement your own scroll logic with `translateY`.

---

## 2. R1 native hardware events (dispatched on `window`)

```javascript
window.addEventListener('sideClick',      fn); // side button single press + release
window.addEventListener('longPressStart', fn); // held past long-press threshold
window.addEventListener('longPressEnd',   fn); // released after long hold
window.addEventListener('scrollUp',       fn); // scroll wheel up, per detent
window.addEventListener('scrollDown',     fn); // scroll wheel down, per detent
```

**Double-click**: Two `sideClick` events fire ~50ms apart — no dedicated double-click event.
If you need single vs double distinction, debounce with a short timer (~320ms).

**Always add keyboard fallbacks for desktop testing:**
```javascript
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape')    window.dispatchEvent(new Event('sideClick'));
  if (e.key === 'ArrowUp')   window.dispatchEvent(new Event('scrollUp'));
  if (e.key === 'ArrowDown') window.dispatchEvent(new Event('scrollDown'));
  if (e.key === ' ' && !e.repeat) window.dispatchEvent(new Event('longPressStart'));
});
document.addEventListener('keyup', function(e) {
  if (e.key === ' ') window.dispatchEvent(new Event('longPressEnd'));
});
```

---

## 3. Voice input — CreationVoiceHandler (USE THIS, not getUserMedia)

Discovered from Intern app source. **Much faster and more accurate** than any third-party
STT. No CDN, no API tokens, no WebSocket needed — native R1 bridge.

```javascript
// Start recording (call on longPressStart or sideClick)
if (typeof CreationVoiceHandler !== 'undefined') {
  CreationVoiceHandler.postMessage('start');
}

// Stop recording (call on longPressEnd)
if (typeof CreationVoiceHandler !== 'undefined') {
  CreationVoiceHandler.postMessage('stop');
}

// Transcript arrives here (wire this up once at page load)
window.onPluginMessage = function(data) {
  if (data.type !== 'sttEnded') return;
  var transcript = (data.transcript || '').trim();
  // use transcript...
};
```

**Guard against double-firing (common bug):**
```javascript
var isListening = false;

window.addEventListener('longPressStart', function() {
  if (isListening) return;
  isListening = true;
  CreationVoiceHandler.postMessage('start');
});

window.addEventListener('longPressEnd', function() {
  if (!isListening) return;
  CreationVoiceHandler.postMessage('stop');
  // isListening will be reset to false inside onPluginMessage
});

window.onPluginMessage = function(data) {
  if (data.type !== 'sttEnded') return;
  isListening = false;
  handleTranscript(data.transcript || '');
};
```

---

## 4. LLM integration — PluginMessageHandler

From the official SDK. Send messages to R1's built-in LLM, receive structured JSON back.

```javascript
// Plain message (no LLM)
PluginMessageHandler.postMessage(JSON.stringify({
  message: "Hello from my creation"
}));

// LLM with JSON response
PluginMessageHandler.postMessage(JSON.stringify({
  message: 'Give me 3 cat facts. Return ONLY valid JSON: {"facts": ["...","...","..."]}',
  useLLM: true
}));

// Speak response aloud via R1 speaker
PluginMessageHandler.postMessage(JSON.stringify({
  message: "Tell me something interesting.",
  useLLM: true,
  wantsR1Response: true
}));

// Speak AND save to Rabbithole journal
PluginMessageHandler.postMessage(JSON.stringify({
  message: "Tell me something interesting.",
  useLLM: true,
  wantsR1Response: true,
  wantsJournalEntry: true
}));
```

**Flags summary:**
| Flag | Default | Effect |
|------|---------|--------|
| `useLLM` | false | Route through R1's LLM |
| `wantsR1Response` | false | LLM speaks response via speaker |
| `wantsJournalEntry` | false | Log to user's Rabbithole journal |

**Receiving responses (robust multi-format parser):**
```javascript
window.onPluginMessage = function(data) {
  // STT results: data.type === 'sttEnded', data.transcript
  // LLM results: data.data (JSON string) OR data.message (plain string)
  if (data.type === 'sttEnded') {
    handleTranscript(data.transcript || '');
    return;
  }

  var result = null;
  if (data.data) {
    try { result = JSON.parse(data.data); } catch(e) {}
  }
  if (!result && data.message) {
    try { result = JSON.parse(data.message); } catch(e) {}
  }
  if (!result) {
    result = { text: data.message || '' };
  }
  handleLLMResult(result);
};
```

---

## 5. Storage — what actually works

### Option A: localStorage (simplest, recommended for most apps)
```javascript
localStorage.setItem('my_key', JSON.stringify(data));
var data = JSON.parse(localStorage.getItem('my_key') || 'null');
localStorage.removeItem('my_key');
```
Works reliably. Data survives app refresh. May not survive reinstall.

### Option B: window.creationStorage (newer SDK, cross-reinstall persistence)
Data MUST be Base64 encoded. Isolated per pluginId.

```javascript
// Plain storage (unencrypted)
await window.creationStorage.plain.setItem('key', btoa(JSON.stringify(data)));
const raw = await window.creationStorage.plain.getItem('key');
const data = raw ? JSON.parse(atob(raw)) : null;
await window.creationStorage.plain.removeItem('key');
await window.creationStorage.plain.clear();

// Secure storage (hardware-encrypted, requires Android M+)
await window.creationStorage.secure.setItem('token', btoa('secret_value'));
const secret = atob(await window.creationStorage.secure.getItem('token') || '');
```

Note: The old `CreationStorageHandler.postMessage(...)` pattern was fire-and-forget with
no return value — broken. Use `window.creationStorage` instead.

---

## 6. Accelerometer — two approaches (use both)

### Primary: window.creationSensors (official SDK)
```javascript
// Always check availability first
const available = await window.creationSensors?.accelerometer?.isAvailable();

if (available) {
  window.creationSensors.accelerometer.start(function(data) {
    // data.x, data.y, data.z  — normalized -1 to 1 (orientation/tilt)
    // x: + = tilt right, - = tilt left
    // y: + = tilt forward, - = tilt back
    // z: + = face up, - = face down
    // NOTE: these are ORIENTATION values, not raw acceleration
    // Magnitude is always ~1.0 regardless of speed.
  }, { frequency: 60 }); // 10 / 30 / 60 / 100 Hz

  window.creationSensors.accelerometer.stop(); // stop when not needed (battery)
}
```

### Fallback: DeviceMotionEvent (always works on R1 Android WebView)
Use for shake detection — `accelerationIncludingGravity` is in m/s², at rest ≈ 9.8 on z-axis.

```javascript
function initShakeDetection() {
  var px = null, py = null, pz = null;
  var canShake = true;

  window.addEventListener('devicemotion', function(e) {
    var a = e.accelerationIncludingGravity;
    if (!a) return;
    var x = a.x || 0, y = a.y || 0, z = a.z || 0;

    if (px !== null) {
      var jx = x-px, jy = y-py, jz = z-pz;
      var jmag = Math.sqrt(jx*jx + jy*jy + jz*jz);
      if (jmag > 8 && canShake) { // 8 m/s² = reliable threshold
        canShake = false;
        onShake();
        setTimeout(function() { canShake = true; }, 1000); // 1s cooldown
      }
    }
    px = x; py = y; pz = z;
  });
}
```

**Shake thresholds:**
| jmag threshold | Sensitivity |
|----------------|-------------|
| > 5 | Very sensitive — may false-trigger on tilts |
| > 8 | Good default — deliberate shake only |
| > 12 | Firm shake required |

**Recommended pattern — try native first, fall back:**
```javascript
async function initSensors() {
  if (typeof window.creationSensors !== 'undefined') {
    try {
      if (await window.creationSensors.accelerometer.isAvailable()) {
        window.creationSensors.accelerometer.start(onData, { frequency: 60 });
        return;
      }
    } catch(e) {}
  }
  initShakeDetection(); // fallback
}
```

---

## 7. Keyboard / touch input — CRITICAL CRASH AVOIDANCE

### What crashes the WebView (~3 seconds after open)
- `touchstart` with `e.preventDefault()` on any element
- Attaching touch events to `document.body` with `preventDefault`
- Viewport without explicit `width=240`

### What works (from Intern app reverse-engineering)
- Use `pointerdown` / `pointerup` instead of `touchstart` / `touchend`
- **NEVER call `e.preventDefault()`** in the interaction chain
- Open keyboard: add `display: flex` class to edit screen, then `textarea.focus()`
- Close keyboard: `textarea.blur()`

### Double-tap to edit, long-press to delete (full pattern)
```javascript
var pressTimer = null, longFired = false, lastTap = 0, singleTimer = null;

row.addEventListener('pointerdown', function(e) {
  if (e.target.closest('.checkbox')) return; // skip checkboxes
  longFired = false;
  pressTimer = setTimeout(function() {
    longFired = true;
    deleteItem(row.dataset.id); // long-press action
  }, 600);
});

row.addEventListener('pointerup', function(e) {
  if (e.target.closest('.checkbox')) return;
  clearTimeout(pressTimer);
  if (longFired) return;
  var now = Date.now();
  if (now - lastTap < 320) {
    clearTimeout(singleTimer);
    lastTap = 0;
    editItem(row.dataset.id); // double-tap action
    return;
  }
  lastTap = now;
  singleTimer = setTimeout(function() { lastTap = 0; }, 320);
});

row.addEventListener('pointerleave',  function() { clearTimeout(pressTimer); });
row.addEventListener('pointercancel', function() { clearTimeout(pressTimer); });
```

### Edit screen HTML + CSS template
```html
<div id="edit-screen">
  <div id="edit-header">Edit</div>
  <textarea id="edit-input"></textarea>
  <div id="edit-actions">
    <button id="edit-cancel">Cancel</button>
    <button id="edit-save">Save</button>
  </div>
</div>
```
```css
#edit-screen {
  display: none; position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  background: #0e0e10; flex-direction: column; padding: 14px; z-index: 150;
}
#edit-screen.visible { display: flex; }
#edit-input {
  flex: 1; background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.15); border-radius: 6px;
  color: #fff; font-size: 13px; font-family: inherit;
  padding: 8px; resize: none; outline: none; line-height: 1.5;
}
```

Block hardware events when edit screen is active:
```javascript
window.addEventListener('sideClick', function() {
  if (document.getElementById('edit-screen').classList.contains('visible')) return;
  // normal handler...
});
```

---

## 8. Scroll implementation (manual translateY)

```javascript
var scrollOffset = 0; // pixels

function doScroll(delta) {
  var maxScroll = Math.max(0, totalContentHeight - 282);
  scrollOffset = Math.min(maxScroll, Math.max(0, scrollOffset + delta));
  contentEl.style.transform = 'translateY(-' + scrollOffset + 'px)';
}

window.addEventListener('scrollUp',   function() { doScroll(-30); });
window.addEventListener('scrollDown', function() { doScroll(30); });
```

For item-based lists (fixed row height):
```javascript
var listIndex = 0;
var ITEM_HEIGHT = 44;

window.addEventListener('scrollUp',   function() { if (listIndex > 0) { listIndex--; render(); } });
window.addEventListener('scrollDown', function() { if (listIndex < items.length-1) { listIndex++; render(); } });
```

---

## 9. Multi-page / tab cycling

```javascript
var PAGES = ['main', 'settings', 'history'];
var currentPage = 0;

window.addEventListener('sideClick', function() {
  if (editScreenVisible) return; // always guard edit screens
  currentPage = (currentPage + 1) % PAGES.length;
  render();
});

// Navigation dots
function updateDots() {
  document.querySelectorAll('.dot').forEach(function(d, i) {
    d.classList.toggle('active', i === currentPage);
  });
}
```

---

## 10. CSS theming with custom properties (multi-page accent colors)

```javascript
var THEMES = [
  { accent: '#FF9EBB', dim: 'rgba(255,158,187,0.22)' }, // pink
  { accent: '#2DD4BF', dim: 'rgba(45,212,191,0.22)'  }, // teal
  { accent: '#FE5000', dim: 'rgba(254,80,0,0.22)'    }, // r1 orange
  { accent: '#639922', dim: 'rgba(99,153,34,0.22)'   }, // green
];

function setTheme(idx) {
  var t = THEMES[idx];
  document.documentElement.style.setProperty('--accent', t.accent);
  document.documentElement.style.setProperty('--accent-dim', t.dim);
}
// Use var(--accent) throughout CSS — everything updates on page change
```

---

## 11. Collapsible sections (pure CSS, no JS height calc)

```css
.section-body { max-height: 0; overflow: hidden; transition: max-height 0.25s ease; }
.section.open .section-body { max-height: 600px; } /* large enough for content */
.section-arrow { transition: transform 0.22s ease; }
.section.open .section-arrow { transform: rotate(90deg); }
```
```javascript
// Use 'click' not 'touchstart' — avoids conflict with double-tap detection
header.addEventListener('click', function() {
  header.parentElement.classList.toggle('open');
});
```

---

## 12. Card appearance in the R1 stack (install QR payload)

```javascript
var qrData = JSON.stringify({
  title: "My Creation",
  url: "https://your-domain.com/my-slug/?v=1",
  description: "Short description shown in card stack",
  iconUrl: "",          // optional — URL to a small icon image
  themeColor: "#FE5000" // ← this controls the card color in the R1 stack
});
```

Color choices from community:
| Color | Hex |
|-------|-----|
| R1 orange (default) | `#FE5000` |
| Green | `#86EFAC` |
| Yellow | `#FDE047` |
| Grey | `#C0C4CC` |
| Teal | `#2DD4BF` |

---

## 13. Cache busting (IMPORTANT — R1 caches by URL)

**The R1 caches the creation URL.** To push updates to existing users:
1. Bump `?v=N` in `install.html`: `https://your.domain.com/my-app/?v=2`
2. Regenerate the QR code
3. Users rescan to get the new version

```javascript
// install.html
var creationUrl = 'https://your-domain.com/meeting-mind/?v=3';
```

---

## 14. Other system bridges

```javascript
// Close creation and return to R1 home screen
closeWebView.postMessage("");

// Simulate touch programmatically (automation / accessibility / tutorials)
TouchEventHandler.postMessage(JSON.stringify({ type: "tap",  x: 120, y: 141 }));
TouchEventHandler.postMessage(JSON.stringify({ type: "down", x: 120, y: 141 }));
TouchEventHandler.postMessage(JSON.stringify({ type: "up",   x: 120, y: 141 }));
TouchEventHandler.postMessage(JSON.stringify({ type: "move", x: 120, y: 141 }));
// type options: tap | down | up | move | cancel
```

---

## 15. Performance — what matters on R1's limited CPU

- **Use CSS transform + opacity** for all animations — hardware accelerated
- **Avoid layout-triggering properties** in animations (width, height, top, left, margin)
- **Minimize DOM mutations** in loops — build HTML strings and set innerHTML once
- **No complex animations** — simple fade/slide transitions only
- **Limit particle effects** — even 50 particles can cause frame drops
- **Stop accelerometer** when not on the sensor page — saves battery
- **Debounce** scroll and PTT handlers (5–10ms) to avoid event flooding
- **Cache DOM references** — `document.getElementById` is slow in loops

---

## 16. Hosting and distribution (how to get users)

### Deploy (free options)
- **Cloudflare Pages** — unlimited bandwidth, instant CI deploys, best option
- **GitHub Pages** — push to repo, enable Pages — zero config for public repos
- **Netlify** — drag-and-drop deploy folder — 100GB/month free

### Install flow
1. Host `index.html` + assets at `https://your-domain.com/your-app/`
2. In `install.html` set `var creationUrl = 'https://...'`
3. Open `install.html` in browser — it generates QR automatically
4. R1 user: swipe to Creations card → Add via QR → scan

### Distribution channels (in order of reach)
1. r/rabbitr1 subreddit — post with QR code embedded in image, short video
2. forum.rabbitcommunity.tech — post in #creations
3. #r1-creations on Rabbit Discord
4. rabbit.tech/creations gallery — submit for official listing (max exposure)
5. Tag @rabbit_hmi on X/Twitter — they repost quality creations
6. GitHub — open-source for community trust and discoverability

### What gets attention in the community
- Apps that use hardware nobody else has used yet (GPS, camera+accelerometer together)
- Anything that solves a real daily problem, not just a demo
- Clean, polished UI that looks intentional at 240×282px
- Short video showing the app in action on actual hardware
- Clear install QR — no friction to try it

---

## 17. Common bugs and fixes

| Bug | Cause | Fix |
|-----|-------|-----|
| WebView crashes ~3 seconds after open | `touchstart` with `preventDefault` | Switch to `pointerdown`/`pointerup`, never call `preventDefault` |
| Voice transcript never arrives | `onPluginMessage` not set before voice starts | Set `window.onPluginMessage` at page load, before any user interaction |
| LLM response comes back as string, not object | JSON parse error | Always wrap parse in try/catch, fall back to raw string |
| Accelerometer never fires | `isAvailable()` returned false | Fall back to `DeviceMotionEvent` |
| Keyboard doesn't open | Called `focus()` before element visible | Add `display: flex` class FIRST, then call `focus()` in `setTimeout(fn, 50)` |
| App shows old version after update | R1 URL cache | Bump `?v=N` in install URL, regenerate QR, rescan |
| Storage not persisting | Using old `CreationStorageHandler.postMessage` | Switch to `window.creationStorage.plain.setItem()` (async) |
| Scroll jumps too fast | Scroll delta too large | Use 30px per detent for pixel scroll, 1 item per detent for list scroll |
| sideClick fires in edit screen | No guard | Add `if (editScreenOpen) return;` at top of sideClick handler |
| Double-click triggers two single-clicks | No debounce | 320ms debounce timer — if second click arrives within window, cancel single-click action |
