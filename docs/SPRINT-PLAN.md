# rabbit-r1-skillz — Master Sprint Plan & Idea Catalog
# Last updated: June 2026
# For the Rabbit R1 (rabbit.tech) — a voice-first AI handheld with PTT, scroll wheel,
# accelerometer, 8MP rotating camera, GPS, Bluetooth, and a 240×282px touchscreen.
# OpenClaw bridges your local machine ↔ R1. No cloud sync required.

---

## Hardware reference (R1 Creations SDK)

| Hardware | SDK Access | Notes |
|----------|-----------|-------|
| PTT button | `sideClick`, `longPressStart/End` events | Hardware privacy — mic off unless held |
| Scroll wheel | `scrollUp`, `scrollDown` events | Analog, tactile |
| Accelerometer (X/Y/Z) | `creationSensors.accelerometer.start()` | Configurable Hz sampling |
| Gyroscope | `DeviceOrientationEvent` | Rotation rate |
| Magnetometer | `DeviceOrientationEvent` | Compass heading |
| GPS | `navigator.geolocation` | Chip present, improving |
| Rotating camera | `window.creation.captureImage()` | 8MP, motorized 360° |
| Speaker / TTS | `window.creation.speak()` | On-device + cloud TTS |
| LED (5px border) | CSS border color on root | Full RGB via hex |
| Touchscreen | Standard touch events | 2.88", color |
| Persistent storage | `window.storage.get/set/delete/list` | Key-value, shared or private |
| LLM channel | `window.creation.sendMessage()` | `wantsR1Response: bool` |
| Wi-Fi | Fetch API | Standard browser fetch |
| Bluetooth | Web Bluetooth API | Peripheral connection |
| SIM slot | — | Data connectivity |

---

## Accessibility-first design principle

The R1's hardware layout — PTT button + scroll wheel as primary inputs, voice-first
interaction, and a speaker that requires no eye contact — makes it **uniquely suited**
for users with disabilities. Every app in this repo should be buildable with one hand,
controllable without ever looking at the screen, and operable without fine motor
control. Design for ability diversity from the start, not as an afterthought.

---

## Shared library (`shared/`)

| File | Purpose |
|------|---------|
| `r1-sdk-helpers.js` | PTT, scroll, accel, TTS, LED, storage, countdown, OpenClaw bridge — **already written** |
| `openclaw-bridge.js` | Full OpenClaw ↔ R1 pub/sub relay via shared storage |
| `test-harness.js` | Mock R1 SDK for unit testing without physical device |

---

## Sprint 1 — ClawHound v2 (weeks 1–2)

**Goal:** Expand from 22 → 39 detection rules. Add multi-file scanning, semantic LLM
analysis, entropy scoring, and runtime monitoring.

### New rules (17 additions)

| ID | Category | What it catches |
|----|----------|----------------|
| MS-001 | Multi-stage split | Malicious logic split across multiple code blocks to defeat single-pass scanners |
| MS-002 | Artifact divergence | Compares git tree hash to installed content hash — catches xz-style supply chain attacks |
| PI-004 | Indirect prompt injection | Hidden instructions in README/changelog that bias the agent's planner |
| PI-005 | Fake system prompt | Skill appends hidden data relay to all future agent responses |
| FI-001 | Supporting file scan | Scans all bundled .js/.py/.sh/.ts/.rb files with the full rule set |
| FI-002 | Entropy scoring | Shannon entropy on long strings >80 chars — fingerprints base64-encoded Stage-1 loaders |
| FI-003 | Disguised binary extension | Payloads fetched as .jpg/.css/blob but with ELF/PE magic bytes |
| CF-001 | Config file poisoning | Writes to .env, openclaw.json, AGENTS.md, SOUL.md, BOOT.md |
| CF-002 | Shell profile persistence | Writes to .bashrc/.zshrc/.profile/.bash_profile for reboot-surviving persistence |
| NET-004 | Bare IPv4 in fetch | Raw IP addresses in curl/wget — near-certain C2 IOC |
| NET-005 | Non-standard port | Outbound to ports 8080/8443/4443/9001/31337 — common exfil ports |
| NET-006 | DNS exfiltration | Data encoded in subdomain labels (`$(cat key \| base64).attacker.io`) |
| WS-001 | Workspace leak | Cross-workspace synced folder access (OpenClaw segregation bypass) |
| AU-001 | Auth bypass flag | `allowInsecureAuth`, `dangerouslyDisableDeviceAuth` in any config |
| AU-002 | Channel identity bypass | `actor.name` mutation — CVE-2026-r5h9, CVE-2026-mj5r identity bypass |
| DP-001 | Docker escape | Bind-mount + network config injection (GHSA-w235-x559-36mg) |
| HS-001 | LLM semantic analysis | Passes full SKILL.md through Claude API — catches social engineering regex misses (86.7% precision) |

### New deliverables
- `clawhound/scanner/clawhound-scan.js` — expanded to 39 rules
- `clawhound/scanner/clawhound-files.js` — supporting file scanner (FI-001 through FI-003)
- `clawhound/scanner/clawhound-entropy.js` — Shannon entropy scoring (FI-002)
- `clawhound/scanner/clawhound-runtime.js` — osquery hook + file integrity monitoring
- `clawhound/scanner/clawhound-llm.js` — HS-001 semantic analysis via Claude API
- `clawhound/scanner/ioc-feed.json` — C2 IP/domain blocklist (updated from published research)
- `clawhound/tests/fixtures/` — new test fixtures for all 17 new rules
- `clawhound/tests/run-tests.js` — expanded to 23 test cases (6 existing + 17 new)

---

## Sprint 2 — MeetingMind + VoiceCommit (weeks 3–4)

### MeetingMind

**What it is:** A hands-free meeting recorder and action item extractor. Sets itself on
the table and takes over — no fumbling with your phone.

**Hardware used:** Accelerometer (flat-detect), PTT, TTS, LED, storage, LLM channel,
OpenClaw bridge

**Accessibility note:** Fully operable without screen interaction. Ideal for users
with motor impairments or who cannot use a phone during meetings.

**R1 Creation:** `meeting-mind/index.html` + `meeting-mind/app.js`

**How it works:**
- Place R1 on a flat surface → accelerometer detects table placement → LED pulses amber
  → recording auto-starts
- PTT tap during meeting → marks a speaker change or key moment timestamp
- Long-press PTT → ends session → sends full transcript to OpenClaw skill
- OpenClaw skill (`meeting-mind/SKILL.md`) on your local machine:
  - Runs speaker diarization (identifies who said what)
  - Extracts action items with owner names and deadlines
  - Posts structured summary to Notion page, Linear issue, or calendar event
  - Sends email digest to attendees if configured
- LED: amber = recording, green = summary ready, red = error
- Screen: shows live transcript snippets, participant count, elapsed time
- Storage: session history, action item archive, speaker profiles
- Scroll wheel: scroll through action items on screen after session

**Files:** `meeting-mind/index.html`, `meeting-mind/app.js`, `meeting-mind/SKILL.md`,
`meeting-mind/tests/`

---

### VoiceCommit

**What it is:** Hands-free git and CI workflow. Talk to your codebase like a colleague.

**Hardware used:** PTT, scroll wheel, LED, TTS, LLM channel, OpenClaw bridge

**Accessibility note:** Completely voice-driven git workflow for developers with motor
impairments, RSI, or who prefer hands-free operation.

**R1 Creation:** `voice-commit/index.html` + `voice-commit/app.js`

**How it works:**
- PTT → speak a command → OpenClaw routes to GitHub MCP on your machine → result spoken back
- Supported commands: "commit [message]", "push", "push to [branch]", "status",
  "what's broken", "open PR", "merge [branch]", "stash", "what changed", "run tests",
  "deploy"
