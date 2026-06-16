# Rabbit R1 Accessibility Guide
# rabbit-r1-skillz / docs / ACCESSIBILITY.md
# Last updated: June 2026
#
# The R1's hardware makes it uniquely capable as an assistive device.
# This guide covers: why the R1 works for disability, SDK patterns for
# accessible design, and the Sprint 7 accessibility app suite.

---

## Why the R1 is exceptional for assistive technology

The Rabbit R1 was not designed as an assistive device, but its hardware architecture
accidentally creates one of the most accessible AI interfaces available at any price point.

### Hardware advantages for disability

**1. Complete 1-handed operation**
The PTT button and scroll wheel are positioned so a single thumb can operate both.
A user holding the R1 in one hand can:
- Hold PTT with their thumb (press and release, or hold for long-press)
- Scroll up and down with the same thumb without repositioning
- Operate ALL core functions without touching the screen
- Never need to put the device down for any interaction

Veterans with single-arm amputation, users with hemiplegia, users with one functional
hand — the R1 works naturally for all of them.

**2. Voice-first by design**
Every core interaction can be voice-driven. A blind user can:
- Press PTT to speak → hear the response via speaker
- Scroll to navigate options → TTS announces each option
- Never need to look at the 240×282px screen for core functions
- Use the R1 as a complete AI interface without visual feedback

**3. Hardware microphone gate**
The microphone is physically gated by the PTT button. It is impossible for software
to activate the microphone without physical button press. This is not a software
permission — it is a hardware circuit.

For users with PTSD, paranoia, or trust concerns: this is a device that genuinely
cannot eavesdrop. The privacy guarantee is physical.

**4. Dedicated, always-ready device**
Unlike a phone, the R1 has no notifications, no social media, no lock screen to
navigate. PTT → speak → response. For users with cognitive challenges or anxiety,
reducing the friction to AI assistance is clinically meaningful.

**5. Physical form factor**
The R1 clips to a bag, belt, lanyard, or wheelchair pocket. It doesn't require a
table, two hands, or eye contact. It can be operated in motion, in the dark, or
without looking at it at all.

**6. LED visual feedback**
For deaf and hard-of-hearing users: the LED border (5px ring around the display) can
provide visual feedback for any state change without requiring audio. Full RGB color
means an infinite vocabulary of status signals.

---

## Academic research context

Several peer-reviewed studies establish the opportunity and challenge of voice AI for
disabled users:

**Voice AI adoption among visually disabled users (JMIR 2025, PMC12352795)**
- 39.0% non-adoption rate for digital voice assistants among visually disabled patients
  vs. 24.6% for non-disabled (P=.03) — a statistically significant gap
- Among those who adopt: 63.8% rely on them sometimes or always
- Implication: The barrier is adoption. Once visually disabled users start using voice
  AI, they become heavy reliant users. Remove the adoption barrier and you serve a
  highly engaged audience.

**Command accuracy for motor/cognitive impaired users (JMIR 2020, PMC7547392)**
- Users with motor, linguistic, and cognitive disabilities: 58.5% average command
  accuracy (SD 18.6%) with existing voice assistants (Google Home, etc.)
- Implication: Generic voice AI fails disabled users ~40% of the time. Purpose-built,
  domain-specific voice interfaces with shorter command vocabularies and confirmation
  flows will dramatically outperform.

**Practical implication:** A custom R1 Creation with:
- Simple, consistent command vocabulary (not free-form NLP)
- Explicit confirmation before actions
- Visual + audio feedback at every step
- Error recovery without starting over
...will outperform generic AI assistants for users with disabilities.

---

## Design patterns for accessible R1 creations

### Pattern 1: Voice-primary, screen-secondary

Accessible creations should work with the screen turned away from the user or
covered. Test your creation with your eyes closed. Every state transition must be
announced via TTS. The screen is for sighted companions or reference, not primary UI.

```javascript
// Every state change must announce itself
function setState(newState) {
  currentState = newState;
  render(); // update screen
  speak(STATE_ANNOUNCEMENTS[newState]); // announce to user
}

// Every list navigation must announce the current item
window.addEventListener('scrollUp', function() {
  selectedIndex = Math.max(0, selectedIndex - 1);
  render();
  speak(items[selectedIndex].label); // "Option 3 of 7: Call emergency contact"
});
```

### Pattern 2: Confirmation gate for destructive actions

Users with tremors, motor impairments, or cognitive challenges need a safety net.
Any irreversible action should require explicit confirmation.

```javascript
function confirmAction(actionLabel, onConfirm) {
  speak(`Confirm: ${actionLabel}. Press and hold PTT for 2 seconds to confirm.`);
  pendingAction = {
    confirm: onConfirm,
    timeout: setTimeout(() => {
      pendingAction = null;
      speak('Action cancelled.');
    }, 10000),
  };
}

window.addEventListener('longPressStart', function() {
  if (pendingAction) {
    clearTimeout(pendingAction.timeout);
    pendingAction.confirm();
    pendingAction = null;
  }
});
```

### Pattern 3: Input de-bouncing for tremor users

The PTT button and scroll wheel can double-fire for users with unsteady grip.

