# Creating New R1 Apps — Checklist

**Use this checklist every time you create a new app for rabbit-r1-skillz.**

> **Read first:** [`docs/R1-APP-STANDARD.md`](docs/R1-APP-STANDARD.md) — the 8 requirements every app must
> meet. This checklist is the workflow; the standard is the bar. The
> [`app-template/`](app-template/index.html) already embodies both.

## Non-negotiables (each has burned us — see `docs/EMULATOR-LESSONS-LEARNED.md`)

- [ ] **IIFE-wrap** the main inline script — `(function () { "use strict"; … init(); })();` — or the app
      collides with shared-helper globals (`speak`/`led`/…) and the whole script dies. *(Class 1)*
- [ ] **No keyboard.** The device has none. Wire input to the **control vocabulary** (scroll/PTT/long/
      double-PTT/touch/tilt), never `keydown`/`keyCode` as the only path. *(Class 6)*
- [ ] **Never `preventDefault()` on a touch/pointer event** — it crashes the WebView ~3 s later.
- [ ] **WCAG AA contrast** — body text ≥ 4.5:1 on its actual background (no dim grey-on-black).
- [ ] **Graceful exit** — `R1.onBackHome(() => R1.exitCreation())`.
- [ ] **Test in the emulator before the device:** `node tools/r1-emulator/audit.mjs <slug>` →
      0 FATAL · 0 contrast fails · not on the `keyboardOnly` list.

---

## 1. Setup

- [ ] Copy `app-template/` to new directory: `cp -r app-template my-new-app`
- [ ] Rename files if needed (template has `index.html`)
- [ ] Update `<title>` and `.hdr-title` to your app name
- [ ] Update `#home-icon`, `#home-title`, `#home-subtitle` with your app's UX

---

## 2. Required Scripts (Already in Template)

These are **automatically included** in the template:

```html
<script src="../../shared/r1-sdk-helpers.js"></script>
<script src="../../shared/r1-tipjar.js"></script>
<script src="../../shared/r1-tipjar-integration.js"></script>
```

✅ **Tip jar is automatic.** Users hold PTT for 800ms on any app to open tip jar menu.

### Optional Scripts (Uncomment as Needed)

```html
<!-- For Self-Hosted Backend integration (optional) -->
<script src="../../shared/r1-backend-client.js"></script>
```

**Stats system is auto-enabled.** Users hold PTT for 800ms to see XP, level, sessions, and achievements.

---

## 3. App Development

### Structure

```
my-new-app/
├── index.html         # Main app file
├── SKILL.md          # (Optional) documentation for ClawHub
└── assets/           # (Optional) local images, audio, etc.
```

### Minimal Template

Every app needs:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Your App</title>
  <style>
    /* Your styles */
  </style>
</head>
<body>
  <!-- Screens -->
  <div id="screen-home" class="screen active">
    <!-- Content -->
  </div>

  <!-- Scripts -->
  <script src="../../shared/r1-sdk-helpers.js"></script>
  <script src="../../shared/r1-tipjar.js"></script>
  <script src="../../shared/r1-tipjar-integration.js"></script>
  <script>
    // Your app logic
  </script>
</body>
</html>
```

### Standard Input Handlers

```javascript
// PTT tap
window.addEventListener('sideClick', () => {
  // Handle action
});

// Scroll wheel
window.addEventListener('scrollUp', () => {
  // Scroll up
});

window.addEventListener('scrollDown', () => {
  // Scroll down
});