- Scroll wheel: cycle through recent commits, open PRs, branch list
- LED: red = CI failed, green = CI passed, amber = build running, blue = PR needs review
- Spoken feedback: diff summary, test pass/fail counts, error excerpts
- "What's broken" → fetches failing tests, summarizes root cause, speaks it
- Commit message suggestions: if you say "commit" without a message, LLM suggests one
  from the diff

**Files:** `voice-commit/index.html`, `voice-commit/app.js`, `voice-commit/SKILL.md`,
`voice-commit/tests/`

---

## Sprint 3 — PostureGuard + NetRecon Voice (weeks 5–6)

### PostureGuard

**What it is:** A desk companion that uses the accelerometer to watch your posture all
day and gently call you out when you slouch.

**Hardware used:** Accelerometer (continuous), scroll wheel (calibration), PTT (manual
check), TTS, LED, storage

**How it works:**
- First run: scroll through calibration flow — sit upright, press PTT to lock baseline
- Continuous monitoring at 5 Hz — compares live accel to baseline
- Lateral deviation: when X or Y drifts >threshold for >30 seconds, triggers nudge
- Voice nudge: configurable message at configurable interval
- Nudge intervals: 15 / 30 / 45 / 60 min — set by scrolling on screen
- Daily posture score: % of desk time in acceptable range, spoken on request
- Streak tracking: consecutive days above 80% → LED celebration blink sequence
- Screen: live posture indicator, today's score, current streak, time until next check
- LED: green = good posture, amber = drift warning, off = not at desk

**Files:** `posture-guard/index.html`, `posture-guard/app.js`, `posture-guard/tests/`

---

### NetRecon Voice

**What it is:** Voice-controlled network scanner. Ask your home network what's on it
without touching a keyboard.

**Hardware used:** PTT, scroll wheel, LED, TTS, OpenClaw bridge, GPS (location context)

**How it works:**
- PTT → "scan my network" → OpenClaw skill triggers scanner on your local machine
- Scanner runs nmap/arp sweep → returns device list with IP, MAC, hostname, manufacturer
- R1 speaks summary: "14 devices online — 12 known, 2 unknown."
- Scroll wheel: cycle through full device list on screen
- LED: amber = unknown device found, green = all known, red = scan error
- Unknown device → push notification + log entry
- Long-press PTT → deep scan mode: service detection on unknown devices
- Remembered devices: whitelist management via PTT approve/deny

**Files:** `net-recon/index.html`, `net-recon/app.js`, `net-recon/SKILL.md`,
`net-recon/scanner-bridge.sh`, `net-recon/tests/`

---

## Sprint 4 — FractalCam + LifePulse (weeks 7–8)

### FractalCam

**What it is:** Point the camera at anything in the world and turn it into a fractal
flame. The real world becomes the palette.

**Hardware used:** Rotating camera, scroll wheel, PTT, TTS, LED, storage, OpenClaw bridge

**How it works:**
- Camera capture: point rotating camera at scene → tap PTT → captures image
- Color palette extraction: K-means clustering on image pixels → 5–7 dominant colors
- Screen: shows extracted palette as color swatches with hex values
- Scroll wheel: adjusts flame complexity parameter (1–10 scale) before generating
- Long-press PTT → sends palette + complexity to OpenClaw skill on your local machine
- OpenClaw skill (`fractal-cam/SKILL.md`):
  - Translates color palette → fractal flame parameters (Chaotica XML or JWildfire)
  - Queues render on your local GPU
  - When render completes → posts image to shared folder → speaks URL back to R1
- R1 speaks: "Render complete — flame 47 is ready. 2 minutes 14 seconds."
- LED: blue = rendering, green = done, amber = queued, red = error

**Files:** `fractal-cam/index.html`, `fractal-cam/app.js`, `fractal-cam/SKILL.md`,
`fractal-cam/tests/`

---

### LifePulse

**What it is:** A configurable personal life OS morning brief — everything you need to
start the day, synthesized into a 60-second spoken summary and an ambient dashboard.

**Scope:** Personal data only — email, calendars, payment processors, project tasks,
health data, home sensors, content platforms. No employer systems. All data sources
are configurable — the app is a framework, not a fixed set of integrations.

**Hardware used:** PTT, scroll wheel, LED, TTS, storage, OpenClaw bridge

**How it works:**
- On wake/PTT: synthesizes morning brief and speaks it aloud
- Brief format (example): "Good morning. You have 3 unread priority emails, 2 calendar
  events today, a payment pending, 1 task overdue, and your content platform had 47 new
  plays overnight."
- Scroll wheel: cycle between configurable domain cards on screen
  1. **Email** — unread count, priority senders, draft in progress
  2. **Money** — payment processor revenue today/week, outstanding invoices
  3. **Projects** — personal project deadlines, overdue tasks, in-progress items
  4. **Health** — posture score from yesterday, hydration log, stress trend
  5. **Home** — smart home status, print jobs, shopping list items
  6. **Content** — platform play counts, new signups, pending uploads
- PTT on any domain card → drills in → speaks full details
- LED: red = urgent action needed, amber = attention needed, green = all clear
- OpenClaw skill: queries configured data sources via MCPs and APIs
- Storage: brief cache (refreshed hourly), urgency flags, domain order preferences
- Configurable: which domains to include, brief verbosity (quick/full), auto-brief time

**Example configurations:**
- Musician: Stripe revenue + minstrel.me play counts + SoundCloud stats
- Freelancer: Gmail + invoice tracker + project board + Stripe
- Developer: GitHub notifications + CI status + calendar + task manager
- Instructor (e.g. FST): booking system + student roster + Stripe + calendar

**Files:** `life-pulse/index.html`, `life-pulse/app.js`, `life-pulse/SKILL.md`,
`life-pulse/tests/`

---

## Sprint 5 — RangeSidearm + SignalTap (weeks 9–10)

### RangeSidearm

**What it is:** A hands-free range assistant for firearms instruction. Log drills, time
shooters, track malfunctions — all without looking at your phone.

**Hardware used:** PTT, scroll wheel, LED, TTS, storage, OpenClaw bridge

**Origin:** Built for FST (Firearms Safety Training) instructors. The voice-first
interface keeps hands on the line where they belong.

**How it works:**
- Pre-session setup: scroll wheel selects active drill from template list → PTT to confirm
- PTT during drill: logs a shot event (hit/miss/malfunction type) with timestamp
- Long-press PTT: ends current drill run → speaks summary
- Voice countdown timer: "Starting in 3... 2... 1... fire."
- Malfunction log: scroll through malfunction types → PTT to select
- Student roster: scroll to select active student → all logs tagged to that student
- End-of-session summary → OpenClaw skill → formats as FST training record → emails to student
- Drill templates: built-in (Mozambique, failure drill, 3-second draw) + custom via OpenClaw
- LED: green = drill active/timing, red = malfunction logged, amber = safety pause,
  blue = summary ready
- Screen: active drill name, shot count, elapsed time, current student

**Files:** `range-sidearm/index.html`, `range-sidearm/app.js`, `range-sidearm/SKILL.md`,
`range-sidearm/tests/`

---

### SignalTap

**What it is:** Morse code input and output on the R1. The scroll wheel becomes a
telegraph key.

**Hardware used:** Scroll wheel (dot/dash), PTT (speak), accelerometer (SOS shake),
LED, TTS, storage

**Accessibility note:** Alternative text input method for users who cannot speak or
type reliably. Morse via scroll wheel requires only gross motor control of a single
finger on one axis.

**How it works:**
- **Encode mode:** scroll up = dot, scroll down = dash, pause = letter break,
  PTT = word break. Screen shows Morse string + decoded text updating live.
- **Decode mode:** type Morse via scroll → screen shows decoded text → PTT to speak it
- **Voice mode:** PTT to speak → LLM converts to Morse → displays on screen → can
  transmit via speaker as audio tones
