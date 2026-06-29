# New R1 Creation Ideas — Sprint Backlog
# Generated: June 2026
# Context: RabbitOS 2.2 APK-verified capabilities (versionCode 2026061901; JS bridge API unchanged from 2.1)
# ~373 apps already built. These are net-new ideas for future sprints (333 → 367 with Part 8).
# The Self-Hosted Backend is an optional, user-owned backend for heavy workloads.

---

## Part 1 — Optional Self-Hosted Backend

Every Creation in this backlog is a free, standalone static frontend. It runs entirely on the R1 using built-in capabilities (PTT, camera, scroll wheel, accelerometer, canvas, Web Audio, `creationStorage`) and free public APIs. Nothing here requires a paid backend.

Heavier features — image/video/audio generation, deep research, RAG over your own documents — are **optional**. When a Creation needs them, it calls a backend you own and run yourself, referred to throughout these docs as the **Self-Hosted Backend**. The gateway implementation lives in `backend/`, and the shared client helper Creations import lives in `shared/r1-backend-client.js`. Your marginal cost is the electricity to run your own hardware, not per-token API fees.

Creations have no WebSocket support, so long-running gateway tasks (video, 3D, research) use a simple async polling pattern: submit a task, get a `taskId`, then poll a status endpoint every few seconds until it's done. Persist the pending `taskId` so a poll can resume after the user leaves and returns.