```javascript
const DEBOUNCE_MS = 200; // configurable 50–2000ms
let lastPTT = 0;
let lastScroll = 0;

window.addEventListener('sideClick', function() {
  const now = Date.now();
  if (now - lastPTT < DEBOUNCE_MS) return; // absorb tremor double-fire
  lastPTT = now;
  handlePTT();
});

window.addEventListener('scrollUp', function() {
  const now = Date.now();
  if (now - lastScroll < DEBOUNCE_MS) return;
  lastScroll = now;
  handleScrollUp();
});
```

### Pattern 4: Phrase library with fast selection

For AAC and low-motor-control use cases: pre-loaded phrases selected by scroll +
PTT is faster and more reliable than free-form voice input.

```javascript
const PHRASES = {
  greetings: ['Hello', 'Goodbye', 'Yes', 'No', 'Please', 'Thank you'],
  needs:     ['Water', 'Food', 'Bathroom', 'Rest', 'Pain', 'Medicine'],
  emergency: ['Call 911', 'I need a doctor', 'Call my emergency contact'],
};

// Show phrase on screen before speaking — user can confirm visually
function previewPhrase(phrase) {
  displayEl.textContent = phrase; // large text, high contrast
  displayEl.style.fontSize = '18px';
  // PTT will speak it
}

window.addEventListener('sideClick', function() {
  speak(currentPhrase); // speaks for the user at full volume
});
```

### Pattern 5: LED status vocabulary

Deaf and hard-of-hearing users can monitor status via LED color without audio.
Establish a consistent color vocabulary and document it clearly.

```javascript
// Consistent LED vocabulary (use the same colors across all accessibility apps)
const LED = {
  READY:      { color: '#639922', meaning: 'Ready / OK / Listening' },
  SPEAKING:   { color: '#378ADD', meaning: 'Device is speaking now' },
  WAITING:    { color: '#EF9F27', meaning: 'Processing / please wait' },
  ALERT:      { color: '#E24B4A', meaning: 'Alert / emergency / error' },
  BREATHING:  { color: '#1D9E75', meaning: 'Breathing exercise active' },
};

// Pulse to indicate temporary state
function pulseForSpeech(durationMs) {
  setLED(LED.SPEAKING.color);
  setTimeout(() => setLED(LED.READY.color), durationMs);
}
```

### Pattern 6: Large-text, high-contrast display

The 240×282px display is small but usable for low-vision users with the right settings.

```css
/* Low-vision optimized base styles */
body {
  background: #000000;
  color: #FFFFFF;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.primary-content {
  font-size: 18px;
  font-weight: 700;
  color: #FFFFFF;
}

.status-bar {
  font-size: 12px;
  color: #AAAAAA;
  /* Minimum: avoid <12px at all times */
}

/* High contrast interactive elements */
button, .selectable {
  background: #222222;
  border: 2px solid #FFFFFF;
  border-radius: 4px;
  min-height: 44px; /* WCAG minimum touch target */
  color: #FFFFFF;
  font-size: 16px;
}

.selected {
  background: #FFFFFF;
  color: #000000; /* Inverted for clear selection */
}
```

### Pattern 7: Shake-to-activate for crisis access

Emergency and crisis features should be accessible without navigating any UI.

```javascript
function initCrisisShake() {
  let px = null, py = null, pz = null;
  let canActivate = true;

  window.addEventListener('devicemotion', function(e) {
    const a = e.accelerationIncludingGravity;
    if (!a) return;
    const x = a.x || 0, y = a.y || 0, z = a.z || 0;
    if (px !== null) {
      const jmag = Math.sqrt(
        Math.pow(x-px,2) + Math.pow(y-py,2) + Math.pow(z-pz,2)
      );
      if (jmag > 8 && canActivate) {
        canActivate = false;
        activateCrisisMode();
        setTimeout(() => canActivate = true, 3000); // 3s cooldown
      }
    }
    px = x; py = y; pz = z;
  });
}
```

---

## Sprint 7 — Accessibility Suite (quick reference)

See [SPRINT-PLAN.md](SPRINT-PLAN.md) for full specifications.

### 7-A: VoiceGuide
**Serves:** Blind / low-vision users
**Core function:** Camera + LLM vision describes the environment in real time. GPS
navigation. Text reading from any surface.
**Key APIs:** Camera, GPS, PTT, TTS, LLM channel, OpenClaw bridge
**Files:** `voice-guide/`

### 7-B: CaptionMirror
**Serves:** Deaf / hard-of-hearing users
**Core function:** Real-time speech captioning on screen. Pre-loaded phrase library
for the user to speak through. LED alerts for sounds.
**Key APIs:** PTT (voice capture), TTS (speak for user), LED, storage
**Files:** `caption-mirror/`

### 7-C: SteadyMode
**Serves:** Tremor, limited grip, amputees, motor impairment
**Core function:** Universal input accessibility layer. Debouncing, confirmation gates,
voice confirmation, single-hand mode.
**Key APIs:** PTT, scroll, accelerometer, LED, TTS
**Files:** `steady-mode/`