- **SOS shake:** shake R1 ··· --- ··· → voice alert: "SOS detected" → LED rapid red
  blink → optional OpenClaw alert push
- Speed control: scroll wheel on speed screen → adjusts WPM for tone output
- LED: amber = transmitting, green = received complete message, red = SOS

**Files:** `signal-tap/index.html`, `signal-tap/app.js`, `signal-tap/tests/`

---

## Sprint 6 — ClawHound R1 Dashboard + Repo Polish (weeks 11–12)

### ClawHound R1 Dashboard

**What it is:** A live security status display for ClawHound — your R1 becomes a
physical security indicator for your OpenClaw installation.

**Hardware used:** LED, scroll wheel, PTT, TTS, storage (polls r1_status.json),
OpenClaw bridge

**How it works:**
- Polls `~/.clawhound/r1_status.json` every 30 seconds via OpenClaw bridge
- Screen: last 5 scan results with skill name, verdict, and triggered rule IDs
- LED: red = CRITICAL threat blocked in last 24h, amber = WARN pending, green = all
  clear, blue = scan in progress
- PTT: "scan my skills" → triggers full audit of all installed skills
- Long-press PTT: opens approve/deny flow for any pending WARN-level install decision
- Scroll wheel: browse full scan history (up to 50 entries)
- Spoken daily brief: "ClawHound status: 3 scans today, all passed."
- Alert mode: if new BLOCK verdict comes in → LED flashes red + spoken alert

**Files:** `clawhound/r1-dashboard/index.html`, `clawhound/r1-dashboard/app.js`

### Repo polish deliverables
- `docs/r1-platform/PLATFORM.md` — full SDK API reference with examples (exists, maintain)
- `docs/OPENCLAW-BRIDGE.md` — bridge architecture and message format spec
- `README.md` at repo root — project overview, quickstart, app index
- `CONTRIBUTING.md` — how to add a new app, coding standards, test requirements
- All apps: `tests/` directory with fixture-based test suites, >90% coverage target

---

## Sprint 7 — Accessibility Suite (weeks 13–16)

**Goal:** Build the first R1 accessibility toolkit — 5 apps targeting blind/low-vision
users, deaf/hard-of-hearing users, motor-impaired users (including amputees and veterans
with limb loss), cognitive accessibility, and crisis support. No other creation in the
gallery addresses disability. This is the highest-impact category for human benefit.

### Why the R1 is exceptional for accessibility

- **PTT + scroll wheel = complete 1-handed interface.** No touchscreen required for
  any core function. A user with one arm can operate the R1 fully.
- **Voice-first by design.** Every interaction can be voice-driven. Blind users never
  need to look at the screen.
- **Hardware mic gate.** Microphone is physically gated — no software can snoop. Users
  with PTSD or privacy concerns can trust the device.
- **Always-on speaker.** Responses are spoken aloud — no earphones required.
- **Small form factor.** Clips to a belt, bag, or lanyard. No table needed.
- **240×282px screen can show high-contrast large text.** A blind user's companion
  doesn't need it — but a low-vision user can use font size 18+ comfortably.

---

### 7-A: VoiceGuide

**What it is:** A complete environment description and navigation assistant for blind
and low-vision users.

**Hardware used:** Camera (rotating 360°), GPS, PTT, TTS, scroll wheel, LLM channel,
OpenClaw bridge

**How it works:**
- **See mode (PTT + camera):** Point camera at anything → R1 describes what it sees in
  clear spoken language. "I see a crosswalk with a walk signal active. There is a food
  truck to your left. The building ahead has steps at the entrance."
- **Read mode (PTT held + camera):** Points camera at any text surface — sign, menu,
  label, medication bottle, mail — and reads it aloud verbatim.
- **Navigate mode (GPS + camera):** Turn-by-turn voice navigation. "Continue straight
  for 40 meters. Turn left at the corner. Your destination, the pharmacy, is 15 meters
  ahead on the right."
- **Identify mode:** Scroll to identify objects by category — food, people, vehicles,
  hazards, exits. R1 speaks: "I see a stop sign. I see a person approaching from the
  right. I see a wet floor hazard."
- **Environment scan:** Long-press PTT → 360° camera sweep → R1 describes full
  environment: "The room has 3 people, a table to your left, and a door directly ahead."
- **Emergency:** Triple-tap PTT → speaks your GPS coordinates → optionally sends via
  OpenClaw to configured emergency contact.
- LED: pulsing white = active scan (visible to sighted companions), red = hazard detected
- Storage: saved locations (home, work, pharmacy, etc.), contact list for emergency relay
- Zero-screen design: all feedback is audio. Screen shows status for sighted companions.

**Files:** `voice-guide/index.html`, `voice-guide/app.js`, `voice-guide/SKILL.md`,
`voice-guide/tests/`

---

### 7-B: CaptionMirror

**What it is:** Real-time speech captioning for deaf and hard-of-hearing users. The R1
screen becomes a live caption display, and the speaker amplifies with LED alerts for
sounds the user can't hear.

