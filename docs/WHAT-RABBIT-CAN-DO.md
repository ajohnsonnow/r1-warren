# What Can the Rabbit R1 Do?
# rabbit-r1-skillz / docs / WHAT-RABBIT-CAN-DO.md
# A plain-language companion guide for R1 owners, developers, and the curious.
# Last updated: June 2026

---

## The short version

The Rabbit R1 is a small orange AI device you hold in your hand. It has a button you
push to talk, a scroll wheel, a rotating camera, and a speaker. It's always ready —
no unlock screen, no app switching. You press the button, you talk, it responds.

With the right software, it can see the world through its camera, navigate you through
a city, read text aloud to blind users, serve as a communication device for people who
can't speak, track your health, manage your email hands-free, guard your security,
help veterans access benefits, coach your breathing, record your dreams, and dozens of
other things that no other device quite does the same way.

This guide explains what's possible, what exists today, and what's coming.

---

## What the R1 has built in (no extra software)

| Feature | What it does |
|---------|-------------|
| AI Assistant | Ask it anything. It answers via speech, powered by a cloud AI. |
| Magic Camera | Point the camera at anything — it describes, identifies, or analyzes it. |
| Magic Recorder | Unlimited free audio recording + automatic transcription + AI summary. |
| Real-time Translation | Speak in one language, hear it in another. Bidirectional. Replay sessions. |
| Magic Voice | Custom AI-generated voices for the device. |
| Magic Interface | AI-generated custom UI themes. |
| Perplexity Integration | Web-powered AI Q&A with real-time search. |
| Rabbit Intern | AI that builds you new mini-apps (called Creations) by having a conversation. |
| Journal | Every R1 interaction logged to Rabbithole (your personal AI memory). |
| DLAM | Connect via USB-C to your computer and control it with the R1. |

---

## What are "Creations"? (The developer platform)

Creations are mini-apps that run on the R1 — like apps on a phone, but tinier, more
focused, and controlled by the R1's unique hardware instead of a touchscreen.

They're built with standard HTML/CSS/JavaScript and served from any HTTPS website.
Installing one means scanning a QR code with your R1. Any developer can build one.

**What makes Creations different from phone apps:**
- Controlled by PTT button + scroll wheel — not finger swiping
- Voice-first: speak your command, hear the response
- Camera can face any direction (the "Rabbit Eye" rotates 360°)
- No app store approval — any URL can be a creation
- Tiny screen (240×282px) forces focus — one thing at a time
- Runs anywhere: indoors, outdoors, pocket, belt, nightstand

**What Creations can access:**
- PTT button (the side button)
- Scroll wheel (the analog dial)
- Microphone (only when PTT is pressed — hardware gate)
- Speaker + text-to-speech
- Accelerometer (motion sensing — tilt, shake, flat detection)
- Gyroscope (rotation)
- Compass (magnetometer)
- Rotating camera (8MP, motorized 360°)
- Persistent local storage
- The R1's built-in LLM (send a message, get a response)
- Internet access (standard web fetch)

---

## What Creations can do — by category

### For productivity

**Hands-free meeting assistant** — Set it on the table during a meeting. It records,
identifies who said what, extracts action items, and sends a summary to your team when
you're done. No phone fiddling during the meeting.

**Voice git control** — Say "commit and push" or "what's broken?" and your development
environment responds. For developers who want to stay in flow without switching to a
terminal.

**Morning brief** — Hear a spoken summary of your email, calendar, tasks, and finances
every morning. Like a personal assistant that knows your whole life.

**Email triage** — Have your inbox read to you. Reply by speaking. Archive without
looking at a screen.

**Daily standup** — Speak your blockers and progress, R1 formats it and posts to Slack
or Discord.

**Focus timer** — R1 detects when you sit down (accelerometer), starts a Pomodoro
timer automatically, keeps you in flow.

---

### For accessibility and disability

**For blind and low-vision users:**
Point the camera at anything and have it described in natural speech. Navigate using
voice guidance. Have any printed text read aloud — signs, menus, medication bottles,
mail. Identify objects, people, and hazards in your environment.

**For deaf and hard-of-hearing users:**
Real-time speech captioning displayed on screen. Speak for users who can't — select
pre-loaded phrases by scrolling and have R1 speak them at full volume. LED visual
alerts for sounds you can't hear.

**For users with motor impairment:**
The R1 requires only one functional thumb to operate fully. The PTT button and scroll
wheel are operated with the same motion. Input de-bouncing prevents accidental
activation. Voice confirmation gates protect against unintended actions.

**For veterans with limb loss:**
Single-arm amputees can operate the R1 completely — hold it in the palm, thumb on PTT
and scroll. Belt clip or lanyard mount means it's always accessible. Voice-first means
no keyboard, no touchscreen navigation.