```javascript
// Submit, then poll — the only safe pattern for long tasks in a Creation
const { taskId } = await gatewayFetch('https://gateway.yourdomain.com/api/tasks',
  { type: 'video_gen', prompt })
await window.creationStorage.plain.setItem('pending_task', btoa(JSON.stringify({ taskId })))

const poll = setInterval(async () => {
  const { done, result, error } = await gatewayFetch(`https://gateway.yourdomain.com/api/tasks/${taskId}`)
  if (done)  { clearInterval(poll); renderResult(result) }   // result.url / .base64 / .text
  if (error) { clearInterval(poll); showError(error) }
}, 3000)
```

Any gateway credentials (device key, device ID) live only in `creationStorage.secure` (hardware-backed Keystore). The R1 `accountKey` is never referenced in Creation code.

Personal hardware/architecture/deployment details are kept private and out of this repo.

---

## Part 2 — New App Ideas by Category

Format: **name** — tagline | *key R1 + self-hosted capabilities* | compute (free / your backend)

---

### Self-Hosted Image Generation (ComfyUI / FLUX)

These apps were not possible before because they required expensive image APIs.
Now they're free to run on your own GPUs.

1. **image-creator** — Voice a scene description, your gateway generates it in 4–8 seconds, R1 displays the image | *PTT + ComfyUI FLUX* | your compute
2. **avatar-forge** — Point camera at yourself, your gateway generates stylized portrait variants (anime, oil painting, cyberpunk) | *camera + ComfyUI ControlNet + img2img* | your compute
3. **storyboard-gen** — Voice 4 story beats → your gateway generates matching panels → R1 displays as scrollable storyboard | *PTT + ComfyUI × 4 + scroll wheel* | your compute
4. **logo-voice** — Voice your brand name + vibe → your gateway generates 4 logo concepts → R1 shows them | *PTT + ComfyUI FLUX* | your compute
5. **daily-wallpaper** — Voice today's mood or theme → your gateway generates custom wallpaper for your phone/desktop | *PTT + ComfyUI + fetch returns download URL* | your compute
6. **concept-art** — Voice a character, environment, or creature description → your gateway renders it at 1024×1024 | *PTT + ComfyUI ControlNet* | your compute
7. **style-transfer** — Photograph any image, voice a target style ("van Gogh", "Studio Ghibli") → your gateway applies it | *camera + ComfyUI img2img* | your compute
8. **product-mockup** — Photograph a physical product → voice a background/context → your gateway composites the product shot | *camera + ComfyUI inpainting* | your compute
9. **comic-strip** — Voice a 3-panel comic script → your gateway generates sequential panels with character consistency | *PTT + ComfyUI ControlNet + character seed* | your compute
10. **texture-gen** — Voice a material description ("rusty metal", "oak bark") → your gateway generates a seamless tileable texture | *PTT + ComfyUI* | your compute

---

### Self-Hosted Video Generation (Wan2.2 / HunyuanVideo / LTX-Video)

Nothing in the official SDK could do this. With your gateway it's a PTT away.

11. **dream-clip** — Voice a scene description → your gateway generates a 4-second AI video → R1 displays it | *PTT + HunyuanVideo + polling* | your compute
12. **photo-to-motion** — Point camera at any image or scene → your gateway animates it into 3 seconds of video | *camera + img2video + polling* | your compute
13. **product-video** — Photograph product → voice a tagline → your gateway generates a 5-second product promo video | *camera + Wan2.2 + polling* | your compute
14. **dream-journal-video** — Voice a dream description in the morning → your gateway generates a short visual representation | *PTT + HunyuanVideo + polling + creationStorage* | your compute
15. **motion-card** — Voice a celebration message → your gateway generates an animated greeting video | *PTT + LTX-Video + polling* | your compute

---

### Self-Hosted Music Generation (ACE-Step / AudioCraft / MusicGen)

16. **voice-to-track** — Hum or sing a melody into PTT → your gateway arranges it into a full produced track | *PTT audio → self-hosted ACE-Step + MusicGen* | your compute
17. **mood-composer** — Voice your current activity/mood ("studying, rainy day, focused") → your gateway composes original ambient music | *PTT + ACE-Step + polling* | your compute
18. **jingle-factory** — Voice your brand name + tone → your gateway writes and produces a 30-second jingle | *PTT + ACE-Step + polling* | your compute
19. **beat-builder** — Voice a genre + BPM → your gateway generates a drum loop + bass line you can loop on device | *PTT + MusicGen drums + Web Audio API loop* | your compute
20. **study-soundtrack** — Voice "focus session, 45 minutes, lo-fi" → your gateway generates a continuous adaptive soundtrack | *PTT + ACE-Step streaming + polling* | your compute
21. **sleep-sound** — Voice a sleep environment ("forest, light rain, campfire") → your gateway generates a 1-hour ambient soundscape | *PTT + AudioCraft + polling* | your compute

---

### Self-Hosted Voice Cloning (Chatterbox TTS / RVC v2 / Piper)

22. **voice-memento** — Record 30 seconds of a loved one's voice via PTT → your gateway clones it → future TTS uses that voice | *PTT audio upload + RVC v2 clone + creationStorage (voice ID)* | your compute
23. **custom-narrator** — Any TTS output on R1 can be routed through a cloned or custom voice | *Chatterbox TTS + saved voice ID + creationStorage* | your compute
24. **bedtime-stories-voice** — Upload grandparent's voice sample → your gateway reads children's stories in their voice | *PTT + RVC v2 + TTS pipeline* | your compute
25. **podcast-voice-r1** — Record yourself speaking notes → your gateway cleans audio, enhances voice quality, returns broadcast-ready file | *PTT + self-hosted audio repair agent + polling* | your compute
26. **accent-coach** — Record a word or phrase → your gateway plays back the same content in native target-language pronunciation | *PTT + RVC v2 or multilingual TTS* | free
27. **voice-translator** — Speak in English → your gateway translates and synthesizes in a target language voice | *PTT + local LLM translate + Chatterbox TTS* | your compute

---

### Self-Hosted Stem Separation (Demucs v4)

28. **karaoke-maker** — Play a song recording near R1 mic (or upload from camera roll) → your gateway strips vocals → returns instrumental | *PTT audio capture + Demucs v4 + polling* | your compute
29. **stem-extractor** — Any audio → your gateway returns 4 separate stem tracks: vocals, drums, bass, other | *PTT or audio URL + Demucs v4 + polling* | your compute
30. **drum-isolator** — Extract just the drum track from any recording for practice or sampling | *Demucs v4 (drums stem only) + Web Audio API loop* | your compute

---

### Self-Hosted 3D Generation (Shap-E / TripoSR / InstantMesh)

31. **obj-to-3d** — Photograph any object → your gateway generates a 3D model from the image → returns OBJ viewer URL | *camera + TripoSR + polling* | your compute
32. **voice-to-3d** — Voice a shape description ("a medieval tower with battlements") → your gateway generates 3D mesh | *PTT + Shap-E + polling* | your compute
33. **product-spin** — Photograph a product → your gateway generates a 360° turntable video via InstantMesh | *camera + InstantMesh + Blender render + polling* | your compute

---

### Self-Hosted Multi-Agent Coding (coding_crew: Aider + vLLM + OpenHands)

34. **code-pair-r1** — Voice describe a function/class you need → your gateway's Aider + local Qwen-Coder implements it, reviews it, returns clean code | *PTT + coding_crew + orc-vsix inject* | your compute
35. **bug-hunt-r1** — Voice describe a bug symptom → your gateway's multi-model coding crew investigates and proposes a fix | *PTT + coding_crew (Aider + reviewer) + polling* | your compute
36. **test-gen-r1** — Voice a function name → your gateway generates a full test suite and returns it | *PTT + test_generator agent + local vLLM* | your compute
37. **refactor-voice** — Voice "rename all uses of X to Y and clean up the module" → your gateway executes via Aider + OpenHands | *PTT + coding_crew + orc-vsix* | your compute
38. **api-scaffolder** — Voice your API's purpose and entities → your gateway generates OpenAPI spec + FastAPI boilerplate | *PTT + coding_crew + local LLM* | your compute

---

### Self-Hosted Research (Research Agent + Web Scraper)

39. **research-runner** — Voice any research question → your gateway runs 15-source deep web research, returns cited report | *PTT + research + web_scraper agents* | your compute
40. **competitor-brief** — Voice a company name → your gateway scrapes web + synthesizes competitive intelligence | *PTT + web_scraper + research agent + local LLM* | your compute
41. **grant-finder** — Voice your project description → your gateway searches grant databases, returns matching opportunities | *PTT + web_scraper + research + local LLM* | your compute
42. **due-diligence-r1** — Voice a company name → your gateway compiles public filings, news, leadership, patents | *PTT + web_scraper + research + Qdrant* | your compute
43. **market-pulse** — Voice a market or product category → your gateway returns trend analysis from 10 live sources | *PTT + web_scraper + research + local LLM* | your compute

---

### n8n Workflow Triggers (500+ Integrations)

These apps have NO backend complexity — they just fire n8n webhooks from the R1 and read the response. n8n does all the integration work.

44. **automation-r1** — PTT to trigger any saved n8n workflow by voice name | *PTT + STT + fetch n8n webhook + creationStorage for workflow list* | free (your own n8n)
45. **notion-voice** — "Add to my reading list: article title" → n8n creates Notion entry | *PTT + n8n Notion node* | free
46. **slack-blast** — Voice a message + channel name → n8n posts to Slack | *PTT + n8n Slack node* | free
47. **calendar-quick-add** — Voice "meeting with Sarah Friday at 2pm" → n8n creates Google Calendar event | *PTT + n8n Google Calendar node* | free
48. **github-issue-r1** — Voice a bug or feature → n8n creates GitHub issue with labels and assignee | *PTT + n8n GitHub node + orc-vsix context* | free
49. **airtable-logger** — Voice any structured data → n8n appends row to an Airtable base | *PTT + n8n Airtable node* | free
50. **stripe-check** — PTT "how many new customers today" → n8n queries Stripe, returns revenue snapshot | *PTT + n8n Stripe node* | free
51. **email-sender** — Voice compose an email + recipient name → n8n sends via your SMTP or Gmail | *PTT + n8n SMTP/Gmail node* | free

---

### Self-Hosted Vector Search / Personal Knowledge (Qdrant + TEI)

52. **ask-my-docs** — Index all your documents in Qdrant → voice semantic search across your entire knowledge base | *PTT + Qdrant search + self-hosted LLM synthesis* | your compute
53. **meeting-recall** — All meetings transcribed + embedded in Qdrant → "when did we discuss the pricing change?" | *PTT + Qdrant + local LLM + self-hosted Whisper* | your compute
54. **remember-everything** — PTT to capture any thought/fact → your gateway embeds and stores → recall by voice later | *PTT + Qdrant upsert + local LLM* | free
55. **personal-rag** — Index your notes, books, articles → R1 is your walking knowledge assistant | *PTT + Qdrant + TEI embeddings + local LLM* | your compute
56. **code-search-voice** — Voice a capability you're looking for → your gateway searches your codebase by semantic embedding | *PTT + Qdrant code index + TEI* | free
57. **journal-insights** — Your daily journal entries are embedded → voice "what's been stressing me this month?" | *PTT + creationStorage daily log + Qdrant + local LLM* | free

---

### Vision / Camera Apps (sendChatMessageWithImage — APK confirmed)

58. **text-extractor-pro** — Point at any text in the world, extract it cleanly | *camera + self-hosted Qwen-VL/local VLM or built-in LLM* | free (your compute)
59. **math-lens** — Photograph a math problem, get full step-by-step solution | *camera + self-hosted LLM* | your compute
60. **plant-vet** — Point at a sick plant leaf, diagnose disease + treatment plan | *camera + self-hosted VLM + local LLM* | your compute
61. **food-macro-cam** — Photograph a plate, your gateway estimates macros + calories | *camera + self-hosted VLM* | your compute
62. **circuit-eye** — Point at PCB, identify components, get datasheet links | *camera + self-hosted VLM + web_scraper* | your compute
63. **whiteboard-reader** — Photograph whiteboard, your gateway returns structured markdown | *camera + self-hosted VLM + local LLM* | your compute
64. **receipt-logger** — Point at receipt, extract line items → your gateway formats as JSON → n8n appends to spreadsheet | *camera + self-hosted VLM + n8n Google Sheets* | your compute
65. **damage-assessor** — Photograph property damage, your gateway estimates repair cost range | *camera + self-hosted VLM + research agent* | your compute
66. **pill-id** — Photograph an unidentified pill, your gateway IDs drug + interactions | *camera + self-hosted VLM* | your compute
67. **wine-sage** — Point at wine label, your gateway returns vintage score + tasting notes | *camera + self-hosted VLM + wine DB lookup* | your compute
68. **ocr-everywhere** — Point rotating camera at anything, extract text in 50+ languages | *camera + self-hosted VLM* | free (your compute)
69. **art-appraiser** — Point at artwork, your gateway researches artist, period, auction comparables | *camera + self-hosted VLM + web_scraper + research agent* | your compute
70. **ingredient-scanner** — Point at food label, your gateway cross-checks against your saved dietary restrictions | *camera + self-hosted VLM + creationStorage for restrictions* | free
71. **plant-id-pro** — Identify any plant species + get care instructions + disease prevention | *camera + self-hosted VLM + local LLM* | your compute

---

### Business & Professional

72. **client-brief-r1** — Voice client name + meeting notes → your gateway writes a structured client brief | *PTT + self-hosted LLM* | your compute
73. **cold-emailer** — Voice target + value prop → your gateway writes personalized cold email | *PTT + self-hosted LLM (Qwen-72B or similar)* | your compute
74. **proposal-drafter** — Voice project scope + key points → your gateway builds full client proposal | *PTT + self-hosted LLM (large model)* | your compute
75. **sop-builder** — Walk through a process verbally → your gateway builds formatted SOP document | *PTT + self-hosted LLM* | your compute
76. **meeting-minutes** — PTT to record meeting → self-hosted Whisper transcribes + local LLM extracts actions | *PTT audio + self-hosted Whisper + local LLM* | your compute
77. **lead-scorer** — Voice 5 qualifying facts → your gateway's local LLM scores lead quality | *PTT + self-hosted LLM* | your compute
78. **pitch-deck-outliner** — Voice startup idea → your gateway returns 10-slide structure with speaker notes | *PTT + self-hosted LLM* | your compute
79. **negotiation-coach** — Scroll through tactics during live negotiation; PTT for AI coaching | *scroll + PTT + self-hosted LLM* | your compute
80. **kpi-voice** — PTT "how is revenue today" → n8n Stripe/analytics query returns live KPI | *PTT + n8n analytics node* | free (your own data)

---

### Developer Tools

81. **api-tester-r1** — Voice endpoint + method → fetch it → show response JSON in scrollable view | *PTT + fetch + scroll* | free
82. **error-decoder** — Photograph or voice stack trace → your gateway's coding_crew diagnoses root cause + fix | *camera or PTT + self-hosted coding_crew* | your compute
83. **git-status-pocket** — Poll GitHub API for branch/CI status, show open PRs | *fetch GitHub API + scroll* | free
84. **deploy-watcher** — Watch CI/CD via API polling, TTS on build pass/fail | *fetch CI API + TTS* | free
85. **sql-drafter** — Voice query intent → your gateway's local LLM generates SQL + explanation | *PTT + self-hosted LLM* | free (local is free)
86. **regex-builder** — Voice pattern description → your gateway returns tested regex + examples | *PTT + self-hosted LLM* | free
87. **openapi-explorer** — Enter spec URL → voice navigate endpoints, your gateway generates curl examples | *PTT + self-hosted LLM + fetch* | free
88. **log-streamer** — Poll a log endpoint every 2 seconds, stream entries to scrollable view | *fetch polling + scroll* | free
89. **schema-to-type** — Voice a data structure → your gateway returns TypeScript/Python type | *PTT + self-hosted LLM* | free

---

### Health & Wellness

90. **symptom-compass** — Voice symptoms → your gateway's local LLM + medical DB research returns differential | *PTT + self-hosted LLM + research agent* | your compute
91. **medication-interaction** — Voice or photo two drugs → your gateway checks interaction via local LLM + drug DB | *PTT or camera + self-hosted* | your compute
92. **meal-planner** — Voice dietary preferences + what's in your fridge → your gateway plans a week of meals + shopping list | *PTT + self-hosted LLM* | your compute
93. **posture-coach-live** — Camera watches neck angle while you work, your gateway flags slouching | *camera + self-hosted VLM (periodic frames)* | your compute
94. **mood-journal-ai** — PTT daily mood voice note → your gateway embeds in Qdrant → trend analysis on request | *PTT + self-hosted Whisper + Qdrant + local LLM* | free
95. **sober-tracker** — Daily PTT check-in + streak counter, your gateway provides motivational coaching | *PTT + self-hosted LLM + creationStorage* | free

---

### Finance

96. **expense-voice** — Voice expense on the go → your gateway categorizes → n8n appends to Sheets | *PTT + self-hosted LLM + n8n* | free
97. **invoice-extractor** — Photograph invoice → your gateway's VLM extracts line items → n8n sends to accounting | *camera + self-hosted VLM + n8n* | your compute
98. **portfolio-voice** — Voice "how is NVDA today" → fetch live quote API → your gateway summarizes context | *PTT + fetch API + self-hosted LLM* | free
99. **unit-economics** — Voice your pricing assumptions → your gateway's local LLM builds P&L model | *PTT + self-hosted LLM* | free (local)
100. **tax-event-logger** — Voice taxable events as they happen → your gateway structures + stores them | *PTT + self-hosted LLM + Qdrant* | free

---

### Travel & Navigation

101. **transit-guide** — Voice destination → fetch transit API → your gateway summarizes best route | *PTT + fetch Maps API + self-hosted LLM* | free
102. **phrasebook-live** — Point at foreign text → your gateway's VLM translates + Chatterbox pronounces it | *camera + self-hosted VLM + Chatterbox TTS* | free
103. **customs-helper** — Voice what you're bringing home → your gateway checks import duty rules | *PTT + self-hosted research agent* | your compute
104. **emergency-card** — Blood type, allergies, contacts → PTT shows in target language via your gateway's translate | *creationStorage.secure + self-hosted LLM translate* | free
105. **jet-lag-optimizer** — Voice flight schedule → your gateway builds light exposure + sleep schedule | *PTT + self-hosted LLM* | free

---

### Education & Learning

106. **flashcard-factory** — Voice any topic → your gateway generates 20 Anki-style cards + runs review session | *PTT + self-hosted LLM (Qwen 72B) + creationStorage* | free (local = no API cost)
107. **socratic-tutor** — Voice a topic → your gateway only asks questions, never gives answers directly | *PTT + self-hosted LLM* | free
108. **debate-sparring** — Voice a position → your gateway's local LLM argues the opposite in real time | *PTT + self-hosted LLM* | free
109. **language-immersion** — Voice in English → your gateway responds ONLY in target language + corrects grammar | *PTT + self-hosted LLM (multilingual)* | free
110. **essay-critic** — Voice thesis + argument → your gateway provides Socratic feedback | *PTT + self-hosted LLM* | free
111. **vocabulary-daily** — Daily rare word + usage examples via self-hosted LLM | *self-hosted LLM + TTS* | free

---

### Home & IoT

112. **appliance-iq** — Photograph model plate → your gateway's web_scraper fetches manual → local LLM answers questions | *camera + self-hosted VLM + web_scraper + local LLM* | free
113. **grocery-voice** — Voice items as you run out → your gateway adds to list + suggests meals | *PTT + self-hosted LLM + n8n* | free
114. **recipe-scaler** — Voice recipe + target servings → your gateway scales all quantities | *PTT + self-hosted LLM* | free
115. **home-assistant-voice** — PTT commands → fetch Home Assistant REST API → control devices | *PTT + fetch HA API + creationStorage for entity IDs* | free
116. **energy-voice** — Fetch from Sense/Emporia home energy API → your gateway summarizes usage trend | *fetch + self-hosted LLM* | free

---

### Security & Privacy

117. **phish-checker** — Photograph suspicious email → your gateway's VLM + local LLM analyzes phishing signals | *camera + self-hosted VLM + local LLM* | free
118. **breach-monitor** — Voice email → fetch HaveIBeenPwned → your gateway formats breach details | *PTT + fetch HIBP + self-hosted LLM* | free
119. **dark-web-watch** — self-hosted research agent monitors paste sites → pushes alert to Creation via polling | *PTT status check + self-hosted research agent + Qdrant* | your compute
120. **threat-brief** — Daily PTT → self-hosted research agent synthesizes cybersecurity threat digest from live sources | *PTT + self-hosted web_scraper + research + local LLM* | free (local = no marginal cost)
121. **network-scanner** — PTT command → your gateway runs authorized port scan of your own hosts | *PTT + self-hosted security_scanner agent* | free (your own hosts)

---

### Creative & Generative (Combining Multiple Self-Hosted Capabilities)

122. **full-song-r1** — Hum a melody → your gateway composes full song (ACE-Step) → generates music video (HunyuanVideo) → returns both | *PTT + ACE-Step + HunyuanVideo + polling* | your compute package
123. **voiced-storybook** — Voice a story → your gateway illustrates each page (ComfyUI) + narrates in a cloned voice (RVC) → returns playable book | *PTT + ComfyUI × N pages + RVC TTS + polling* | your compute
124. **avatar-speaks** — Create a ComfyUI portrait of yourself → your gateway clones your voice → portrait speaks any text you type | *camera + ComfyUI + RVC + Chatterbox + polling* | your compute, free per use after
125. **game-gen-r1** — Voice a game concept ("2D platformer, space theme, 3 levels") → your gateway generates Phaser browser game → returns URL you can share | *PTT + game_generator agent (Godot/Phaser) + hosting + polling* | your compute
126. **vfx-postcard** — Photograph a location → voice an effect ("make it look like a winter storm") → your gateway renders with Blender VFX | *camera + vfx_pipeline agent + Blender + polling* | your compute
127. **music-video** — Voice a concept → your gateway generates a 5-second music video: AI music + matched AI video | *PTT + ACE-Step + HunyuanVideo synchronized + polling* | your compute
128. **interactive-story** — Voice opening scene → your gateway generates illustration + narrates → you choose next action via scroll → branches | *PTT + ComfyUI + Chatterbox TTS + local LLM + creationStorage for state* | your compute

---

### Meta / Infrastructure Apps

129. **gateway-dashboard** — Shows gateway health: GPU temps, VRAM usage, active jobs, credit balance | *fetch gateway /api/health + self-hosted system_monitor agent* | free
130. **credits-wallet** — View balance, purchase via payment link, see full transaction log | *fetch gateway /api/balance + Stripe payment link* | free
131. **gateway-onboard** — First-time setup: generates device keypair, stores in secure storage, registers device with your gateway | *creationStorage.secure + fetch /api/register* | free
132. **job-history** — Browse all past gateway tasks: what ran, what it cost, download outputs | *fetch gateway /api/jobs + scroll + creationStorage for local cache* | free
133. **creation-launcher** — Voice the name of any of your 122+ Creations → deep links to it | *PTT + STT + built-in LLM for fuzzy match + deep link* | free

---

### Experimental / R1-Unique (No Self-Hosted Backend Required)

134. **morse-chat** — PTT in morse code, decoded and displayed live | *PTT timing + JS decoder* | free
135. **ambient-oracle** — Pick up device (accelerometer spike) → daily affirmation TTS | *accelerometer + rotate event + TTS* | free
136. **breath-metronome-biofeedback** — Accelerometer detects chest rise/fall, syncs visual guide to actual rhythm | *accelerometer 100Hz + canvas* | free
137. **posture-alarm** — Accelerometer monitors tilt angle, flashes UI if you slouch >60 seconds | *accelerometer + rotate event* | free
138. **r1-mirror** — Rotating camera faces outward, Creation shows live feed as a pocket mirror | *camera + canvas* | free
139. **tilt-keyboard** — Letters assigned to rotate + scroll directions, PTT to confirm | *rotate event + scroll + PTT* | free
140. **reverse-alarm** — Scroll wheel to set wake time, PTT to snooze | *scroll + PTT + TTS* | free
141. **song-story** — Spotify playerStatus + PTT → your gateway researches 3 surprising facts about current track | *Spotify playerStatus + self-hosted research agent* | your compute
142. **lyric-companion** — Spotify playerStatus → your gateway fetches lyrics + AI analysis | *Spotify playerStatus + self-hosted web_scraper + local LLM* | your compute
143. **album-vibe** — Spotify playerStatus → extract dominant color from albumImageUrl → ambient canvas display | *Spotify playerStatus + fetch + canvas* | free
144. **karaoke-r1** — Spotify playerStatus detects current track → self-hosted Demucs strips vocals → plays instrumental on device | *Spotify playerStatus + self-hosted Demucs + polling + Web Audio* | your compute
145. **orientation-keyboard** — 4 orientations × scroll = 8 directions → custom input method | *rotate event + scroll + PTT* | free
146. **panorama-guide** — Rotate camera through 360° → each direction triggers your gateway to identify what you're aimed at | *camera + rotate + self-hosted VLM + research* | your compute
147. **screen-narrator** — LAM screenshot → self-hosted VLM describes screen → TTS reads it | *LAM deviceState + self-hosted VLM + Chatterbox TTS* | free (accessibility)
148. **vent-box** — PTT vent for 60 seconds, audio discarded → self-hosted LLM offers one insight | *PTT (no content stored) + self-hosted LLM* | free

---

## Part 3 — Sprint Packaging

### Sprint A — Local Image Gen Suite (8 apps, 2 weeks)
First use of the self-hosted image pipeline. Establishes base64 image rendering pattern in Creations.
`image-creator`, `avatar-forge`, `storyboard-gen`, `logo-voice`, `daily-wallpaper`,
`style-transfer`, `comic-strip`, `concept-art`

### Sprint B — Music + Voice Suite (6 apps, 2 weeks)
Establishes audio upload pattern + polling. Voice cloning is the crown jewel.
`mood-composer`, `jingle-factory`, `study-soundtrack`, `voice-memento`, `voice-translator`, `karaoke-maker`

### Sprint C — Vision + Camera Deep Tier (8 apps, 1 week)
All use `sendChatMessageWithImage` → self-hosted VLM (local). No API cost.
`text-extractor-pro`, `food-macro-cam`, `whiteboard-reader`, `receipt-logger`,
`wine-sage`, `pill-id`, `art-appraiser`, `damage-assessor`

### Sprint D — Self-Hosted Work Terminal (8 apps, 2 weeks)
Establishes credit billing and `gateway-onboard`. All other billing apps depend on this.
`gateway-onboard`, `credits-wallet`, `gateway-dashboard`, `research-runner`,
`meeting-minutes`, `proposal-drafter`, `code-pair-r1`, `bug-hunt-r1`

### Sprint E — n8n Workflow Triggers (8 apps, 1 week)
Zero backend complexity — just fire n8n webhooks. Fast to ship.
`automation-r1`, `notion-voice`, `slack-blast`, `calendar-quick-add`,
`github-issue-r1`, `airtable-logger`, `stripe-check`, `email-sender`

### Sprint F — Knowledge / RAG Suite (4 apps, 1 week)
Qdrant + TEI + local LLM = personal AI memory.
`ask-my-docs`, `meeting-recall`, `remember-everything`, `journal-insights`

### Sprint G — Video Generation (3 apps, 2 weeks)
Longest polling times. GPU-intensive. Most impressive.
`dream-clip`, `photo-to-motion`, `dream-journal-video`

### Sprint H — Combined Creative (4 apps, 2 weeks)
Full multimedia pipeline across multiple agents.
`full-song-r1`, `voiced-storybook`, `game-gen-r1`, `music-video`

---

## Part 4 — Self-Hosted Backend Build Plan

See `backend/` for the backend implementation and build plan.

---

## Part 5 — Funny, Weird, Silly, and Chaotic Apps

No justification needed. The R1 deserves to be delightful.

---

### Rating Games

149. **scream-rater** — PTT, scream your lungs out, your gateway analyzes volume + duration + pitch hysteria + emotional quality and assigns a score with unhinged commentary ("6.2/10 — solid despair, but we needed more gravel") | *PTT audio → self-hosted Whisper + local LLM comedy mode* | free (how do you charge for screaming)
150. **burp-rater** — Same energy, different orifice. Olympic scoring system. Judges include a fictional Belgian panel | *PTT audio → self-hosted audio analysis + local LLM* | free
151. **evil-laugh-trainer** — Record your villain laugh, your gateway gives it a menace score + specific coaching ("more tremolo in the third cackle — you sound like a confused seagull") | *PTT + self-hosted Whisper + local LLM* | free
152. **complain-o-meter** — Voice a complaint, your gateway rates it on a scale of "valid grievance" to "first world problem from another dimension." Also ranks you on the all-time leaderboard stored in creationStorage | *PTT + self-hosted LLM + creationStorage* | free
153. **air-guitar-judge** — Shake the R1 like you're shredding a solo. Accelerometer tracks your performance. your gateway assigns a score and a rock-appropriate nickname | *accelerometer + self-hosted LLM* | free
154. **vibe-checker** — Voice your current situation. your gateway evaluates the vibes on a scale from "immaculate" to "catastrophic" with a detailed breakdown. No situation too mundane | *PTT + self-hosted LLM* | free
155. **rizz-rater** — Voice your pickup line or conversation opener. your gateway rates your rizz 0–100. A score below 20 triggers an intervention | *PTT + self-hosted LLM comedy* | free
156. **excuse-grader** — Voice your excuse for being late / missing homework / forgetting the anniversary. your gateway scores plausibility, originality, and audacity | *PTT + self-hosted LLM* | free

---

### Virtual Creatures & Pets

157. **desk-chicken** — A small pixel chicken sits on your screen. Clucks randomly every 30–120 seconds (randomized). PTT makes it squawk. Shake the device, it panics. It cannot die. It asks for nothing. It gives everything | *accelerometer + PTT + canvas animation + Web Audio (cluck samples)* | free
158. **tamagotchi-r1** — Full Tamagotchi clone. Has hunger, happiness, energy, health, and age. Scroll wheel feeds/plays with it. PTT calls it. Shake to scold it. It evolves through 5 forms. It poops. It can die. You will feel bad | *scroll + PTT + accelerometer + canvas + creationStorage for state + backHome event to save* | free
159. **digital-cat** — A cat lives on your screen. It ignores you. Occasionally it knocks things off the virtual desk (canvas animation). PTT sometimes gets a response. Scroll wheel offers it a treat which it may or may not accept. It stares at nothing | *canvas + PTT + scroll + creationStorage for mood state* | free
160. **rock-pet** — A pet rock. It does nothing. Occasionally it says something profound. your gateway provides the profundity on PTT tap | *PTT + self-hosted LLM* | free (rock and wisdom included)
161. **ghost-pal** — A friendly ghost that haunts your R1. It whispers things. The accelerometer triggers spooky effects. It has a backstory your gateway generates on first launch. It's lonely | *canvas + accelerometer + PTT + self-hosted LLM for ghost lore + Chatterbox TTS for whispers* | free
162. **digital-plant** — A virtual plant on screen. It grows over real days (tracks elapsed time via creationStorage timestamps). Scroll wheel waters it. Forget it, it wilts. PTT lets you talk to it. your gateway narrates what it's thinking | *creationStorage + scroll + PTT + canvas + self-hosted LLM* | free
163. **crab-rave** — Crab. Rave. The crabs dance to the music. Spotify playerStatus drives the BPM of the crab dancing. They never stop. This is their life now | *Spotify playerStatus + canvas crab animation + accelerometer (tilt = more crabs)* | free
164. **slime-pet** — A googly-eyed slime blob on screen. It bounces. It jiggles on shake. It follows your scroll. It is extremely content. PTT makes it say "bloop." It absorbs other slimes when you collect them. It's basically fine | *canvas + accelerometer + PTT + scroll + creationStorage for size/collection count* | free
165. **anxiety-hamster** — A hamster on a wheel. It runs faster the more you use your phone. Accelerometer tracks movement and converts it to hamster speed. your gateway narrates the hamster's anxious internal monologue on PTT | *accelerometer + canvas + PTT + self-hosted LLM* | free

---

### Soundboards & Buttons

166. **big-red-button** — There is a single enormous red button. Every press does something different: fanfare, sad trombone, air horn, crowd gasp, record scratch, explosion, applause, cricket sounds, Wilhelm scream, or absolutely nothing. Which will it be? | *PTT + canvas + Web Audio + creationStorage for tracking which sounds played* | free
167. **drama-button** — Instant dramatic orchestral sting. For when the moment requires it | *PTT + Web Audio (pre-loaded dramatic music sample)* | free
168. **rim-shot** — Ba dum tss. Immediately. At any time. This is non-negotiable | *PTT + Web Audio* | free
169. **sad-trombone** — Womp womp. One press. Zero questions | *PTT + Web Audio* | free
170. **airhorn** — You know what this is | *PTT + Web Audio* | free
171. **fart-suite** — A curated collection of 20 classified fart sounds. Scroll wheel to select class (light breeze through category 5 hurricane). PTT to deploy. your gateway generates a scientific name for each on long press | *scroll + PTT + Web Audio + self-hosted LLM for taxonomy* | free
172. **crowd-control** — Five crowd reactions: cheering, booing, gasping, confused murmuring, and "ooooh." Use in meetings | *scroll to select + PTT to fire + Web Audio* | free
173. **vine-boom** — The Vine boom sound effect. Just that | *PTT + Web Audio* | free
174. **windows-xp-startup** — The Windows XP startup sound plays. Every time. You know the one | *PTT + Web Audio* | free
175. **inception-bwaaah** — The Inception horn. For escalating any situation to cinematic proportions | *PTT + Web Audio + canvas screen flash* | free

---

### Absurdist Utilities

176. **void-starer** — A perfectly black screen. A single white dot slowly drifts. your gateway occasionally whispers something existential. You stare. The void stares back. PTT deepens the existential crisis | *canvas + PTT + self-hosted LLM in nihilism mode + Chatterbox TTS (whisper)* | free
177. **procrastination-coach** — Voice what you should be doing. your gateway generates increasingly elaborate and plausible reasons to not do it right now. Certified professional procrastinator energy | *PTT + self-hosted LLM* | free
178. **touch-grass-reminder** — A persistent and increasingly passive-aggressive reminder to go outside. It tracks how long you've been on the R1. Past 2 hours it becomes desperate | *creationStorage for session timer + TTS at intervals + self-hosted LLM for the passive aggression* | free
179. **nap-permission-slip** — Generates an official, notarized-looking permission slip to take a nap. With justification. your gateway signs it as "Dr. Snoozeworth, PhD in Rest Studies" | *PTT for reason + self-hosted LLM + canvas rendered document* | free
180. **tiny-violin** — Scroll wheel deploys the world's smallest violin. It plays proportionally to the scale of your problem (which your gateway calibrates after you voice the complaint) | *PTT complaint + self-hosted LLM sizes violin + scroll controls volume of violin + canvas animation* | free
181. **skill-issue-detector** — Voice any problem. your gateway determines what percentage is a skill issue. No mercy. No exceptions | *PTT + self-hosted LLM set to brutally honest* | free
182. **retroactive-resolution-tracker** — Set resolutions for things you've already accomplished. "I resolved to make coffee this morning. Done. Streak: 3,000 days." your gateway generates a certificate of achievement | *PTT + self-hosted LLM + canvas certificate* | free
183. **participation-trophy** — PTT to describe your achievement, however small. your gateway awards an increasingly florid trophy with a 500-word citation. Scroll through your trophy collection in creationStorage | *PTT + self-hosted LLM + canvas trophy render + creationStorage* | free
184. **boss-button** — PTT: screen instantly switches to a convincing-looking spreadsheet or productivity screen. Another PTT returns to your extremely legitimate activity. The spreadsheet has real-looking (fake) data | *PTT + canvas fast-switch* | free
185. **the-algorithm** — Announces, with absolute confidence, fake personalized data it has collected about you. "We know you thought about cheese at 2:47 AM." your gateway generates the accusations | *PTT + self-hosted LLM in surveillance mode* | free
186. **retroactive-story-generator** — Voice your name and age, your gateway generates a detailed fake but plausible childhood memory you never had. Very useful at parties | *PTT + self-hosted LLM* | your compute

---

### Generators (Because Decisions Are Hard)

187. **excuse-factory** — PTT the situation (late to meeting, forgot birthday, ate the last slice). your gateway generates the most plausible and creative excuse. Rated by plausibility, audacity, and unverifiability | *PTT + self-hosted LLM* | free
188. **hot-take-machine** — PTT your topic. your gateway generates the spiciest, most defensible unpopular opinion on it. Not responsible for consequences | *PTT + self-hosted LLM (debate mode)* | free
189. **conspiracy-generator** — Voice two unrelated things. your gateway constructs a detailed, internally consistent, completely false conspiracy theory connecting them. Includes "evidence" | *PTT + self-hosted LLM* | free
190. **superpower-assigner** — PTT your name. your gateway assigns you a superpower. Unfortunately, it's always slightly useless ("the ability to know exactly how many sesame seeds are on any bun") | *PTT + self-hosted LLM* | free
191. **villain-monologue-writer** — Voice your nemesis and your evil goal. your gateway writes you a full dramatic villain monologue. Includes dramatic pauses marked in the script | *PTT + self-hosted LLM* | your compute
192. **superhero-origin** — Voice your name + an incident. your gateway writes your full superhero origin story in the style of a Marvel one-shot | *PTT + self-hosted LLM* | your compute
193. **lore-master** — Voice any object in the room. your gateway generates deep, serious, contradictory lore about it. A coffee mug has seven ancient names | *PTT + self-hosted LLM in lore-generation mode* | free
194. **dad-joke-engine** — Unlimited supply. Each PTT delivers one dad joke, perfectly timed. your gateway generates fresh ones on demand. There is no escape | *PTT + self-hosted LLM* | free
195. **compliment-machine** — PTT for an extremely specific, slightly unhinged compliment. "The way you breathe is honestly inspiring to those of us who have forgotten how" | *PTT + self-hosted LLM in deranged positivity mode* | free
196. **insult-shakespeare** — Voice a target, your gateway writes an Elizabethan insult of devastating eloquence. "Thou art a flesh-barnacle on the hull of competence" | *PTT + self-hosted LLM (Shakespeare mode)* | free
197. **plot-twist-generator** — Voice any situation. your gateway delivers the most unexpected, cinematically viable plot twist | *PTT + self-hosted LLM* | free
198. **npc-dialogue-box** — Press PTT anywhere in a conversation. your gateway generates what your dialogue options would be if life were an RPG (including the chaotic neutral option) | *PTT + self-hosted LLM* | free

---

### Party & Social Games

199. **spin-the-wheel** — Fully customizable wheel you populate via PTT. Spin by shaking the device. The wheel decides. No appeals | *PTT for items + accelerometer shake to spin + canvas wheel animation + creationStorage for wheel config* | free
200. **never-have-i-ever-r1** — your gateway generates the statements. Scroll wheel tracks your score. Gets progressively less appropriate as the evening continues | *scroll + self-hosted LLM + creationStorage for session score* | free
201. **would-you-rather-r1** — your gateway generates dilemmas of increasing philosophical and moral complexity. PTT to reveal the community vote percentage (made up but convincing) | *PTT + self-hosted LLM* | free
202. **truth-or-dare-ai** — The dares are gateway-generated and calibrated to the vibe you describe at session start. The truths are uncomfortably insightful | *PTT for vibe + self-hosted LLM + scroll to pick T or D* | free
203. **improv-prompt-r1** — "You are a time-traveling dentist in 1890s Paris. Your scene partner is a sentient pastry." your gateway generates. You perform. Scroll for a new one | *scroll + self-hosted LLM* | free
204. **two-truths-one-lie-ai** — your gateway generates two truths and one lie about a random topic. Scroll wheel to reveal which is the lie. Genuinely hard | *scroll + self-hosted LLM* | free
205. **fortune-cookie-factory** — Shake the R1 for a fortune. your gateway writes them. Quality varies from profound to "you will sneeze in approximately 11 minutes" | *accelerometer shake + self-hosted LLM + canvas fortune cookie animation* | free
206. **hot-potato-timer** — Digital hot potato. Random timer between 5 and 45 seconds. Whoever holds it when it explodes loses. Accelerometer detects if you're holding it | *accelerometer + canvas + Web Audio explosion* | free

---

### Classic Game Clones (With R1 Controls)

207. **snake-r1** — Classic Snake. Scroll wheel up/down = turn. PTT = speed boost. Plays until you eat yourself, the eternal metaphor. High score in creationStorage | *scroll + PTT + canvas + creationStorage for high score* | free
208. **pong-r1** — Two-player Pong. Both players control paddles via the same scroll wheel on alternating turns. This is chaotic. your gateway narrates key moments | *scroll + canvas + self-hosted LLM for sports commentary* | free
209. **simon-says-r1** — Pattern memory game. Colors displayed on canvas. PTT + scroll to input the pattern back. Gets brutally fast | *PTT + scroll + canvas + Web Audio* | free
210. **whack-a-mole-r1** — Moles appear across the 240×282 canvas. Touch them. On a device with no touch input that controls like the R1 this is either impossible or brilliant. We'll find out | *TouchEventHandler for simulated taps + canvas + creationStorage for high score* | free
211. **breakout-r1** — Breakout / Arkanoid. Scroll wheel controls the paddle. PTT launches the ball. Simple, perfect, endlessly replayable | *scroll + PTT + canvas + Web Audio* | free
212. **flappy-r1** — Flappy Bird clone. PTT flaps. Scroll wheel does nothing. The pipes do not care about your feelings | *PTT + canvas + Web Audio + creationStorage for high score* | free
213. **chess-clock** — Two-player chess clock. PTT taps to switch turns. Scroll wheel sets time control before the game. your gateway can announce time pressure in a British accent | *PTT + scroll + canvas + self-hosted Chatterbox TTS* | free
214. **reaction-tester** — Screen flashes a random color. PTT as fast as possible. your gateway tracks and ranks your reaction time, gives you a neurological assessment (fake but scientifically-sounding) | *canvas + PTT + creationStorage for history + self-hosted LLM for fake neuroscience* | free

---

### Absurdist Immersive Experiences

215. **interdimensional-menu** — You are at a restaurant from another dimension. your gateway generates the menu. Everything is described in terms of sounds and colors instead of flavors. Ordering is very confusing | *PTT to order + self-hosted LLM* | your compute
216. **sentient-fridge** — Your fridge is sentient and has opinions. PTT to consult it. It judges your food choices. It has regrets | *PTT + self-hosted LLM (fridge persona)* | free
217. **bureaucracy-sim** — You must obtain a permit for something mundane. your gateway plays the bureaucrat. There are always more forms. The office is always about to close. Floor 3B does not exist | *PTT + self-hosted LLM* | free
218. **error-404-motivation** — A creation that honestly and accurately represents having no motivation to do anything. It validates you. It also cannot help you. It is doing its best | *PTT + self-hosted LLM (empathetic nihilist)* | free
219. **npc-life-sim** — For the next hour, your gateway gives you NPC-style dialogue prompts to say in real life. You are now an NPC. Your quest: buy milk. There are side quests | *PTT for next dialogue option + self-hosted LLM in RPG mode + creationStorage for quest state* | free
220. **cursed-advice-column** — Voice your problem. your gateway responds as a deeply unqualified advice columnist who means well but is spectacularly wrong about everything | *PTT + self-hosted LLM* | free
221. **local-cryptid-finder** — Voice your location. your gateway invents a regional cryptid that haunts that exact area, with detailed sighting history and a blurry witness description | *PTT + self-hosted LLM + creationStorage for your cryptid lore collection* | free
222. **sentient-alarm-clock** — Set an alarm. When it fires, instead of a beep, your gateway plays a character who wakes you up in a specific way (drill sergeant, disappointed butler, theatrical ghost, overly cheerful barista) | *creationStorage for alarm time + TTS + self-hosted LLM for character scripts* | free
223. **main-character-mode** — For 60 seconds, your gateway narrates your surroundings as if you are the protagonist of a prestige drama. "She picked up the coffee cup slowly, as if somehow aware that everything was about to change" | *PTT to start + self-hosted Chatterbox TTS + local LLM continuous narration* | your compute
224. **random-persona-generator** — PTT for a new persona to inhabit for the next 30 minutes. Complete with backstory, quirk, catchphrase, and one thing you're inexplicably good at | *PTT + self-hosted LLM* | free

---

### Sprint I — Silly Goose Suite (launch whenever, vibes only)

No sprint planning required. Just build whatever sounds funniest.

**Tier 1 (trivial builds, maximum delight):**
`big-red-button`, `rim-shot`, `sad-trombone`, `airhorn`, `desk-chicken`, `vine-boom`, `drama-button`

**Tier 2 (medium effort, deeply stupid):**
`scream-rater`, `burp-rater`, `fart-suite`, `vibe-checker`, `fortune-cookie-factory`,
`dad-joke-engine`, `compliment-machine`, `void-starer`, `boss-button`, `hot-take-machine`

**Tier 3 (actual game dev, worth it):**
`tamagotchi-r1`, `snake-r1`, `flappy-r1`, `breakout-r1`, `simon-says-r1`, `crab-rave`,
`slime-pet`, `digital-cat`

**Tier 4 (Self-Hosted Backend required, existentially devastating):**
`bureaucracy-sim`, `sentient-fridge`, `main-character-mode`, `villain-monologue-writer`,
`local-cryptid-finder`, `npc-life-sim`, `anxiety-hamster`, `cursed-advice-column`

The gateway exposes one stable contract. If a gateway agent changes internally, only the
route handler changes — not a single R1 Creation needs to be updated.
```