// Camera/media callbacks
window.onPluginMessage = function(data) {
  if (data.type === 'sttEnded') {
    // Speech-to-text result
  }
};
```

### Utilities Available

```javascript
const $ = (id) => document.getElementById(id);
function showScreen(name) { /* switch screens */ }
function led(color) { /* set LED: off, red, green, blue, amber, teal */ }
function speak(text) { /* text-to-speech */ }
```

---

## 4. Tip Jar Verification

Before committing:

```bash
# Check tip jar is loaded
grep -q "r1-tipjar.js" my-new-app/index.html && echo "✓ Tip jar included"
grep -q "r1-tipjar-integration.js" my-new-app/index.html && echo "✓ Integration loaded"
```

---

## 5. Testing Checklist

- [ ] App loads without errors (check browser console)
- [ ] Home screen displays correctly
- [ ] PTT tap triggers primary action
- [ ] Hold PTT for 800ms opens tip jar (should show PayPal/Venmo/CashApp QR)
- [ ] Scroll wheel works (if your app uses it)
- [ ] LED indicator lights up during actions
- [ ] Text-to-speech works (if your app uses it)
- [ ] App hint bar displays at bottom

---

## 6. Documentation

- [ ] Add entry to `docs/NEW-APP-IDEAS.md` (once published)
- [ ] (Optional) Create `SKILL.md` for ClawHub publishing

### SKILL.md Template

```markdown
# Your App Name

**One-line description of what it does.**

## Features

- Feature 1
- Feature 2

## Usage

1. Press PTT to start
2. [Your instructions]

## Author

Built by Anth · structuredforgrowth.com
```

---

## 7. Deployment

### Before Commit

```bash
# Check for console errors
grep -r "console.log\|console.error" my-new-app/index.html | wc -l  # should be 0 in prod

# Verify all relative paths work
grep 'src="' my-new-app/index.html | grep -v '../../shared'
```

### Publishing

```bash
# Add to git
git add my-new-app/

# Commit with app name
git commit -m "Add my-new-app — [tagline]"

# (Future) Push to GitHub
git push origin main

# (Future) Deploy to Cloudflare Pages
# Tip jar + your app are now live at your gallery URL
```

---

## 8. Monetization Reminder

✅ **Tip jar is automatic.** Every app has it built-in.

Users see "☕ Support this creation" when they hold PTT for 800ms. The tip jar shows:
- PayPal: paypal.me/r1warren
- Venmo: @ajnow
- CashApp: $ajnow

**Update the handles in `shared/r1-tipjar-integration.js` if you want your own accounts someday.**

---

## 9. Future Enhancements (Optional)

### Add Self-Hosted Backend Support

```javascript
const gatewayClient = new R1BackendClient({
  gateway: 'https://gateway.yourdomain.com',
  deviceSecret: localStorage.getItem('gateway_secret'),
});

// Use it
const result = await gatewayClient.llm({ prompt: '...' });
```

### Add XP/Stats Tracking

```javascript
const stats = new R1StatsEngine({
  appId: 'my-new-app',
  userId: R1.deviceId,
});

stats.recordAction('completed_task', { value: 10 });
stats.showStatsPanel();
```

---

## Common Mistakes to Avoid

❌ **Don't:** Skip loading the shared scripts
- ✅ **Do:** Always include r1-sdk-helpers.js, r1-tipjar.js, r1-tipjar-integration.js

❌ **Don't:** Use `console.log()` in production
- ✅ **Do:** Use `speak()` to give feedback to users

❌ **Don't:** Add features beyond the scope
- ✅ **Do:** Build one focused thing that works well

❌ **Don't:** Hardcode secrets or API keys
- ✅ **Do:** Use localStorage for user secrets, environment variables for server secrets

❌ **Don't:** Forget to update hints in `.hint` element
- ✅ **Do:** Tell users what buttons do: "PTT = action · scroll = navigate"

---

## Quick Start

```bash
# 1. Copy template
cp -r app-template my-awesome-app

# 2. Edit index.html
# - Change title, icon, description
# - Implement your logic in the <script> section

# 3. Test in browser
# - Load file:// or serve locally
# - Check console for errors

# 4. Commit
git add my-awesome-app/
git commit -m "Add my-awesome-app — [one-liner]"
```

That's it! Tip jar, stats tracking, and all supporting infrastructure are already baked in. 🚀

---

**Questions?** Check `pitch-to-deck/index.html` for a more complex reference implementation.