**For nonverbal users (ALS, laryngectomy, autism, severe stuttering):**
An AAC device where you scroll to the phrase you want and PTT makes R1 speak it for
you. Faster than traditional AAC devices. Categories like Needs, Feelings, Emergency,
Custom. Bidirectional: R1 also captures what others say to you.

**For PTSD, crisis, and mental health:**
Shake the R1 to activate immediate crisis support. Guided breathing with LED lighting
rhythms and soft spoken cues. Crisis line quick-access (Veterans Crisis Line: 988 press
1). Grounding exercises (5-4-3-2-1 sensory). Safety planning tool. All private —
hardware mic gate means it can't eavesdrop.

**For cognitive accessibility (TBI, memory challenges):**
Memory capture by voice — "remember I parked on level 3" — and retrieval: "where did
I park?" Medication reminders with voice confirmation. Step-by-step task guidance.
Simple, consistent interface with no surprises.

---

### For veterans specifically

**VA Benefits Navigator (VetVault)** — Point the camera at your DD214 and it reads
your service record. Ask eligibility questions by voice. "Am I eligible for Chapter
31?" "What does discharge code RE-4 mean?" "What's my estimated disability rating?"
Links to vet-rate-org for current benefit lookups.

**Battle Buddy Check-In** — Send a quick status ping to your veteran network. Thumbs
up, amber (rough day), or red (need to talk). Your battle buddies receive it instantly.
If someone sends red, your R1 alerts you with their name. No surveillance — one-time
pings, not continuous monitoring.

**Crisis Companion** — Mental health support specifically designed for the veteran
experience. Hardware mic gate for privacy. Breathing, grounding, crisis line access,
safety planning. Complements but doesn't replace professional mental health care.

**Firearms Training Assistant (RangeSidearm)** — For firearms instructors: log drills,
time shooters, track malfunctions, manage student rosters — all voice-driven, hands
on the range where they belong. Built for FST (Firearms Safety Training) instructors.

---

### For health and wellness

**Posture Guard** — Sits on your desk and monitors your posture via accelerometer.
Nudges you when you slouch. Tracks your posture score day over day.

**Breathing Coach** — Guided breathing exercises (box, Wim Hof, 4-7-8) with LED
visual rhythm and spoken cues. Daily streak tracking.

**Hydration Reminder** — Reminds you to drink water at configurable intervals. PTT
to log a drink. Tracks your daily progress.

**Sleep Monitor** — Place it on your nightstand. Accelerometer tracks micro-vibrations
through the night. Morning spoken report on your sleep quality.

**Movement Prompts** — Detects when you've been sitting still too long. Suggests a
quick exercise and tracks completion.

---

### For security

**ClawHound** — Scans OpenClaw skills for malicious patterns before you install them.
Built after the ClawHavoc campaign compromised thousands of AI agent users. It's a
pre-install security scanner that catches prompt injection, credential theft attempts,
shell command injection, and more.

**ClawHound R1 Dashboard** — Your R1 becomes a physical security status indicator.
LED shows your overall threat level. PTT to run a full audit of your installed skills.
Scroll through recent security events.

**Threat Scope** — Daily spoken security brief filtered to your tech stack. "3 new
CVEs affecting your stack today. One is critical in Node.js — patch available."

**Network Recon** — "Scan my network" by voice. R1 speaks back: how many devices are
online, which ones are unknown. Alerts when an unknown device joins.

---

### For creativity

**Fractal Camera** — Point the rotating camera at anything. R1 extracts the color
palette and generates a Chaotica/JWildfire fractal flame in those exact colors.
Rendered on your local machine, sent back to you.

**Walking Podcast Studio** — Record, edit, and publish a podcast episode on a walk.
Entirely voice-driven. Noise reduction and chapter markers auto-generated.

**Motion Painter** — Move the R1 through the air and paint an abstract artwork in real
time on screen. Export as SVG.

**Color Poet** — Point the camera at anything and get an AI-generated micro-poem about
the colors you're seeing.

**Voice Novel** — A collaborative AI novel, built sentence by sentence between you and
the R1. Continues across sessions.

**Chord Whisper** — Ear training and chord suggestions for musicians. Voice → note
names → chord progressions. The scroll wheel is a circle of fifths navigator.

---

### For fun

**Tilt Maze** — Tilt the R1 to roll a ball through a procedurally generated maze.
Pure accelerometer game. Shareable maze seeds.

**Quantum Dice** — True random number generator for tabletop games. Shake to roll.
d4 through d100. Flavor text by genre.

**Whisper Quiz** — Voice-answered trivia. Speak your answer, R1 evaluates it. Custom
category packs for any topic.

**Pixel Pet** — A Tamagotchi that lives on your R1. The camera meets your pet's
environment. The accelerometer knows if you're carrying it.

**Haiku Duel** — Back-and-forth haiku competition between you and the R1.