---

## Part 6 — Agentic Showcase + Platform Expansion (Apps 225–268)

Format: **`app-slug`** — tagline | *key R1 + self-hosted capabilities* | compute (free / your backend)

---

### Agentic Showcase — Multi-Step Autonomous Tasks

These apps exist specifically to demonstrate that R1 is not a chat interface — it's a
terminal for real autonomous work. Each one triggers a chain of agents, not a single call.

225. **`pitch-to-deck`** — Voice your startup idea → your gateway runs a 6-agent pipeline: market research → competitor scan → financial model → slide outliner → copy writer → designer generates ComfyUI cover slide → returns complete Google Slides-compatible JSON | *PTT + research + web_scraper + local LLM (72B) + ComfyUI + n8n Google Slides node + polling* | your compute
   - PTT captures voice pitch (30–120 seconds)
   - your gateway's Architect agent decomposes into 6 sequential sub-tasks with retry logic
   - Each sub-agent posts status updates to a polling endpoint; R1 shows live progress bar
   - Final output includes speaker notes, financial projections, and cover art — all from one PTT press
   - Unique because: no comparable agentic pipeline ships on a 240×282 device from a single voice command

226. **`morning-brief`** — PTT each morning → your gateway orchestrates 5 parallel agents (calendar, email, news, weather, market) → synthesizes a 2-minute personalized spoken brief | *PTT + n8n Google Calendar + Gmail API + web_scraper + fetch weather/market APIs + Chatterbox TTS + parallel agent dispatch* | free (your own gateway)
   - All 5 agents run in parallel on your gateway; R1 polls a single aggregation endpoint
   - Synthesized output uses cloned user voice for the TTS delivery
   - Brief is stored in Qdrant so you can query "what did I hear last Tuesday" later
   - No equivalent exists for R1 — this is the killer morning ritual app