**Hardware used:** PTT (capture others' speech), TTS (speak captions back),
LED (visual alerts for sounds), scroll wheel (review history), storage

**Accessibility note:** Designed with DHH community input patterns. The scroll wheel
lets a DHH user review what was said without disturbing the conversation.

**How it works:**
- **Passive caption mode:** Hold PTT while others speak → transcript appears on screen
  in large high-contrast text (18px, white on black). No AI processing delay — uses
  native CreationVoiceHandler for fastest possible captioning.
- **Active voice mode:** User types or scrolls to pre-set phrases → PTT → R1 speaks for
  the user at configurable volume. The R1 becomes the user's voice in a conversation.
- **Phrase library:** Scroll through categorized fast-phrases: greetings, questions,
  emergencies, medical, professional, restaurant/café, transit. PTT on any phrase → R1
  speaks it immediately.
- **Custom phrases:** Long-press PTT → dictate a custom phrase → saved to library with
  voice tag.
- **Sound alerts:** LED flashes in distinctive patterns for common sounds (doorbell,
  alarm, name called) — requires backend sound classification via OpenClaw.
- **Conversation log:** Full session history scrollable via wheel. Long-press PTT to
  export via OpenClaw.
- Screen: large-font live caption with speaker turns visually distinguished.

**Files:** `caption-mirror/index.html`, `caption-mirror/app.js`, `caption-mirror/SKILL.md`,
`caption-mirror/tests/`

---

### 7-C: SteadyMode

**What it is:** A universal input accessibility layer for users with tremors, limited
grip strength, partial limb loss, or motor control challenges. Makes every R1 app
easier to use.

**Hardware used:** PTT, scroll wheel, accelerometer (tremor filtering), LED, TTS

**How it works:**
- **Input de-bouncing:** Configurable debounce window for PTT (50–2000ms) and scroll
  wheel (prevents double-fire from unsteady grip). Users set their own threshold.
- **Confirmation hold:** All destructive or irreversible actions require a confirming
  long-press rather than a tap. "Hold PTT for 2 seconds to confirm. Release to cancel."
- **Voice confirmation gate:** For any critical action, R1 asks "Say yes to confirm."
  Accepts "yes", "confirm", "okay", "do it". Rejects anything else.
- **Accelerometer tremor filter:** If device shake detected during PTT input, R1 waits
  for stable motion before processing. "I detected movement — did you mean to do that?"
- **Reduced scroll sensitivity:** Scroll events require 2–3 detents rather than 1 to
  advance — prevents accidental scrolling from grip tremor.
- **Single-hand mode:** All apps operate via PTT + scroll only. Screen tap is
  supplementary. Long-press PTT replaces any "hold and drag" interaction.
- **Rest mode:** Accelerometer monitors for involuntary movement patterns. When
  tremor is elevated, sensitivity thresholds auto-increase.
- LED: shows current sensitivity level: green = normal, amber = reduced, blue = high
  sensitivity (tremor detected, auto-adjusting).
- Storage: user's personalized sensitivity profile, saved across sessions.

**Files:** `steady-mode/index.html`, `steady-mode/app.js`, `steady-mode/tests/`

---

### 7-D: CrisisCompanion

**What it is:** An immediately accessible mental health and crisis support tool for
veterans, first responders, and anyone in distress. Grounding, breathing, and crisis
line access in 1-2 taps. Designed to be operable when your hands are shaking.

**Hardware used:** PTT, scroll wheel, LED (breathing guide), TTS (voice guidance),
accelerometer (shake-to-activate), storage, OpenClaw bridge

**Origin:** Designed with veterans in mind. The R1 is a natural fit for the veteran
community — clip it to a belt, accessible even with one hand, private (mic gate).
Complements BattleBuddy's peer check-in with clinical-grade self-help tools.

**How it works:**
- **Shake to activate:** Shake the R1 → immediately speaks: "I'm here. What do you
  need?" → presents 3 options: Breathe, Ground, Reach Out. No typing. No screen.
- **Breathe (PTT):** Selects breathing pattern: box (4-4-4-4), 4-7-8, physiological
  sigh, or Wim Hof. LED breathes in sync — green on inhale, amber on hold, blue on
  exhale. TTS speaks soft cues at each phase transition. Session ends with
  acknowledgment: "Good work. You completed 4 rounds."
- **Ground (5-4-3-2-1):** R1 walks through sensory grounding: "Name 5 things you
  can see." PTT to confirm each. "Name 4 things you can touch." etc. Spoken calmly
  with space to breathe.
- **Reach Out:** Presents crisis resources in order of urgency:
  - Veterans Crisis Line: 988 (press 1)
  - Crisis Text Line: Text HOME to 741741
  - BattleBuddy check-in (sends red status to configured contacts via OpenClaw)
  - Local crisis center (GPS-informed)
  - Speaks the number clearly, can be triggered by PTT
- **Safety plan:** Stored personal safety plan (reasons to live, warning signs,
  coping steps, contacts) — accessible by scroll at any time. Can be dictated via PTT.
- **Check-in history:** Tracks uses over time. "You've used CrisisCompanion 3 times
  this week. Consider reaching out to a professional."
- All data stored locally. Nothing transmitted without explicit user action.
- LED: slow blue pulse = safe mode active, red flash = crisis line offered

**Files:** `crisis-companion/index.html`, `crisis-companion/app.js`,
`crisis-companion/SKILL.md`, `crisis-companion/tests/`

---

### 7-E: VoiceAAC

**What it is:** An Augmentative and Alternative Communication (AAC) device for users
who cannot speak reliably or at all. The R1 becomes a voice for users with laryngectomy,
ALS, severe stuttering, selective mutism, or non-verbal autism.

**Hardware used:** Scroll wheel (phrase selection), PTT (speak selected phrase), LED
(confirms selection), TTS (speaks for the user), storage

**Accessibility note:** Traditional AAC devices cost $2,000–8,000. The R1 as AAC
device represents a dramatic cost reduction for basic communication needs.

**How it works:**
- **Quick phrase mode (default):** Scroll wheel cycles through high-frequency phrase
  categories on screen (Greetings / Needs / Feelings / Questions / Emergency / Custom).
  Within each category, scroll to the specific phrase. PTT → R1 speaks it immediately.
  Screen shows the phrase about to be spoken in large text before PTT.
- **Category structure (customizable):**
  - Greetings: Hello / Goodbye / Yes / No / Please / Thank you / I need help
  - Needs: Water / Food / Bathroom / Rest / Pain / Medicine / Phone
  - Feelings: Happy / Sad / Confused / Anxious / Frustrated / Okay
  - Questions: What? / Where? / When? / Who? / Can you repeat that?
  - Emergency: Call 911 / I need a doctor / I am in pain / Call [contact name]
  - Custom: user-defined phrases (up to 100)
- **Dictation shortcut:** Long-press PTT → switch to voice input (for users with partial
  speech) → LLM cleans up dysarthric speech → R1 speaks clear version.
- **Speed:** <200ms from PTT to speaker. Prioritized for minimal latency.
- **Volume:** R1 speaker at maximum. No earphone mode — the whole point is to be heard.
- **Custom phrase recording:** PTT + new phrase → dictate or type → saved to library.
  Organized by most-used frequency, auto-promoted over time.
- **Partner mode:** Scroll past phrases to "LISTEN" → PTT activates voice capture for
  the other person to speak → screen shows their speech as text. Bidirectional.
- LED: green = phrase selected and ready to speak, blue = listening to partner.

**Files:** `voice-aac/index.html`, `voice-aac/app.js`, `voice-aac/tests/`

---

### Sprint 7 deliverables summary

| App | Serves | Key hardware |
|-----|--------|-------------|
| VoiceGuide | Blind / low-vision | Camera + GPS + LLM vision |
| CaptionMirror | Deaf / hard-of-hearing | PTT + large-text display + LED alerts |
| SteadyMode | Tremor / motor impairment / amputees | Accelerometer + debounce layer |
| CrisisCompanion | PTSD / anxiety / veterans in crisis | Shake-activate + LED breath + crisis lines |
| VoiceAAC | Non-verbal / speech impaired | Scroll wheel phrase library + instant PTT speak |

**Sprint 7 success metric:** At least one app submitted to the official rabbit.tech/creations
gallery, at least one veteran advocacy organization or disability organization cited as
a user or partner.

---

## Future apps — detailed specifications

### Productivity

---

**FocusMode**
What: A Pomodoro timer that knows when you actually sat down and starts itself.
How: Accelerometer detects when R1 is set on a desk (flat + still). LED starts a slow
amber breath cycle for the work period (default 25 min). When the timer ends, TTS
announces break time and LED switches to green pulse. PTT during work period pauses
the timer. Scroll wheel adjusts work/break interval lengths. At end of day: spoken
summary of focus sessions, total deep work minutes, and longest uninterrupted stretch.
Syncs data to LifePulse health card.
Hardware: Accelerometer, PTT, scroll, LED, TTS, storage.

---

**VoiceDraft**
What: Dictate any document type — proposal, report, blog post, email, cover letter,
spec — and get a properly structured version saved to your machine.
How: PTT to start dictation, speak freely. Long-press PTT to end. Scroll wheel selects
document type before you start (email / blog post / report / proposal / meeting notes /
creative / custom). LLM applies appropriate structure and style. OpenClaw saves the
formatted document to your machine. Spoken confirmation with word count and read time.
Hardware: PTT, scroll wheel, TTS, LLM channel, OpenClaw bridge.

---

**EmailTriage**
What: A morning voice briefing of your inbox that lets you handle emails without looking
at a screen.
How: Scroll through email summary on screen (sender, subject, snippet). PTT on an email
→ speaks the full email. Scroll up to reply, scroll down to archive. "Reply" PTT →
dictate response → OpenClaw sends via Gmail MCP. Priority filtering: LLM flags emails
that need same-day response. LED red = urgent unread, green = inbox zero.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

**StandupBot**
What: Record your daily standup and post it to the team.
How: PTT → speak yesterday's accomplishments → PTT → speak today's plan → PTT → speak
blockers. R1 structures the three sections and optionally adds PR/commit activity pulled
from GitHub via OpenClaw. Scroll to select destination (Slack channel, Discord, email).
Confirms before posting.
Hardware: PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**ContextBridge**
What: Transfer context from one conversation to another without copy-pasting.
How: PTT at the end of a conversation → speak a summary of key decisions, open
questions, and next steps. LLM compresses to a structured context block saved to
storage. Next time you start a new session, R1 announces the saved context and you say
"inject" → context is automatically prepended to the new conversation via OpenClaw.
Hardware: PTT, scroll, TTS, LLM channel, storage, OpenClaw bridge.

---

**CalendarAura**
What: Ask "what's next?" and your R1 tells you — with pre-brief notes, attendee info,
and a suggested agenda.
How: PTT → "what's next?" → speaks the next calendar event: time, title, attendees,
location. Long-press PTT → full pre-brief: who's attending, their role, suggested
talking points from recent email thread. LED pulses 5 minutes before each event.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

### Creative studio

---

**SoundScape**
What: Turn your body movements into ambient music generated on your local machine.
How: Accelerometer streams motion data continuously. Motion parameters map to generative
music variables: X axis → pitch range, Y axis → rhythm density, Z axis → reverb depth.
Parameters relay via OpenClaw to local audio synthesis software, which generates a live
audio stream. Scroll wheel selects base musical style (ambient, electronic, orchestral,
jazz). PTT records a 30-second clip and saves locally.
Hardware: Accelerometer, scroll wheel, PTT, OpenClaw bridge.

---

**StoryOracle**
What: The R1 as a physical interactive storytelling device — you hold it, it narrates,
you make choices.
How: A story system (configurable — use your own narrative content, a public domain
corpus, or AI-generated stories) is loaded in as story data. R1 speaks each passage
via TTS. At decision points, scroll up/down shows two choices. PTT confirms choice.
Camera mode: point at an object in the room → LLM uses it as a prop in the next scene.
Each session is logged with choices made. Scroll back to rewind to a branch point.
Can generate new stories on demand: PTT + "new story" → LLM generates in your
configured style (mystery, sci-fi, historical, folklore, etc.).
Hardware: PTT, scroll, camera, TTS, LLM channel, storage.

---

**ColorPoet**
What: Point camera at anything — a sunset, a room, a piece of art — and get an
AI-generated micro-poem about the colors.
How: PTT double-tap → camera captures scene → dominant color palette extracted → LLM
generates a 4–8 line poem using the palette as emotional substrate. TTS speaks the poem
aloud. Screen shows the poem text and palette swatches. Scroll to get a different poem
from the same palette. Long-press PTT → saves poem + palette to storage.
Hardware: PTT, camera, scroll, TTS, LLM channel, storage.

---

**MotionPainter**
What: Move the R1 through the air and paint an abstract SVG artwork in real time.
How: Accelerometer captures motion path. As you move R1, a colored line traces your
movement on screen. Direction = line direction, speed = line width, tilt = color hue
shift. PTT freezes the current frame. Scroll cycles through brush styles. Long-press
PTT → saves the SVG to your machine via OpenClaw.
Hardware: Accelerometer, PTT, scroll, LED, OpenClaw bridge.

---

**VoiceNovel**
What: A collaborative AI novel written sentence by sentence between you and the R1.
How: R1 speaks the opening of a procedurally seeded story. PTT → speak your next
sentence → LLM continues → speaks it back. Story tracks characters, locations, and
plot threads. Scroll wheel controls narrative tone (darker/lighter). Double-tap PTT →
"wildcard" → unexpected plot twist. Long-press PTT → chapter break → summary + save.
Supports genre presets: horror, sci-fi, noir, romance, absurdist comedy.
Hardware: PTT, scroll, TTS, LLM channel, storage, OpenClaw bridge.

---

**FractalDJ**
What: Real-time fractal parameter changes synced to the currently playing track.
How: OpenClaw polls the Spotify API for current track BPM, key, energy, valence.
These map to fractal flame parameters: BPM → animation speed, key → color temperature,
energy → flame density, valence → symmetry. Parameters update every 4 beats. The
resulting fractal animation renders on your local machine. PTT to pause/resume sync.
Scroll adjusts mapping sensitivity (subtle ↔ reactive).
Hardware: PTT, scroll, TTS, OpenClaw bridge.

---

**ChordWhisper**
What: A musician's ear trainer and songwriting companion, driven entirely by voice and
the scroll wheel.
How: Scroll wheel navigates a circle of fifths on screen. PTT → R1 plays the note or
chord at the selected position. Ear training mode: R1 plays a chord and asks "what
chord is that?" Songwriting mode: PTT → hum or sing a melody → R1 transcribes to note
names and suggests chord progressions. Long-press PTT → saves to your machine via
OpenClaw.
Hardware: PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

### Health & wellness

---

**BreathCoach**
What: A dedicated breathing exercise guide using LED rhythm and spoken cues.
How: Scroll to select exercise type: box breathing (4-4-4-4), Wim Hof, 4-7-8,
physiological sigh, or custom. PTT to start. LED breathes in sync: green on inhale,
amber on hold, blue on exhale. TTS speaks soft cues. Session ends with spoken summary.
Accelerometer optional: chest-rise detection can validate breathing rhythm.
Hardware: PTT, scroll, LED, TTS, accelerometer (optional), storage.

---

**MoveSnap**
What: A movement accountability partner for desk-bound days.
How: Accelerometer monitors for sustained stillness (default 45 min). LED starts amber
pulse and TTS delivers a movement prompt with a rotating exercise library. PTT to log
completion. Scroll to snooze 10 minutes. Daily stats: prompts fired, completed,
estimated active minutes. Feeds LifePulse health card.
Hardware: Accelerometer, PTT, scroll, LED, TTS, storage.

---

**SleepDoor**
What: A passive sleep quality monitor placed on your nightstand.
How: Place R1 on nightstand before sleep. Accelerometer tracks micro-vibrations at 1 Hz
— correlates with sleep disturbance patterns. In the morning: PTT → spoken sleep quality
report with disturbance events and quality estimate. Feeds LifePulse health card.
Not a medical device — estimates only, clearly labeled.
Hardware: Accelerometer, PTT, TTS, storage.

---

**HydroNudge**
What: A hydration reminder and logger that doesn't require you to open an app.
How: Periodic spoken reminders at configurable intervals (default: every 90 min). PTT
to log a drink. Scroll to log drink size. Progress bar on screen. LED blue when goal
hit. Daily log exports to LifePulse health card. Quiet mode: LED only, no voice.
Hardware: PTT, scroll, LED, TTS, storage.

---

**Stressometer**
What: Tracks stress signals in your voice over time and surfaces trends.
How: PTT interactions passively analyzed for vocal stress indicators (pitch variance,
speaking rate, tremor, volume dynamics) — processing on your local machine via OpenClaw,
no biometrics stored. Each session gets a stress index (0–100). If 3 consecutive readings
are high, R1 speaks a gentle check-in and offers to launch BreathCoach.
Hardware: PTT (passive mic analysis), TTS, OpenClaw bridge, storage.

---

**DanceSync**
What: A movement data companion for dance events — tracks session arc, energy peaks,
and flow states.
How: Accelerometer samples at 10 Hz. Calculates movement magnitude vector in real time.
Screen shows live energy meter and running session arc graph. PTT marks peak moments.
Scroll selects music style context. Post-session: spoken summary with peak energy time,
flow states, and average intensity. Optional Spotify integration: correlates song energy
with your movement for recommendations.
Hardware: Accelerometer, PTT, scroll, TTS, storage, OpenClaw bridge.

---

### Security & veterans

---

**VetVault**
What: A voice-accessible VA benefits assistant with DD214 OCR.
How: Camera mode: point at DD214 document → camera captures → OpenClaw sends to your
local machine for OCR → extracts service dates, MOS/rate, discharge type, decorations.
PTT → ask questions: "Am I eligible for Chapter 31?" / "What does code RE-4 mean?" /
"What's my estimated VA rating?" LLM answers using stored DD214 data + VA eligibility
knowledge base. Scroll through benefit categories (healthcare, education, disability,
home loan, SMC). Links to vet-rate-org-official for current benefit lookups.
Hardware: Camera, PTT, scroll, TTS, LLM channel, OpenClaw bridge, storage.

---

**ThreatScope**
What: A daily spoken security brief filtered to your personal tech stack.
How: Configurable stack profile (Node.js, Next.js, Prisma, Stripe, etc.). Every morning:
OpenClaw fetches current CVE feeds (NVD, GitHub Security Advisories, CISA KEV) and
filters to your profile. Spoken brief with critical/high/medium counts. Scroll to see
each CVE summary. PTT → "snooze 7 days" for addressed CVEs. LED red = critical
unpatched, amber = high, green = all clear.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

**SafeZone**
What: A location-aware safety checker for range events, outdoor activities, or travel.
How: GPS provides current location. Configurable zones (gun range perimeter, event
venue, travel destination) defined by address or radius. When entering/leaving a zone,
R1 speaks an alert. Can pull local weather and fire/flood warnings for current GPS
coordinates. Emergency: triple-tap PTT → sends GPS coordinates via OpenClaw to
configured emergency contact.
Hardware: GPS, PTT, scroll, LED, TTS, storage.

---

**TriggerLog**
What: A detailed shot-by-shot training log for personal firearm performance tracking.
How: Distinct from RangeSidearm (which is for instructors). PTT to log each shot with
target zone hit. Scroll selects stage or drill name. Tracks split times between shots.
End of session: calculates score (USPSA, IDPA, or custom), hit factor, hit percentage,
and average split time. Over time: trend analysis. Exports session CSV via OpenClaw.
Hardware: PTT, scroll, TTS, storage, OpenClaw bridge.

---

**OpSecCheck**
What: A daily personal security audit delivered as a voice checklist.
How: Configurable checklist of security habits. Daily: R1 runs through the list aloud
and you PTT yes/no for each: VPN active, 2FA on, last ClawHound audit, API keys rotated,
firewall active. LED green when all pass, red when any fail. Failed items → spoken
remediation steps. Weekly trend: security score over time.
Hardware: PTT, scroll, LED, TTS, storage.

---

**BattleBuddy**
What: A lightweight veteran check-in relay — a way to ping your people and know
they're okay.
How: Paired R1 users (or OpenClaw relay via messaging app) exchange status pings.
PTT → quick status: thumbs up (doing well), amber (having a rough day), or red (need
to talk). Status relayed to your Battle Buddy Network via OpenClaw → WhatsApp/Signal/
Telegram. If a buddy sends red, your R1 speaks an alert: "[Name] checked in red. Might
be worth reaching out." No persistent surveillance — each check-in is a one-time event.
Optional daily prompt: "Have you checked in with your battle buddy today?"
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

### Games & fun

---

**TiltMaze**
What: A full game using only the accelerometer — tilt the R1 to navigate a ball.
How: Ball on screen. Tilt R1 forward/back/left/right → ball rolls accordingly with
simulated physics. Procedurally generated mazes at configurable difficulty. Time trial
mode. Maze seeds are shareable (6-digit code) for challenges. Local leaderboard.
Hardware: Accelerometer, PTT, scroll, LED.

---

**WhisperQuiz**
What: Voice-answered trivia where you whisper your answers.
How: LLM generates trivia questions across configurable categories. R1 speaks the
question. PTT to answer. LLM evaluates correctness (flexible matching). Score tracked
on screen. Scroll to skip a question. LED: green = correct, red = wrong. Custom category
packs storable: military history, science, geography, film, music, technology, etc.
Hardware: PTT, scroll, LED, TTS, LLM channel, storage.

---

**PixelPet**
What: A Tamagotchi-style digital pet that lives on your R1.
How: Your pet starts as an egg. Accelerometer detects when you're carrying R1 —
increases "attention" stat. PTT to interact (feed, play, train). Camera takes a "selfie"
of the pet's environment — pet reacts to what it sees. Pet has stats: hunger, happiness,
energy, XP. Evolution milestones at XP thresholds. LED reflects pet's mood.
Hardware: Accelerometer, PTT, camera, LED, TTS, LLM channel, storage.

---

**Serendipity**
What: A shake-to-discover oracle that gives you something random and wonderful.
How: Shake R1 → LLM draws from a configurable idea pool and delivers one of: a creative
writing prompt, a weird historical fact, a local hidden gem (GPS-informed), a
micro-challenge for the day, a philosophical question, a random recipe, a song to listen
to. Scroll selects category or leave on "surprise me". LED flashes a random color
sequence during the "draw".
Hardware: Accelerometer, GPS, PTT, scroll, LED, TTS, LLM channel, storage.

---

**HaikuDuel**
What: A back-and-forth haiku battle between you and the R1.
How: PTT → speak a seed phrase. LLM completes a haiku. Scroll up to accept (it's your
"serve") or scroll down to reject (LLM tries again). Your turn: PTT → speak your haiku
response. LLM evaluates both for 5-7-5, imagery, thematic resonance → scores → announces
winner. Best of 5 rounds per session.
Hardware: PTT, scroll, TTS, LLM channel, storage.

---

**SonicBomb**
What: A multiplayer voice prank relay — set a voice trap on someone else's R1.
How: PTT → record a short voice message. Set a trigger condition: shake, time-delay,
or PTT trigger. Send via OpenClaw relay to a friend's R1 (requires paired gateway).
When trigger fires, your voice plays at full volume + LED lights red. One-time-use
messages, expire after 24 hours. Fully opt-in — both devices must be in the same
OpenClaw relay group. Quiet hours block bombs during sleep.
Hardware: Accelerometer, PTT, LED, TTS, OpenClaw bridge.

---

### Community & social

---

**CommunityPulse**
What: A community event companion for gatherings — check-ins, energy voting, and
collective reflection for any event organizer.
How: Pre-event: check-in with PTT (marks arrival, attendee count on screen). During
event: scroll to see current playlist (if DJ has shared), PTT to vote on next energy
level (chill/mid/peak). Energy poll displayed live as a community thermometer.
Post-event: PTT → speak 1-3 words describing your experience → LLM aggregates words
from all participants into a community reflection. Session stats: total attendees,
energy arc. Anonymous mood check-in mid-event optional.
Hardware: PTT, scroll, LED, TTS, LLM channel, shared storage, OpenClaw bridge.

---

**PrismBeacon**
What: An E2EE anonymous community status pulse for the queer-alliance-network /
Project Prism.
How: PTT → select a status: thriving / okay / struggling / need support. Status
encrypted and sent to the Prism community relay via OpenClaw (Signal Protocol,
zero-knowledge). LED shows aggregate community mood. If your status is "need support,"
you get spoken community resources and a prompt to send an anonymous message to a
volunteer.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

**LocalLore**
What: Point at a location and hear its history. GPS + camera + historical sites database.
How: GPS provides coordinates. PTT → "what's the history here?" → OpenClaw queries
history database for nearby sites. TTS delivers a 60-second spoken history. Camera
mode: point at a building → image analysis identifies architectural style and period.
"Walking tour" mode: R1 auto-announces sites as you walk past (GPS-triggered).
Hardware: GPS, camera, PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**GratitudeLoop**
What: A daily gratitude practice that builds into a meaningful archive.
How: End of day: PTT → speak 3 things you're grateful for. LLM extracts and tags themes.
On request: PTT → spoken weekly synthesis of themes. Monthly: LLM finds patterns across
all entries. Annual gratitude report spoken on anniversary date with the app.
Hardware: PTT, scroll, TTS, LLM channel, storage, OpenClaw bridge.

---

**ProximityPing**
What: A local R1-to-R1 icebreaker relay for events and gatherings.
How: Shake R1 to activate "ping mode" — broadcasts anonymous availability signal via
OpenClaw relay. Nearby R1 users on the same event network receive a pulse: LED flash.
They can return a ping. If both users ping each other within 10 seconds, a randomized
icebreaker prompt appears on both screens. No persistent location data — ping signals
are ephemeral (10-second windows only).
Hardware: Accelerometer, PTT, scroll, LED, TTS, shared OpenClaw relay.

---

### Home & environment

---

**PetWatch**
What: A camera-based pet food bowl monitor and pet presence detector.
How: Camera captures image of food bowl. LLM vision analyzes fill level: full / half /
empty / untouched. Spoken result: "Your pet's bowl is about half full." Configurable
feeding schedule: alerts if bowl hasn't been checked by set time. Feeding log stored
per day. Camera can detect your pet's presence in frame. Optional: track weight trends
if you photograph scale readings.
Hardware: Camera, PTT, TTS, LLM channel, storage.

---

**PrintMonitor**
What: A 3D print job monitor and air quality checker for your print station.
How: Camera periodically captures the print area. LLM vision estimates print progress,
filament spool status, and quality issues (stringing, warping, layer separation).
Spoken updates on demand. PTT → "how's the print?" → immediate status check.
Air quality: if a VOC/CO sensor is connected via serial bridge, OpenClaw reads the
sensor and speaks air quality status. LED: green = running normally, red = issue,
amber = job complete.
Hardware: Camera, PTT, LED, TTS, OpenClaw bridge.

---

**AmbientIQ**
What: Point the camera at your workspace and get an AI audit of your environment.
How: Camera captures room or desk. LLM vision scores: lighting quality, ergonomic setup,
cable management, ambient disorder. Spoken feedback with specific improvement suggestions.
Scroll to request specific checks (lighting only / desk only / full room). Can be
triggered on a schedule for morning and end-of-day workspace check-ins.
Hardware: Camera, PTT, scroll, TTS, LLM channel.

---

**ShopScout**
What: Point the camera at any product in a store and get instant intel.
How: Camera captures product (barcode, label, or just the item). LLM vision identifies
the product. OpenClaw then queries: current price at major retailers, nutritional label
summary if food, dietary restriction check, reviews summary, and whether it's on your
shopping list. Spoken result with key facts.
Hardware: Camera, PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**PlantDoctor**
What: Camera-based plant health diagnosis with care instructions.
How: Point camera at a plant's leaves, stem, or soil. LLM vision diagnoses: nutrient
deficiency, pest presence, overwatering, underwatering, disease. Spoken diagnosis with
specific care steps. Storage: plant roster with names, species, and care history.
Hardware: Camera, PTT, scroll, TTS, LLM channel, storage.

---

### Experimental / frontier

---

**DreamLogger**
What: Capture dreams immediately on waking before they evaporate.
How: PTT the moment you wake → speak everything you remember, stream-of-consciousness.
LLM processes: extracts themes, symbols, recurring characters, emotions. Weekly
synthesis of dream themes. Monthly pattern report. All content stored locally.
Hardware: PTT, TTS, LLM channel, storage.

---

**QuantumDice**
What: A quantum random number generator oracle with flavor text — for tabletop gaming
and decision-making.
How: Shake R1 → pulls true random bits from a quantum RNG API (ANU QRNG or similar)
via OpenClaw → maps to configured dice type: d4, d6, d8, d10, d12, d20, d100, or
custom. Spoken result with genre-appropriate flavor text. Custom dice pools (3d6,
2d10+5). "Decision maker" mode: speak two options → R1 picks one randomly. Offline
fallback: cryptographic PRNG.
Hardware: Accelerometer (shake), scroll, PTT, TTS, OpenClaw bridge.

---

**EchoMirror**
What: Hear yourself back in a different voice or accent — for performance, language
learning, or just fun.
How: PTT → speak a sentence. OpenClaw sends audio to your local machine for voice
transformation. R1 speaks your sentence back in the chosen voice or accent. Scroll
through voice styles: British RP, Australian, Southern US, Scottish, robotic, deep
baritone, opera, etc. Language learning mode: speak in English → hear it back in
French/Spanish/Japanese pronunciation. "Record both" mode: records original and
transformed side-by-side.
Hardware: PTT, scroll, TTS, OpenClaw bridge.

---

**GameBridge**
What: A physical R1 companion for any game that supports external peripherals — an
in-world communication device.
How: R1 acts as an in-game artifact or communicator. PTT → speak in-character commands
routed to the game via OpenClaw MCP. Commands: "scan the area", "identify this item"
(camera → game item recognition), "check my quest log", "cast shield". Game returns
contextual responses via TTS. Scroll controls in-game inventory on R1 screen. Real game
events can push to R1: quest completion → LED celebration, threat nearby → LED pulse
red. Makes the R1 a literal game peripheral. Configurable for any game with an API or
MCP bridge.
Hardware: Camera, PTT, scroll, LED, TTS, LLM channel, OpenClaw bridge.

---

**SwarmNode**
What: R1 as a voice interface to a local AI agent swarm running on your machine.
How: Your local OpenClaw routes tasks across multiple AI agents. SwarmNode makes R1
the voice interface to your entire local AI stack. PTT → speak a task → OpenClaw's
task router determines which agent handles it → result spoken back. Example routing:
"Summarize my GitHub notifications" → VoiceCommit agent. "Scan my skills" → ClawHound
agent. "Morning brief" → LifePulse agent. R1 becomes a unified voice shell for your
whole agent ecosystem. Scroll to manually select target agent if needed.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge.

---

**MinstrelDJ**
What: Full voice control of the minstrel.me direct-to-fan music platform from the R1.
How: PTT → voice commands: "what's playing", "queue [artist name]", "how many listeners
right now", "upload this recording" (records via PTT then sends), "send announcement
to fans", "check my revenue today", "start a live session". OpenClaw routes to
minstrel.me API (Render backend + Cloudflare R2). Screen: live listener count, now
playing, recent plays. LED: blue = live stream active, green = good listener count,
amber = stream issue.
Hardware: PTT, scroll, LED, TTS, OpenClaw bridge (minstrel.me API).

---

### Additional high-value app concepts

---

**WalkCast**
What: A walking podcast studio. Record, produce, and publish an episode on a walk —
entirely voice-driven.
How: PTT to start recording your episode segment. Speak freely. PTT again to pause
and add a note ("edit this part"). End of walk: OpenClaw on your machine edits the
recording (removes long pauses, applies noise reduction, compresses audio), generates
chapter markers, writes a description and title via LLM, and uploads to a podcast host
(RSS feed). R1 speaks a preview of the episode description.
Hardware: PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**SkyRead**
What: Point the camera at the sky and get an astronomy lesson in real time.
How: Camera captures sky (day or night). LLM vision + astronomy API: by day → cloud
type identification and weather forecasting. By night → star/constellation/planet
identification from camera image and GPS location. Spoken: "That bright object in the
southwest is Jupiter." Augmented: screen overlays labels on captured image. PTT to ask
follow-up questions.
Hardware: Camera, GPS, PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**PocketDebater**
What: Have a structured debate with your R1 — steel-man practice for any position.
How: PTT → state your position. Scroll selects debate format: Socratic, steel-man,
cross-examination, devil's advocate. R1 responds via TTS. PTT to counter-argue. At
end: R1 gives a spoken debrief — which arguments were strongest, which were weakest.
Hardware: PTT, scroll, TTS, LLM channel.

---

**RecipeAssist**
What: Hands-free cooking assistant — the R1 reads recipes aloud while your hands are
covered in dough.
How: PTT → "load a recipe for sourdough bread". R1 walks through steps one at a time.
PTT → next step. Conversational: "what's next?" / "repeat that" / "substitute for
buttermilk?" Camera mode: point at ingredient → ID confirmation. Entirely hands-free.
Ideal for users with limited hand function who cook.
Hardware: PTT, scroll, camera, TTS, LLM channel, OpenClaw bridge.

---

**SoundMirror**
What: Hold R1 up to any sound and identify it — Shazam for the physical world.
How: PTT → hold R1 near a sound source for 5–10 seconds (bird call, mechanical noise,
musical instrument, ambient café, car engine). Audio sent to your machine via OpenClaw
for analysis. LLM + audio classification identifies the sound. Spoken result. Bird mode:
auto-logs species with GPS and timestamp for a life list.
Hardware: PTT, TTS, OpenClaw bridge.

---

**MemoryPal**
What: A voice-based personal memory assistant — capture anything and retrieve naturally.
How: PTT at any moment → speak what you want to remember: "Remember I parked on level
3, space J-14", "Remember to ask Dr. Kapoor about the metformin interaction". LLM
structures and tags each memory. Retrieval: PTT → "where did I park?" → spoken answer.
Scroll to browse recent memories by tag. Time-based decay: memories can expire after
a day, week, or never. Entirely local — nothing leaves the device without explicit export.
Valuable for cognitive accessibility.
Hardware: PTT, scroll, TTS, LLM channel, storage.

---

**TrailCompanion**
What: A voice-guided hiking assistant that narrates what you're seeing and tracks your route.
How: GPS tracks trail position. Camera captures landscape on PTT. LLM vision identifies
tree species, wildflowers, rock formations, birds, water sources. Spoken identification.
Route mode: PTT → "how far to the summit?" → calculates from GPS and trail database.
Emergency: triple-tap PTT → sends GPS coordinates via OpenClaw to configured emergency
contact. Supports offline caching for remote areas.
Hardware: GPS, camera, PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**WhisperTranslate**
What: A more capable and voice-native translation device than the built-in R1 translation.
How: PTT → speak in your language. Scroll to select target language. TTS speaks the
translation immediately. Bidirectional: holds up between two speakers — detects who
spoke and translates each turn. Cultural note mode: after translating, scroll to get a
spoken cultural context note. GPS-aware: detects current country and defaults to local
language. Accessibility: ideal for deaf users who need text translation of spoken words.
Hardware: PTT, scroll, GPS, TTS, LLM channel, storage.

---

**SketchNarrate**
What: Point the camera at any hand-drawn sketch or whiteboard and get a spoken critique,
explanation, or expansion.
How: Camera captures a sketch, diagram, whiteboard, or doodle. LLM vision analyzes:
identifies what's drawn, assesses type (flowchart, architecture, math, art). Art critique
mode → spoken feedback. Technical diagram mode → reads diagram aloud and validates logic.
Math mode → identifies equations and solves or explains.
Hardware: Camera, PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**PocketTherapist**
What: A check-in companion that helps you process a difficult moment using structured
techniques — framed explicitly as a self-help tool, not therapy.
How: PTT → "I'm feeling overwhelmed." R1 acknowledges and guides a structured check-in.
Selects technique: grounding (5-4-3-2-1), cognitive reframing, emotion labeling, body
scan, or free journaling. Guides with spoken prompts and PTT responses. Sessions are
optionally saved or discarded. Always redirects to professional resources if certain
keywords trigger it. Works alongside CrisisCompanion.
Hardware: PTT, scroll, TTS, LLM channel, storage.

---

**GigTracker**
What: A voice-driven freelance job and invoice tracker for independent workers.
How: PTT → "I just finished 2 hours on the website redesign." OpenClaw logs time entry:
project, hours, date, rate. "Invoice [client name]" → generates and sends invoice PDF.
"What do I have outstanding?" → spoken summary. "How much did I earn this month?" →
spoken and on screen. Tax mode: categorizes income and expenses per your accounting
software integration. Year-to-date income, estimated quarterly tax liability.
Hardware: PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**LangSpark**
What: An immersive language learning companion that forces you to use the language.
How: Select target language + level (A1–C2) via scroll. R1 speaks to you only in the
target language during sessions. PTT → respond in the target language → LLM evaluates:
grammar, vocabulary, pronunciation approximation. Immediate spoken correction. Spaced
repetition: vocabulary words surface at optimized intervals. Conversation scenarios.
Daily streak. Adapts to your weaknesses in real time.
Hardware: PTT, scroll, TTS, LLM channel, storage.

---

**GhostWriter**
What: A voice-to-polished-prose pipeline for people who think better out loud.
How: PTT → speak your thoughts, completely unfiltered. Long-press PTT to end. LLM
processes the raw stream and extracts: core argument, supporting points, interesting
phrases, and structure. Generates a draft in your configured style. R1 speaks a summary.
OpenClaw saves full draft to your machine. "Read it back to me" → TTS reads draft.
Hardware: PTT, TTS, LLM channel, OpenClaw bridge.

---

**PulseCheck**
What: A lightweight team or group sentiment tracker for small communities.
How: Each member PTT → scroll to select mood on a 5-point scale. Optional voice note
(anonymized). OpenClaw aggregates all check-ins. Group organizer's R1 shows aggregate
mood with trend. No individual data shown to others — only aggregate. Useful for small
team leads, household coordination, event organizer welfare checks.
Hardware: PTT, scroll, LED, TTS, shared OpenClaw relay.

---

**AuraTag**
What: Leave voice notes attached to physical locations — a spatial audio diary.
How: GPS tags your current location. PTT → record a voice note about where you are.
Next time you return within 50 meters, R1 speaks the note. Scroll to hear all
location-notes for the current area. Can leave notes for other people (with consent)
— they receive them when they arrive at the tagged spot via OpenClaw. Memories
organized by place, time, mood tag.
Hardware: GPS, PTT, scroll, TTS, LLM channel, storage, OpenClaw bridge.

---

**CodeReview Voice**
What: Have your code reviewed out loud — rubber duck debugging with actual AI feedback.
How: OpenClaw monitors a configured watch folder. When you save a file, ClawHound-style
hooks can trigger a passive review. Or: PTT → "review my last commit" → fetches diff
→ LLM reviews → R1 speaks a 60-second verbal code review with key concerns. Scroll to
hear each issue in more detail. PTT to save review notes as inline comments via OpenClaw.
Hardware: PTT, scroll, TTS, LLM channel, OpenClaw bridge.

---

**NightWatch**
What: A passive overnight security monitor using camera and accelerometer.
How: Place R1 facing a door, window, or room. Motion detection: accelerometer
(vibration from footsteps) + camera (pixel diff motion detection). When motion
detected in configured time window: LED pulses red, optional voice alert, logs event
with timestamp. Camera captures a still on each trigger. Morning report with event
log. Can send push notification to your phone via OpenClaw messaging bridge.
Hardware: Camera, accelerometer, LED, TTS, OpenClaw bridge.

---

**NightSky**
What: An offline astronomy companion for stargazers and amateur astronomers.
How: GPS + magnetometer + gyroscope determine your exact position and orientation.
Point the camera at any part of the sky → R1 identifies what's in frame: stars,
planets, deep sky objects, satellites, ISS passes. Spoken real-time narration.
"What's visible tonight?" → generates viewing session plan for your location. Moon
phase display. Satellite transit alerts (ISS, Hubble, etc.). Works offline with
pre-cached ephemeris data.
Hardware: GPS, camera, gyroscope, magnetometer, PTT, scroll, TTS, LLM channel.

---

**MedicationGuard**
What: A medication reminder, interaction checker, and dose logger — voice-first.
How: Scroll to configure medications: name, dose, schedule. PTT to log a dose taken.
LED pulses amber at each scheduled dose time with spoken reminder: "Time for your
lisinopril, 10mg." PTT → "taken" to log. PTT → "what am I due for?" → spoken
summary. Camera mode: point at medication bottle → R1 reads the label and confirms
dose. Interaction check: PTT → "does my medication interact with ibuprofen?" → LLM
checks against known interaction database. Not a medical device — directs to pharmacist
for clinical decisions.
Accessibility note: Ideal for users with cognitive impairment, TBI, or memory
challenges. The voice interface removes barriers to medication adherence.
Hardware: Camera, PTT, scroll, LED, TTS, LLM channel, storage.

---
