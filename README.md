# r1-warren

**A community warren of 1000+ Creations for the Rabbit R1 AI handheld — self-contained web apps, games, and tools — plus ClawHound, the first open-source security scanner for the R1 Creations SDK.** (For the current exact count, see [CATALOG.md](CATALOG.md).)

Every Creation is free to install. Apps are sustained by an optional on-device tip jar and "bring-your-own-compute" personal backends — never per-task pricing. This is the largest known open-source library of R1 Creations.

> _Independent community project. Not affiliated with, authorized, or endorsed by Rabbit Inc. "Rabbit", "Rabbit R1", and "RabbitOS" are trademarks of their respective owner. See [Disclaimer](#disclaimer)._

---

## Table of Contents

- [The Platform](#the-platform)
- [Getting Started](#getting-started)
- [Monetization Model — free apps, your compute](#monetization-model--free-apps-your-compute)
- [Tip Jar & Stats — built into every app](#tip-jar--stats--built-into-every-app)
- [Image Generation Suite](#image-generation-suite)
- [Self-Hosted Backend](#self-hosted-backend)
- [ClawHound — R1 Security Scanner](#clawhound--r1-security-scanner)
- [App Catalog](#app-catalog)
- [Building a New App](#building-a-new-app)
- [Security](#security)
- [Documentation](#documentation)
- [Disclaimer](#disclaimer)
- [License](#license)

---

## The Platform

The Rabbit R1 is a 240×282px AI handheld running RabbitOS 2. Hardware: push-to-talk button, capacitive scroll wheel, 3-axis accelerometer, rotating 8MP camera, onboard speaker and microphone array. The Creations SDK exposes all of this from a sandboxed WebView with JavaScript bridges for the built-in LLM, TTS, and STT — no external API key required for AI generation.

Every app in this repo imports from [`shared/r1-sdk-helpers.js`](shared/r1-sdk-helpers.js), which wraps the six core SDK bridges:

| Helper | Wraps |
|---|---|
| `r1.speak(text)` | `PluginMessageHandler.postMessage` → TTS |
| `r1.listen(cb)` | `CreationVoiceHandler.postMessage` → STT |
| `r1.llm(prompt, cb)` | `PluginMessageHandler.postMessage` → built-in LLM |
| `r1.store` / `r1.secureStore` | `creationStorage.plain` / `.secure` |
| `r1.sensors.accel(cb)` | `creationSensors.accelerometer.start` |
| `r1.oc(cmd)` | OpenClaw pub/sub bridge |

---

## Getting Started

**Start here:** [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)

The guide covers sideloading a Creation onto your R1, the required HTTPS/SKILL.md manifest format, and how to use OpenClaw for local-compute skills.

The recommended publish pipeline needs no Rabbit Intern tasks:

1. Host each Creation on **Cloudflare Pages** (free, HTTPS, instant CDN).
2. GitHub Actions auto-deploys on push to `main` — full CI/CD, real versioning.
3. Generate a QR with the SDK's self-hosted `/qr` utility.
4. Share the QR via the gallery, Discord, Reddit, or X.
5. The repo-root **[gallery-index](gallery-index/)** Creation lists every app as a browsable on-device hub.

Full distribution and launch playbook: [docs/r1-platform/MONETIZATION.md](docs/r1-platform/MONETIZATION.md).

---

## Monetization Model — free apps, your compute

There is **no paid R1 app store, no revenue share, and no per-download model**. End-user installation is always free via QR scan, so these apps don't sell compute by the task. Instead:

| Model | How it works | Status |
|---|---|---|
| **Tip jar** | A "buy me a coffee" QR on the app's about screen (PayPal / Venmo / Cash App). The R1 can't process a payment, so the supporter scans the on-screen QR with their phone. | **Primary** — built into every app |
| **Your compute** | The Creation is a free static frontend. Heavy features (image gen, audio synth, sync) are optional and run on a backend **you** own — locally via the [Self-Hosted Backend](#self-hosted-backend), or on a free-tier Cloudflare Worker / Render service. No hosted resale, no per-user fees. | Optional per-app |
| **Bundling** | A Creation ships as a differentiator inside a service you already run (class registration, artist account, etc.). | Per-product |
| **Custom development** | Bespoke Creations built for clients — pure consulting leverage on the patterns in this repo. | Per-engagement |

**"Your compute" is the label you'll see throughout the docs** where another product would put a price tag. It means: the app is free, and any advanced capability is powered by a backend you bring, not a metered service we resell. Every app here is a live portfolio piece first and a tip-supported tool second.

Full revenue and marketing playbook: [docs/r1-platform/MONETIZATION.md](docs/r1-platform/MONETIZATION.md).

---

## Tip Jar & Stats — built into every app

Creations ship with two shared, zero-config drop-in systems. Both auto-enable through the [app template](#building-a-new-app), so new apps inherit them for free.

### Tip jar — [`shared/r1-tipjar.js`](shared/r1-tipjar.js) + [`shared/r1-tipjar-integration.js`](shared/r1-tipjar-integration.js)

- **Hold PTT for 800ms** in any app to open the tip overlay.
- Shows a scannable QR plus the plain-text handle (works offline) for **PayPal, Venmo, or Cash App** — scroll wheel switches method, PTT tap closes.
- Tier-0: needs no backend and works for every R1 owner. QR images come from `api.qrserver.com` over HTTPS; payment URLs are public, so nothing sensitive leaks.

### Stats & achievements — [`shared/r1-stats-engine.js`](shared/r1-stats-engine.js) + [`shared/r1-stats-integration.js`](shared/r1-stats-integration.js)

- XP per session (default 10), level progression (Beginner → Champion), a session counter, and an achievements system.
- **Hold PTT for 800ms** during activity to open the full stats panel (PTT tap closes).
- Per-app config is just `appName` + `appIcon`; record events with `R1StatsIntegration.recordAction('completed')`.
- Aggregated across every app by the **[clawhound-trophy-room](clawhound-trophy-room/)** meta-app — a cross-app XP and achievement dashboard.

---

## Image Generation Suite

Eight Creations turn the R1 into a voice-driven image studio. Each speaks a prompt to a FLUX-class image model served by your own [Self-Hosted Backend](#self-hosted-backend) (or any compatible endpoint you point it at). Requires the optional self-hosted GPU backend — see `backend/DEPLOYMENT.md`. These apps show an error message if no backend is configured.

| App | Description |
|---|---|
| [`image-creator`](image-creator/) | Voice → image with FLUX; the core text-to-image Creation |
| [`avatar-forge`](avatar-forge/) | Generates stylized portrait/avatar variants from a description |
| [`storyboard-gen`](storyboard-gen/) | Turns a story prompt into 4 sequential storyboard panels |
| [`logo-voice`](logo-voice/) | Speak a brand brief, get logo concept directions |
| [`daily-wallpaper`](daily-wallpaper/) | Generates a fresh wallpaper from a mood or theme |
| [`concept-art`](concept-art/) | High-resolution 1024×1024 concept-art render |
| [`style-transfer`](style-transfer/) | Re-renders a captured photo in a chosen art style |
| [`product-mockup`](product-mockup/) | Produces a clean product-shot mockup from a prompt |

---

## Self-Hosted Backend

The **Self-Hosted Backend** ([`backend/`](backend/)) is the optional, self-hosted backend that powers the "your compute" apps — image generation, audio synthesis, and other workloads a static WebView can't do alone. It is **never required**: every Creation runs standalone, and the backend only adds heavy compute when you choose to deploy it on your own hardware.

- **Client:** apps talk to it through [`shared/r1-backend-client.js`](shared/r1-backend-client.js) (`R1BackendClient`), which handles registration, HMAC request signing, and async job polling. See [`image-creator/`](image-creator/) for a reference integration.
- **Setup:** [`backend/DEPLOYMENT.md`](backend/DEPLOYMENT.md) is the deployment guide; [`backend/setup-backend.sh`](backend/setup-backend.sh) automates provisioning.
- **Requirements:** a self-hosted machine with an NVIDIA CUDA GPU + PostgreSQL + Python 3.10+. Deploy it only if you want the optional heavy-compute capabilities locally.

---

## ClawHound — R1 Security Scanner

ClawHound is a static-analysis scanner for R1 Creations and OpenClaw skills. It ships with 41 detection rules, a curated IOC denylist, and a real-time threat dashboard Creation.

### What it protects against

- **Credential theft** — hardcoded `accountKey`, tokens, base64-encoded secrets, high-entropy strings
- **Storage abuse** — `localStorage` misuse (shared across Creations on same origin), cross-skill data exfiltration
- **Supply chain attacks** — fake OpenClaw skill names used by GhostClaw malware, suspicious postinstall hooks
- **C2 communication** — outbound fetch to known ClawHavoc command-and-control domains (curated static IOC denylist)
- **Privilege escalation** — skills requesting capabilities beyond declared scope, silent permission grants
- **Data exfiltration** — PII patterns (SSN, card numbers, health data) leaving the device
- **Obfuscation** — eval, Function constructor, hex/unicode escape sequences hiding payload code

### Running the scanner

```bash
# Scan a single Creation
node clawhound/scanner/clawhound-scan.js ./my-creation/SKILL.md

# Scan all Creations in this repo
node clawhound/scanner/clawhound-scan.js --dir .

# Run via the ClaWHub sidecar wrapper
bash clawhound/scanner/clawhub-wrapper.sh ./my-creation
```

Verdict levels: **PASS** (no findings above threshold) | **WARN** (review recommended) | **BLOCK** (do not install).

### Live threat dashboard

[`clawhound/r1-dashboard/`](clawhound/r1-dashboard/) is itself a Creation — sideload it to see threat status on your R1 device. It reads the static IOC feed and surfaces known indicators.

---

## App Catalog

All Creations are catalogued — with a one-line description each, grouped by category — in **[CATALOG.md](CATALOG.md)**. On the device itself, the **[gallery-index](gallery-index/)** hub lists every app for browsing by category on the R1.

| Category | Count | Category | Count |
|---|--:|---|--:|
| [Reference & Calculators](CATALOG.md#reference--calculators-106) | 106 | [Finance & Money](CATALOG.md#finance--money-24) | 24 |
| [Games & Arcade](CATALOG.md#games--arcade-78) | 78 | [Food & Drink](CATALOG.md#food--drink-23) | 23 |
| [Productivity & Work](CATALOG.md#productivity--work-54) | 54 | [Puzzle & Brain](CATALOG.md#puzzle--brain-23) | 23 |
| [Hobbies & Crafts](CATALOG.md#hobbies--crafts-52) | 52 | [Accessibility & Communication](CATALOG.md#accessibility--communication-20) | 20 |
| [Novelty & Humor](CATALOG.md#novelty--humor-44) | 44 | [Pets & Companions](CATALOG.md#pets--companions-18) | 18 |
| [Utilities & Tools](CATALOG.md#utilities--tools-43) | 43 | [Travel & Places](CATALOG.md#travel--places-16) | 16 |
| [Health & Fitness](CATALOG.md#health--fitness-39) | 39 | [Science & Nature](CATALOG.md#science--nature-14) | 14 |
| [Creativity & Art](CATALOG.md#creativity--art-32) | 32 | [Security & Dev](CATALOG.md#security--dev-11) | 11 |
| [Wellness & Mindfulness](CATALOG.md#wellness--mindfulness-31) | 31 | [Social & Party](CATALOG.md#social--party-9) | 9 |
| [Music & Audio](CATALOG.md#music--audio-29) | 29 | [Camera & Vision](CATALOG.md#camera--vision-2) | 2 |

### Featured Creations

A hand-picked tour of standout apps. The full list is in **[CATALOG.md](CATALOG.md)**.

**Voice & camera AI**

| App | Description |
|---|---|
| [`meeting-mind`](meeting-mind/) | Voice meeting recorder that extracts action items and owners via LLM |
| [`life-pulse`](life-pulse/) | Spoken morning briefing — weather, calendar, tasks, market summary |
| [`plant-doctor`](plant-doctor/) | Camera plant health diagnosis — species ID and care recommendations |
| [`ai-sommelier`](ai-sommelier/) | Camera wine label scan — tasting notes and food pairing via LLM |
| [`label-lens`](label-lens/) | Point the camera at anything, get an instant LLM explanation |
| [`fact-checker`](fact-checker/) | Voice claim submission returns TRUE / MIXED / FALSE verdict with sources |

**Games**

| App | Description |
|---|---|
| [`tilt-maze`](tilt-maze/) | Ball-physics maze driven entirely by the R1 accelerometer |
| [`dungeons`](dungeons/) | Voice dungeon crawler with the LLM as Dungeon Master |
| [`chess-coach`](chess-coach/) | Voice chess with engine analysis via OpenClaw |
| [`r1-legend`](r1-legend/) | Canvas action-adventure built for the R1 screen |
| [`haiku-duel`](haiku-duel/) | Turn-based haiku battle — you versus the R1's built-in LLM |

**Productivity & work**

| App | Description |
|---|---|
| [`voice-commit`](voice-commit/) | Git voice control — dictate commits, check CI status by speaking |
| [`voice-draft`](voice-draft/) | Dictate stream-of-consciousness, get a structured document back |
| [`email-triage`](email-triage/) | Voice inbox — listen to summaries, reply and archive by speaking |
| [`pitch-to-deck`](pitch-to-deck/) | Startup pitch → slide deck; reference Self-Hosted Backend integration |
| [`net-recon`](net-recon/) | Voice-driven network scanner — ping, port sweep, whois by speaking |

**Accessibility**

| App | Description |
|---|---|
| [`voice-aac`](voice-aac/) | Nonverbal AAC with under-200ms latency for users who cannot speak |
| [`caption-mirror`](caption-mirror/) | Real-time captions plus AAC phrase board for deaf and HoH users |
| [`voice-guide`](voice-guide/) | Real-time environment description for blind and low-vision users |
| [`steady-mode`](steady-mode/) | Tremor and motor accessibility layer — expands tap targets, slows scroll |

**Meta-apps & hubs**

| App | Description |
|---|---|
| [`gallery-index`](gallery-index/) | Master on-device directory of all Creations, grouped by category |
| [`clawhound-trophy-room`](clawhound-trophy-room/) | Cross-app XP aggregator and achievements dashboard |

---

## Building a New App

Every new Creation starts from the template so it inherits the tip jar, stats, and SDK helpers automatically — no manual wiring.

1. Copy [`app-template/`](app-template/) to a new directory named after your app.
2. Follow [`NEW_APP_CHECKLIST.md`](NEW_APP_CHECKLIST.md) — it guarantees the tip jar + stats are enabled, the layout and LED semantics are correct, and the SKILL.md manifest is valid.
3. The template already loads all five shared modules in order:

```html
<script src="../../shared/r1-sdk-helpers.js"></script>
<script src="../../shared/r1-tipjar.js"></script>
<script src="../../shared/r1-tipjar-integration.js"></script>
<script src="../../shared/r1-stats-engine.js"></script>
<script src="../../shared/r1-stats-integration.js"></script>
```

4. Set your stats config (`window.R1StatsConfig = { appName, appIcon }`), build your app logic, then scan with ClawHound before publishing.

Apps that need heavy compute (image gen, audio synth) additionally load [`shared/r1-backend-client.js`](shared/r1-backend-client.js) and talk to your [Self-Hosted Backend](#self-hosted-backend).

---

## Security

### ClawHound rule categories

| Prefix | Category | Rules |
|---|---|---|
| `AI-` | AI/LLM abuse — prompt injection, jailbreak patterns | 4 rules |
| `CS-` | Credential and secret handling | 6 rules |
| `ST-` | Storage misuse and data isolation | 4 rules |
| `EX-` | Exfiltration — network, PII leakage | 5 rules |
| `SC-` | Supply chain — skill name spoofing, dependency abuse | 4 rules |
| `PR-` | Privilege escalation — capability overreach | 3 rules |
| `OB-` | Obfuscation — eval, encoding, dynamic code | 5 rules |
| `FI-` | File integrity — unsigned manifests, tampered checksums | 3 rules |
| `HS-` | Heuristic — entropy analysis, behavioral patterns | 3 rules |
| `IO-` | IOC feed — known malicious domains and skill names | 2 rules |

Full rule reference: [docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md](docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md)

### IOC feed

`clawhound/scanner/ioc-feed.json` contains a curated denylist of C2 domains, IPs, and OpenClaw skill names associated with known R1 malware campaigns. This is a static, versioned list maintained by the community. Pull requests with new indicators are welcome; include the source attribution and first-seen date.

### Contributing rules

Rules live in `clawhound/scanner/clawhound-scan.js` as plain JS objects with `{ id, name, severity, test(content) }`. The scanner has zero npm dependencies by design — Node.js built-ins only. See [docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md](docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md) for the rule authoring guide, and [docs/KNOWLEDGEBASE/OPENCLAW-HARDENING.md](docs/KNOWLEDGEBASE/OPENCLAW-HARDENING.md) for OpenClaw hardening guidance.

---

## Documentation

| Doc | Contents |
|---|---|
| [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md) | Sideload guide, SKILL.md format, OpenClaw setup |
| [CATALOG.md](CATALOG.md) | Complete catalog of all 983 Creations by category |
| [docs/r1-platform/MONETIZATION.md](docs/r1-platform/MONETIZATION.md) | Monetization model, distribution, and launch playbook |
| [docs/r1-platform/rabbit-r1-official-reference.md](docs/r1-platform/rabbit-r1-official-reference.md) | Official Rabbit SDK / repo reference |
| [docs/SPRINT-PLAN.md](docs/SPRINT-PLAN.md) | Sprint history and roadmap |
| [docs/NEW-APP-IDEAS.md](docs/NEW-APP-IDEAS.md) | App concept backlog |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) | Accessibility suite design notes |
| [docs/WHAT-RABBIT-CAN-DO.md](docs/WHAT-RABBIT-CAN-DO.md) | Platform capabilities reference |
| [NEW_APP_CHECKLIST.md](NEW_APP_CHECKLIST.md) | Per-app build checklist (tip jar + stats + layout) |
| [backend/DEPLOYMENT.md](backend/DEPLOYMENT.md) | Self-Hosted Backend deployment guide |
| [docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md](docs/KNOWLEDGEBASE/CLAWHOUND-RULE-GUIDE.md) | ClawHound rule authoring reference |
| [docs/KNOWLEDGEBASE/OPENCLAW-HARDENING.md](docs/KNOWLEDGEBASE/OPENCLAW-HARDENING.md) | OpenClaw hardening guide |
| [docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md](docs/KNOWLEDGEBASE/BRIDGE-SCHEMAS.md) | SDK bridge schemas — the JS bridge API reference |

---

## Disclaimer

r1-warren is an independent, community-built project. It is **not affiliated with, authorized, maintained, sponsored, or endorsed by Rabbit Inc.** "Rabbit", "Rabbit R1", "RabbitOS", and related names are trademarks of their respective owner and are used here only for identification. Sideloading Creations and running an optional self-hosted backend are done at your own risk and may be subject to Rabbit's own Terms of Service.

---

## License

This project is **dual-licensed**:

- **Code** — under the [MIT License](LICENSE).
- **Creative assets** (generated icons/artwork, illustrations, written copy) — under [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE-ASSETS.md).

See [`LICENSE`](LICENSE) and [`LICENSE-ASSETS.md`](LICENSE-ASSETS.md) for the full terms.