227. **`repo-autopilot`** — Voice "fix all type errors in the auth module" → your gateway's 3-agent coding crew (Analyzer → Implementer → Reviewer) runs full loop, pushes a branch, opens a PR | *PTT + coding_crew (Aider + OpenHands + local Qwen-Coder) + GitHub API via n8n + orc-vsix webhook + polling* | your compute
   - R1 receives PR URL when done; user approves or rejects from the device
   - your gateway implements, self-reviews, and corrects before sending — not just a one-shot suggestion
   - creationStorage holds active task state so reconnecting resumes the status view
   - Unique because: autonomous PR authoring from a single voice command on a pocket device

228. **`multi-city-travel-plan`** — Voice a trip (cities, dates, budget, interests) → your gateway runs flight research + hotel research + activity research + itinerary writer + currency checker in parallel → returns a structured day-by-day plan | *PTT + web_scraper × 3 parallel + research agent + local LLM synthesis + polling* | your compute
   - Each city block is rendered on the 240×282 canvas as a scroll-through card deck
   - Stored in creationStorage so the plan is available offline
   - your gateway also adds local safety advisories sourced from State Dept feeds

229. **`document-pipeline`** — Photograph any document (contract, lease, warranty) → your gateway: OCR → risk extract → legal clause flag → plain-English summary → action items → stores in Qdrant for recall | *camera + self-hosted VLM + local LLM (72B legal reasoning) + Qdrant upsert + polling* | your compute
   - R1 scroll-through shows: summary → flagged clauses → recommended questions for the other party
   - Documents recalled later via `ask-my-docs` (app 52)
   - 6-step pipeline runs sequentially; R1 shows each step completing in real time

230. **`competitor-watch`** — Voice competitor name → your gateway sets up a daily monitoring agent: new press releases, funding announcements, job postings, product launches → summarized push to your polling endpoint every morning | *PTT + web_scraper (recurring n8n workflow) + research agent + Qdrant delta detection + local LLM* | your compute/competitor
   - R1 polls `/api/alerts` on launch; new intel surfaces as a scrollable digest
   - your gateway uses Qdrant to detect what's genuinely new vs. seen before
   - Scroll wheel pages through companies being monitored

---

### Hardware-First — PTT + Scroll Wheel Deep Integration

231. **`scroll-tempo`** — Scroll wheel controls BPM of a live metronome; PTT taps quarter notes and your gateway analyzes your rhythmic accuracy over a 30-second session | *scroll for BPM + PTT for tap tempo + Web Audio API + self-hosted LLM for accuracy score* | free
   - Canvas displays a bouncing ball metronome scaled to 240×282
   - Session history in creationStorage: BPM range, accuracy %, trend over days
   - Unique hardware use: scroll wheel as a continuous analog BPM control — nothing else on the R1 does this

232. **`ptt-morse-tutor`** — Learn morse code via PTT timing. The app teaches one character per session, grades your dots and dashes, tracks 26-character progress in creationStorage | *PTT timing analysis in JS + creationStorage for character progress + TTS for grading + canvas* | free
   - No self-hosted backend needed — all timing analysis is local JS
   - Scroll wheel navigates the character practice list
   - PTT hold = dash, PTT tap = dot — natural mapping to physical button

233. **`scroll-diary`** — Scroll through entries of a running log; PTT appends a new voice entry; your gateway auto-tags each entry with mood, keywords, and action items | *PTT + self-hosted Whisper + local LLM tagging + creationStorage (base64 entries) + scroll* | free
   - No cloud sync needed — everything in creationStorage.plain
   - Scroll down for older entries, newest at top
   - PTT hold > 2 seconds triggers a "deep reflection" prompt from your gateway

234. **`heartbeat-counter`** — PTT to tap your pulse for 15 seconds → JS counts taps → calculates BPM → tracks resting HR over 30 days | *PTT tap counting + JS arithmetic + creationStorage + canvas trend graph* | free
   - No sensors needed — finger on button
   - 30-day trend rendered as a simple line chart on the 240×282 canvas
   - your gateway analyzes trend on request ("is my resting HR improving?")

235. **`ptt-translator-live`** — PTT speaks sentence in any language → R1 built-in STT transcribes → your gateway translates and speaks back in target language via TTS → all within ~3 seconds | *PTT + built-in STT + self-hosted multilingual LLM + Chatterbox TTS* | your compute
   - Language pair stored in creationStorage; scroll wheel cycles through 12 language pairs
   - No network latency on STT (on-device) → your gateway only sees text, not audio
   - Conversation history displayed as two-column chat (source left, translated right)