**Story Oracle** — An interactive storytelling device. The camera turns objects in
the room into story props.

---

### For community and social

**Community Pulse** — Event organizer tool. Live attendee check-in, energy voting,
anonymous post-event reflection. Works for any gathering.

**Proximity Ping** — Shake your R1 to "ping" nearby R1 users at the same event.
If they ping back, you both get an icebreaker prompt.

**Gratitude Loop** — Daily gratitude voice journaling that builds a searchable archive.
Weekly and monthly synthesis.

**Local Lore** — Walk past a historical site and hear its story. GPS-triggered.
Camera identifies buildings and architectural periods.

**Aura Tag** — Leave voice notes attached to physical locations. Hear them when you
return.

---

## How to install a Creation

1. Open the Creations section on your R1 (scroll to the Creations card)
2. Tap the "Add" button
3. Scan the QR code provided by the creation developer
4. The creation appears in your card stack

Updating: If the developer releases an update, you may need to re-scan an updated QR
code to pick up the changes.

---

## How developers build Creations

You need:
- HTML, CSS, and JavaScript skills
- Any HTTPS host (GitHub Pages, Cloudflare Pages, Netlify — all free)
- A Rabbit R1 to test with, or the community test harness

You write a single `index.html` file. You use the JavaScript bridges injected by
RabbitOS to access the hardware (PTT, scroll, accelerometer, camera, speaker). You
host it on any HTTPS URL. You generate a QR code that installs it.

See [r1-platform/rabbit-r1-official-reference.md](r1-platform/rabbit-r1-official-reference.md) for the SDK / platform reference.
See [GETTING-STARTED.md](GETTING-STARTED.md) for a step-by-step tutorial.

---

## What the R1 cannot do (yet)

| Limitation | Notes |
|-----------|-------|
| No paid app store | All creations are free to install. Monetization is via backend subscriptions. |
| No GPS in Creations | GPS chip exists in hardware, but is not officially in the Creations API. |
| No native screen reader | Third-party accessibility apps can fill this gap. |
| No haptic feedback | No vibration motor. LED is the only non-audio feedback channel. |
| Tiny screen | 240×282px. Good for status and simple UI; not for reading long text. |
| Single-app at a time | One creation open at a time. |
| Battery | ~1,000mAh. Heavy use depletes it in a few hours. |
| Must be HTTPS | No localhost, no plain HTTP. |
| No WebRTC | No real-time audio/video streaming from within a creation. |
| No persistent processes | Creations run when open; no background tasks. |

---

## Who is this for?

The R1 in its base form is for anyone who wants a dedicated AI assistant that feels
different from a phone. It's good for people who:

- Value a private, always-ready voice interface
- Want to keep AI separate from their phone distractions
- Are curious about what a purpose-built AI device can do
- Build software and want a new platform to explore

With the **accessibility suite**, the R1 becomes something more:
- A daily tool for veterans with limb loss who need 1-hand operation
- An environment describer and navigator for blind users
- A communication device for nonverbal users
- A crisis companion for veterans and others with mental health challenges
- An affordable alternative to $2,000+ AAC devices

With **professional tools**, the R1 becomes:
- A hands-free meeting recorder and action item extractor
- A voice-controlled development environment
- A daily AI briefing device
- A voice-driven freelance tracker

With **security tools**, the R1 becomes:
- A physical security indicator for your AI agent stack
- A network monitor
- A daily security brief device

The R1 is a platform. These apps are what make it worth carrying.

---

## Community and resources

| Resource | URL |
|----------|-----|
| Official site | rabbit.tech |
| Creations gallery | rabbit.tech/creations |
| Support / docs | rabbit.tech/support |
| Rabbithole (your journal) | rabbit.tech/rabbithole |
| OTA changelogs | rabbit.tech/updates |
| Official SDK repo | github.com/rabbit-hmi-oss/creations-sdk |
| Community wiki | github.com/rabbit-hmi-oss/community-wiki |
| Community forum | forum.rabbitcommunity.tech |
| Discord | Search "Rabbit R1 Discord" — #r1-creations channel |
| Reddit | r/rabbitr1 |
| Best community creations | github.com/andr3w-hilton/rabbit-r1-creations-public |
| Curated app list | github.com/sayhiben/awesome-rabbit-r1 |

---

## A note on what's coming

The Creations ecosystem launched in early 2026. As of mid-2026, fewer than 20 quality
apps exist in the entire gallery and community combined. Most categories — security,
accessibility, professional workflow, health monitoring, language learning, creative
tools — have zero coverage.

This is the early stage of a platform. The apps that get built now will define what
the R1 is known for. There is room for dozens of developers, hundreds of apps, and
real impact on real people's lives — including people who need it most.

If you're a developer reading this: the opportunity is wide open.
If you're a user reading this: the best apps are still being built.
If you're an R1 owner reading this: you got in early on something.
