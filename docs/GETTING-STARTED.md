# Getting Started with R1 Creation Development

rabbit-r1-skillz / docs / GETTING-STARTED.md — From zero to your first published Creation in under an hour

---

## Prerequisites

You need:

- A text editor (VS Code recommended)
- Node.js 18+ (for local development helpers)
- A free GitHub account (for hosting on GitHub Pages)
- An R1 to test with — or the community browser test harness (see §4)

No app store accounts. No approval process. Any HTTPS URL is a valid Creation.

---

## 1. Understand the constraints first

The R1 WebView is exactly **240×282 pixels**. That's smaller than an Apple Watch.
Design for it from the start — don't build a normal web app and try to shrink it.

Input model: **no keyboard for most use cases**. Your primary input is:

- PTT button (side click, long press)
- Scroll wheel (up/down per-detent events)
- Voice (via CreationVoiceHandler when PTT is held)
- Accelerometer (motion/shake/tilt)

Output model:

- The 240×282 display
- TTS speaker (via PluginMessageHandler)
- LED ring (via CSS `border` color on the root element)

**Critical rule:** Never call `e.preventDefault()` on touch events. It crashes the
WebView ~3 seconds after opening. Use `pointerdown`/`pointerup` instead of
`touchstart`/`touchend`.

---

## 2. Your first Creation — minimal working example

Create a file called `index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My First Creation</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { height: 100dvh; }
    body {
      margin: 0;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      background: #111;
      color: #fff;
      font-family: system-ui, sans-serif;
      font-size: 16px;
      /* LED ring — change this color to change the LED */
      border: 5px solid #639922;
    }
    main {
      flex: 1;
      overflow-y: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 12px;
    }
  </style>
</head>
<body>
  <main id="display">Press PTT to speak</main>

  <script>
    const display = document.getElementById('display');

    // PTT button pressed → start voice capture
    window.addEventListener('sideClick', function() {
      display.textContent = 'Listening…';
      document.documentElement.style.border = '5px solid #378ADD'; // LED blue
      CreationVoiceHandler.postMessage('start');
    });

    // Voice transcript arrives
    window.onPluginMessage = function(data) {
      if (data.type === 'sttEnded' && data.transcript) {
        display.textContent = 'Thinking…';
        document.documentElement.style.border = '5px solid #EF9F27'; // LED amber

        // Send to LLM and speak the response
        PluginMessageHandler.postMessage(JSON.stringify({
          message: data.transcript,
          useLLM: true,
          wantsR1Response: true,
        }));
      } else if (data.message) {
        display.textContent = data.message;
        document.documentElement.style.border = '5px solid #639922'; // LED green
      }
    };
  </script>
</body>
</html>
```

This is a complete, working voice-to-LLM Creation. PTT → speak → R1 thinks → R1 responds.

---

## 3. Host it on GitHub Pages (free, HTTPS, instant)

1. Create a new GitHub repository (public or private)
2. Push your `index.html` to the repo root
3. Go to Settings → Pages → Source: "Deploy from a branch" → Branch: `main` → `/root`
4. GitHub gives you a URL: `https://<username>.github.io/<repo-name>/`

Your Creation is now live on HTTPS.

**Cache busting:** GitHub Pages caches aggressively. Force a cache bust by adding a
query string to your Creation's install URL: `?v=2`. The R1 will fetch the fresh version.

**Cloudflare Pages alternative:** Deploy from GitHub in 2 clicks. Better cache control,
custom domains, instant purge. Recommended for production Creations.

---

## 4. Test without hardware — the browser test harness

The community has built a desktop simulator that mocks all R1 bridges:

```text
https://github.com/andr3w-hilton/rabbit-r1-creations-public
```

Open your `index.html` in Chrome with the simulator overlay. You can:

- Simulate PTT button presses
- Simulate scroll events
- Mock STT responses
- See what the display looks like at 240×282px

For accelerometer testing, use Chrome DevTools → Sensors → override orientation/motion.

**However:** Always test on real hardware before publishing. The WebView has quirks
(especially the touch event crash) that the simulator won't catch.

---

## 5. Generate a QR code to install your Creation

```bash
# Using npx (no install needed)
npx qrcode-terminal "https://your-github-pages-url.io"

# Or online: qr-code-generator.com, qrcode.to, etc.
```

On your R1:

1. Open Creations section (scroll to Creations card)
2. Tap "Add"
3. Point the R1 camera at the QR code
4. The Creation installs and appears in your card stack

---

## 6. Use the shared SDK helpers

This repo provides a tested helper library at `shared/r1-sdk-helpers.js`. Import it:

```html
<script src="https://raw.githubusercontent.com/your-username/rabbit-r1-skillz/main/shared/r1-sdk-helpers.js"></script>
```

Or copy it directly into your project (recommended for production — avoids dependency on this repo).

Key helpers available:

```javascript
R1.onPTT({ onPress?, onRelease?, onLong? })
  // Maps: onPress→sideClick, onLong→longPressStart, onRelease→longPressEnd
R1.offPTT({ onPress?, onRelease?, onLong? })
  // Remove previously registered PTT handlers

R1.onScroll({ onUp?, onDown? })
  // Maps: onUp→scrollUp, onDown→scrollDown
R1.offScroll({ onUp?, onDown? })

R1.startAccel(fn, { frequencyHz? })  // fn({ x, y, z }) at up to 60 Hz
R1.onShake(fn, { threshold?, cooldownMs? })  // fn(magnitude) on shake
R1.onSwipe(fn, { threshold?, maxTimeMs? })   // fn('up'|'down'|'left'|'right')

R1.speak(text)              // → Promise<void> — TTS via PluginMessageHandler
R1.sendToLLM(text, { speak?, systemPrompt? })
  // → Promise<string> — async; awaitable LLM response text

R1.storageGet(key)          // → Promise<any|null> — returns already-parsed object
R1.storageSet(key, value)   // → Promise<boolean> — auto-stringifies; do NOT wrap in JSON.stringify
R1.storageDel(key)          // → Promise<boolean>

R1.setLED(color)            // color: 'red'|'green'|'amber'|'blue'|'teal'|'off'
R1.blinkLED(color, { intervalMs?, count? })
```

---

## 7. Common patterns

### State machine (the right mental model for R1 apps)

R1 Creations work best as state machines, not form apps. Each state has a clear
display, a clear TTS announcement, and clear scroll/PTT actions:

```javascript
const STATES = {
  IDLE:      { display: 'Press PTT', led: '#639922' },
  LISTENING: { display: 'Listening…', led: '#378ADD' },
  THINKING:  { display: 'Thinking…', led: '#EF9F27' },
  RESULT:    { display: '',          led: '#639922' },
};

function setState(name, extraText) {
  const s = STATES[name];
  document.getElementById('display').textContent = extraText || s.display;
  document.documentElement.style.border = `5px solid ${s.led}`;
}
```

### Phrase selection via scroll wheel

For menus and lists — scroll to navigate, PTT to select:

```javascript
const items = ['Option A', 'Option B', 'Option C'];
let index = 0;

function render() {
  document.getElementById('display').textContent =
    `${items[index]}\n${index+1}/${items.length}`;
  speak(items[index]); // announce for accessibility
}

window.addEventListener('scrollUp', () => {
  index = Math.max(0, index - 1);
  render();
});

window.addEventListener('scrollDown', () => {
  index = Math.min(items.length - 1, index + 1);
  render();
});

window.addEventListener('sideClick', () => {
  selectItem(items[index]);
});
```

### Persistent storage

```javascript
// Save — R1.storageSet auto-stringifies; do NOT wrap in JSON.stringify
await R1.storageSet('mykey', { count: 5 });

// Load — R1.storageGet returns the already-parsed object (not a raw string)
const data = await R1.storageGet('mykey') ?? { count: 0 };
```

---

## 8. LED color vocabulary (use consistently)

| Color | Hex | Meaning |
| ----- | --- | ------- |
| Green | `#639922` | Ready / OK / idle |
| Blue | `#378ADD` | Listening / active input |
| Amber | `#EF9F27` | Processing / please wait |
| Red | `#E24B4A` | Error / alert / emergency |
| Teal | `#1D9E75` | Breathing / calm / success |
| Off | `#111111` | No state / hidden |

---

## 9. Accessibility from the start

Before publishing, verify:

- Screen-off test: does the app work without looking at the display?
- One-hand test: does it work with only one thumb on PTT + scroll?
- Every state change announced via TTS (not just displayed)
- All critical actions have a confirmation gate (long-press to confirm)
- Input de-bouncing for tremor users (200ms minimum between PTT events)

See [ACCESSIBILITY.md](ACCESSIBILITY.md) for full patterns and code examples.

---

## 10. Security checklist before publishing

- [ ] No hardcoded viewport dimensions — use `100dvh`/`100vw` or `flex: 1`
- [ ] No credentials hardcoded in your HTML/JS
- [ ] No `e.preventDefault()` on touch events (causes WebView crash)
- [ ] No external script loading (CSP recommendation)
- [ ] `creationStorage.secure` for any sensitive data, not `localStorage`
- [ ] `CreationVoiceHandler` only starts on explicit PTT press — never auto-starts
- [ ] If using OpenClaw: run ClawHound on your SKILL.md before publishing

See [KNOWLEDGEBASE/OPENCLAW-HARDENING.md](KNOWLEDGEBASE/OPENCLAW-HARDENING.md) for hardening guidance.

---

## 11. Publishing to the official gallery

1. Post in [github.com/ajohnsonnow/r1-warren/discussions](https://github.com/ajohnsonnow/r1-warren/discussions) — Creations section
2. Include: what it does, QR install code, screenshots or video, source code link
3. Tag `@rabbit_hmi` on X/Twitter with a demo video
4. Submit via the community process — Rabbit curates the gallery manually

High-quality, useful, and original Creations get noticed. The gallery is sparse.
First-mover advantage in any category is real.

---

## Next steps

- SDK / platform reference → [r1-platform/rabbit-r1-official-reference.md](r1-platform/rabbit-r1-official-reference.md)
- Accessibility patterns → [ACCESSIBILITY.md](ACCESSIBILITY.md)
- Security hardening → [KNOWLEDGEBASE/OPENCLAW-HARDENING.md](KNOWLEDGEBASE/OPENCLAW-HARDENING.md)
- Pre-install skill scanner → `clawhound/scanner/clawhound-scan.js`
- Example Creations in this repo: `fractal-cam/`, `meeting-mind/`, `voice-commit/`, `posture-guard/`