236. **`breath-trainer`** — Scroll wheel sets inhale/exhale ratio (4:7:8, box, etc.); PTT starts session; canvas animates expanding circle to guide breathing; duration stored | *scroll for ratio selection + PTT for start/stop + canvas animation + creationStorage for session log* | free
   - No self-hosted backend needed — pure JS/canvas
   - Scroll also adjusts total session length (1–20 minutes)
   - After session, TTS gives a brief completion tone

---

### Accessibility — Deaf, Blind, Motor-Impaired

237. **`visual-alarm`** — Full-screen strobe flash on the canvas for alarm/timer; adjustable strobe rate via scroll wheel; for deaf users who need visual alerts | *scroll for flash rate + canvas full-screen color cycle + creationStorage for alarm time* | free
   - No sound produced — designed for deaf users
   - Scroll sets three modes: gentle pulse, moderate flash, urgent strobe
   - PTT acknowledges and stops the alarm
   - Also works as a visual metronome for deaf musicians

238. **`sign-language-speller`** — Scroll wheel cycles through ASL hand signs rendered on canvas; PTT confirms each letter to compose a word; useful for practicing or teaching | *scroll + PTT + canvas ASL glyph library + creationStorage for saved words* | free
   - Each ASL sign is drawn as canvas vector art (no image files needed)
   - Word history scrollable; your gateway can explain sign etymology on PTT hold
   - Deaf-first design: no audio at all

239. **`live-caption-everywhere`** — PTT captures ambient audio → self-hosted Whisper transcribes → displays large-text captions on canvas → auto-scrolls | *PTT continuous audio + self-hosted Whisper (streaming via polling) + canvas large-text display* | free (accessibility)
   - Text size fills the 240×282 screen (approx 5 words per frame)
   - Scroll wheel manually moves through caption history
   - Designed for deaf users attending spoken presentations, meetings, or TV

240. **`one-switch-typer`** — Full text composition using only the PTT button and scroll wheel — scanning keyboard similar to AAC devices; designed for users with severe motor impairment | *PTT (confirm/start scan) + scroll (row/column selection) + canvas keyboard display + TTS to read back composed text* | free
   - Canvas displays a 5-row keyboard; scroll moves the highlight; PTT selects
   - Composed text read back via TTS; PTT sends via clipboard or n8n email node
   - creationStorage persists frequently composed phrases for quick recall

241. **`scene-describer`** — PTT → camera takes photo → self-hosted VLM describes the scene in detail → Chatterbox TTS reads it aloud; designed for blind users navigating unfamiliar spaces | *PTT + camera + self-hosted VLM (detail mode) + Chatterbox TTS* | free (accessibility)
   - Description includes: people count, objects, text visible, colors, hazards
   - Scroll wheel selects verbosity level (brief / detailed / navigation-focused)
   - No canvas display needed — entirely audio output

242. **`contrast-amplifier`** — Camera feed processed in canvas to boost contrast, remove colors, edge-detect — for users with low vision trying to read text or navigate | *camera + canvas 2D imageData pixel processing* | free (accessibility)
   - All processing is on-device in JS — no self-hosted backend needed, sub-100ms latency
   - Scroll wheel cycles through modes: grayscale, edge detect, high contrast, inverted
   - PTT freezes the current frame for careful examination

243. **`tremor-filter-typer`** — On-screen keyboard on canvas; tap inputs are smoothed via JS debounce and hit-zone expansion; designed for users with hand tremors | *canvas keyboard + TouchEventHandler with 80px hit zones + PTT to submit + creationStorage for preferences* | free (accessibility)
   - Hit zones auto-expand based on tap scatter history (learns your tremor pattern)
   - PTT submits the composed text; scroll navigates suggestion bar
   - your gateway can generate predictive text completions on each keystroke

---

### Physical World + IoT + Vehicle

244. **`vehicle-diagnostics`** — Photograph your car's OBD-II code display or voice the code → self-hosted VLM decodes → research agent fetches repair complexity + cost range for your make/model/year | *camera or PTT + self-hosted VLM + web_scraper + research agent* | your compute
   - creationStorage holds your vehicle profile (make/model/year/mileage)
   - your gateway estimates: DIY difficulty, parts cost, labor cost, urgency (drive now vs. dealer Monday)
   - Unique: no other pocket device does real-time mechanic reasoning from a photo

245. **`irrigation-controller`** — PTT voice commands to start/stop irrigation zones; fetch Home Assistant REST API for moisture sensors; your gateway advises on watering schedule based on local weather | *PTT + fetch HA REST API + fetch weather API + self-hosted LLM + creationStorage for zone map* | free
   - Scroll wheel cycles through irrigation zones displayed on canvas
   - your gateway runs a daily agent that compares soil moisture + forecast + last-watered to generate a schedule
   - n8n handles the HA webhook → actual valve control

246. **`3d-printer-watch`** — Poll OctoPrint/Klipper API every 10 seconds; show print progress, temp, ETA on canvas; PTT to pause/resume; your gateway alerts on failure via TTS | *fetch OctoPrint API + setInterval polling + PTT control + self-hosted VLM for failure detection from webcam snapshot + TTS* | free
   - Canvas shows: progress bar, bed temp, nozzle temp, time remaining
   - your gateway fetches the printer webcam snapshot every 60 seconds and flags spaghetti failures
   - PTT hold → emergency stop command

247. **`solar-dashboard`** — Fetch Enphase/SolarEdge/SMA API → display real-time solar production, grid export, battery state; your gateway advises best time to run high-draw appliances | *fetch solar API + canvas bar chart + self-hosted LLM for optimization advice* | free
   - Works with any solar inverter that exposes a REST API
   - Canvas shows: production (kW), consumption (kW), net grid flow, battery %
   - PTT: "should I run the dishwasher now?" → your gateway gives recommendation

248. **`noise-sentinel`** — Periodically samples ambient audio via PTT-mic polling (every 30 seconds); your gateway classifies dB level + event type (traffic, speech, alarm); logs quiet hours violations | *setInterval + PTT-mic sample + self-hosted audio classifier + creationStorage for log + canvas timeline* | free
   - Designed for open-plan offices, nurseries, or noise-sensitive work
   - Canvas shows a timeline of noise events across the last 2 hours
   - your gateway flags sustained loud events (> 70 dB for > 10 seconds) with TTS alert

249. **`sprinkler-skip`** — Fetch tomorrow's forecast via weather API; if rain >40% probability, auto-calls HA webhook to skip irrigation cycle; PTT for override | *fetch weather API + fetch HA webhook + PTT override + self-hosted LLM for decision rationale* | free
   - No user action required on rain days — fully autonomous
   - R1 shows a daily "skip/run" decision card with your gateway's reasoning
   - Scroll wheel sets the rain probability threshold

250. **`garage-sentinel`** — Poll MQTT broker or HA entity for garage door state every 30 seconds; TTS alert if open > 10 minutes after a configurable curfew time | *fetch HA REST API + setInterval + TTS alert + creationStorage for curfew setting + canvas status* | free
   - PTT sends close command via HA webhook
   - Canvas shows current state (open/closed), time open, last-closed timestamp
   - Self-hosted optional: if camera is pointed at garage, VLM confirms car is inside before alerting

---

### Social + Shared Backend

251. **`r1-trivia-league`** — Multiplayer trivia via a shared self-hosted Postgres backend; PTT to answer; scroll to browse category; weekly leaderboard; your gateway generates fresh questions daily | *PTT + fetch gateway /api/trivia + creationStorage for user handle + canvas leaderboard + self-hosted LLM question gen* | your compute
   - Multiple R1 users join the same "room" via a 6-character code
   - Questions generated fresh each session by self-hosted LLM (no repeat questions)
   - Leaderboard updates in real time via polling; scroll through top 20

252. **`r1-shared-whiteboard`** — Canvas drawing app where scroll wheel selects brush size, PTT confirms strokes; state synced to a shared gateway endpoint so multiple R1s see the same canvas | *canvas 2D drawing + fetch gateway /api/whiteboard (polling delta sync) + scroll brush size + PTT stamp* | free (your own gateway)
   - Each user's strokes are color-coded by device ID stored in creationStorage
   - Poll interval 2 seconds — fast enough for collaborative sketching
   - PTT stamps a voice-to-text label at the current cursor position

253. **`voice-postcard`** — Record a 30-second voice message + optional camera photo → your gateway packages into a shareable URL → recipient opens in browser and hears your voice over your photo | *PTT audio + camera + self-hosted audio host + ComfyUI optional image enhancement + n8n email delivery* | your compute
   - No app install needed on the receiving end — browser link
   - your gateway stores postcards for 30 days; scroll through sent history in creationStorage
   - Optional: your gateway generates a short music backing track (ACE-Step) under the voice

254. **`spot-report`** — Voice a community observation (pothole, broken streetlight, flooding) → your gateway geocodes from IP → formats as structured report → posts to a shared community Postgres instance accessible to all local R1 users | *PTT + fetch geocode API + gateway /api/community-reports + canvas map dot display + n8n email to local gov* | free
   - Canvas shows a dot map of recent reports in the area
   - your gateway deduplicates: if 3 users report the same location, auto-escalates
   - Designed for neighborhood watch, community org, local civic engagement

255. **`r1-book-club`** — Voice your reading notes → your gateway embeds in shared Qdrant namespace → other club members can semantically search the collective reading logs | *PTT + self-hosted Qdrant shared namespace + local LLM synthesis + fetch shared endpoint + creationStorage for member token* | your compute/group
   - PTT query: "what did anyone say about the ending of chapter 12?"
   - your gateway synthesizes across all members' notes, attributing each point
   - Scroll through a "what's your club reading" aggregated view

---

### Citizen Science

256. **`sky-classifier`** — Point camera at sky → self-hosted VLM classifies cloud type (cumulus, stratus, cumulonimbus, etc.) + estimates cloud cover percentage + logs timestamp to a shared citizen-science Postgres DB | *camera + self-hosted VLM + fetch shared /api/sky-log + creationStorage for personal log + canvas result display* | free
   - Contributes to a distributed weather observation network
   - Scroll through your personal cloud-log history
   - your gateway adds meteorological context: "cumulonimbus → thunderstorm likely within 2 hours"

257. **`noise-map-citizen`** — Every 15 minutes, PTT-mic samples ambient dB → logs reading + rough location (city from IP) to shared gateway noise-map DB → canvas shows crowd-sourced noise heat map | *setInterval mic sample + fetch shared /api/noise-readings + canvas heat map render + creationStorage for user opt-in flag* | free
   - Fully opt-in; device ID is anonymized before submission
   - your gateway aggregates readings into a city noise map updated hourly
   - Scroll to switch between: your readings, neighborhood average, city map

258. **`bug-spotter`** — Photograph an insect → self-hosted VLM IDs species → logs sighting to iNaturalist-compatible API via n8n → canvas confirms ID + shows species range map fetched from GBIF API | *camera + self-hosted VLM + n8n iNaturalist node + fetch GBIF API + canvas map render* | free
   - Contributes actual biodiversity data to open science
   - your gateway confidence score shown; uncertain IDs flagged for human review
   - creationStorage tracks your personal species list (running life list)

259. **`light-pollution-logger`** — Camera pointed at night sky → self-hosted VLM estimates star visibility / sky brightness → logs to a shared Globe at Night-compatible endpoint | *camera + self-hosted VLM + fetch shared /api/sky-brightness + creationStorage log + canvas Bortle scale display* | free
   - Contributes to global light pollution mapping
   - Canvas shows your Bortle scale reading (1 = darkest, 9 = inner city)
   - your gateway adds local context: nearest city, light source analysis

260. **`seismic-tap`** — Accelerometer samples at 100Hz; JS detects sudden impulse signatures; logs events to a shared gateway endpoint with timestamp; aggregated across devices → DIY seismic network | *accelerometer 100Hz + JS impulse detection + fetch shared /api/seismic + creationStorage log* | free
   - Not a real seismometer, but a crowd-sourced impact-detection network
   - Useful for: detecting heavy truck traffic, construction blasts, localized impacts
   - your gateway correlates simultaneous events across multiple devices to filter false positives

---

### Developer Productivity on the Go

261. **`env-vault`** — Voice a secret name → paste the value via PTT or manual entry → stored in creationStorage.secure (hardware-backed) → retrieve by voice later; never leaves device | *PTT name lookup + creationStorage.secure base64 store + canvas masked display* | free
   - Zero self-hosted dependency — purely on-device hardware security
   - Scroll wheel pages through stored secret names (values masked until PTT confirmation)
   - PTT hold 3 seconds to reveal value; auto-hides after 10 seconds

262. **`ci-fire-alarm`** — Monitors GitHub Actions / GitLab CI / Vercel via polling every 60 seconds; TTS announces build failures by branch name; green builds get a quiet canvas flash | *fetch GitHub/GitLab/Vercel API + setInterval + TTS on failure + canvas status panel + creationStorage for watched repos* | free
   - Scroll wheel to add/remove watched repos (stored in creationStorage)
   - PTT on failure → your gateway's coding crew analyzes the failure log and suggests a fix
   - No self-hosted backend required for the monitor itself — free tier works