### 7-D: CrisisCompanion
**Serves:** PTSD, anxiety, veterans in crisis, general mental health
**Core function:** Shake-to-activate crisis support. Guided breathing with LED. Crisis
line quick-dial. Grounding exercises. Safety planning.
**Key APIs:** Accelerometer (shake), PTT, LED, TTS, OpenClaw bridge
**Files:** `crisis-companion/`

### 7-E: VoiceAAC
**Serves:** Non-verbal / speech impaired users (ALS, laryngectomy, selective mutism,
non-verbal autism, severe stuttering)
**Core function:** AAC device. Scroll-wheel phrase selection + PTT to speak. Faster
than any other R1 interaction pattern.
**Key APIs:** Scroll, PTT, TTS, storage
**Files:** `voice-aac/`

---

## Veteran-specific accessibility notes

Veterans with service-related disabilities represent a strong fit for R1 accessibility
tools. Specific conditions and R1 applicability:

### Single-limb amputees (upper extremity)
- **R1 fit:** Excellent. The device requires only one hand to operate fully.
- **Relevant apps:** SteadyMode (grip assistance), VoiceAAC (1-hand phrase selection),
  CrisisCompanion (1-hand mental health access), VetVault (1-hand VA navigation)
- **Mount options:** Belt clip, lanyard, magnetic wrist mount (3rd party)
- **Operation pattern:** Device in palm, thumb operates PTT and scroll wheel

### PTSD / MST (Military Sexual Trauma)
- **R1 fit:** Very good. Hardware mic gate eliminates eavesdropping concern.
  Private, voice-primary interface.
- **Relevant apps:** CrisisCompanion (grounding, breathing, crisis lines), BattleBuddy
  (peer check-in), VetVault (benefits navigation without phone calls)
- **Privacy advantage:** Mic gate means R1 physically cannot record without PTT held

### TBI (Traumatic Brain Injury)
- **R1 fit:** Good. Simplified, single-purpose interface reduces cognitive load.
- **Relevant apps:** VoiceAAC (simple phrase selection), MemoryPal (voice-based memory
  capture and retrieval), MedicationGuard (reminder with confirmation)
- **Design note:** TBI users benefit from consistent, predictable interaction patterns.
  Avoid surprising state changes. Always announce what's happening.

### Vision impairment (combat-related)
- **R1 fit:** Excellent with purpose-built apps. No built-in screen reader.
- **Relevant apps:** VoiceGuide (camera + LLM for environment description), CaptionMirror
  (reading text), VoiceAAC (if speech also affected)
- **Note:** VoiceGuide provides what the built-in R1 system lacks entirely

### Hearing impairment (acoustic trauma)
- **R1 fit:** Good. LED provides visual status. Screen shows captions.
- **Relevant apps:** CaptionMirror (captions + speaking phrases), CrisisCompanion
  (LED-guided breathing)
- **Note:** Volume is fixed at R1 speaker level — no haptic output currently

---

## Distribution strategy for accessibility apps

### Organizations to reach
- Blinded Veterans Association (BVA) — blindveterans.org
- Wounded Warrior Project — woundedwarriorproject.org
- DAV (Disabled American Veterans) — dav.org
- Paralyzed Veterans of America — pva.org
- American Foundation for the Blind — afb.org
- National Federation of the Blind — nfb.org

### Academic / research citations to include in documentation
- JMIR 2025 (PMC12352795): disability and voice AI adoption statistics
- JMIR 2020 (PMC7547392): command accuracy for motor/cognitive impaired users
- WCAG 2.2 AA guidelines — our minimum accessibility standard for all apps

### Community channels
- r/disability — post accessibility apps here
- r/blindtech — tech for blind users
- r/PTSD — CrisisCompanion + BattleBuddy
- r/veterans — all veteran-specific tools
- r/amputee — SteadyMode + VoiceAAC
- r/deaf — CaptionMirror
- r/vets4vets — veteran community

### Press angle
"First accessibility suite for the Rabbit R1" is a story. The narrative of an
$199 AI device becoming an assistive technology companion is compelling for:
- Tech media (The Verge, Wired, Ars Technica, 9to5Mac)
- Disability media (Disability Scoop, AFB AccessWorld)
- Veteran media (Military Times, Task & Purpose)

One good writeup in any of these puts the apps in front of thousands of qualified users.

---

## Accessibility development checklist

Before publishing any R1 creation:

- [ ] Screen-off test: Does the app work without looking at the screen?
- [ ] Eyes-closed test: Can a blind user complete all core tasks?
- [ ] One-hand test: Does the app work with only one thumb on PTT + scroll?
- [ ] Confirmation gates: Are all destructive/irreversible actions confirmed?
- [ ] TTS coverage: Does every state change announce via TTS?
- [ ] LED coverage: Does every state change have a LED signal?
- [ ] High contrast: Does the UI meet WCAG 2.2 AA contrast ratios?
- [ ] Touch targets: Are all touch targets ≥44×44px?
- [ ] Font size: Is minimum font size ≥12px? Important text ≥16px?
- [ ] Error recovery: Can users recover from input errors without restarting?
- [ ] Crisis escalation: Does the app surface crisis resources if needed?