263. **`localhost-tunnel-manager`** — PTT to start/stop a Cloudflare tunnel via your gateway's shell-runner agent; shows active tunnel URLs on canvas; copy-to-clipboard via canvas tap | *PTT + self-hosted shell_runner agent + fetch /api/tunnels status + canvas URL display* | free (your own gateway)
   - Start a new tunnel by voice: "open tunnel for port 3000"
   - your gateway stores tunnel configs in Qdrant; tunnel list scrollable
   - Designed for devs who need to expose local services to clients on the fly

264. **`stack-overflow-voice`** — Voice a programming question → self-hosted research agent searches Stack Overflow + GitHub Discussions + MDN → returns best answer synthesized from 3 sources | *PTT + self-hosted web_scraper + research agent + local LLM synthesis* | free (local)
   - Response displayed as scrollable text; code blocks syntax-highlighted on canvas
   - Scroll through the 3 source excerpts before the synthesis
   - PTT follow-up questions maintain context in self-hosted LLM

265. **`dependency-scout`** — Voice a package name + version → self-hosted research agent checks: npm/PyPI release notes, known CVEs, deprecation warnings, bundle size delta | *PTT + self-hosted web_scraper + research agent + local LLM + fetch npm/PyPI API* | free
   - Returns a go/no-go recommendation with reasoning
   - Canvas: green (safe to update) / yellow (check notes) / red (CVE or breaking change)
   - Scroll through the detailed breakdown

266. **`pr-reviewer-voice`** — PTT "review my open PRs" → your gateway fetches diffs via GitHub API → coding_crew reviews each → returns prioritized list of issues by severity | *PTT + fetch GitHub API + self-hosted coding_crew reviewer agent + Qdrant for repo context + polling* | your compute
   - R1 shows PR list sorted by: severity of issues found
   - PTT on each PR title → TTS reads the summary findings
   - your gateway posts review comments directly to GitHub via n8n GitHub node

---

### More Silly / Absurdist (Part 6 Extension)

267. **`confidence-booster`** — PTT in any accent → self-hosted Whisper identifies the accent → rates it on a 10-point scale → provides coaching notes like "your Scottish needs more existential weariness" | *PTT audio + self-hosted Whisper + local LLM accent analysis* | free
   - 40 accents supported (self-hosted multilingual model)
   - Scroll through your accent attempt history with scores
   - PTT hold → your gateway demonstrates the target accent via Chatterbox TTS

268. **`argument-settler`** — Two people each PTT their side of a dispute → your gateway hears both → delivers a verdict with full legal-style reasoning → both parties must accept the ruling | *PTT × 2 (each player taps in sequence) + self-hosted LLM (judge persona) + Chatterbox TTS for ruling delivery + creationStorage for case history* | your compute
   - Canvas displays the case docket ("CASE 0047: Pineapple on Pizza v. Civilization")
   - your gateway never hedges — it always picks a winner
   - Scroll through past rulings; your gateway builds a personal jurisprudence record

269. **`existential-life-coach`** — PTT your problem → your gateway channels Camus, Kierkegaard, Nietzsche, or Sartre (scroll to select philosopher) → delivers advice that is technically correct but offers no practical help | *scroll for philosopher + PTT + self-hosted LLM in philosopher persona + Chatterbox TTS* | free
   - "My flight is delayed" → Sartre: "You were always already delayed. The gate is a metaphor."
   - Four philosopher modes: Camus (absurdist), Nietzsche (will to power), Kierkegaard (dread), Sartre (bad faith)
   - creationStorage logs your philosophical consultations — scroll your therapy history

270. **`apology-generator`** — PTT what you did → your gateway generates a tiered apology: (1) corporate non-apology, (2) sincere human apology, (3) dramatic Victorian apology, (4) legally inadmissible apology | *PTT + self-hosted LLM + scroll to select tier + canvas display of chosen apology* | your compute
   - Scroll wheel selects the apology tier before PTT delivery
   - your gateway generates all 4 tiers simultaneously; you pick the right one for the occasion
   - Canvas shows word-count and "estimated sincerity index" for each tier

271. **`breakup-text-grader`** — PTT or voice any breakup message → your gateway grades it on: clarity, kindness, cowardice, and originality → assigns an overall breakup quality score | *PTT + self-hosted LLM + canvas scorecard display* | free (emotional labor is free)
   - your gateway always includes one actionable improvement note
   - Score history in creationStorage ("your average breakup quality: 4.1/10 — trending up")
   - Scroll through your personal breakup archive and learn nothing

272. **`conspiracy-fact-checker`** — Voice a conspiracy theory → your gateway simultaneously runs: a research agent for debunking AND a second local LLM generating the most compelling supporting "evidence" → presents both sides with equal visual weight | *PTT + self-hosted research agent (truth) + local LLM (conspiracy defense) + parallel dispatch + canvas two-column layout* | free
   - Canvas splits 50/50: FACTS column vs. THEY DON'T WANT YOU TO KNOW column
   - your gateway's meta-LLM then adds a third panel: "who benefits from this confusion"
   - Entirely for entertainment; disclaimer rendered in 6pt canvas text

---

### Sprint J — Agentic Pipeline Showcase (2–3 weeks)

For demonstrating what "agentic R1" means to potential power users.

**Tier 1 — Pure agentic, maximum wow:**
`pitch-to-deck`, `morning-brief`, `repo-autopilot`, `document-pipeline`, `competitor-watch`

**Tier 2 — Hardware showcase:**
`scroll-tempo`, `ptt-morse-tutor`, `breath-trainer`, `heartbeat-counter`, `ptt-translator-live`

**Tier 3 — Accessibility suite (ship together for impact):**
`visual-alarm`, `live-caption-everywhere`, `one-switch-typer`, `scene-describer`, `contrast-amplifier`

**Tier 4 — IoT/Physical world:**
`vehicle-diagnostics`, `3d-printer-watch`, `solar-dashboard`, `garage-sentinel`, `irrigation-controller`

**Tier 5 — Social + Citizen Science:**
`r1-trivia-league`, `r1-book-club`, `bug-spotter`, `sky-classifier`, `spot-report`

**Tier 6 — Dev tools on the go:**
`env-vault`, `ci-fire-alarm`, `pr-reviewer-voice`, `stack-overflow-voice`, `dependency-scout`

**Tier 7 — Silly Goose Season 2:**
`argument-settler`, `existential-life-coach`, `apology-generator`, `confidence-booster`, `conspiracy-fact-checker`

---

## Part 7 — The 333 Club (Apps 273–333)

Filling every remaining gap: classic arcade clones, puzzle games, word games, hardware showcases,
pure-JS utilities, and one final tier of delightful nonsense. No Self-Hosted Backend required unless noted.
Target: 333 total ideas across the full doc.

---

### Classic Arcade Game Clones

The R1's scroll wheel + PTT + tilt are a better fit for classic arcade controls than any touchscreen.

273. **`space-invaders-r1`** — Classic alien grid descends, you move left/right via scroll wheel, PTT fires. Wave 1 is slow. Wave 20 is cruel. The R1 was built for this | *scroll (move) + PTT (fire) + canvas + Web Audio + creationStorage (high score)* | free

274. **`tetris-r1`** — Falling blocks at 240×282. Scroll left/right moves the piece, PTT rotates, longPress hard drops. Levels increase speed. Line clear flash on LED | *scroll + PTT + longPress + canvas + Web Audio + creationStorage (high score + LED flash)* | free

275. **`asteroids-r1`** — Vector-style rocks on canvas. Tilt device left/right to rotate the ship, PTT to thrust, double-tap PTT to fire. Rocks split into smaller rocks. Wrap-around edges | *accelerometer (rotation) + PTT (thrust/fire) + canvas + creationStorage (high score)* | free

276. **`frogger-r1`** — Scroll up to hop forward into traffic, scroll down to retreat, PTT to hop sideways. Cars, logs, lily pads, the works. One missed jump, back to start | *scroll + PTT + canvas + Web Audio + creationStorage (high score)* | free

277. **`lunar-lander-r1`** — Tilt device to steer the descent module left/right, PTT to fire the retro-thruster. Fuel is finite. The landing pad is small. Physics-accurate gravity and inertia | *accelerometer (steering) + PTT (thrust) + canvas + creationStorage (best landing score)* | free

278. **`missile-command-r1`** — Scroll wheel sweeps the targeting crosshair across the canvas. PTT launches an interceptor missile from the nearest base. Six cities below. Survive the MIRVs | *scroll (aim) + PTT (fire) + canvas + Web Audio + creationStorage (high score)* | free

279. **`centipede-r1`** — The centipede snakes down through a mushroom field. Scroll moves your shooter left/right, PTT fires upward. Spiders are the worst. Fleas plant mushrooms. Classic | *scroll + PTT + canvas + Web Audio + creationStorage (high score)* | free

---

### Puzzle & Strategy Games

280. **`2048-r1`** — The number-sliding tile game. Scroll up/down merges tiles vertically, PTT swaps the active axis to horizontal. Hit 2048 or watch it fill up. Simple controls, deep strategy | *scroll + PTT + canvas + creationStorage (best tile + score)* | free

281. **`minesweeper-r1`** — 8×10 grid fits the screen. Scroll wheel moves the cursor, PTT reveals the cell, longPress flags a suspected mine. Three difficulty levels | *scroll + PTT + longPress + canvas + creationStorage (best clear times)* | free

282. **`connect-four-r1`** — Scroll wheel selects a column (1–7 highlighted), PTT drops your disc. Two players on the same device, or vs an AI that runs in JS (minimax depth 4) | *scroll + PTT + canvas + creationStorage (win/loss record)* | free

283. **`battleship-r1`** — Grid-based naval combat. Scroll navigates the fire cursor across the enemy grid, PTT fires. Ships placed randomly on start. Your fleet status shown at bottom of canvas | *scroll + PTT + canvas + creationStorage (win/loss record)* | free

284. **`memory-match-r1`** — 4×4 grid of face-down cards. Scroll moves the selector, PTT flips the card. Find all pairs in fewest flips. Emoji pairs make it colorful on a tiny canvas | *scroll + PTT + canvas + creationStorage (best flip count per deck)* | free

285. **`checkers-r1`** — Full 8×8 checkers (draughts). Scroll selects piece then destination, PTT confirms. Forced jump rules enforced. JS minimax AI opponent. Kings, multiple jumps, the works | *scroll + PTT + canvas + creationStorage (W/L record)* | free

286. **`sudoku-lite-r1`** — 6×6 grid scaled to fit 240×282 with legible numbers. Scroll navigates cells, PTT cycles digits 1–6, longPress clears. your gateway generates fresh daily puzzles with three difficulties | *scroll + PTT + longPress + canvas + self-hosted LLM (puzzle gen, cached) + creationStorage* | free

287. **`word-search-r1`** — 8×8 letter grid fills the canvas. Scroll moves the selection cursor, PTT marks a letter start/end to highlight a word. your gateway generates thematic puzzles ("space," "cooking") | *scroll + PTT + canvas + self-hosted LLM (puzzle gen) + creationStorage (solved puzzles log)* | free

---

### Word & Language Games

288. **`wordle-voice`** — Five-letter word guessing. PTT to voice your guess, R1 STT transcribes, canvas shows the classic green / yellow / grey grid. Six guesses. No typing needed | *PTT + CreationVoiceHandler + canvas + self-hosted LLM (word validation + daily word seed) + creationStorage (streak)* | free

289. **`hangman-voice`** — your gateway picks a mystery word. PTT to say a letter. Canvas draws the gallows part by part. You have seven wrong guesses. The stick figure does not forgive | *PTT + CreationVoiceHandler + canvas + self-hosted LLM (word category select) + creationStorage (W/L)* | free

290. **`cryptogram-r1`** — A famous quote encoded with a substitution cipher. Scroll cycles through encoded letters, PTT speaks a replacement. The canvas updates live as the cipher solves itself | *scroll + PTT + CreationVoiceHandler + canvas + self-hosted LLM (cipher generation + hint system)* | free

291. **`word-chain-r1`** — PTT to say a word; your gateway confirms it starts with the last letter of the previous word and hasn't been used yet. If you repeat, hesitate too long, or break the chain: game over. your gateway tracks the record chain | *PTT + CreationVoiceHandler + self-hosted LLM (judge) + creationStorage (longest chain)* | free

292. **`mini-crossword-r1`** — 5×5 crossword perfectly sized for the screen. Scroll + PTT to navigate and enter letters by voice. your gateway generates a fresh themed puzzle every day | *scroll + PTT + CreationVoiceHandler + canvas + self-hosted LLM (daily puzzle) + creationStorage (completion log)* | free

---

### R1-Unique Hardware Showcases

293. **`compass-r1`** — Live magnetic compass using `DeviceOrientationEvent` (magnetometer confirmed available). Canvas renders a rotating compass rose. PTT speaks the cardinal bearing aloud. No self-hosted backend, no fetch | *DeviceOrientationEvent + canvas + TTS + creationStorage (saved bearings)* | free

294. **`spectograph-r1`** — Real-time audio frequency spectrum on canvas using Web Audio API AnalyserNode. PTT to capture from mic. Scroll cycles between views: waveform, bar FFT, waterfall. Pure JS | *CreationVoiceHandler + Web Audio AnalyserNode + canvas requestAnimationFrame* | free

295. **`planet-finder-r1`** — Point the device at the sky. `DeviceOrientationEvent` gives pitch + heading. Fetch a free ephemeris API (Astronomy API or le-systeme-solaire.net) for current planet positions. Canvas labels what you're aimed at | *DeviceOrientationEvent + fetch ephemeris API + canvas overlay + PTT (speak planet name)* | free

296. **`tap-tempo-r1`** — PTT taps set the BPM. Average of last 8 taps, live display. Scroll fine-tunes ±1 BPM. Built-in metronome click so you can lock in before a performance. Indispensable for musicians | *PTT tap timing + scroll + Web Audio (click) + canvas BPM display* | free

297. **`tuner-r1`** — Guitar / instrument tuner. Captures mic input, detects dominant frequency via FFT, displays note name + cents sharp/flat on canvas. LED flashes green when in tune | *CreationVoiceHandler + Web Audio FFT + canvas + LED setLED()* | free

298. **`sun-tracker-r1`** — Fetch local time + IP geolocation → compute solar elevation, azimuth, sunrise, sunset, and golden hour via Astronomy API or solar math. Canvas shows a sun arc diagram. No self-hosted backend | *fetch geolocation/solar API + canvas arc + TTS golden hour countdown* | free

---

### Fitness & Wellness

299. **`interval-timer-r1`** — HIIT workout timer. Scroll sets work seconds (5–300), PTT scrolls rest seconds, longPress starts. TTS announces "GO / REST / DONE." Repeating rounds with rest countdown visible on canvas. LED green = work, amber = rest | *scroll + PTT + longPress + TTS + canvas + LED + creationStorage (saved workout presets)* | free

300. **`pomodoro-r1`** — 25-minute focus / 5-minute break Pomodoro timer. Canvas shows a tomato-shaped progress arc that drains. PTT pause/resume. Scroll adjusts session length in 5-minute increments. LED red during focus, green during break | *scroll + PTT + canvas + LED + TTS + creationStorage (daily pomodoro count)* | free

301. **`hydration-reminder-r1`** — Scroll to set daily oz/ml goal, PTT logs a glass (250ml). TTS reminder every N minutes (scroll sets interval). Canvas fills a water bottle graphic as you drink. Hit the goal → LED flashes teal | *scroll + PTT + TTS + canvas + LED + creationStorage (daily log + streak)* | free

302. **`workout-logger-voice`** — PTT to log sets: "bench press, 185 pounds, 8 reps." your gateway parses voice → structured entry. Scroll through exercise log. your gateway calculates training volume per session and flags PRs | *PTT + CreationVoiceHandler + self-hosted LLM (parse + PR detection) + creationStorage (log) + scroll* | free

303. **`meditation-bell-r1`** — Authentic Tibetan singing bowl sample on canvas tap or at timed intervals. Scroll sets interval (5–60 min). PTT starts / ends session. LED dims to blue during session. Zero cloud dependency | *Web Audio (single bowl sample, base64 embedded) + scroll + PTT + LED + canvas* | free

---

### Music & Audio

304. **`metronome-pro-r1`** — Canvas metronome with scroll-wheel BPM control (60–220). PTT tap-tempo to lock in. Multiple time signatures (4/4, 3/4, 6/8) via longPress cycle. Web Audio API click synthesis — no samples | *scroll + PTT + longPress + Web Audio oscillator click + canvas* | free

305. **`soundscape-mixer-r1`** — Layers of ambient sound: rain, forest, ocean, café, white noise. Scroll cycles the active track, PTT toggles it on/off, longPress adjusts volume. Canvas shows the active layer mix. Multiple tracks play simultaneously via Web Audio | *scroll + PTT + longPress + Web Audio API (multi-track) + canvas* | free

306. **`ear-trainer-r1`** — your gateway synthesizes two tones via TTS (or Web Audio), you guess the interval by voice. Perfect for musicians learning relative pitch. Tracks accuracy by interval type in creationStorage | *Web Audio tone generation + PTT + CreationVoiceHandler + self-hosted LLM (judge) + creationStorage (accuracy log)* | free

307. **`chord-wizard-r1`** — Voice any chord name ("D minor 7th") → canvas draws guitar fret diagram + piano voicing. your gateway generates the chord theory (tension tones, common progressions). Scroll through inversions | *PTT + CreationVoiceHandler + canvas fret diagram + self-hosted LLM (chord theory)* | free

---

### Action Games

308. **`infinite-runner-r1`** — Endless side-scrolling platformer. The character runs automatically; PTT jumps, tilt ducks under obstacles. Procedurally generated platforms and hazards. Score = distance survived | *PTT (jump) + accelerometer (duck) + canvas + Web Audio + creationStorage (high score)* | free

309. **`dodger-r1`** — Objects fall from the top of the canvas. Tilt the device left/right to steer your avatar at the bottom. Speed ramps up. PTT activates a brief invincibility shield (cooldown: 10 seconds) | *accelerometer + PTT (shield) + canvas + Web Audio + creationStorage (high score)* | free

310. **`tower-stacker-r1`** — A platform swings left and right. PTT at the right moment to drop it onto the stack. Overhang is trimmed each round. Stack as high as possible before the piece becomes too small to land | *PTT (timing) + canvas + Web Audio + creationStorage (high score)* | free

311. **`wave-rider-r1`** — Tilt-controlled surfing. Lean left/right to carve waves, PTT for aerial trick (timing-scored). your gateway narrates surf announcer commentary after each ride | *accelerometer + PTT (trick) + canvas + self-hosted LLM (commentary) + creationStorage (high score)* | free

---

### Everyday Utilities (No Self-Hosted Backend Required)

312. **`countdown-timer-pro`** — Multiple simultaneous countdown timers on a single canvas. Scroll to select a slot, PTT sets a duration by voice, longPress starts all active timers. TTS announces each expiry | *scroll + PTT + longPress + CreationVoiceHandler + TTS + canvas + creationStorage (saved timers)* | free

313. **`weather-now-r1`** — Fetch Open-Meteo API (free, no key) for current conditions + 5-day forecast. Canvas shows weather icons, temperature, wind, rain chance. Scroll through days. PTT reads the forecast aloud | *fetch open-meteo.com + canvas icons (SVG-in-canvas) + PTT + TTS + creationStorage (last location)* | free

314. **`crypto-ticker-r1`** — Fetch CoinGecko free API for live prices on your watchlist. Scroll through coins (BTC, ETH, SOL, etc.). Canvas shows price + 24h % change color-coded. PTT speaks the current price | *fetch CoinGecko API + scroll + PTT + TTS + canvas + creationStorage (watchlist)* | free

315. **`news-brief-r1`** — Fetch a free RSS feed (HackerNews, BBC, Reuters). your gateway summarizes the top 5 stories in spoken brief format. Scroll through categories: tech / world / finance / science. PTT triggers the summary | *fetch RSS + scroll + PTT + self-hosted LLM (summarize) + TTS + creationStorage (category prefs)* | free

316. **`recipe-timer-r1`** — Voice the recipe steps by PTT. your gateway parses each step and extracts timers ("bake 25 minutes," "simmer 10 minutes"). Canvas runs all timers simultaneously, TTS announces each | *PTT + CreationVoiceHandler + self-hosted LLM (step parser) + canvas multi-timer + TTS* | free

317. **`gratitude-journal-r1`** — PTT to voice three daily gratitudes. your gateway embeds them and tracks themes across 30 days. Weekly PTT query: "what am I grateful for most often?" → your gateway synthesizes a pattern | *PTT + CreationVoiceHandler + self-hosted LLM (parse + pattern) + creationStorage (log)* | free (local)

318. **`uuid-generator-r1`** — PTT generates a fresh UUID v4, displayed large on canvas. Scroll cycles format (with/without dashes, uppercase, base58). TouchEventHandler simulates a tap to trigger copy-to-clipboard bridge | *JS crypto.randomUUID() + scroll + PTT + canvas + TouchEventHandler* | free

319. **`birthday-reminder-r1`** — Scroll to add contact + birthday to creationStorage. On app open, checks today's date against stored list. TTS alert for any birthday today. PTT triggers your gateway to draft a personalized message | *creationStorage + date math + TTS + PTT + self-hosted LLM (draft message)* | free

---

### Brain Training

320. **`number-memory-r1`** — Classic digit-span memory test. Canvas flashes a sequence of numbers, then clears. PTT to speak the sequence back. your gateway judges accuracy. Span increases until you fail. Tracks your personal record | *canvas flash + PTT + CreationVoiceHandler + self-hosted LLM (judge) + creationStorage (best span)* | free

321. **`brain-training-r1`** — Five mini mental workouts in one: digit span, mental arithmetic, word reverse, color-word Stroop, and visual pattern recall. your gateway generates daily challenges and tracks your cognitive trend | *PTT + CreationVoiceHandler + canvas + self-hosted LLM (generate + judge) + creationStorage (daily scores)* | free

322. **`reading-speed-tester-r1`** — Canvas displays a passage (fetched from your gateway or stored locally). PTT when you start reading, PTT when done. your gateway calculates WPM + comprehension quiz | *PTT timing + self-hosted LLM (passage + quiz) + canvas + creationStorage (WPM history)* | free

---

### More Party / Social

323. **`tarot-r1`** — Shake the device to draw three cards from a full 78-card Tarot deck. Canvas renders the card art (geometric canvas art, no images). your gateway provides an atmospheric narrative reading | *accelerometer (shake) + canvas (card art) + self-hosted LLM (reading in tarot voice) + TTS + creationStorage (reading history)* | free

324. **`story-dice-r1`** — Nine illustrated dice with story-element icons (person, place, object, action, emotion). Shake to roll all nine. PTT to ask your gateway to build a story opening from the rolled elements. Re-roll any die by tapping it | *accelerometer (shake) + canvas dice art + PTT + self-hosted LLM (story weaver) + creationStorage (saved stories)* | free

325. **`riddle-master-r1`** — your gateway generates a fresh riddle per session. PTT to guess the answer by voice. Scroll for escalating hints (three levels). Tracks your hit rate across 30 riddles in creationStorage | *PTT + CreationVoiceHandler + scroll (hints) + self-hosted LLM + creationStorage (hit rate)* | free

326. **`icebreaker-cannon-r1`** — Scroll to select conversation mode: professional / funny / deep / date / networking. PTT fires a gateway-generated icebreaker perfectly calibrated to the context. Shake for a random one. Useful anywhere humans stand awkwardly near each other | *scroll + PTT + accelerometer (shake) + self-hosted LLM + TTS* | free

327. **`magic-8ball-deluxe`** — Shake the R1 for an answer. Unlike a real Magic 8-Ball, your gateway writes a unique response every single time — occasionally profound, occasionally unhinged, always confident. No two answers are ever the same | *accelerometer (shake) + canvas 8-ball animation + self-hosted LLM + TTS* | free

---

### More Silly / Unhinged

328. **`cat-translator-r1`** — PTT to meow (or hold the R1 near an actual cat). self-hosted Whisper transcribes the vocalization. A second local LLM provides what the cat almost certainly meant. Tone: deeply serious | *PTT + self-hosted Whisper + local LLM (feline linguistics mode) + TTS + creationStorage (translated phrase archive)* | free

329. **`overconfidence-coach-r1`** — Voice your plan. your gateway estimates actual probability of success (brutally). Then coaches you to feel 200% more confident than warranted. Two-pass: reality check, then affirmation inflation | *PTT + CreationVoiceHandler + self-hosted LLM (two-persona: analyst + hype man)* | free

330. **`passive-aggressive-ai`** — Voice your situation. your gateway responds at escalating levels of passive aggression (scroll to set intensity 1–5). Level 5 is full Southern-grandmother energy. "Oh, that's fine. I'm sure you had reasons." | *PTT + scroll (intensity) + self-hosted LLM (passive-aggression dial) + TTS* | free

331. **`fake-palm-reader`** — Point camera at your palm. self-hosted VLM describes what it "sees" in the hand lines (it sees nothing specific — it is making this up with complete conviction). Detailed, dramatic, personal, and entirely fictional | *camera + self-hosted VLM (palm reader persona) + TTS* | free

332. **`motivation-destruction-engine`** — PTT your goal. your gateway generates a statistically plausible reason it won't work, a more likely outcome, and a graph of declining enthusiasm. Then, at the end, a genuine small piece of useful advice buried in the devastation | *PTT + self-hosted LLM (realist mode) + canvas (fake chart) + TTS* | free

---

### The Final App (333)

333. **`pen-pal-r1`** — Voice a message each day — anything: thoughts, observations, frustrations, small victories. your gateway transcribes and transforms it into an eloquent handwritten-style letter. n8n emails it to a chosen recipient (a friend, your future self, your kids). Over months, your gateway identifies recurring themes and periodically sends a "chapter summary" — a narrative of your life in that period. The most personal thing the R1 can do | *PTT + CreationVoiceHandler + self-hosted LLM (letter writer) + n8n SMTP node + Qdrant (theme tracking) + creationStorage (correspondent + history)* | free (your own gateway)

---

## Sprint K — The 333 Club (Final Sprint)

**Tier 1 — Pure JS, ship in a day each (20 apps):**
`space-invaders-r1`, `tetris-r1`, `2048-r1`, `minesweeper-r1`, `connect-four-r1`, `battleship-r1`,
`memory-match-r1`, `checkers-r1`, `infinite-runner-r1`, `dodger-r1`, `tower-stacker-r1`,
`compass-r1`, `tap-tempo-r1`, `tuner-r1`, `metronome-pro-r1`, `countdown-timer-pro`,
`pomodoro-r1`, `hydration-reminder-r1`, `uuid-generator-r1`, `meditation-bell-r1`

**Tier 2 — Fetch APIs, no self-hosted backend (8 apps):**
`weather-now-r1`, `crypto-ticker-r1`, `sun-tracker-r1`, `planet-finder-r1`,
`news-brief-r1`, `frogger-r1`, `lunar-lander-r1`, `asteroids-r1`

**Tier 3 — Light self-hosted (word generation, riddles, chord theory) (12 apps):**
`wordle-voice`, `hangman-voice`, `cryptogram-r1`, `word-chain-r1`, `mini-crossword-r1`,
`word-search-r1`, `sudoku-lite-r1`, `riddle-master-r1`, `chord-wizard-r1`, `ear-trainer-r1`,
`magic-8ball-deluxe`, `icebreaker-cannon-r1`

**Tier 4 — Self-Hosted Backend required (11 apps):**
`missile-command-r1`, `centipede-r1`, `wave-rider-r1`, `frogger-r1`, `workout-logger-voice`,
`recipe-timer-r1`, `gratitude-journal-r1`, `number-memory-r1`, `tarot-r1`, `story-dice-r1`,
`pen-pal-r1`

**Tier 5 — Deeply unhinged (10 apps):**
`cat-translator-r1`, `overconfidence-coach-r1`, `passive-aggressive-ai`, `fake-palm-reader`,
`motivation-destruction-engine`, `spectograph-r1`, `brain-training-r1`, `soundscape-mixer-r1`,
`birthday-reminder-r1`, `reading-speed-tester-r1`

---

## Part 8 — Next Batch (Apps 334+)

> Numbering high-water mark is **367**. Apps 1–333 above are a contiguous, gap-free, duplicate-free
> sequence (verified 2026-06-15). **Add new ideas starting at 368** — do not reuse any number 1–333.
> Same format as above: **`app-slug`** — tagline | *key R1 + self-hosted capabilities* | compute (free / your backend)

### The Capability Envelope — How Far Can We Push the R1?

Answering the recurring question: how much fits in one Creation, and how futuristic can we get? Grounded in `docs/KNOWLEDGEBASE/` — APK-verified facts are marked ✅; treat unmarked/⚠️ items as unproven.

**How much fits in one app.** A Creation is a single `index.html` in an Android WebView. Practical ceiling is ~**100 KB of source** before load/parse perf degrades. For calibration, the most complex apps already shipped: `dungeons` (74 KB RPG combat engine), `game-bridge` (67 KB state machine), `doom-r1` (45 KB raycaster), `tilt-maze` (45 KB maze + physics). Typical arcade games are 6–15 KB. `creationStorage` has **no documented quota** (✅ base64 JSON required) — design for a few MB, not gigabytes. There are **no embedded sprite-sheet assets** in practice; art is vector shapes, canvas-generated textures (`doom-r1` builds brick/metal procedurally), emoji, or compact base64 audio samples.

**What the hardware/runtime actually allows.**
- ✅ **Canvas 2D** — hardware-accelerated; proven for 3D raycasting, physics, grid logic. `requestAnimationFrame` loop, ~60 fps target.
- ⚠️ **WebGL** — unverified, no community confirmation. Treat as unavailable; do not depend on it.
- ✅ **fetch/XHR** over **HTTPS only** (no HTTP, no localhost). ❌ **WebSocket prohibited** — all long tasks use submit-then-poll.
- ✅ **Camera → LLM/VLM** via `sendChatMessageWithImage(text, imageBase64, mimeType)` (APK-verified). ❌ **GPS** — `navigator.geolocation` is not in the SDK.
- ✅ Bridges: `PluginMessageHandler` (LLM/TTS/journal), `CreationVoiceHandler` (STT), `TouchEventHandler`, `creationStorage.plain/.secure`, `creationSensors.accelerometer`. ✅ Events: `sideClick`, `longPressStart/End`, `scrollUp/Down`, `backHome`, `rotate`. ✅ Web Audio, `DeviceOrientationEvent` (compass), Spotify `playerStatus`.
- ❌ No background processes — a Creation only runs while open (battery-bound, ~1000 mAh device).

**The real ceiling is the thin-client model, not the CPU.** No WebSocket + no background + 240×282 screen means the platform rewards: voice-first single-task UX, state-machine architecture, procedural generation over assets, and offloading heavy compute (video/3D/research/large LLMs) to an optional backend via polling. On-device, Canvas 2D and creationStorage are more capable than the screen size suggests — the limits are file size, no-sprite-assets, and no streaming, not raw horsepower.

**How to push the envelope (concretely).** Full single-file game engines (Zelda-like, creature-battler, roguelike) by capping scope (rooms/creatures) and using compact JSON encodings; multi-screen agentic pipelines via submit-then-poll; camera→VLM vision tools; sensor fusion (accelerometer + orientation). The two flagship games below (`r1-legend`, `rabbitemon`) exist specifically to demonstrate this ceiling.

---

### Collector & Catalog Suite (Apps 334–351)

The first photo + on-device-database category: photograph anything you collect → built-in LLM/VLM returns a structured description → stored in a local, searchable catalog (`creationStorage`, base64 JSON). UPC/barcode is read straight from the photo by the LLM (or via an optional embedded `jsQR`). Reuses proven patterns: camera→LLM (`label-lens`), list-CRUD-over-creationStorage (`idea-vault`). Both a universal core app **and** themed presets.

334. **`collector`** — the flagship. Pick a category, photograph an item, get `{name, description, condition, est_value, tags}`, save to a searchable local catalog. Scroll to browse, edit/delete, running value tally, built-in want-list | *camera + built-in LLM/VLM + creationStorage + scroll/PTT* | free
335. **`book-catalog`** 📚 — your home library; OpenLibrary lookup by cover/ISBN | *camera + LLM + fetch OpenLibrary + creationStorage* | free
336. **`vinyl-vault`** 💿 — records/CDs; Discogs lookup, pressing notes | *camera + LLM + fetch Discogs + creationStorage* | free
337. **`figure-archive`** 🎎 — action figures/statues; line, wave, variant | *camera + LLM + creationStorage* | free
338. **`card-binder`** 🃏 — trading cards (sports/Pokémon/MTG); set, number, condition | *camera + LLM + creationStorage* | free
339. **`coin-tray`** 🪙 — coins/currency; year, mint, grade estimate | *camera + LLM + creationStorage* | free
340. **`wine-cellar`** 🍷 — bottles; vintage, varietal, drink-by window | *camera + LLM + creationStorage* | free
341. **`lego-library`** 🧱 — sets/minifigs; set number, piece count | *camera + LLM + creationStorage* | free
342. **`comic-longbox`** 📖 — comics; title, issue, key-issue flag | *camera + LLM + creationStorage* | free
343. **`sneaker-rack`** 👟 — sneakers; model, colorway, size | *camera + LLM + creationStorage* | free
344. **`stamp-album`** ✉️ — stamps; country, year, perforation | *camera + LLM + creationStorage* | free
345. **`boardgame-shelf`** 🎲 — board games; player count, playtime, weight | *camera + LLM + creationStorage* | free
346. **`funko-vault`** 🧸 — vinyl figures; line, number, exclusive flag | *camera + LLM + creationStorage* | free
347. **`upc-lookup`** — standalone scanner: UPC/barcode/ISBN → product via free APIs (OpenLibrary, Discogs, UPCitemdb). LLM reads the code from the photo; optional embedded `jsQR` for live decode | *camera + fetch + LLM* | free
348. **`collection-value`** — appraise one item or a whole collection; LLM + market lookup gives a rough range | *PTT/camera + LLM + creationStorage* | free
349. **`dupe-finder`** — scans any collection for likely duplicates before you buy again | *creationStorage + LLM dedup* | free
350. **`loan-tracker`** — who borrowed which item, when, and a nudge to get it back | *PTT + creationStorage + TTS reminder* | free
351. **`wishlist-keeper`** — cross-collection want-list with priority and target price | *PTT + creationStorage + scroll* | free

---

### Flagship Games — Pushing the Envelope (Apps 352–360)

Built to prove the ceiling above. Documented with honest, **phased** scope and the ~100 KB budget called out. No sprite-sheet assets — vector/emoji/procedural art only; compact JSON saves.

352. **`r1-legend`** — a Legend-of-Zelda-style top-down action-adventure starring a rabbit hero. Tilemap rooms (proven in `tilt-maze`), sword on PTT, scroll to turn/aim, hearts + keys + items, one boss. **v1 scope:** 3–5 procedural rooms + 1 boss to stay under budget; expand in later versions | *scroll + PTT + canvas + creationStorage (save)* | free
353. **`rabbitemon`** — a Pokémon-style creature collector/battler. ~12–15 creatures (emoji + type), turn-based 4-move battles, type chart, capture mechanic, party of 6, battle-tower run. Compact dex encoding (`[[id,name,lvl,hp,atk],…]`) to fit the file budget | *scroll + PTT + canvas + creationStorage* | free
354. **`warren-keep`** — roguelike dungeon crawler; procedural floors, permadeath, loot. Extends the `dungeons` combat engine | *scroll + PTT + canvas + creationStorage (meta-progress)* | free
355. **`burrow-knight`** — metroidvania-lite; scroll-explore a connected map, abilities gate new areas | *scroll + PTT + accelerometer + canvas + creationStorage* | free
356. **`carrot-defense`** — tower defense; scroll to place towers along the path, survive escalating waves | *scroll + PTT + canvas + creationStorage (high score)* | free
357. **`hop-kart`** — pseudo-3D kart racer reusing the `doom-r1` raycaster tech; tilt to steer, PTT to boost | *accelerometer + PTT + canvas + creationStorage (best lap)* | free
358. **`r1-rogue-cards`** — Slay-the-Spire-lite deckbuilder; scroll to pick cards, PTT to play, escalating encounters | *scroll + PTT + canvas + creationStorage (run state)* | free

**Virtual-pet expansion** (upgrade the existing app *and* add standout standalone pets):
- **Upgrade `tamagotchi-r1` (existing, #158):** add a "choose your pet" species picker — cow, cat, dog, dragon, frog, fox, axolotl — on top of the current 5 evolution forms. One codebase, far more replay, avoids near-duplicate apps. (Enhancement, not a new number.)
359. **`desk-cow`** 🐄 — standalone idle novelty pet; moo button, idle-clicker grazing, never dies | *PTT + canvas + Web Audio + creationStorage* | free
360. **`buncho`** 🐰 — a Rabbitemon-universe starter pocket pet: raise and train a starter creature, then "send it into" `rabbitemon`. Ties the two flagships together | *PTT + scroll + canvas + creationStorage (shared dex key)* | free

---

### More Everyday Utilities (Apps 361–367)

Confirmed utility gaps (no GPS-dependent ideas — `navigator.geolocation` isn't in the SDK). Several apply the collector photo→LLM→local-DB pattern to non-collection use cases.

361. **`qr-studio`** — generate QR codes (URL, wifi, vCard, plain text) and keep a saved library to re-display on demand | *canvas QR render + creationStorage + scroll* | free
362. **`receipt-keeper`** — photograph receipts → LLM extracts line items → persistent categorized log + monthly totals | *camera + LLM + creationStorage* | free
363. **`photo-journal`** — dated photo + voice caption + LLM auto-tag, browsable as a scrollable timeline | *camera + PTT + LLM + creationStorage* | free
364. **`handwriting-notes`** — photograph a handwritten page → LLM OCR → searchable text notes | *camera + LLM + creationStorage* | free
365. **`doc-scanner`** — multi-shot document capture → LLM summary + key fields, stored for recall | *camera + LLM + creationStorage* | free
366. **`serial-keeper`** — photograph model/serial plates of your appliances and electronics → a persistent registry for warranty and support lookups (differs from one-shot `appliance-iq`) | *camera + LLM + creationStorage* | free
367. **`pantry-keeper`** — photograph pantry/fridge items → inventory with expiry reminders | *camera + LLM + creationStorage + TTS* | free

---

### Sprint Packaging — L through O

**Sprint L — Collector Suite (1–2 weeks):** ship `collector` (universal core) first, then a few themed presets and `upc-lookup`.
`collector`, `book-catalog`, `vinyl-vault`, `card-binder`, `wine-cellar`, `upc-lookup`

**Sprint M — R1 Legend (phased, 2–3 weeks):** v1 = 3–5 rooms + 1 boss; measure bytes each feature; expand only if under budget.
`r1-legend`

**Sprint N — Rabbitemon + pets (2–3 weeks):** creature-battler plus the tamagotchi species-picker upgrade and the tie-in pet.
`rabbitemon`, `buncho`, `tamagotchi-r1` (species upgrade), `desk-cow`

**Sprint O — Utility gap-fillers (1 week):** all pure photo→LLM→storage; fast to ship on the collector engine.
`qr-studio`, `receipt-keeper`, `photo-journal`, `handwriting-notes`, `serial-keeper`, `pantry-keeper`

**Build reminders for all of the above** (see `app-template/` + `NEW_APP_CHECKLIST.md`): 5 shared `<script>` tags with `../../shared/…` paths in order; set `window.R1StatsConfig = {appName, appIcon}`; persist via `await R1.storageGet/storageSet` (base64) — **never `localStorage`**; no `e.preventDefault()` on touch (use `pointerdown/up`); keep each file under ~100 KB; pass the lint gate + ClawHound; add to `gallery-index`. **Verify the camera bridge** (`sendChatMessageWithImage` is APK-verified) against a built vision app before wiring the capture path.


